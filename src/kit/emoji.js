// ─────────────────────────────────────────────────────────────
//  veil · kit · emoji
//  turns an emoji string into something a button accepts
// ─────────────────────────────────────────────────────────────

const UNICODE_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}){1,2}(?:‍\p{Extended_Pictographic}|️|\p{Emoji_Modifier})*$/u;

/** Custom tag (<:name:id>) or a real unicode emoji. Plain text (the fallback) gives undefined. */
function parseEmoji(str) {
    if (!str || typeof str !== 'string') return undefined;
    const m = str.match(/^<(a?):(\w+):(\d+)>$/);
    if (m) return { animated: m[1] === 'a', name: m[2], id: m[3] };
    return UNICODE_EMOJI.test(str) ? str : undefined;
}

module.exports = { parseEmoji };
