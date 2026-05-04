const { SlashCommandBuilder } = require("discord.js");
const { addCoins, getUser, setLastDaily } = require("../database");
const {
  COLORS,
  createEconomyEmbed,
  formatBoostStatus,
  formatCurrencyChange,
  formatNumber,
  sendEphemeralError,
} = require("../ui");

const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const BASE_DAILY_REWARD = 200;

function getDailyReward(user, now) {
  if (user.boost_until > now) {
    return Math.floor(BASE_DAILY_REWARD * user.boost_multiplier);
  }

  return BASE_DAILY_REWARD;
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
        const embed = createEconomyEmbed(interaction, {
          color: COLORS.warning,
          title: ":hourglass: Daily Cooldown",
          description:
            ":calendar: Your daily reward is still cooling down.",
          footer: "Use /work while you wait.",
        })
          .addFields(
            {
              name: ":coin: Current coins",
              value: formatNumber(user.coins),
              inline: true,
            },
            {
              name: ":gem: Gems",
              value: formatNumber(user.gems),
              inline: true,
            },
            {
              name: ":hourglass: Claim again",
              value: `<t:${nextDailyAtSeconds}:R>`,
              inline: false,
            },
            {
              name: ":zap: Boost",
              value: formatBoostStatus(user, now),
              inline: false,
            }
          );

        await interaction.reply({ embeds: [embed] });
        return;
      }

      const reward = getDailyReward(user, now);
      addCoins(interaction.user.id, reward);
      const updatedUser = setLastDaily(interaction.user.id, now);
      const nextDailyAtSeconds = Math.floor((now + DAILY_COOLDOWN_MS) / 1000);

      const embed = createEconomyEmbed(interaction, {
        color: COLORS.success,
        title: ":calendar: Daily Claimed",
        description: ":white_check_mark: You collected today's daily reward.",
        footer: "Use /balance to check your wallet anytime.",
      })
        .addFields(
          {
            name: ":coin: Reward",
            value: formatCurrencyChange(reward, "coins"),
            inline: true,
          },
          {
            name: ":moneybag: New balance",
            value: formatNumber(updatedUser.coins),
            inline: true,
          },
          {
            name: ":hourglass: Next daily",
            value: `<t:${nextDailyAtSeconds}:R>`,
            inline: false,
          },
          {
            name: ":zap: Boost",
            value: formatBoostStatus(updatedUser, now),
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /daily:", error);
      await sendEphemeralError(
        interaction,
        "I could not claim your daily reward right now. Please try again."
      );
    }
  },
};
