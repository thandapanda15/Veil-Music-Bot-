// ─────────────────────────────────────────────────────────────
//  veil · music/commands · skip
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'skip',
    aliases: ['next', 'sk'],
    description: 'Skip the current song',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        if (!player.currentTrack) return ctx.fail('there is no track to skip');
        player.skip();
        return ctx.status(`${E.p(E.skip)}skipped the current track.`);
    },
});
