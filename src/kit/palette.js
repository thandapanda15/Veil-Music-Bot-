// ─────────────────────────────────────────────────────────────
//  veil · kit · palette
//  the accent colour of a cover picture
// ─────────────────────────────────────────────────────────────

const cache = new Map();          // url -> number | null
const MAX = 300;

/**
 * Picks the most striking colour out of RGBA pixels: bright and saturated colours count more,
 * greys, near-black and near-white are ignored. Returns 0xRRGGBB, or null for a picture with no colour.
 */
function dominant(data) {
    const bins = new Map();
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const sat = max ? (max - min) / max : 0;
        const val = max / 255;
        if (sat < 0.25 || val < 0.2 || (val > 0.95 && sat < 0.4)) continue;
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
        const bin = bins.get(key) || { w: 0, r: 0, g: 0, b: 0 };
        const w = sat * sat * (0.4 + val);
        bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
        bins.set(key, bin);
    }
    let best = null;
    for (const bin of bins.values()) if (!best || bin.w > best.w) best = bin;
    if (!best || best.w < 0.5) return null;
    let r = best.r / best.w, g = best.g / best.w, b = best.b / best.w;
    // keep it readable as a stripe on a dark theme: lift anything too dark
    const top = Math.max(r, g, b);
    if (top < 150) { const k = 150 / top; r *= k; g *= k; b *= k; }
    return (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b));
}

/** The accent for a cover url, or null (the caller then keeps its default). Never throws. */
async function accentOf(url) {
    if (!url) return null;
    if (cache.has(url)) return cache.get(url);
    let color = null;
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (res.ok) {
            const { createCanvas, loadImage } = require('@napi-rs/canvas');
            const img = await loadImage(Buffer.from(await res.arrayBuffer()));
            const canvas = createCanvas(40, 40);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 40, 40);
            color = dominant(ctx.getImageData(0, 0, 40, 40).data);
        }
    } catch { /* no colour: the card stays white */ }
    if (cache.size >= MAX) cache.delete(cache.keys().next().value);
    cache.set(url, color);
    return color;
}

module.exports = { accentOf, dominant };
