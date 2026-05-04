const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const { addCoins, getUser, setLastDaily } = require("../database");

const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const BASE_DAILY_REWARD = 250;

function getDailyReward(user, now) {
  if (user.boost_until > now) {
    return Math.floor(BASE_DAILY_REWARD * user.boost_multiplier);
  }

  return BASE_DAILY_REWARD;
}

async function sendError(interaction) {
  const response = {
    content: "I could not claim your daily reward right now. Please try again.",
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
    .setName("daily")
    .setDescription("Claim your daily coins."),
  async execute(interaction) {
    try {
      const now = Date.now();
      const user = getUser(interaction.user.id);
      const nextDailyAt = user.last_daily + DAILY_COOLDOWN_MS;

      if (user.last_daily > 0 && nextDailyAt > now) {
        const nextDailyAtSeconds = Math.floor(nextDailyAt / 1000);
        const embed = new EmbedBuilder()
          .setColor(0xd97706)
          .setTitle("Daily Reward")
          .setDescription("Your daily reward is still on cooldown.")
          .addFields(
            {
              name: "Coins earned",
              value: "0",
              inline: true,
            },
            {
              name: "New balance",
              value: user.coins.toLocaleString(),
              inline: true,
            },
            {
              name: "Time remaining",
              value: `<t:${nextDailyAtSeconds}:R>`,
              inline: false,
            }
          );

        await interaction.reply({ embeds: [embed] });
        return;
      }

      const reward = getDailyReward(user, now);
      addCoins(interaction.user.id, reward);
      const updatedUser = setLastDaily(interaction.user.id, now);

      const embed = new EmbedBuilder()
        .setColor(0x2f8f83)
        .setTitle("Daily Reward")
        .addFields(
          {
            name: "Coins earned",
            value: reward.toLocaleString(),
            inline: true,
          },
          {
            name: "New balance",
            value: updatedUser.coins.toLocaleString(),
            inline: true,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /daily:", error);
      await sendError(interaction);
    }
  },
};
