// ─────────────────────────────────────────────────────────────
//  veil · music/commands · clearqueue
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

// named `clearqueue` so it never gets mixed up with other "clear" commands
module.exports = command({
    name: 'clearqueue',
    aliases: ['cq', 'queueclear'],
    description: 'Clear the current queue',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        if (!player.queue.length) return ctx.fail('the queue is already empty');
        player.queue.clear();
        return ctx.status(`${E.p(E.trash)}queue cleared.`);
    },
});
