// ─────────────────────────────────────────────────────────────
//  veil · music/commands · queue
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');

const { sendQueue } = require('../engine/ui');

module.exports = command({
    name: 'queue',
    aliases: ['q'],
    description: 'Show the current song queue',
    guard: { player: true, same: false },
    async run(ctx, _p, player) {
        return sendQueue(ctx, player);
    },
});
