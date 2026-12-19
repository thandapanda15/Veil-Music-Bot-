// ─────────────────────────────────────────────────────────────
//  veil · kit · progressBar
//  The song progress as a small picture: a rounded track, a filled part in the
//  accent colour of the cover, and a round knob at the current position.
// ─────────────────────────────────────────────────────────────

const W = 720;
const H = 40;
const PAD = 14;          // keeps the knob inside the picture
const TRACK_H = 12;

const rgb = (n, a = 1) => `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;

function pill(ctx, x, y, w, h) {
    const r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/**
 * @param {number} ratio  0 to 1
 * @param {number} color  0xRRGGBB for the filled part (white when empty)
 * @returns PNG buffer, or null when canvas is not installed
 */
function progressBar(ratio, color = 0xffffff) {
    let canvas;
    try { canvas = require('@napi-rs/canvas').createCanvas(W, H); } catch { return null; }
    const ctx = canvas.getContext('2d');
    const x = PAD, w = W - PAD * 2, y = (H - TRACK_H) / 2;
    const at = Math.max(0, Math.min(1, ratio));

    // track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    pill(ctx, x, y, w, TRACK_H); ctx.fill();

    // filled part
    const fill = Math.max(TRACK_H, w * at);
    const g = ctx.createLinearGradient(x, 0, x + fill, 0);
    g.addColorStop(0, rgb(color, 0.75));
    g.addColorStop(1, rgb(color, 1));
    ctx.fillStyle = g;
    pill(ctx, x, y, fill, TRACK_H); ctx.fill();

    // knob
    const kx = Math.max(x + TRACK_H / 2, x + w * at);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath(); ctx.arc(kx, H / 2 + 1, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(kx, H / 2, 11, 0, Math.PI * 2); ctx.fill();

    return canvas.toBuffer('image/png');
}

module.exports = { progressBar };
