const { Client, GatewayIntentBits, Events } = require('discord.js');
require('dotenv').config();

const { handleButtonInteraction } = require('./handlers/button');
const { handleThreadUpdate } = require('./handlers/ticket');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

const commands = new Map();

// Load commands dynamically
const commandFiles = [
  'commands/setupstore.js',
  'commands/addproduct.js',
  'commands/removeproduct.js',
  'commands/catalog.js',
  'commands/orders.js',
  'commands/confirm.js',
  'commands/reject.js',
];

for (const file of commandFiles) {
  const command = require(`./${file}`);
  if (command.data && command.execute) {
    commands.set(command.data.name, command);
  }
}

client.once(Events.ClientReady, (c) => {
  console.log(`✅ ${c.user.tag} is online.`);
  console.log(`📋 ${commands.size} commands loaded.`);
  c.user.setActivity('orders | /catalog', { type: 3 }); // Watching
});

client.on(Events.InteractionCreate, async (interaction) => {
  // Slash commands
  if (interaction.isChatInputCommand()) {
    const command = commands.get(interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction);
    } catch (err) {
      console.error('Command error:', err);
      const msg = { content: '❌ Something went wrong.', ephemeral: true };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(msg).catch(() => {});
      } else {
        await interaction.reply(msg).catch(() => {});
      }
    }
    return;
  }

  // Button interactions
  if (interaction.isButton()) {
    try {
      await handleButtonInteraction(interaction);
    } catch (err) {
      console.error('Button error:', err);
      const msg = { content: '❌ Something went wrong.', ephemeral: true };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(msg).catch(() => {});
      } else {
        await interaction.reply(msg).catch(() => {});
      }
    }
    return;
  }
});

// Thread update (auto-close tickets)
client.on(Events.ThreadUpdate, async (oldThread, newThread) => {
  try {
    await handleThreadUpdate(oldThread, newThread);
  } catch (err) {
    console.error('Thread update error:', err);
  }
});

// Login
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ DISCORD_TOKEN not set. Copy .env.example to .env and fill in your token.');
  process.exit(1);
}

client.login(token);
