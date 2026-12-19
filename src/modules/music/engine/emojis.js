// ─────────────────────────────────────────────────────────────
//  veil · music/engine · emojis
//  Every music icon is read from services/emojiMap under `music_<name>` (page arrows, tick, cross and bin use the
//  shared ones). A missing key resolves to an empty string (or its text fallback).
// ─────────────────────────────────────────────────────────────

const base = require('../../../kit/emojiMap');

const pick = (key) => (typeof base[key] === 'string' ? base[key] : '');

// Emojis are used for the music controls and the success / warning / error lines, nowhere else.
const E = {
    play: pick('music_play'),
    pause: pick('music_pause'),
    skip: pick('music_skip'),
    previous: pick('music_previous'),
    loop: pick('music_loop'),
    shuffle: pick('music_shuffle'),
    note: pick('music_note'),
    wave: pick('music_wave'),
    position: pick('music_position'),
    requester: pick('music_requester'),
    barOn: pick('music_bar_on'),
    barOff: pick('music_bar_off'),
    success: pick('success'),
    warning: pick('warning'),
    error: pick('error'),
};
// everything else the music code mentions stays empty, so no other emoji ever shows up
for (const k of ['note', 'stop', 'rewind', 'queue', 'volume', 'heart', 'trash', 'filter', 'lyrics', 'autoplay', 'move', 'seek', 'playlist', 'home', 'prevPage', 'nextPage', 'delete', 'search', 'roleplay', 'info', 'settings']) E[k] = '';

/** "<emoji> " when the emoji is set, nothing when it is not. */
E.p = (e) => (e ? `${e} ` : '');

module.exports = E;
