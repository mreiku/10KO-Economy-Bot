const {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} = require("discord.js");
const {
  addItem,
  getUser,
  removeCoins,
  removeGems,
  setBoost,
} = require("../database");
const { getShopItem, shopItems } = require("../shopItems");

const BOOST_DURATION_MS = 24 * 60 * 60 * 1000;
const BOOST_MULTIPLIER = 2;

function formatCurrency(amount, currency) {
  return `${amount.toLocaleString()} ${currency}`;
}

function getCurrencyBalance(user, currency) {
  if (currency === "coins") {
    return user.coins;
  }

  if (currency === "gems") {
    return user.gems;
  }

  throw new Error(`Unsupported currency: ${currency}`);
}

function removeCurrency(userId, currency, amount) {
  if (currency === "coins") {
    return removeCoins(userId, amount);
  }

  if (currency === "gems") {
    return removeGems(userId, amount);
  }

  throw new Error(`Unsupported currency: ${currency}`);
}

async function sendError(interaction, content) {
  const response = {
    content,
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
        await sendError(interaction, "That item is not available in the shop.");
        return;
      }

      const userId = interaction.user.id;
      const user = getUser(userId);
      const balance = getCurrencyBalance(user, item.currency);

      if (balance < item.cost) {
        await sendError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to buy ${item.name}.`
        );
        return;
      }

      const updatedUser = removeCurrency(userId, item.currency, item.cost);

      if (!updatedUser) {
        await sendError(
          interaction,
          `You need ${formatCurrency(item.cost, item.currency)} to buy ${item.name}.`
        );
        return;
      }

      let effect = "Added to your inventory.";

      if (item.id === "coin_boost_24h") {
        const now = Date.now();
        const boostStartsAt = Math.max(now, user.boost_until);
        const boostUntil = boostStartsAt + BOOST_DURATION_MS;
        setBoost(userId, boostUntil, BOOST_MULTIPLIER);
        effect = `2x coin boost active until <t:${Math.floor(boostUntil / 1000)}:R>.`;
      } else {
        addItem(userId, item.id, 1);
      }

      const finalUser = getUser(userId);
      const embed = new EmbedBuilder()
        .setColor(0x2f8f83)
        .setTitle("Purchase Complete")
        .addFields(
          {
            name: "Item",
            value: item.name,
            inline: false,
          },
          {
            name: "Cost",
            value: formatCurrency(item.cost, item.currency),
            inline: true,
          },
          {
            name: "Coins",
            value: finalUser.coins.toLocaleString(),
            inline: true,
          },
          {
            name: "Gems",
            value: finalUser.gems.toLocaleString(),
            inline: true,
          },
          {
            name: "Effect",
            value: effect,
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /buy:", error);
      await sendError(
        interaction,
        "I could not complete that purchase right now. Please try again."
      );
    }
  },
};
