const {
  ActionRowBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
} = require("discord.js");
const { getUser } = require("../database");
const { getShopItem, shopItems } = require("../shopItems");
const { purchaseShopItem } = require("../shopPurchase");
const {
  COLORS,
  createEconomyEmbed,
  formatCurrency,
  formatWallet,
  sendEphemeralError,
} = require("../ui");

const SHOP_MENU_PREFIX = "shop";

function createShopMenu(userId, selectedItemId) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${SHOP_MENU_PREFIX}:${userId}`)
    .setPlaceholder("Choose an item to buy")
    .addOptions(
      shopItems.slice(0, 25).map((item) => ({
        label: item.name,
        value: item.id,
        description: `${item.cost.toLocaleString()} ${item.currency} - ${item.type}`,
        default: item.id === selectedItemId,
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

function createShopEmbed(interaction, user) {
  const embed = createEconomyEmbed(interaction, {
    color: COLORS.info,
    title: ":shopping_bags: Shop",
    footer: "Dropdown selections purchase immediately.",
  });

  embed.addFields({
    name: ":purse: Your wallet",
    value: formatWallet(user),
    inline: false,
  });

  return embed;
}

function createPurchaseEmbed(interaction, purchase) {
  return createEconomyEmbed(interaction, {
    color: COLORS.success,
    title: ":white_check_mark: Purchase Complete",
    description: ":shopping_cart: Your dropdown purchase was successful.",
    footer: "Choose another item from the dropdown to keep shopping.",
  })
    .addFields(
      {
        name: ":shopping_bags: Item",
        value: `${purchase.item.emoji} ${purchase.item.name}`,
        inline: false,
      },
      {
        name: ":moneybag: Cost",
        value: formatCurrency(purchase.item.cost, purchase.item.currency),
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
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("shop")
    .setDescription("View items available in the shop."),
  async execute(interaction) {
    try {
      const user = getUser(interaction.user.id);
      const embed = createShopEmbed(interaction, user);
      const row = createShopMenu(interaction.user.id);

      await interaction.reply({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error("Failed to run /shop:", error);
      await sendEphemeralError(
        interaction,
        "I could not open the shop right now. Please try again."
      );
    }
  },
  async handleSelectMenu(interaction) {
    try {
      const [, ownerId] = interaction.customId.split(":");

      if (ownerId !== interaction.user.id) {
        await sendEphemeralError(
          interaction,
          "This shop menu belongs to another user. Use /shop to open your own."
        );
        return;
      }

      const selectedItemId = interaction.values[0];
      const item = getShopItem(selectedItemId);

      if (!item) {
        await sendEphemeralError(
          interaction,
          "That item is no longer available in the shop."
        );
        return;
      }

      const purchase = purchaseShopItem(interaction.user.id, item);

      if (!purchase.ok) {
        await sendEphemeralError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to buy ${item.name}.`
        );
        return;
      }

      const embed = createPurchaseEmbed(interaction, purchase);
      const row = createShopMenu(interaction.user.id);

      await interaction.update({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error("Failed to handle shop dropdown:", error);
      await sendEphemeralError(
        interaction,
        "I could not update the shop selection right now. Please try again."
      );
    }
  },
};
