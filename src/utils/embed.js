const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: 0x5865F2,
  success: 0x57F287,
  danger:  0xED4245,
  warning: 0xFEE75C,
  info:    0x00B0F4,
};

function formatPrice(amount, currency = 'IDR') {
  if (currency === 'IDR') return `Rp ${amount.toLocaleString('id-ID')}`;
  return `${amount.toLocaleString()} ${currency}`;
}

function generateOrderCode() {
  const ts = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `ORD-${ts}${rand}`;
}

// Store config embed
function storeEmbed(store) {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`🏪 ${store.name}`)
    .setDescription('Store configuration is set up and ready.')
    .addFields(
      { name: 'Bank', value: store.bank_name || 'Not set', inline: true },
      { name: 'Account', value: store.bank_account || 'Not set', inline: true },
      { name: 'Holder', value: store.bank_holder || 'Not set', inline: true },
    )
    .setFooter({ text: 'Discord Ticketing Bot' })
    .setTimestamp();
}

// Product card embed
function productEmbed(product, store) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`📦 ${product.name}`)
    .addFields(
      { name: 'Price', value: formatPrice(product.price, store?.currency), inline: true },
      { name: 'Stock', value: product.stock < 0 ? '∞' : `${product.stock}`, inline: true },
      { name: 'Category', value: product.category, inline: true },
    );

  if (product.description) embed.setDescription(product.description);
  if (product.image_url) embed.setImage(product.image_url);

  embed.setFooter({ text: `Product ID: ${product.id}` }).setTimestamp();
  return embed;
}

// Invoice embed (sent in ticket thread)
function invoiceEmbed(order, store, product) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(`🧾 Invoice ${order.order_code}`)
    .addFields(
      { name: 'Product', value: order.product_name, inline: false },
      { name: 'Price', value: formatPrice(order.price, store.currency), inline: true },
      { name: 'Buyer', value: order.buyer_name, inline: true },
    )
    .setDescription('Please complete payment and wait for seller confirmation.')
    .setFooter({ text: 'Discord Ticketing Bot' })
    .setTimestamp();

  if (store.bank_name || store.bank_account || store.bank_holder) {
    embed.addFields({
      name: '💳 Bank Transfer',
      value: [
        `**Bank:** ${store.bank_name || '-'}`,
        `**Account:** ${store.bank_account || '-'}`,
        `**Holder:** ${store.bank_holder || '-'}`,
      ].join('\n'),
      inline: false,
    });
  }

  if (store.qris_image) {
    embed.addFields({ name: '📱 QRIS', value: 'Scan QRIS image below to pay', inline: false });
  }

  return embed;
}

// Success embed
function successEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

// Error embed
function errorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.danger)
    .setTitle(`❌ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

// Order list embed
function ordersEmbed(orders, store) {
  if (!orders.length) {
    return new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle('📦 Orders')
      .setDescription('No orders found.')
      .setTimestamp();
  }

  const fields = orders.slice(0, 10).map((o, i) => ({
    name: `${i + 1}. ${o.order_code}`,
    value: [
      `**Product:** ${o.product_name}`,
      `**Price:** ${formatPrice(o.price, store.currency)}`,
      `**Buyer:** <@${o.buyer_id}>`,
      `**Status:** ${o.status.toUpperCase()}`,
    ].join('\n'),
    inline: false,
  }));

  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle('📦 Orders')
    .addFields(fields)
    .setFooter({ text: `${orders.length} order(s) total` })
    .setTimestamp();
}

module.exports = {
  COLORS,
  formatPrice,
  generateOrderCode,
  storeEmbed,
  productEmbed,
  invoiceEmbed,
  successEmbed,
  errorEmbed,
  ordersEmbed,
};
