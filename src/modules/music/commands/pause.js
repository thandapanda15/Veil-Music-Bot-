// ─────────────────────────────────────────────────────────────
//  veil · music/commands · pause
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'pause',
    description: 'Pause the current song',
    guard: { player: true },
    async run(ctx, _p, player) {
        player.pause(true);
        return ctx.status(`${E.p(E.pause)}music paused.`);
    },
});
