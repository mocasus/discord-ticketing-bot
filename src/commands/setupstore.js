const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storeQueries } = require('../database');
const { storeEmbed } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setupstore')
    .setDescription('Configure your store settings (admin only)')
    .addStringOption(o => o.setName('name').setDescription('Store name').setRequired(true))
    .addStringOption(o => o.setName('bank_name').setDescription('Bank name').setRequired(false))
    .addStringOption(o => o.setName('bank_account').setDescription('Bank account number').setRequired(false))
    .addStringOption(o => o.setName('bank_holder').setDescription('Account holder name').setRequired(false))
    .addStringOption(o => o.setName('qris_image').setDescription('QRIS image URL').setRequired(false))
    .addStringOption(o => o.setName('currency').setDescription('Currency code (default: IDR)').setRequired(false))
    .addRoleOption(o => o.setName('admin_role').setDescription('Admin role for managing orders').setRequired(false))
    .addChannelOption(o => o.setName('log_channel').setDescription('Log channel for order events').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const opts = {
      guild_id: guildId,
      name: interaction.options.getString('name'),
      bank_name: interaction.options.getString('bank_name') || null,
      bank_account: interaction.options.getString('bank_account') || null,
      bank_holder: interaction.options.getString('bank_holder') || null,
      qris_image: interaction.options.getString('qris_image') || null,
      currency: interaction.options.getString('currency') || 'IDR',
      admin_role: interaction.options.getRole('admin_role')?.id || null,
      log_channel: interaction.options.getChannel('log_channel')?.id || null,
    };

    storeQueries.upsert.run(opts);
    const store = storeQueries.get.get(guildId);

    await interaction.reply({ embeds: [storeEmbed(store)], ephemeral: true });
  },
};
