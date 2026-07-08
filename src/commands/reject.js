const { SlashCommandBuilder } = require('discord.js');
const { orderQueries, ticketQueries, storeQueries } = require('../database');
const { errorEmbed } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reject')
    .setDescription('Reject an order and close the ticket (admin only)')
    .addStringOption(o => o.setName('order_code').setDescription('Order code (e.g. ORD-XXXXXX)').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for rejection').setRequired(false)),

  async execute(interaction) {
    const orderCode = interaction.options.getString('order_code').toUpperCase();
    const reason = interaction.options.getString('reason') || 'No reason provided';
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
    orderQueries.updateStatus.run('rejected', order.id);

    // Update ticket status
    if (order.thread_id) {
      ticketQueries.updateStatus.run('closed', order.thread_id);
    }

    // Notify in thread
    const embed = errorEmbed('Order Rejected', `Order \`${orderCode}\` has been rejected.\n\nReason: ${reason}\nBuyer: <@${order.buyer_id}>\nProduct: ${order.product_name}`);

    if (order.thread_id) {
      const thread = interaction.guild.channels.cache.get(order.thread_id);
      if (thread) {
        await thread.send({ embeds: [embed] });
        await thread.setArchived(true, 'Order rejected').catch(() => {});
      }
    }

    await interaction.reply({ embeds: [errorEmbed('Rejected', `Order \`${orderCode}\` rejected. Ticket closed.`)], ephemeral: true });
  },
};
