const { SlashCommandBuilder } = require("discord.js");
const { getTopSurvivors } = require("../database");
const {
  COLORS,
  createEconomyEmbed,
  formatNumber,
  sendEphemeralError,
} = require("../ui");

const SURVIVOR_LIMIT = 10;

function formatSurvivorLine(survivor, index) {
  const rank = index + 1;

  return `${rank}. <@${survivor.user_id}> - :moneybag: ${formatNumber(survivor.coins)} KOCash, :gem: ${formatNumber(survivor.gems)} Crystals`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("survivors")
    .setDescription("View the top survivors by KOCash."),
  async execute(interaction) {
    try {
      const survivors = getTopSurvivors(SURVIVOR_LIMIT);
      const embed = createEconomyEmbed(interaction, {
        color: COLORS.info,
        title: ":evergreen_tree: Top Survivors",
        footer: "Ranked by KOCash, with Crystals as the tie-breaker.",
      });

      if (survivors.length === 0) {
        embed.setDescription(
          ":map: No survivors have stored supplies yet. Start with /supply or /gather."
        );
      } else {
        embed.setDescription(
          survivors.map(formatSurvivorLine).join("\n")
        );
      }

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Failed to run /survivors:", error);
      await sendEphemeralError(
        interaction,
        "I could not check the survivor rankings right now. Please try again."
      );
    }
  },
};
