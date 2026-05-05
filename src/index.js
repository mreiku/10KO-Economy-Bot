require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const {
  Client,
  Collection,
  Events,
  GatewayIntentBits,
  MessageFlags,
} = require("discord.js");

const { BOT_TOKEN } = process.env;

if (!BOT_TOKEN) {
  console.error("Missing BOT_TOKEN in your .env file.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);

  if ("data" in command && "execute" in command) {
    client.commands.set(command.data.name, command);
  } else {
    console.warn(`Command at ${filePath} is missing data or execute.`);
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot is online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (
    interaction.isStringSelectMenu() ||
    interaction.isButton() ||
    interaction.isModalSubmit()
  ) {
    const [commandName] = interaction.customId.split(":");
    const command = interaction.client.commands.get(commandName);
    let handlerName = "handleSelectMenu";

    if (interaction.isButton()) {
      handlerName = "handleButton";
    } else if (interaction.isModalSubmit()) {
      handlerName = "handleModalSubmit";
    }

    if (!command?.[handlerName]) {
      console.warn(`No component handler matching ${commandName} was found.`);
      return;
    }

    try {
      await command[handlerName](interaction);
    } catch (error) {
      console.error(error);

      const reply = {
        content: "There was an error while handling this component.",
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    }

    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = interaction.client.commands.get(interaction.commandName);

  if (!command) {
    console.warn(`No command matching ${interaction.commandName} was found.`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);

    const reply = {
      content: "There was an error while running this command.",
      flags: MessageFlags.Ephemeral,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply);
    } else {
      await interaction.reply(reply);
    }
  }
});

client.login(BOT_TOKEN);
