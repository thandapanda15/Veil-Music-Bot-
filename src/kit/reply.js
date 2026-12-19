// ─────────────────────────────────────────────────────────────
//  veil · kit · reply
//  one way to answer a slash command or a prefix command
// ─────────────────────────────────────────────────────────────

const ui = require('../modules/music/engine/ui');

const isSlash = (src) => !!src.isChatInputCommand?.();
const userOf = (src) => src.user || src.author;

/** Sends a payload as a reply, whichever kind of command it came from. */
const send = (src, payload) => src.reply({ allowedMentions: ui.NO_PINGS, ...payload });

/** A one-line container answer. */
const say = (src, text, color) => send(src, ui.statusPayload(text, color));
const fail = (src, text) => send(src, ui.fail(text));

/** Resolves "@mention", a raw id or nothing (= the caller) to a user. */
async function pickUser(src, arg) {
    if (isSlash(src)) return src.options.getUser('user') || userOf(src);
    const id = String(arg || '').replace(/[<@!>]/g, '');
    if (!id) return userOf(src);
    return src.client.users.fetch(id).catch(() => null);
}

module.exports = { isSlash, userOf, send, say, fail, pickUser };
