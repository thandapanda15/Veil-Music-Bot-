// ─────────────────────────────────────────────────────────────
//  veil · music/commands · volume
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'volume',
    aliases: ['vol', 'v'],
    description: 'Set the music volume',
    options: [{ name: 'level', type: 'integer', description: 'Volume level (1-100)', required: true, min: 1, max: 100 }],
    guard: { player: true, control: true },
    async run(ctx, { level }, player) {
        await player.setVolume(level);
        return ctx.status(`${E.p(E.volume)}volume set to **${level}**.`);
    },
});
