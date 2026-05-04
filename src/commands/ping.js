const { SlashCommandBuilder } = require("discord.js");
const { COLORS, createEconomyEmbed } = require("../ui");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Replies with Pong!"),
  async execute(interaction) {
    const latency = Date.now() - interaction.createdTimestamp;
    const embed = createEconomyEmbed(interaction, {
      color: COLORS.info,
      title: ":ping_pong: Pong",
      description: ":satellite: The bot is online and responding.",
    }).addFields({
      name: ":stopwatch: Response time",
      value: `${latency.toLocaleString()}ms`,
      inline: true,
    });

    await interaction.reply({ embeds: [embed] });
  },
};
