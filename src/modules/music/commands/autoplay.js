// ─────────────────────────────────────────────────────────────
//  veil · music/commands · autoplay
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

module.exports = command({
    name: 'autoplay',
    aliases: ['autoqueue'],
    description: 'Enable or disable autoplay',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        player.autoplayEnabled = !player.autoplayEnabled;
        return ctx.status(`${E.p(E.autoplay)}autoplay ${player.autoplayEnabled ? 'enabled' : 'disabled'}.`);
    },
});
