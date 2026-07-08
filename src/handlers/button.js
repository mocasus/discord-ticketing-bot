const { ChannelType, PermissionFlagsBits } = require('discord.js');
const { productQueries, orderQueries, ticketQueries, storeQueries } = require('../database');
const { invoiceEmbed, errorEmbed, successEmbed, generateOrderCode } = require('../utils/embed');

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

  // Generate order code
  const orderCode = generateOrderCode();
  const buyer = interaction.user;

  // Create private thread (ticket)
  const thread = await interaction.channel.threads.create({
    name: ` ticket - ${orderCode}`,
    type: ChannelType.PrivateThread,
    reason: `Order ${orderCode} by ${buyer.tag}`,
  });

  // Add buyer and seller (guild owner) to thread
  await thread.members.add(buyer.id).catch(() => {});

  // Try to add guild owner as seller
  const guildOwner = await interaction.guild.fetchOwner().catch(() => null);
  if (guildOwner) {
    await thread.members.add(guildOwner.id).catch(() => {});
  }

  // Add admin role members if set
  if (store.admin_role) {
    // Just add the role to thread permissions
    await thread.permissionOverwrites.edit(store.admin_role, {
      ViewChannel: true,
      SendMessages: true,
    }).catch(() => {});
  }

  // Create order in DB (thread_id will be set)
  const orderOpts = {
    guild_id: interaction.guild.id,
    order_code: orderCode,
    buyer_id: buyer.id,
    buyer_name: buyer.tag,
    product_id: product.id,
    product_name: product.name,
    price: product.price,
    thread_id: thread.id,
  };

  const result = orderQueries.create.run(orderOpts);
  const orderId = result.lastInsertRowid;

  // Create ticket record
  ticketQueries.create.run({
    guild_id: interaction.guild.id,
    thread_id: thread.id,
    order_id: orderId,
    buyer_id: buyer.id,
    seller_id: guildOwner?.id || '0',
  });

  // Send invoice in thread
  const invoice = invoiceEmbed(orderQueries.getById.get(orderId), store, product);

  const components = [];
  if (store.qris_image) {
    // Send QRIS image as attachment if it's a URL
    try {
      await thread.send({ content: store.qris_image });
    } catch {
      // If it's not a valid URL, skip
    }
  }

  await thread.send({ content: `🎫 <@${buyer.id}>, your order has been created!`, embeds: [invoice] });

  // Log to log channel if set
  if (store.log_channel) {
    const logChannel = interaction.guild.channels.cache.get(store.log_channel);
    if (logChannel) {
      await logChannel.send({ embeds: [
        new (require('discord.js').EmbedBuilder)()
          .setColor(0xFEE75C)
          .setTitle('🛒 New Order')
          .addFields(
            { name: 'Order', value: orderCode, inline: true },
            { name: 'Product', value: product.name, inline: true },
            { name: 'Buyer', value: `<@${buyer.id}>`, inline: true },
            { name: 'Thread', value: `<#${thread.id}>`, inline: false },
          )
          .setTimestamp(),
      ]}).catch(() => {});
    }
  }

  await interaction.reply({ embeds: [successEmbed('Ticket Created', `Your order **${orderCode}** has been created.\nClick here: <#${thread.id}>`)], ephemeral: true });
}

async function handleButtonInteraction(interaction) {
  if (interaction.customId.startsWith('buy_')) {
    await handleBuyButton(interaction);
  }
}

module.exports = { handleButtonInteraction };
