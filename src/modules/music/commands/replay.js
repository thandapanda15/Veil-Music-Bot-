// ─────────────────────────────────────────────────────────────
//  veil · music/commands · replay
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');

module.exports = command({
    name: 'replay',
    aliases: ['restart'],
    description: 'Start the current song again',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        const track = player.currentTrack;
        if (!track || track.info.isStream) return ctx.fail('there is nothing to replay');
        await player.seekTo(0);
        return ctx.ok('playing it again from the start');
    },
});
