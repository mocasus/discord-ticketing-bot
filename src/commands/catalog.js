const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { productQueries, storeQueries } = require('../database');
const { catalogEmbed, errorEmbed } = require('../utils/embed');
const { setCatalogSession } = require('../handlers/catalog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('catalog')
    .setDescription('Display your store catalog'),

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const store = storeQueries.get.get(guildId);

    if (!store) {
      return interaction.reply({ embeds: [errorEmbed('Store Not Found', 'Run `/setupstore` first.')], ephemeral: true });
    }

    const products = productQueries.getByGuild.all(guildId);
    if (!products.length) {
      return interaction.reply({ embeds: [errorEmbed('Empty Catalog', 'No products yet. Use `/addproduct` to add one.')], ephemeral: true });
    }

    const index = 0;
    const product = products[index];
    const embed = catalogEmbed(product, store, index, products.length);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('cprev')
        .setEmoji('◀️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true), // disabled on first page
      new ButtonBuilder()
        .setCustomId(`buy_${product.id}`)
        .setLabel('Buy')
        .setEmoji('🛒')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId('cnext')
        .setEmoji('▶️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(products.length <= 1),
    );

    await interaction.reply({ embeds: [embed], components: [row] });

    // Store pagination session
    const msg = await interaction.fetchReply();
    setCatalogSession(msg.id, { products, index, guildId });
  },
};
