const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { productQueries, storeQueries } = require('../database');
const { successEmbed, errorEmbed } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addproduct')
    .setDescription('Add a product to your store (admin only)')
    .addStringOption(o => o.setName('name').setDescription('Product name').setRequired(true))
    .addIntegerOption(o => o.setName('price').setDescription('Price in your currency').setRequired(true).setMinValue(0))
    .addStringOption(o => o.setName('description').setDescription('Product description').setRequired(false))
    .addIntegerOption(o => o.setName('stock').setDescription('Stock count (-1 for unlimited)').setRequired(false))
    .addStringOption(o => o.setName('category').setDescription('Product category (default: General)').setRequired(false))
    .addStringOption(o => o.setName('image_url').setDescription('Product image URL').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const store = storeQueries.get.get(guildId);

    if (!store) {
      return interaction.reply({ embeds: [errorEmbed('Store Not Found', 'Run `/setupstore` first.')], ephemeral: true });
    }

    const opts = {
      guild_id: guildId,
      name: interaction.options.getString('name'),
      description: interaction.options.getString('description') || '',
      price: interaction.options.getInteger('price'),
      stock: interaction.options.getInteger('stock') ?? -1,
      category: interaction.options.getString('category') || 'General',
      image_url: interaction.options.getString('image_url') || null,
    };

    const result = productQueries.add.run(opts);
    const embed = successEmbed('Product Added', `**${opts.name}** added.\nPrice: ${opts.price}\nProduct ID: ${result.lastInsertRowid}`);
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
