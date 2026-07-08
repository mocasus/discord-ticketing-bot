const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: 0x5865F2,
  success: 0x57F287,
  danger:  0xED4245,
  warning: 0xFEE75C,
  info:    0x00B0F4,
  dark:    0x1E1F22,
  gold:    0xF1C40F,
};

const FOOTER = { text: '🎫 Discord Ticketing Bot • v1.0.0' };

function formatPrice(amount, currency = 'IDR') {
  if (currency === 'IDR') return `Rp ${amount.toLocaleString('id-ID')}`;
  return `${amount.toLocaleString()} ${currency}`;
}

function generateOrderCode() {
  const ts = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `ORD-${ts}${rand}`;
}

function statusEmoji(status) {
  switch (status) {
    case 'pending':  return '🟡';
    case 'confirmed': return '🟢';
    case 'rejected':  return '🔴';
    default: return '⚪';
  }
}

function divider() {
  return { name: '\u200B', value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━' };
}

// Store config embed
function storeEmbed(store) {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`🏪 ${store.name}`)
    .setDescription('*Store configured and ready to receive orders.*')
    .addFields(
      { name: '🏦 Bank', value: store.bank_name || '`Not set`', inline: true },
      { name: '📋 Account', value: store.bank_account || '`Not set`', inline: true },
      { name: '👤 Holder', value: store.bank_holder || '`Not set`', inline: true },
      divider(),
      { name: '📱 QRIS', value: store.qris_image ? '✅ Set' : '❌ Not set', inline: true },
      { name: '💱 Currency', value: store.currency || 'IDR', inline: true },
      { name: '🎫 Admin Role', value: store.admin_role ? `<@&${store.admin_role}>` : '`Not set`', inline: true },
    )
    .setFooter(FOOTER)
    .setTimestamp();
}

// Catalog product card (paginated)
function catalogEmbed(product, store, index, total) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`📦 ${product.name}`)
    .setDescription(product.description || '*No description provided.*')
    .addFields(
      { name: '💰 Price', value: `\`\`\`${formatPrice(product.price, store?.currency)}\`\`\``, inline: true },
      { name: '📦 Stock', value: product.stock < 0 ? '∞ Unlimited' : `${product.stock} left`, inline: true },
      { name: '🏷️ Category', value: `\`${product.category}\``, inline: true },
    )
    .setFooter({ text: `Product ${index + 1} of ${total} • ${FOOTER.text}` })
    .setTimestamp();

  if (product.image_url) embed.setThumbnail(product.image_url);

  return embed;
}

// Confirm purchase embed (before ticket creation)
function confirmEmbed(product, store) {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle('🛒 Confirm Your Order')
    .setDescription('Review your order before proceeding. A private ticket will be created.')
    .addFields(
      { name: '📦 Product', value: product.name, inline: false },
      { name: '💰 Total', value: `\`\`\`${formatPrice(product.price, store.currency)}\`\`\``, inline: true },
      { name: '📦 Stock', value: product.stock < 0 ? '∞ Unlimited' : `${product.stock} left`, inline: true },
      divider(),
      { name: '⚠️ Notice', value: 'Click **✅ Confirm** to create a ticket with the seller, or **❌ Cancel** to abort.' },
    )
    .setFooter(FOOTER)
    .setTimestamp();
}

// Invoice embed (in ticket thread)
function invoiceEmbed(order, store, product) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.gold)
    .setTitle(`🧾 Invoice — ${order.order_code}`)
    .setDescription('*Please complete your payment within 24 hours. The seller will confirm once received.*')
    .addFields(
      { name: '📦 Product', value: `\`\`\`${order.product_name}\`\`\``, inline: false },
      divider(),
      { name: '💰 Amount Due', value: `\`\`\`${formatPrice(order.price, store.currency)}\`\`\``, inline: true },
      { name: '🎫 Status', value: `${statusEmoji(order.status)} \`${order.status.toUpperCase()}\``, inline: true },
      { name: '👤 Buyer', value: `<@${order.buyer_id}>`, inline: true },
      divider(),
    );

  // Payment details
  const paymentLines = [];
  if (store.bank_name) paymentLines.push(`**Bank:** \`${store.bank_name}\``);
  if (store.bank_account) paymentLines.push(`**Account:** \`${store.bank_account}\``);
  if (store.bank_holder) paymentLines.push(`**Holder:** \`${store.bank_holder}\``);

  if (paymentLines.length) {
    embed.addFields({
      name: '🏦 Bank Transfer',
      value: paymentLines.join('\n'),
      inline: false,
    });
  }

  if (store.qris_image) {
    embed.addFields({
      name: '📱 QRIS',
      value: 'Scan the QRIS image below to pay.',
      inline: false,
    });
  }

  embed.addFields(
    divider(),
    { name: '🕐 Order Time', value: `<t:${Math.floor(new Date(order.created_at).getTime() / 1000)}:F>`, inline: true },
    { name: '⏰ Expires In', value: `<t:${Math.floor(new Date(order.created_at).getTime() / 1000) + 86400}:R>`, inline: true },
    { name: '🆔 Order ID', value: `\`${order.id}\``, inline: true },
  );

  embed.setFooter(FOOTER).setTimestamp();
  return embed;
}

// Success embed
function successEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setFooter(FOOTER)
    .setTimestamp();
}

// Error embed
function errorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.danger)
    .setTitle(`❌ ${title}`)
    .setDescription(description)
    .setFooter(FOOTER)
    .setTimestamp();
}

// Order list embed
function ordersEmbed(orders, store) {
  if (!orders.length) {
    return new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle('📦 Orders')
      .setDescription('*No orders found.*')
      .setFooter(FOOTER)
      .setTimestamp();
  }

  const fields = orders.slice(0, 10).map((o) => ({
    name: `${statusEmoji(o.status)} ${o.order_code}`,
    value: [
      `**Product:** ${o.product_name}`,
      `**Price:** ${formatPrice(o.price, store.currency)}`,
      `**Buyer:** <@${o.buyer_id}>`,
    ].join('\n'),
    inline: false,
  }));

  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle('📦 Orders')
    .addFields(fields)
    .setFooter({ text: `${orders.length} order(s) • ${FOOTER.text}` })
    .setTimestamp();
}

// Cancelled order embed
function cancelledEmbed() {
  return new EmbedBuilder()
    .setColor(COLORS.dark)
    .setTitle('❌ Order Cancelled')
    .setDescription('*Checkout has been cancelled. No ticket was created.*')
    .setFooter(FOOTER)
    .setTimestamp();
}

module.exports = {
  COLORS,
  FOOTER,
  formatPrice,
  generateOrderCode,
  statusEmoji,
  divider,
  storeEmbed,
  catalogEmbed,
  confirmEmbed,
  invoiceEmbed,
  successEmbed,
  errorEmbed,
  ordersEmbed,
  cancelledEmbed,
};
