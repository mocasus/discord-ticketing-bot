const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { productQueries, storeQueries } = require('../database');
const { productEmbed, errorEmbed } = require('../utils/embed');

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

    // Group by category
    const categories = {};
    for (const p of products) {
      if (!categories[p.category]) categories[p.category] = [];
      categories[p.category].push(p);
    }

    const embeds = [];
    const rows = [];

    let btnIndex = 0;
    for (const [cat, items] of Object.entries(categories)) {
      for (const product of items) {
        embeds.push(productEmbed(product, store));

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`buy_${product.id}`)
            .setLabel(`Buy ${product.name.slice(0, 70)}`)
            .setStyle(ButtonStyle.Success)
            .setEmoji('🛒'),
        );
        rows.push(row);
        btnIndex++;

        // Discord limit: 5 rows per message
        if (rows.length === 5) break;
      }
      if (rows.length === 5) break;
    }

    // Send first product with its button
    await interaction.reply({ embeds: [embeds[0]], components: [rows[0]] });

    // Send rest as follow-ups (max 5 per interaction)
    for (let i = 1; i < Math.min(embeds.length, 5); i++) {
      await interaction.followUp({ embeds: [embeds[i]], components: rows[i] ? [rows[i]] : [] });
    }
  },
};
