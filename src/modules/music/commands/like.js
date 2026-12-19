// ─────────────────────────────────────────────────────────────
//  veil · music/commands · like
//  Adds the song that is playing to your liked songs, or removes it again
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const { safeTitle, trackData } = require('../engine/helpers');
const { Favorite } = require('../../../core/database');

module.exports = command({
    name: 'like',
    aliases: ['heart'],
    description: 'Like or unlike the song that is playing',
    guard: { player: true, same: false },
    async run(ctx, _p, player) {
        const track = player.currentTrack;
        if (!track) return ctx.fail('nothing is playing right now');
        const where = { userId: ctx.user.id, identifier: String(track.info.identifier).slice(0, 250) };
        const have = await Favorite.findOne({ where });
        if (have) { await have.destroy(); return ctx.ok(`removed ${safeTitle(track.info.title)} from your liked songs`); }
        const d = trackData(track);
        await Favorite.create({ userId: ctx.user.id, identifier: d.identifier, title: d.title, author: d.author, length: d.length, uri: d.uri });
        return ctx.ok(`added ${safeTitle(track.info.title)} to your liked songs`);
    },
});
