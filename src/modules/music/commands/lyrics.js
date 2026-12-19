// ─────────────────────────────────────────────────────────────
//  veil · music/commands · lyrics
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const { findLyrics } = require('../engine/lyrics');
const ui = require('../engine/ui');
const E = require('../engine/emojis');

module.exports = command({
    name: 'lyrics',
    aliases: ['ly'],
    description: 'Show the lyrics of the currently playing song',
    guard: { player: true, same: false },
    async run(ctx, _p, player) {
        const track = player.currentTrack;
        if (!track) return ctx.fail('no track is currently playing');
        await ctx.loading('looking for lyrics…');

        const found = await findLyrics(track);
        if (!found?.lyrics) return ctx.respond(ui.fail('could not find lyrics for this song.'));

        const body = found.lyrics.length > 3900 ? `${found.lyrics.slice(0, 3897)}...` : found.lyrics;
        const container = ui.box()
            .addTextDisplayComponents(ui.text(`## ${E.lyrics} ${found.artist} - ${found.title}`))
            .addTextDisplayComponents(ui.text(`[Open track](${track.info.uri})`))
            .addSeparatorComponents(ui.divider())
            .addTextDisplayComponents(ui.text(body))
            .addSeparatorComponents(ui.divider())
            .addTextDisplayComponents(ui.text(`-# source: ${found.source}`));
        return ctx.respond({ components: [container], flags: ui.V2_FLAGS, allowedMentions: ui.NO_PINGS });
    },
});
