const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const { productQueries, orderQueries, ticketQueries, storeQueries } = require('../database');
const {
  catalogEmbed, confirmEmbed, invoiceEmbed,
  successEmbed, errorEmbed, cancelledEmbed,
  generateOrderCode,
} = require('../utils/embed');
const { getCatalogSession, deleteCatalogSession } = require('./catalog');

// --- Catalog pagination ---

async function handleCatalogNav(interaction, direction) {
  const session = getCatalogSession(interaction.message.id);
  if (!session) {
    return interaction.update({ embeds: [errorEmbed('Expired', 'Catalog session expired. Run `/catalog` again.')], components: [] });
  }

  const { products, index, guildId } = session;
  let newIndex = index + direction;

  if (newIndex < 0) newIndex = 0;
  if (newIndex >= products.length) newIndex = products.length - 1;

  const product = products[newIndex];
  const store = storeQueries.get.get(guildId);
  const embed = catalogEmbed(product, store, newIndex, products.length);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('cprev').setEmoji('◀️').setStyle(ButtonStyle.Secondary).setDisabled(newIndex === 0),
    new ButtonBuilder().setCustomId(`buy_${product.id}`).setLabel('Buy').setEmoji('🛒').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('cnext').setEmoji('▶️').setStyle(ButtonStyle.Secondary).setDisabled(newIndex === products.length - 1),
  );

  session.index = newIndex;
  await interaction.update({ embeds: [embed], components: [row] });
}

// --- Buy flow: show confirmation ---

async function handleBuyButton(interaction) {
  const productId = parseInt(interaction.customId.replace('buy_', ''));
  const product = productQueries.getById.get(productId);

  if (!product || !product.is_active || product.guild_id !== interaction.guild.id) {
    return interaction.reply({ embeds: [errorEmbed('Unavailable', 'This product is no longer available.')], ephemeral: true });
  }

  if (product.stock === 0) {
    return interaction.reply({ embeds: [errorEmbed('Out of Stock', 'This product is currently out of stock.')], ephemeral: true });
  }

  const store = storeQueries.get.get(interaction.guild.id);
  if (!store) {
    return interaction.reply({ embeds: [errorEmbed('Store Not Found', 'Run `/setupstore` first.')], ephemeral: true });
  }

  const embed = confirmEmbed(product, store);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`conf_${productId}`)
      .setLabel('Confirm')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`canc_${productId}`)
      .setLabel('Cancel')
      .setEmoji('❌')
      .setStyle(ButtonStyle.Danger),
  );

  await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
}

// --- Confirm: create ticket ---

async function handleConfirmButton(interaction) {
  const productId = parseInt(interaction.customId.replace('conf_', ''));
  const product = productQueries.getById.get(productId);

  if (!product || !product.is_active) {
    return interaction.update({ embeds: [errorEmbed('Unavailable', 'This product is no longer available.')], components: [] });
  }

  if (product.stock === 0) {
    return interaction.update({ embeds: [errorEmbed('Out of Stock', 'This product is currently out of stock.')], components: [] });
  }

  const store = storeQueries.get.get(interaction.guild.id);
  const buyer = interaction.user;
  const orderCode = generateOrderCode();

  // Create private thread
  const thread = await interaction.channel.threads.create({
    name: `🎫 ${orderCode} — ${product.name.slice(0, 30)}`,
    type: ChannelType.PrivateThread,
    reason: `Order ${orderCode} by ${buyer.tag}`,
  });

  await thread.members.add(buyer.id).catch(() => {});

  const guildOwner = await interaction.guild.fetchOwner().catch(() => null);
  if (guildOwner) await thread.members.add(guildOwner.id).catch(() => {});

  if (store.admin_role) {
    await thread.permissionOverwrites.edit(store.admin_role, {
      ViewChannel: true,
      SendMessages: true,
    }).catch(() => {});
  }

  // Create order in DB
  const result = orderQueries.create.run({
    guild_id: interaction.guild.id,
    order_code: orderCode,
    buyer_id: buyer.id,
    buyer_name: buyer.tag,
    product_id: product.id,
    product_name: product.name,
    price: product.price,
    thread_id: thread.id,
  });

  const orderId = result.lastInsertRowid;

  ticketQueries.create.run({
    guild_id: interaction.guild.id,
    thread_id: thread.id,
    order_id: orderId,
    buyer_id: buyer.id,
    seller_id: guildOwner?.id || '0',
  });

  // Send invoice in thread
  const order = orderQueries.getById.get(orderId);
  const invoice = invoiceEmbed(order, store, product);

  await thread.send({ content: `🎫 <@${buyer.id}>, your order has been created!`, embeds: [invoice] });

  // Send QRIS image if set
  if (store.qris_image) {
    await thread.send({ content: `📱 **QRIS Payment:**\n${store.qris_image}` }).catch(() => {});
  }

  // Log to log channel
  if (store.log_channel) {
    const logChannel = interaction.guild.channels.cache.get(store.log_channel);
    if (logChannel) {
      const { EmbedBuilder } = require('discord.js');
      await logChannel.send({ embeds: [
        new EmbedBuilder()
          .setColor(0xFEE75C)
          .setTitle('🛒 New Order')
          .addFields(
            { name: 'Order', value: `\`${orderCode}\``, inline: true },
            { name: 'Product', value: product.name, inline: true },
            { name: 'Buyer', value: `<@${buyer.id}>`, inline: true },
            { name: 'Thread', value: `<#${thread.id}>`, inline: false },
          )
          .setTimestamp(),
      ]}).catch(() => {});
    }
  }

  // Update the confirmation message
  await interaction.update({
    embeds: [successEmbed('Ticket Created', `Your order **${orderCode}** has been created.\nClick here: <#${thread.id}>`)],
    components: [],
  });
}

// --- Cancel: dismiss ---

async function handleCancelButton(interaction) {
  await interaction.update({ embeds: [cancelledEmbed()], components: [] });
}

// --- Router ---

async function handleButtonInteraction(interaction) {
  const id = interaction.customId;

  if (id === 'cprev') return handleCatalogNav(interaction, -1);
  if (id === 'cnext') return handleCatalogNav(interaction, 1);
  if (id.startsWith('buy_')) return handleBuyButton(interaction);
  if (id.startsWith('conf_')) return handleConfirmButton(interaction);
  if (id.startsWith('canc_')) return handleCancelButton(interaction);
}

module.exports = { handleButtonInteraction };
