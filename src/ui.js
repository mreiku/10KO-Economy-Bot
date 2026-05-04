const { EmbedBuilder, MessageFlags } = require("discord.js");

const COLORS = {
  success: 0x2f8f83,
  warning: 0xd97706,
  info: 0x2563eb,
  danger: 0xdc2626,
};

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
  const emoji = currency === "gems" ? ":gem:" : ":coin:";

  return `${emoji} ${formatNumber(amount)} ${currency}`;
}

function formatCurrencyChange(amount, currency) {
  const emoji = currency === "gems" ? ":gem:" : ":coin:";
  const number = Number(amount);
  const prefix = number >= 0 ? "+" : "-";

  return `${emoji} ${prefix}${formatNumber(Math.abs(number))} ${currency}`;
}

function formatWallet(user) {
  return [
    `:coin: ${formatNumber(user.coins)} coins`,
    `:gem: ${formatNumber(user.gems)} gems`,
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

  return `:zap: ${formatMultiplier(user.boost_multiplier)}x active until <t:${expiresAt}:R>`;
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
  formatNumber,
  formatWallet,
  isBoostActive,
  sendEphemeralError,
};
