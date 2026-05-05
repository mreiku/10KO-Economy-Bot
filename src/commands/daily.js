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
    .setName("supply")
    .setDescription("Claim 200 KOCash from your daily survival cache."),
  async execute(interaction) {
    try {
      const now = Date.now();
      const user = getUser(interaction.user.id);
      const nextDailyAt = user.last_daily + DAILY_COOLDOWN_MS;

      if (user.last_daily > 0 && nextDailyAt > now) {
        const nextDailyAtSeconds = Math.floor(nextDailyAt / 1000);
        const embed = createEconomyEmbed(interaction, {
          color: COLORS.warning,
          title: ":hourglass: Supply Cooldown",
          description:
            ":camping: Your next supply cache is still being prepared.",
          footer: "Use /gather while you wait.",
        })
          .addFields(
            {
              name: ":moneybag: Current KOCash",
              value: formatNumber(user.coins),
              inline: true,
            },
            {
              name: ":gem: Crystals",
              value: formatNumber(user.gems),
              inline: true,
            },
            {
              name: ":hourglass: Supply again",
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
        title: ":camping: Supply Claimed",
        description: ":white_check_mark: You opened today's survival supply cache.",
        footer: "Use /balance to check your supplies anytime.",
      })
        .addFields(
          {
            name: ":moneybag: Reward",
            value: formatCurrencyChange(reward, "coins"),
            inline: true,
          },
          {
            name: ":school_satchel: KOCash stash",
            value: formatNumber(updatedUser.coins),
            inline: true,
          },
          {
            name: ":hourglass: Next supply",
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
      console.error("Failed to run /supply:", error);
      await sendEphemeralError(
        interaction,
        "I could not open your supply cache right now. Please try again."
      );
    }
  },
};
