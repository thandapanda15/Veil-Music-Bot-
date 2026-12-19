// ─────────────────────────────────────────────────────────────
//  veil · music/commands · nowplaying
//  The image card (a plain container card is the fallback)
//  based on AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { AttachmentBuilder } = require('discord.js');
const { command } = require('../engine/kit');
const np = require('../engine/nowPlaying');
const ui = require('../engine/ui');

module.exports = command({
    name: 'nowplaying',
    aliases: ['np'],
    description: 'Show the song that is playing',
    guard: { player: true, same: false },
    async run(ctx, _p, player) {
        const track = player.currentTrack;
        if (!track) return ctx.fail('nothing is playing right now');
        if (ctx.isSlash && !ctx.src.deferred) await ctx.src.deferReply();

        let card = null;
        try {
            // loaded on first use, so start-up stays fast
            card = await require('../engine/card').musicCard.generateNowPlayingCard({ track, position: player.position || 0, player });
        } catch (e) { /* canvas not installed or the artwork failed: use the container card */ }

        if (!card) return ctx.respond(await np.payload(player, track, { controls: false }));
        return ctx.respond({ files: [new AttachmentBuilder(card, { name: 'nowplaying.png' })], allowedMentions: ui.NO_PINGS });
    },
});
