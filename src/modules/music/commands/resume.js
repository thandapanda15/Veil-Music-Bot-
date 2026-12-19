// ─────────────────────────────────────────────────────────────
//  veil · music/commands · resume
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'resume',
    aliases: ['unpause'],
    description: 'Resume the paused song',
    guard: { player: true },
    async run(ctx, _p, player) {
        if (!player.isPaused) return ctx.status(`${E.p(E.play)}the music is already playing.`);
        player.pause(false);
        return ctx.status(`${E.p(E.play)}resumed.`);
    },
});
