// ─────────────────────────────────────────────────────────────
//  veil · music/engine · ui
//  Layout ported 1:1 from AeroX Music's restyled bot (white-accent containers,
//  "icon | text" status lines, 4-button now playing, 3-per-page queue).
// ─────────────────────────────────────────────────────────────

const {
    ContainerBuilder, TextDisplayBuilder, SectionBuilder, ThumbnailBuilder,
    SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder,
    ButtonStyle, MessageFlags,
} = require('discord.js');
const E = require('./emojis');
const { formatDuration, humanDuration, safeTitle } = require('./helpers');
const { parseEmoji } = require('../../../kit/emoji');

// Container stripes: white by default, a soft pastel for success, warning and error.
const WHITE = 0xffffff;
const SUCCESS = 0xBAFFE5;
const WARNING = 0xFFDAA1;
const ERROR = 0xFFA7A7;
const V2_FLAGS = MessageFlags.IsPersistent | MessageFlags.IsComponentsV2;
const NO_PINGS = { parse: [], repliedUser: false };
const QUEUE_PAGE_SIZE = 3;

/** A container with the white accent bar (pass a colour for an event). */
const box = (color = WHITE) => new ContainerBuilder().setAccentColor(color);
const divider = () => new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true);
const text = (c) => new TextDisplayBuilder().setContent(String(c));

const link = (track) => `[${safeTitle(track.info.title)}](${track.info.uri || 'https://discord.com'})`;
const artworkOf = (track) => track?.info?.artworkUrl || track?.info?.image || null;
const requesterId = (track) => track?.info?.requester?.id;
const requesterName = (track) => track?.info?.requester?.username || track?.info?.requester?.globalName || 'Unknown';
const requesterMention = (track) => (requesterId(track) ? `<@${requesterId(track)}>` : requesterName(track));

const ID_LABELS = [[/previous/, 'Back'], [/skip/, 'Skip'], [/home/, 'First'], [/delete/, 'Close'], [/prev/, 'Previous'], [/next/, 'Next']];

/** An icon button. Without a custom emoji it shows the text fallback, so Discord always gets a label. */
function iconButton(id, emoji, { style = ButtonStyle.Secondary, disabled = false } = {}) {
    const b = new ButtonBuilder().setCustomId(id).setStyle(style).setDisabled(disabled);
    const e = parseEmoji(emoji);
    if (e) b.setEmoji(e);
    else b.setLabel((typeof emoji === 'string' && emoji) || ID_LABELS.find(([re]) => re.test(id))?.[1] || 'Option');
    return b;
}

/* ---------- status lines ---------- */

// A one-line container. White unless an event colour is given.
// Replies are bold; lines starting with -# (small text) and empty lines are left alone.
// Sentence case and no full stop, so every reply reads the same: "Skipped the current track".
const EMOJI_LEAD = /^((?:<a?:\w+:\d+>\s*)?)(\p{Ll})/u;
const tidy = (l) => l.trim().replace(/(?<!\.)\.$/, '').replace(EMOJI_LEAD, (_, e, c) => e + c.toUpperCase());
const bold = (t) => String(t).split('\n').map((l) => (!l.trim() || l.startsWith('-#') ? l : `**${tidy(l).replace(/\*\*/g, '')}**`)).join('\n');
const statusContainer = (t, color = WHITE) => box(color).addTextDisplayComponents(text(bold(t)));
const statusPayload = (t, color) => ({ components: [statusContainer(t, color)], flags: V2_FLAGS, allowedMentions: NO_PINGS });
const ok = (t) => statusPayload(`${E.p(E.success)}${t}`, SUCCESS);
const warn = (t) => statusPayload(`${E.p(E.warning)}${t}`, WARNING);
const fail = (t) => statusPayload(`${E.p(E.error)}${t}`, ERROR);

/** A time in the future as a Discord relative stamp: "in 4 minutes". */
const when = (ms) => `<t:${Math.floor((Date.now() + Math.max(0, ms)) / 1000)}:R>`;
const lengthOf = (t) => t?.info?.isStream ? 0 : (t?.info?.length || 0);

/** Time until the track at `index` of the queue starts (the current song's rest plus everything before it). */
function etaOf(player, index) {
    const cur = player.currentTrack;
    const rest = cur ? Math.max(0, lengthOf(cur) - (player.position || 0)) : 0;
    return rest + [...player.queue].slice(0, index).reduce((a, t) => a + lengthOf(t), 0);
}

const card = (c, lines, track) => {
    const art = artworkOf(track);
    if (art) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(lines)).setThumbnailAccessory(new ThumbnailBuilder().setDescription(safeTitle(track.info.title).slice(0, 200)).setURL(art)));
    else c.addTextDisplayComponents(text(lines));
    return c;
};

// "Track Added": small label, the title, then a few quiet lines.
//   at = { position, eta }  (eta in ms, 0 when it starts right away)
function addedToQueuePayload(track, at = {}) {
    const c = box();
    card(c, `-# Track Added\n\n**${link(track)}**\nby **${String(track.info.author || 'Unknown').slice(0, 60)}**`, track);
    c.addTextDisplayComponents(text([
        at.eta > 0 ? `-# ${E.p(E.note)}Playing in **${when(at.eta)}**` : `-# ${E.p(E.note)}Playing **now**`,
        `-# ${E.p(E.wave)}Track length **${track.info.isStream ? 'LIVE' : formatDuration(track.info.length)}**`,
        at.position ? `-# ${E.p(E.position)}Position **${at.position}**` : null,
        '',
        `-# ${E.p(E.requester)}Requested by ${requesterMention(track)}`,
    ].filter((l) => l !== null).join('\n')));
    return { components: [c], flags: V2_FLAGS, allowedMentions: NO_PINGS };
}

function addedPlaylistPayload(name, count, user, first) {
    const c = box();
    card(c, `-# Playlist Added\n\n**${safeTitle(name)}**\n-# Tracks **${count}**`, first || { info: {} });
    c.addTextDisplayComponents(text(`-# ${E.p(E.requester)}Requested by <@${user.id}>`));
    return { components: [c], flags: V2_FLAGS, allowedMentions: NO_PINGS };
}

/* ---------- now playing message ---------- */

function nowPlayingButtons(player, disabled = false) {
    return new ActionRowBuilder().addComponents(
        iconButton('music_previous', E.previous, { disabled }),
        iconButton('music_pause_resume', player.isPaused ? (E.play || 'Play') : (E.pause || 'Pause'), { disabled }),
        iconButton('music_skip', E.skip, { disabled }),
        iconButton('music_favorite', E.heart, { disabled }),
    );
}

function trackSection(container, content, track) {
    const art = artworkOf(track);
    if (art) {
        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(text(content))
                .setThumbnailAccessory(new ThumbnailBuilder().setDescription(safeTitle(track.info.title).slice(0, 200)).setURL(art)),
        );
    } else {
        container.addTextDisplayComponents(text(content));
    }
}

function nowPlayingContainer(player, track, disabled = false) {
    const body =
        `### ${link(track)}\n` +
        `> - **Author:** ${track.info.author || 'Unknown'}\n` +
        `> - **Duration:** \`${track.info.isStream ? 'LIVE' : humanDuration(track.info.length)}\`\n` +
        `> - **Requester:** ${requesterName(track)}`;
    const c = box();
    trackSection(c, body, track);
    return c.addSeparatorComponents(divider()).addActionRowComponents(nowPlayingButtons(player, disabled));
}

const nowPlayingPayload = (player, track, disabled = false) =>
    ({ components: [nowPlayingContainer(player, track, disabled)], flags: V2_FLAGS, allowedMentions: NO_PINGS });

/* ---------- queue ---------- */

function buildQueuePayload(player, page = 1, disabled = false) {
    const queue = [...player.queue];
    const totalPages = Math.max(1, Math.ceil(queue.length / QUEUE_PAGE_SIZE));
    page = Math.max(1, Math.min(page, totalPages));
    const start = (page - 1) * QUEUE_PAGE_SIZE;
    const current = player.currentTrack;
    const mode = { TRACK: 'Track', QUEUE: 'Queue' }[player.loop] ?? 'Off';

    const items = queue.slice(start, start + QUEUE_PAGE_SIZE).map((t, i) =>
        `**${start + i + 1}.** ${link(t)}\n-# by **${String(t.info.author || 'Unknown').slice(0, 40)}**\n` +
        `-# ${E.p(E.wave)}Length **${t.info.isStream ? 'LIVE' : formatDuration(t.info.length)}** · ${E.p(E.note)}Plays **${when(etaOf(player, start + i))}**`);

    const c = box();
    card(c, `**Music Queue**\n\n${items.length ? items.join('\n\n') : '-# No upcoming songs'}`, current || queue[0] || { info: {} });
    c.addTextDisplayComponents(text(current
        ? `> Currently playing ${link(current)}\n> -# by **${String(current.info.author || 'Unknown').slice(0, 40)}**`
        : '> Nothing is playing'));
    c.addTextDisplayComponents(text(`> -# Loop **${mode}** · Autoplay **${player.autoplayEnabled ? 'On' : 'Off'}** · **${queue.length}** in queue`));

    const row = new ActionRowBuilder().addComponents(
        iconButton(`queue_prev_${page}`, E.prevPage, { disabled: disabled || page === 1 }),
        new ButtonBuilder().setCustomId('queue_page').setLabel(`${page}/${totalPages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
        iconButton(`queue_next_${page}`, E.nextPage, { disabled: disabled || page === totalPages }),
    );
    return { components: [c, row], flags: V2_FLAGS, allowedMentions: NO_PINGS, page, totalPages };
}

/** Sends the queue (ctx = kit context) and wires back / next. */
async function sendQueue(ctx, player) {
    const first = buildQueuePayload(player, 1);
    const response = await ctx.respond({ components: first.components, flags: first.flags, allowedMentions: NO_PINGS });
    const collector = response.createMessageComponentCollector({ time: 300000 });
    let currentPage = 1;

    collector.on('collect', async (i) => {
        if (i.user.id !== ctx.user.id) {
            return i.reply({ ...fail('only the command user can use these buttons'), flags: V2_FLAGS | MessageFlags.Ephemeral }).catch(() => {});
        }
        const [, action, raw] = i.customId.split('_');
        let page = parseInt(raw, 10) || 1;
        if (action === 'prev') page -= 1;
        else if (action === 'next') page += 1;
        else return;
        const next = buildQueuePayload(player, page);
        currentPage = next.page;
        await i.update({ components: next.components, flags: next.flags }).catch(() => {});
    });

    collector.on('end', async () => {
        const last = buildQueuePayload(player, currentPage, true);
        await response.edit({ components: last.components, flags: last.flags }).catch(() => {});
    });
}

module.exports = {
    etaOf, WHITE, SUCCESS, WARNING, ERROR, box, warn, V2_FLAGS, NO_PINGS, divider, text, link, iconButton,
    statusContainer, statusPayload, ok, fail,
    addedToQueuePayload, addedPlaylistPayload,
    nowPlayingButtons, nowPlayingContainer, nowPlayingPayload,
    buildQueuePayload, sendQueue,
};
