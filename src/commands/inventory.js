const { SlashCommandBuilder } = require("discord.js");
const { getInventory } = require("../database");
const { getShopItem } = require("../shopItems");
const {
  COLORS,
  createEconomyEmbed,
  formatNumber,
  sendEphemeralError,
} = require("../ui");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("View your inventory."),
  async execute(interaction) {
    try {
      const inventory = getInventory(interaction.user.id);
      const embed = createEconomyEmbed(interaction, {
        color: COLORS.info,
        title: ":school_satchel: Inventory",
        footer: "Use /shop to browse items.",
      });

      if (inventory.length === 0) {
        embed.setDescription(
          ":open_file_folder: Your inventory is empty right now."
        );
      } else {
        embed.addFields(
          inventory.slice(0, 25).map((entry) => {
            const item = getShopItem(entry.item_id);

            return {
              name: item ? `${item.emoji} ${item.name}` : entry.item_id,
              value: `Quantity: ${formatNumber(entry.quantity)}`,
              inline: true,
            };
          })
        );

        if (inventory.length > 25) {
          embed.setFooter({
            text: `Showing 25 of ${inventory.length} item stacks.`,
          });
        }
      }

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /inventory:", error);
      await sendEphemeralError(
        interaction,
        "I could not check your inventory right now. Please try again."
      );
    }
  },
};
