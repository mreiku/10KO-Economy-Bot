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
  ":herb: You gathered berries and dry wood.",
  ":compass: You found useful supplies near an abandoned trail.",
  ":toolbox: You collected sticks, scrap cloth, and useful scraps.",
  ":evergreen_tree: You searched the forest and found hidden resources.",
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
    .setName("gather")
    .setDescription("Gather forest supplies to earn 50-100 KOCash."),
  async execute(interaction) {
    try {
      const now = Date.now();
      const user = getUser(interaction.user.id);
      const nextWorkAt = user.last_work + WORK_COOLDOWN_MS;

      if (user.last_work > 0 && nextWorkAt > now) {
        const nextWorkAtSeconds = Math.floor(nextWorkAt / 1000);
        const embed = createEconomyEmbed(interaction, {
          color: COLORS.warning,
          title: ":hourglass: Gather Cooldown",
          description: ":camping: You need to rest before gathering again.",
          footer: "Use /supply or /trader while you wait.",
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
        title: ":evergreen_tree: Gathering Complete",
        description: workMessage,
        footer: "The forest will be ready again soon.",
      })
        .addFields(
          {
            name: ":moneybag: Gathered",
            value: formatCurrencyChange(reward, "coins"),
            inline: true,
          },
          {
            name: ":school_satchel: KOCash stash",
            value: formatNumber(updatedUser.coins),
            inline: true,
          },
          {
            name: ":hourglass: Gather again",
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
      console.error("Failed to run /gather:", error);
      await sendEphemeralError(
        interaction,
        "I could not finish that gathering trip right now. Please try again."
      );
    }
  },
};
