// ─────────────────────────────────────────────────────────────
//  veil · music/commands · move
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');
const { safeTitle } = require('../engine/helpers');

module.exports = command({
    name: 'move',
    aliases: ['mv'],
    description: 'Move a track to a different position in the queue',
    options: [
        { name: 'from', type: 'integer', description: 'Current position of the track', required: true, min: 1 },
        { name: 'to', type: 'integer', description: 'New position for the track', required: true, min: 1 },
    ],
    guard: { player: true, control: true },
    async run(ctx, { from, to }, player) {
        const len = player.queue.length;
        if (!len) return ctx.fail('the queue is empty');
        if (from > len || to > len) return ctx.fail(`invalid position! Queue has **${len}** tracks.`);
        if (from === to) return ctx.fail('source and destination positions are the same');
        const [track] = player.queue.splice(from - 1, 1);
        player.queue.splice(to - 1, 0, track);
        return ctx.status(`${E.p(E.move)}moved **[${safeTitle(track.info.title)}](${track.info.uri})** from position ${from} to ${to}.`);
    },
});
