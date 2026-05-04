const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const { shopItems } = require("../shopItems");

function formatCurrency(amount, currency) {
  return `${amount.toLocaleString()} ${currency}`;
}

async function sendError(interaction) {
  const response = {
    content: "I could not open the shop right now. Please try again.",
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
    .setName("shop")
    .setDescription("View items available in the shop."),
  async execute(interaction) {
    try {
      const embed = new EmbedBuilder()
        .setColor(0x2563eb)
        .setTitle("Shop")
        .setDescription("Use /buy to purchase an item.")
        .addFields(
          shopItems.map((item) => ({
            name: item.name,
            value: [
              `Cost: ${formatCurrency(item.cost, item.currency)}`,
              `Type: ${item.type}`,
              `Item ID: ${item.id}`,
            ].join("\n"),
            inline: false,
          }))
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /shop:", error);
      await sendError(interaction);
    }
  },
};
