const { SlashCommandBuilder } = require('discord.js');
const { orderQueries, storeQueries } = require('../database');
const { ordersEmbed, errorEmbed } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('orders')
    .setDescription('View orders (admin only)')
    .addStringOption(o =>
      o.setName('status')
        .setDescription('Filter by status')
        .setRequired(false)
        .addChoices(
          { name: 'Pending', value: 'pending' },
          { name: 'Confirmed', value: 'confirmed' },
          { name: 'Rejected', value: 'rejected' },
          { name: 'All', value: 'all' },
        ),
    )
    .setDefaultMemberPermissions(0), // Admin only (will refine with role check)

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const store = storeQueries.get.get(guildId);

    if (!store) {
      return interaction.reply({ embeds: [errorEmbed('Store Not Found', 'Run `/setupstore` first.')], ephemeral: true });
    }

    const status = interaction.options.getString('status') || 'pending';

    let orders;
    if (status === 'all') {
      orders = orderQueries.getByGuild.all(guildId, 20, 0);
    } else {
      orders = orderQueries.getPending.all(guildId, status);
    }

    await interaction.reply({ embeds: [ordersEmbed(orders, store)], ephemeral: true });
  },
};
