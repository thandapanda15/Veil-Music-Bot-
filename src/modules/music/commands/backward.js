// ─────────────────────────────────────────────────────────────
//  veil · music/commands · backward
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');
const { formatDuration } = require('../engine/helpers');

module.exports = command({
    name: 'backward',
    aliases: ['bwd', 'rewind', 'rw'],
    description: 'Skip backward in the current song',
    options: [{ name: 'seconds', type: 'integer', description: 'Number of seconds to skip backward', required: true, min: 1 }],
    guard: { player: true, control: true },
    async run(ctx, { seconds }, player) {
        const track = player.currentTrack;
        if (!track) return ctx.fail('there is no track playing');
        if (track.info.isStream) return ctx.fail('you cannot seek in a live stream');
        const target = Math.max(0, (player.position || 0) - seconds * 1000);
        await player.seekTo(target);
        return ctx.status(`${E.p(E.rewind)}skipped backward **${seconds}s** to **${formatDuration(target)}**.`);
    },
});
