const { SlashCommandBuilder } = require("discord.js");
const { getUser } = require("../database");
const {
  COLORS,
  createEconomyEmbed,
  formatBoostStatus,
  formatNumber,
  sendEphemeralError,
} = require("../ui");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("balance")
    .setDescription("Check your KOCash and Crystals."),
  async execute(interaction) {
    try {
      const user = getUser(interaction.user.id);
      const embed = createEconomyEmbed(interaction, {
        color: COLORS.success,
        footer: "Earn more with /supply and /gather.",
      })
        .addFields(
          {
            name: ":moneybag: KOCash",
            value: formatNumber(user.coins),
            inline: true,
          },
          {
            name: ":gem: Crystals",
            value: formatNumber(user.gems),
            inline: true,
          },
          {
            name: ":zap: Boost",
            value: formatBoostStatus(user),
            inline: false,
          }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /balance:", error);
      await sendEphemeralError(
        interaction,
        "I could not check your balance right now. Please try again."
      );
    }
  },
};
