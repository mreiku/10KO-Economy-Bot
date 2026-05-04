const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const { getInventory } = require("../database");
const { getShopItem } = require("../shopItems");

async function sendError(interaction) {
  const response = {
    content: "I could not check your inventory right now. Please try again.",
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
    .setName("inventory")
    .setDescription("View your inventory."),
  async execute(interaction) {
    try {
      const inventory = getInventory(interaction.user.id);
      const embed = new EmbedBuilder()
        .setColor(0x2563eb)
        .setTitle("Inventory");

      if (inventory.length === 0) {
        embed.setDescription("Your inventory is empty.");
      } else {
        embed.addFields(
          inventory.map((entry) => {
            const item = getShopItem(entry.item_id);

            return {
              name: item ? item.name : entry.item_id,
              value: `Quantity: ${entry.quantity.toLocaleString()}`,
              inline: true,
            };
          })
        );
      }

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /inventory:", error);
      await sendError(interaction);
    }
  },
};
