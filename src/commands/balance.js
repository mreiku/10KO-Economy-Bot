const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const { getUser } = require("../database");

function getBoostStatus(user) {
  const now = Date.now();

  if (user.boost_until <= now) {
    return "Inactive";
  }

  const expiresAt = Math.floor(user.boost_until / 1000);

  return `Active (${user.boost_multiplier}x until <t:${expiresAt}:R>)`;
}

async function sendError(interaction) {
  const response = {
    content: "I could not check your balance right now. Please try again.",
    flags: MessageFlags.Ephemeral,
  };

  if (interaction.replied || interaction.deferred) {
    await interaction.followUp(response);
    return;
  }

  await interaction.reply(response);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("balance")
    .setDescription("Check your coins and gems."),
  async execute(interaction) {
    try {
      const user = getUser(interaction.user.id);
      const embed = new EmbedBuilder()
        .setColor(0x2f8f83)
        .setTitle("Balance")
        .addFields(
          {
            name: "Username",
            value: interaction.user.username,
            inline: true,
          },
          {
            name: "Coins",
            value: user.coins.toLocaleString(),
            inline: true,
          },
          {
            name: "Gems",
            value: user.gems.toLocaleString(),
            inline: true,
          },
          {
            name: "Boost",
            value: getBoostStatus(user),
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /balance:", error);
      await sendError(interaction);
    }
  },
};
