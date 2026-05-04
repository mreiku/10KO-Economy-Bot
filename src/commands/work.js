const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const { addCoins, getUser, setLastWork } = require("../database");

const WORK_COOLDOWN_MS = 60 * 60 * 1000;
const MIN_WORK_REWARD = 50;
const MAX_WORK_REWARD = 150;

const WORK_MESSAGES = [
  "You helped organize the town market.",
  "You repaired a batch of old tools.",
  "You delivered supplies across the server.",
  "You finished a shift at the coin counter.",
  "You handled a stack of paperwork.",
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

async function sendError(interaction) {
  const response = {
    content: "I could not complete your work shift right now. Please try again.",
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
    .setName("work")
    .setDescription("Work to earn coins."),
  async execute(interaction) {
    try {
      const now = Date.now();
      const user = getUser(interaction.user.id);
      const nextWorkAt = user.last_work + WORK_COOLDOWN_MS;

      if (user.last_work > 0 && nextWorkAt > now) {
        const nextWorkAtSeconds = Math.floor(nextWorkAt / 1000);
        const embed = new EmbedBuilder()
          .setColor(0xd97706)
          .setTitle("Work")
          .addFields(
            {
              name: "Work message",
              value: "You need to rest before working again.",
              inline: false,
            },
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
              name: "Cooldown remaining",
              value: `<t:${nextWorkAtSeconds}:R>`,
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

      const embed = new EmbedBuilder()
        .setColor(0x2f8f83)
        .setTitle("Work")
        .addFields(
          {
            name: "Work message",
            value: workMessage,
            inline: false,
          },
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
      console.error("Failed to run /work:", error);
      await sendError(interaction);
    }
  },
};
