// ─────────────────────────────────────────────────────────────
//  veil · music/commands · shuffle
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'shuffle',
    aliases: ['mix'],
    description: 'Shuffle the queue order',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        if (player.queue.length < 2) return ctx.fail('not enough tracks in the queue to shuffle');
        player.queue.shuffle();
        return ctx.status(`${E.p(E.shuffle)}queue shuffled.`);
    },
});
