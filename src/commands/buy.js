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
    .setDescription("Trade for an item from the survival trader.")
    .addStringOption((option) =>
      option
        .setName("item")
        .setDescription("The survival item to trade for.")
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
          "That item is not available from the trader."
        );
        return;
      }

      const userId = interaction.user.id;
      const purchase = purchaseShopItem(userId, item);

      if (!purchase.ok) {
        await sendEphemeralError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to trade for ${item.name}.`
        );
        return;
      }

      const embed = createEconomyEmbed(interaction, {
        color: COLORS.success,
        title: ":white_check_mark: Trade Complete",
        description: ":handshake: The trader packed your supplies.",
        footer: "Use /backpack to view owned supplies.",
      })
        .addFields(
          {
            name: ":package: Supply",
            value: `${item.emoji} ${item.name}`,
            inline: false,
          },
          {
            name: ":moneybag: Cost",
            value: formatCurrency(item.cost, item.currency),
            inline: true,
          },
          {
            name: ":sparkles: Survival effect",
            value: purchase.effect,
            inline: false,
          },
          {
            name: ":receipt: Supplies",
            value: formatWallet(purchase.user),
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /buy:", error);
      await sendEphemeralError(
        interaction,
        "I could not complete that trade right now. Please try again."
      );
    }
  },
};
