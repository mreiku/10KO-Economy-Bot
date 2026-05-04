const { SlashCommandBuilder } = require("discord.js");
const { addCoins, getUser, setLastWork } = require("../database");
const {
  COLORS,
  createEconomyEmbed,
  formatBoostStatus,
  formatCurrencyChange,
  formatNumber,
  sendEphemeralError,
} = require("../ui");

const WORK_COOLDOWN_MS = 5 * 60 * 1000;
const MIN_WORK_REWARD = 50;
const MAX_WORK_REWARD = 100;

const WORK_MESSAGES = [
  ":shopping_bags: You helped organize the town market.",
  ":tools: You repaired a batch of old tools.",
  ":truck: You delivered supplies across the server.",
  ":moneybag: You finished a shift at the coin counter.",
  ":memo: You handled a stack of paperwork.",
];

function getRandomReward() {
  return (
    Math.floor(Math.random() * (MAX_WORK_REWARD - MIN_WORK_REWARD + 1)) +
    MIN_WORK_REWARD
  );
}

function getWorkReward(user, now) {
  const reward = getRandomReward();

  if (user.boost_until > now) {
    return Math.floor(reward * user.boost_multiplier);
  }

  return reward;
}

function getWorkMessage() {
  const index = Math.floor(Math.random() * WORK_MESSAGES.length);

  return WORK_MESSAGES[index];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("work")
    .setDescription("Work to earn coins."),
  async execute(interaction) {
    try {
      const now = Date.now();
      const user = getUser(interaction.user.id);
      const nextWorkAt = user.last_work + WORK_COOLDOWN_MS;

      if (user.last_work > 0 && nextWorkAt > now) {
        const nextWorkAtSeconds = Math.floor(nextWorkAt / 1000);
        const embed = createEconomyEmbed(interaction, {
          color: COLORS.warning,
          title: ":hourglass: Work Cooldown",
          description: ":briefcase: You need to rest before working again.",
          footer: "Use /daily or /shop while you wait.",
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
              name: ":hourglass: Cooldown remaining",
              value: `<t:${nextWorkAtSeconds}:R>`,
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

      const reward = getWorkReward(user, now);
      const workMessage = getWorkMessage();
      addCoins(interaction.user.id, reward);
      const updatedUser = setLastWork(interaction.user.id, now);
      const nextWorkAtSeconds = Math.floor((now + WORK_COOLDOWN_MS) / 1000);

      const embed = createEconomyEmbed(interaction, {
        color: COLORS.success,
        title: ":briefcase: Shift Complete",
        description: workMessage,
        footer: "Keep an eye on cooldowns with Discord's relative times.",
      })
        .addFields(
          {
            name: ":coin: Earned",
            value: formatCurrencyChange(reward, "coins"),
            inline: true,
          },
          {
            name: ":moneybag: New balance",
            value: formatNumber(updatedUser.coins),
            inline: true,
          },
          {
            name: ":hourglass: Work again",
            value: `<t:${nextWorkAtSeconds}:R>`,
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
      console.error("Failed to run /work:", error);
      await sendEphemeralError(
        interaction,
        "I could not complete your work shift right now. Please try again."
      );
    }
  },
};
