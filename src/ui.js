const { EmbedBuilder, MessageFlags } = require("discord.js");

const COLORS = {
  success: 0x2f8f83,
  warning: 0xd97706,
  info: 0x2563eb,
  danger: 0xdc2626,
};

const CURRENCY_DISPLAY = {
  coins: {
    emoji: ":moneybag:",
    label: "KOCash",
  },
  gems: {
    emoji: ":gem:",
    label: "Crystals",
  },
};

function getCurrencyDisplay(currency) {
  return (
    CURRENCY_DISPLAY[currency] || {
      emoji: ":moneybag:",
      label: currency,
    }
  );
}

function getInteractionName(interaction) {
  return (
    interaction.member?.displayName ||
    interaction.user.globalName ||
    interaction.user.username
  );
}

function createEconomyEmbed(
  interaction,
  { color = COLORS.info, title, description, footer } = {}
) {
  const embed = new EmbedBuilder().setColor(color).setTimestamp();

  if (title) {
    embed.setTitle(title);
  }

  if (description) {
    embed.setDescription(description);
  }

  if (interaction?.user) {
    embed.setAuthor({
      name: getInteractionName(interaction),
      iconURL: interaction.user.displayAvatarURL({ size: 128 }),
    });
  }

  if (footer) {
    embed.setFooter({ text: footer });
  }

  return embed;
}

function formatNumber(amount) {
  return Number(amount).toLocaleString();
}

function formatCurrency(amount, currency) {
  const { emoji, label } = getCurrencyDisplay(currency);

  return `${emoji} ${formatNumber(amount)} ${label}`;
}

function formatCurrencyChange(amount, currency) {
  const { emoji, label } = getCurrencyDisplay(currency);
  const number = Number(amount);
  const prefix = number >= 0 ? "+" : "-";

  return `${emoji} ${prefix}${formatNumber(Math.abs(number))} ${label}`;
}

function formatWallet(user) {
  return [
    `${CURRENCY_DISPLAY.coins.emoji} ${formatNumber(user.coins)} ${CURRENCY_DISPLAY.coins.label}`,
    `${CURRENCY_DISPLAY.gems.emoji} ${formatNumber(user.gems)} ${CURRENCY_DISPLAY.gems.label}`,
  ].join("\n");
}

function formatMultiplier(multiplier) {
  const value = Number(multiplier);

  if (Number.isInteger(value)) {
    return value.toString();
  }

  return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

function isBoostActive(user, now = Date.now()) {
  return Number(user.boost_until) > now;
}

function formatBoostStatus(user, now = Date.now()) {
  if (!isBoostActive(user, now)) {
    return ":zzz: Inactive";
  }

  const expiresAt = Math.floor(user.boost_until / 1000);

  return `:four_leaf_clover: ${formatMultiplier(user.boost_multiplier)}x KOCash boost active until <t:${expiresAt}:R>`;
}

async function sendEphemeralError(interaction, content) {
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
  COLORS,
  createEconomyEmbed,
  formatBoostStatus,
  formatCurrency,
  formatCurrencyChange,
  getCurrencyDisplay,
  formatNumber,
  formatWallet,
  isBoostActive,
  sendEphemeralError,
};
