// ─────────────────────────────────────────────────────────────
//  veil · kit · status
//  the bot's custom status: one line under its name, rotating when several are set
// ─────────────────────────────────────────────────────────────

const { ActivityType } = require('discord.js');
const config = require('../core/config');

const fill = (client, text) => text
    .replace(/\{servers\}/g, client.guilds.cache.size.toLocaleString('en-US'))
    .replace(/\{playing\}/g, String(client.poru?.players?.size ?? 0))
    .replace(/\{prefix\}/g, config.PREFIX);

function start(client) {
    const lines = config.STATUS.LINES;
    if (!lines.length) return;
    let at = 0;
    const apply = () => {
        const state = fill(client, lines[at++ % lines.length]).slice(0, 128);
        client.user.setPresence({ status: config.STATUS.PRESENCE, activities: [{ name: 'Custom Status', type: ActivityType.Custom, state }] });
    };
    apply();
    if (lines.length > 1) setInterval(apply, config.STATUS.EVERY * 1000).unref();
}

module.exports = { start };
