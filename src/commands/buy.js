const { SlashCommandBuilder } = require("discord.js");
const { getShopItem, shopItems } = require("../shopItems");
const { purchaseShopItem } = require("../shopPurchase");
const {
  COLORS,
  createEconomyEmbed,
  formatCurrency,
  formatWallet,
  sendEphemeralError,
} = require("../ui");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("buy")
    .setDescription("Buy an item from the shop.")
    .addStringOption((option) =>
      option
        .setName("item")
        .setDescription("The item to buy.")
        .setRequired(true)
        .addChoices(
          ...shopItems.map((item) => ({
            name: item.name,
            value: item.id,
          }))
        )
    ),
  async execute(interaction) {
    try {
      const itemId = interaction.options.getString("item", true);
      const item = getShopItem(itemId);

      if (!item) {
        await sendEphemeralError(
          interaction,
          "That item is not available in the shop."
        );
        return;
      }

      const userId = interaction.user.id;
      const purchase = purchaseShopItem(userId, item);

      if (!purchase.ok) {
        await sendEphemeralError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to buy ${item.name}.`
        );
        return;
      }

      const embed = createEconomyEmbed(interaction, {
        color: COLORS.success,
        title: ":white_check_mark: Purchase Complete",
        description: ":shopping_cart: Your item was processed successfully.",
        footer: "Use /inventory to view owned items.",
      })
        .addFields(
          {
            name: ":shopping_bags: Item",
            value: `${item.emoji} ${item.name}`,
            inline: false,
          },
          {
            name: ":moneybag: Cost",
            value: formatCurrency(item.cost, item.currency),
            inline: true,
          },
          {
            name: ":sparkles: Effect",
            value: purchase.effect,
            inline: false,
          },
          {
            name: ":receipt: Wallet",
            value: formatWallet(purchase.user),
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /buy:", error);
      await sendEphemeralError(
        interaction,
        "I could not complete that purchase right now. Please try again."
      );
    }
  },
};
