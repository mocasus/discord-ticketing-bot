require('dotenv').config();
const { REST, Routes } = require('discord.js');

const commands = [
  require('./commands/setupstore'),
  require('./commands/addproduct'),
  require('./commands/removeproduct'),
  require('./commands/catalog'),
  require('./commands/orders'),
  require('./commands/confirm'),
  require('./commands/reject'),
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(`🔄 Registering ${commands.length} slash commands...`);

    const data = await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands.map((c) => c.data.toJSON()) },
    );

    console.log(`✅ Registered ${data.length} commands globally.`);
  } catch (err) {
    console.error('❌ Failed to register commands:', err);
  }
})();
