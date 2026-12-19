// ─────────────────────────────────────────────────────────────
//  veil · kit · emojiMap
//  emojis/emojis.json holds the custom emoji tags, one per key, for example
//      "music_play": "<:music_play:123456789012345678>"
//  Leave a key empty and the fallback below is used (or nothing, for purely decorative icons).
//  `npm run emojis` fills the file for you from the pictures in /emojis.
// ─────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', 'emojis', 'emojis.json');
const TAG = /^<a?:\w+:\d+>$/;

// What shows when a key has no custom emoji yet.
const FALLBACK = Object.freeze({
    music_bar_on: '▰',
    music_bar_off: '▱',
});

const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };

const emojis = {};
function reload() {
    const custom = read();
    for (const k of Object.keys(emojis)) delete emojis[k];
    for (const k of new Set([...Object.keys(FALLBACK), ...Object.keys(custom)])) {
        emojis[k] = TAG.test(custom[k] || '') ? custom[k] : (FALLBACK[k] ?? '');
    }
}
reload();

module.exports = emojis;
Object.defineProperties(module.exports, { reload: { value: reload }, FILE: { value: FILE }, TAG: { value: TAG } });
