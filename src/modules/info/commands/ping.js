// ─────────────────────────────────────────────────────────────
//  veil · info/commands · ping
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, Routes } = require('discord.js');
const { say } = require('../../../kit/reply');

module.exports = {
    data: new SlashCommandBuilder().setName('ping').setDescription("Check the bot's latency"),
    name: 'ping',
    aliases: [],
    description: "Check the bot's latency",
    category: 'general',
    async execute(src) {
        const ws = Math.max(0, Math.round(src.client.ws.ping));
        const t = Date.now();
        await src.client.rest.get(Routes.gateway()).catch(() => {});
        return say(src, `\`${ws}ms\` (rest: \`${Date.now() - t}ms\`)`);
    },
};
