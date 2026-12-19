// ─────────────────────────────────────────────────────────────
//  veil · music/commands · skipto
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const { safeTitle } = require('../engine/helpers');

module.exports = command({
    name: 'skipto',
    aliases: ['jump'],
    description: 'Skip to a song in the queue',
    options: [{ name: 'position', type: 'integer', description: 'Position in the queue', required: true, min: 1 }],
    guard: { player: true, control: true },
    async run(ctx, { position }, player) {
        if (position > player.queue.length) return ctx.fail(`the queue only has ${player.queue.length} songs`);
        const target = player.queue[position - 1];
        player.queue.splice(0, position - 1);   // drop everything before it, then skip the current song
        player.skip();
        return ctx.ok(`skipping to ${safeTitle(target.info.title)}`);
    },
});
