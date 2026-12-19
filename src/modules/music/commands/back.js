// ─────────────────────────────────────────────────────────────
//  veil · music/commands · back
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');
const { safeTitle } = require('../engine/helpers');

const { playPrevious } = require('../engine/events');

module.exports = command({
    name: 'back',
    aliases: ['previous', 'prev'],
    description: 'Play the previous song',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        const track = playPrevious(ctx.client, player);
        if (!track) return ctx.fail('no previous track in history');
        return ctx.status(`${E.p(E.previous)}playing previous track: **[${safeTitle(track.info.title)}](${track.info.uri})**`);
    },
});
