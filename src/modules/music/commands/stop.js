// ─────────────────────────────────────────────────────────────
//  veil · music/commands · stop
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');
const stay = require('../engine/stay');

module.exports = command({
    name: 'stop',
    description: 'Stop the music and clear the queue',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        player.queue.clear();
        if (stay.isOn(player.guildId)) {
            // 24/7: stop the music but stay in the channel
            if (typeof player.stop === 'function') await player.stop(); else player.skip();
            stay.setStatus(ctx.client, player.guildId, 'idle', player);
            return ctx.status(`${E.p(E.stop)}stopped music and cleared the queue. 24/7 is on, so I'm staying in the channel.`);
        }
        player.destroy();
        return ctx.status(`${E.p(E.stop)}stopped music and cleared the queue.`);
    },
});
