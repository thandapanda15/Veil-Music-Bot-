// ─────────────────────────────────────────────────────────────
//  veil · music/engine · nowPlaying
//  One card per track: title, artist, a progress bar, and a single row of controls
//  (back, pause/resume, skip, loop, shuffle). Everything else is a command.
// ─────────────────────────────────────────────────────────────

const { SectionBuilder, ThumbnailBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const E = require('./emojis');
const ui = require('./ui');
const { formatDuration, safeTitle, hasControlPermission } = require('./helpers');
const { parseEmoji } = require('../../../kit/emoji');
const { accentOf } = require('../../../kit/palette');
const { progressBar } = require('../../../kit/progressBar');

const V2 = ui.V2_FLAGS;
const NO = ui.NO_PINGS;
const BAR = 16;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** An icon button. Without the emoji it falls back to a text label so Discord still accepts it. */
function btn(id, emoji, label, { style = ButtonStyle.Secondary, disabled = false } = {}) {
    const b = new ButtonBuilder().setCustomId(id).setStyle(style).setDisabled(disabled);
    const e = parseEmoji(emoji);
    if (e) b.setEmoji(e); else b.setLabel(label);
    return b;
}

const requester = (t) => t?.info?.requester?.username || t?.info?.requester?.globalName || null;
const loopName = (p) => ({ TRACK: 'Track', QUEUE: 'Queue' }[p.loop] ?? 'Off');

function barText(position, length, stream) {
    const done = stream ? BAR : clamp(Math.round((length ? position / length : 0) * BAR), 1, BAR);
    return `${E.barOn.repeat(done)}${E.barOff.repeat(BAR - done)}`;
}

/** The card. `controls: false` leaves the buttons off (used by the nowplaying command). */
async function payload(player, track, { disabled = false, controls = true, edit = false } = {}) {
    const info = track.info;
    const len = info.length || 0;
    const pos = disabled ? len : (player.position || 0);
    const state = disabled ? 'Ended' : player.isPaused ? 'Paused' : 'Playing';
    const who = info.requester?.id ? `<@${info.requester.id}>` : requester(track);

    const head = `-# ${state}\n\n**[${safeTitle(info.title)}](${info.uri || 'https://discord.com'})**\nby **${info.author || 'Unknown artist'}**`;
    const meta = [
        !info.isStream && !disabled && !player.isPaused ? `-# ${E.p(E.note)}Ends **<t:${Math.floor((Date.now() + Math.max(0, len - pos)) / 1000)}:R>**` : null,
        who ? `-# ${E.p(E.requester)}Requested by ${who}` : null,
    ].filter(Boolean);
    const time = info.isStream ? 'LIVE' : `${formatDuration(pos)} / ${formatDuration(len)}`;
    const foot = `-# **${time}** · Loop **${loopName(player)}** · Volume **${player.volume ?? 100}**${player.autoplayEnabled ? ' · Autoplay **On**' : ''}`;

    const art = info.artworkUrl || info.image;
    const accent = (await accentOf(art)) ?? null;
    const c = ui.box(accent ?? ui.WHITE);   // the stripe takes its colour from the cover
    if (art) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(ui.text(head)).setThumbnailAccessory(new ThumbnailBuilder().setDescription(safeTitle(info.title).slice(0, 200)).setURL(art)));
    else c.addTextDisplayComponents(ui.text(head));
    if (meta.length) c.addTextDisplayComponents(ui.text(meta.join('\n')));

    // the progress is a picture; without canvas it falls back to the text bar
    const files = [];
    const png = progressBar(info.isStream || disabled ? 1 : (len ? pos / len : 0), accent ?? 0xffffff);
    if (png) {
        const name = `progress-${Math.floor(pos / 1000)}.png`;
        files.push(new AttachmentBuilder(png, { name }));
        c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems((item) => item.setURL(`attachment://${name}`)));
    } else {
        c.addTextDisplayComponents(ui.text(barText(pos, len, !!info.isStream)));
    }
    c.addTextDisplayComponents(ui.text(foot));

    const components = [c];
    if (controls) {
        // the buttons sit under the card, not inside it
        components.push(new ActionRowBuilder().addComponents(
            btn('music_previous', E.previous, 'Back', { disabled }),
            btn('music_pause_resume', player.isPaused ? E.play : E.pause, player.isPaused ? 'Resume' : 'Pause', { disabled, style: ButtonStyle.Primary }),
            btn('music_skip', E.skip, 'Skip', { disabled }),
            btn('music_loop', E.loop, 'Loop', { disabled, style: player.loop && player.loop !== 'NONE' ? ButtonStyle.Primary : ButtonStyle.Secondary }),
            btn('music_shuffle', E.shuffle, 'Shuffle', { disabled }),
        ));
    }
    // an edit swaps the old progress picture for the new one
    return { components, files, flags: V2, allowedMentions: NO, ...(edit ? { attachments: [] } : {}) };
}

/** Re-draws the public card after something changed. */
async function refreshMain(player) {
    const msg = player.nowPlayingMessage;
    const t = player.currentTrack || player._lastPlayedTrack;
    if (!msg || !t) return;
    msg.edit(await payload(player, t, { edit: true })).catch(() => {});
}

const reply = (text) => ({ ...ui.fail(text), flags: V2 | MessageFlags.Ephemeral });

/** Handles a press on the card. */
async function handle(client, player, i, deps) {
    const current = player.currentTrack || player._lastPlayedTrack;
    if (!(i.member?.voice?.channelId && i.member.voice.channelId === player.voiceChannel)) return i.reply(reply('you must be in the same voice channel as the bot'));
    if (!hasControlPermission(i, player)) return i.reply(reply('only the requester, admins or server managers can do that'));

    switch (i.customId) {
        case 'music_pause_resume': await player.pause(!player.isPaused); return i.update(await payload(player, current, { edit: true }));
        case 'music_skip': await i.deferUpdate(); return player.skip();
        case 'music_previous':
            if (!client.guildMusicStates?.get(player.guildId)?.previousTracks?.length) return i.reply(reply('there is no previous track'));
            await i.deferUpdate(); return deps.playPrevious(client, player);
        case 'music_loop': player.setLoop({ NONE: 'TRACK', TRACK: 'QUEUE', QUEUE: 'NONE' }[player.loop] || 'TRACK'); return i.update(await payload(player, current, { edit: true }));
        case 'music_shuffle':
            if (player.queue.length < 2) return i.reply(reply('there are not enough songs in the queue to shuffle'));
            player.queue.shuffle(); return i.update(await payload(player, current, { edit: true }));
        default: return undefined;
    }
}

module.exports = { payload, handle, refreshMain };
