const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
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

const SHOP_MENU_PREFIX = "trader";
const ITEMS_PER_PAGE = 6;
const QUANTITY_INPUT_ID = "quantity";
const MAX_QUANTITY_LENGTH = 6;

const SHOP_CATEGORIES = [
  {
    currency: "coins",
    label: "KOCash Shop",
    description: "Trade KOCash for survival supplies.",
  },
  {
    currency: "gems",
    label: "Crystal Shop",
    description: "Trade Crystals for rare survival gear.",
  },
];

function getShopCategory(currency) {
  return (
    SHOP_CATEGORIES.find((category) => category.currency === currency) ||
    SHOP_CATEGORIES[0]
  );
}

function getCategoryItems(currency) {
  return shopItems.filter((item) => item.currency === currency);
}

function getTotalPages(items) {
  return Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE));
}

function normalizePage(page, totalPages) {
  const number = Number.parseInt(page, 10);

  if (!Number.isInteger(number) || number < 0) {
    return 0;
  }

  return Math.min(number, totalPages - 1);
}

function parseQuantityInput(value) {
  const trimmedValue = String(value).trim();

  if (!/^\d+$/.test(trimmedValue)) {
    return null;
  }

  const quantity = Number(trimmedValue);

  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    return null;
  }

  return quantity;
}

function createQuantityModal(userId, currency, page, item) {
  const modal = new ModalBuilder()
    .setCustomId(
      `${SHOP_MENU_PREFIX}:quantity:${userId}:${currency}:${page}:${item.id}`
    )
    .setTitle(`Trade ${item.name}`.slice(0, 45));
  const quantityInput = new TextInputBuilder()
    .setCustomId(QUANTITY_INPUT_ID)
    .setLabel("Quantity")
    .setPlaceholder("Enter how many you want")
    .setMinLength(1)
    .setMaxLength(MAX_QUANTITY_LENGTH)
    .setRequired(true)
    .setStyle(TextInputStyle.Short);

  return modal.addComponents(
    new ActionRowBuilder().addComponents(quantityInput)
  );
}

function createCategoryMenu(userId, selectedCurrency) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${SHOP_MENU_PREFIX}:category:${userId}`)
    .setPlaceholder("Choose a trader category")
    .addOptions(
      SHOP_CATEGORIES.map((category) => ({
        label: category.label,
        value: category.currency,
        description: category.description,
        default: category.currency === selectedCurrency,
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

function createItemButtonRows(userId, items, currency, page) {
  const pageItems = items.slice(
    page * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );
  const buttons = pageItems.map((item) =>
    new ButtonBuilder()
      .setCustomId(
        `${SHOP_MENU_PREFIX}:buy:${userId}:${currency}:${page}:${item.id}`
      )
      .setLabel(item.name)
      .setStyle(ButtonStyle.Primary)
  );
  const rows = [];

  for (let index = 0; index < buttons.length; index += 5) {
    rows.push(
      new ActionRowBuilder().addComponents(buttons.slice(index, index + 5))
    );
  }

  if (rows.length === 0) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${SHOP_MENU_PREFIX}:empty:${userId}:${currency}:${page}`)
          .setLabel("No supplies available")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true)
      )
    );
  }

  return rows;
}

function createPaginationRow(userId, currency, page, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${SHOP_MENU_PREFIX}:page:${userId}:${currency}:${page - 1}`)
      .setLabel("Previous")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId(`${SHOP_MENU_PREFIX}:page-status:${userId}:${currency}:${page}`)
      .setLabel(`Page ${page + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId(`${SHOP_MENU_PREFIX}:page:${userId}:${currency}:${page + 1}`)
      .setLabel("Next")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages - 1)
  );
}

function createShopComponents(userId, currency, page, items, totalPages) {
  return [
    createCategoryMenu(userId, currency),
    ...createItemButtonRows(userId, items, currency, page),
    createPaginationRow(userId, currency, page, totalPages),
  ];
}

function formatLastTrade(purchase) {
  const quantity = purchase.quantity || 1;
  const totalCost = purchase.totalCost || purchase.item.cost;
  const lines = [`${purchase.item.emoji} ${purchase.item.name}`];

  if (quantity > 1) {
    lines.push(`Quantity: ${quantity.toLocaleString()}`);
  }

  lines.push(
    `Total cost: ${formatCurrency(totalCost, purchase.item.currency)}`,
    purchase.effect
  );

  return lines.join("\n");
}

function createShopEmbed(
  interaction,
  user,
  currency,
  page,
  items,
  totalPages,
  lastTrade
) {
  const category = getShopCategory(currency);
  const footer =
    currency === "coins"
      ? `Page ${page + 1}/${totalPages} - KOCash buttons ask for quantity.`
      : `Page ${page + 1}/${totalPages} - Item buttons trade immediately.`;
  const embed = createEconomyEmbed(interaction, {
    color: COLORS.info,
    title: `:camping: Trader Shop - ${category.label}`,
    description: ":handshake: Choose a category, then press an item button to trade.",
    footer,
  });

  embed.addFields({
    name: ":school_satchel: Your supplies",
    value: formatWallet(user),
    inline: false,
  });

  if (lastTrade) {
    embed.addFields({
      name: ":white_check_mark: Last trade",
      value: formatLastTrade(lastTrade),
      inline: false,
    });
  }

  if (items.length === 0) {
    embed.addFields({
      name: ":package: Supplies",
      value: "This trader category is empty right now.",
      inline: false,
    });
  } else {
    const pageItems = items.slice(
      page * ITEMS_PER_PAGE,
      page * ITEMS_PER_PAGE + ITEMS_PER_PAGE
    );

    embed.addFields(
      pageItems.map((item) => ({
        name: `${item.emoji} ${item.name}`,
        value: [
          `Cost: ${formatCurrency(item.cost, item.currency)}`,
          item.description,
        ].join("\n"),
        inline: false,
      }))
    );
  }

  return embed;
}

function createShopView(
  interaction,
  user,
  currency = "coins",
  page = 0,
  lastTrade
) {
  const category = getShopCategory(currency);
  const items = getCategoryItems(category.currency);
  const totalPages = getTotalPages(items);
  const currentPage = normalizePage(page, totalPages);
  const embed = createShopEmbed(
    interaction,
    user,
    category.currency,
    currentPage,
    items,
    totalPages,
    lastTrade
  );

  return {
    embeds: [embed],
    components: createShopComponents(
      interaction.user.id,
      category.currency,
      currentPage,
      items,
      totalPages
    ),
  };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("trader")
    .setDescription("Visit the survival trader."),
  async execute(interaction) {
    try {
      const user = getUser(interaction.user.id);

      await interaction.reply(createShopView(interaction, user));
    } catch (error) {
      console.error("Failed to run /trader:", error);
      await sendEphemeralError(
        interaction,
        "I could not reach the trader right now. Please try again."
      );
    }
  },
  async handleSelectMenu(interaction) {
    try {
      const [, action, ownerId] = interaction.customId.split(":");

      if (action !== "category") {
        await sendEphemeralError(
          interaction,
          "That trader menu is no longer supported. Use /trader to open a fresh shop."
        );
        return;
      }

      if (ownerId !== interaction.user.id) {
        await sendEphemeralError(
          interaction,
          "This trader menu belongs to another survivor. Use /trader to open your own."
        );
        return;
      }

      const selectedCurrency = interaction.values[0];
      const user = getUser(interaction.user.id);

      await interaction.update(
        createShopView(interaction, user, selectedCurrency)
      );
    } catch (error) {
      console.error("Failed to handle trader category menu:", error);
      await sendEphemeralError(
        interaction,
        "I could not update the trader selection right now. Please try again."
      );
    }
  },
  async handleButton(interaction) {
    try {
      const [, action, ownerId, currency, page, itemId] =
        interaction.customId.split(":");

      if (ownerId !== interaction.user.id) {
        await sendEphemeralError(
          interaction,
          "This trader counter belongs to another survivor. Use /trader to open your own."
        );
        return;
      }

      if (action === "page") {
        const user = getUser(interaction.user.id);

        await interaction.update(
          createShopView(interaction, user, currency, page)
        );
        return;
      }

      if (action !== "buy") {
        await sendEphemeralError(
          interaction,
          "That trader button is no longer supported. Use /trader to open a fresh shop."
        );
        return;
      }

      const item = getShopItem(itemId);

      if (!item || item.currency !== currency) {
        await sendEphemeralError(
          interaction,
          "That supply is no longer available from this trader category."
        );
        return;
      }

      if (currency === "coins") {
        await interaction.showModal(
          createQuantityModal(interaction.user.id, currency, page, item)
        );
        return;
      }

      const purchase = purchaseShopItem(interaction.user.id, item);

      if (!purchase.ok) {
        await sendEphemeralError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to trade for ${item.name}.`
        );
        return;
      }

      await interaction.update(
        createShopView(interaction, purchase.user, currency, page, purchase)
      );
    } catch (error) {
      console.error("Failed to handle trader button:", error);
      await sendEphemeralError(
        interaction,
        "I could not process that trader button right now. Please try again."
      );
    }
  },
  async handleModalSubmit(interaction) {
    try {
      const [, action, ownerId, currency, page, itemId] =
        interaction.customId.split(":");

      if (action !== "quantity" || currency !== "coins") {
        await sendEphemeralError(
          interaction,
          "That trader form is no longer supported. Use /trader to open a fresh shop."
        );
        return;
      }

      if (ownerId !== interaction.user.id) {
        await sendEphemeralError(
          interaction,
          "This trader form belongs to another survivor. Use /trader to open your own."
        );
        return;
      }

      const item = getShopItem(itemId);

      if (!item || item.currency !== currency) {
        await sendEphemeralError(
          interaction,
          "That supply is no longer available from this trader category."
        );
        return;
      }

      const quantity = parseQuantityInput(
        interaction.fields.getTextInputValue(QUANTITY_INPUT_ID)
      );

      if (!quantity) {
        await sendEphemeralError(
          interaction,
          "Enter a whole number greater than 0 for the quantity."
        );
        return;
      }

      const purchase = purchaseShopItem(
        interaction.user.id,
        item,
        Date.now(),
        quantity
      );

      if (!purchase.ok) {
        const itemLabel =
          quantity === 1
            ? item.name
            : `${quantity.toLocaleString()} ${item.name}`;

        await sendEphemeralError(
          interaction,
          `You need ${formatCurrency(purchase.totalCost, item.currency)} to trade for ${itemLabel}.`
        );
        return;
      }

      await interaction.update(
        createShopView(interaction, purchase.user, currency, page, purchase)
      );
    } catch (error) {
      console.error("Failed to handle trader quantity form:", error);
      await sendEphemeralError(
        interaction,
        "I could not process that trader quantity right now. Please try again."
      );
    }
  },
};
