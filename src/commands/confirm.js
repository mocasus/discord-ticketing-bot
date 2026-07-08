const { SlashCommandBuilder } = require('discord.js');
const { orderQueries, ticketQueries, productQueries, storeQueries } = require('../database');
const { successEmbed, errorEmbed, formatPrice } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('confirm')
    .setDescription('Confirm an order and close the ticket (admin only)')
    .addStringOption(o => o.setName('order_code').setDescription('Order code (e.g. ORD-XXXXXX)').setRequired(true)),

  async execute(interaction) {
    const orderCode = interaction.options.getString('order_code').toUpperCase();
    const order = orderQueries.getByCode.get(orderCode);

    if (!order) {
      return interaction.reply({ embeds: [errorEmbed('Order Not Found', `No order with code \`${orderCode}\`.`)], ephemeral: true });
    }

    if (order.status !== 'pending') {
      return interaction.reply({ embeds: [errorEmbed('Already Processed', `Order \`${orderCode}\` is already ${order.status}.`)], ephemeral: true });
    }

    if (order.guild_id !== interaction.guild.id) {
      return interaction.reply({ embeds: [errorEmbed('Wrong Server', 'This order does not belong to this server.')], ephemeral: true });
    }

    // Update order status
    orderQueries.updateStatus.run('confirmed', order.id);

    // Update ticket status
    if (order.thread_id) {
      ticketQueries.updateStatus.run('closed', order.thread_id);
    }

    // Decrement stock (if not unlimited)
    const product = productQueries.getById.get(order.product_id);
    if (product && product.stock > 0) {
      productQueries.decrementStock.run(product.id);
    }

    // Notify in thread
    const store = storeQueries.get.get(interaction.guild.id);
    const embed = successEmbed('Order Confirmed', `Order \`${orderCode}\` has been confirmed.\n\nBuyer: <@${order.buyer_id}>\nProduct: ${order.product_name}\nPrice: ${formatPrice(order.price, store?.currency)}`)
      .setColor(0x57F287);

    if (order.thread_id) {
      const thread = interaction.guild.channels.cache.get(order.thread_id);
      if (thread) {
        await thread.send({ embeds: [embed] });
        await thread.setArchived(true, 'Order confirmed').catch(() => {});
      }
    }

    await interaction.reply({ embeds: [successEmbed('Confirmed', `Order \`${orderCode}\` confirmed. Ticket closed.`)], ephemeral: true });
  },
};
