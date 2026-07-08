const { SlashCommandBuilder } = require('discord.js');
const { productQueries, storeQueries } = require('../database');
const { successEmbed, errorEmbed } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('removeproduct')
    .setDescription('Remove a product from your store (admin only)')
    .addIntegerOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true))
    .setDefaultMemberPermissions(0),

  async execute(interaction) {
    const productId = interaction.options.getInteger('product_id');
    const product = productQueries.getById.get(productId);

    if (!product || product.guild_id !== interaction.guild.id) {
      return interaction.reply({ embeds: [errorEmbed('Product Not Found', `No product with ID ${productId} in this server.`)], ephemeral: true });
    }

    productQueries.delete.run(productId);
    await interaction.reply({ embeds: [successEmbed('Product Removed', `**${product.name}** (ID: ${productId}) has been removed.`)], ephemeral: true });
  },
};
