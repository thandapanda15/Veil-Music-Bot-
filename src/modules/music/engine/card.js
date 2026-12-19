// ─────────────────────────────────────────────────────────────
//  veil · music/engine · card
//  music · now playing card (image)
//  A 1100x420 "aurora + vinyl" card:
//    - the artwork is blurred into a soft aurora background and its colours tint
//      the glow, the waveform and every accent
//    - a vinyl record peeks out from behind the cover
//    - the progress bar is a per-track waveform (stable for a given song)
//    - small glass chips show the requester, volume, loop and autoplay state
//  Original card renderer from AeroX Music (Aether Development), redesigned for veil.
// ─────────────────────────────────────────────────────────────

const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const FONTS_DIR = path.join(__dirname, '..', '..', '..', 'assets', 'fonts');


let fontsReady = false;
function registerFonts() {
    if (fontsReady) return;
    fontsReady = true;
    try {
        GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'Montserrat-Bold.ttf'), 'Music Bold');
        GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'Montserrat-Regular.ttf'), 'Music Regular');
    } catch (e) {
        console.error('[MusicCard] could not register fonts:', e.message);
    }
}

/* ───────────────────────── colour helpers ───────────────────────── */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
    }
    return [h, s, l];
}

function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) {
        const v = Math.round(l * 255);
        return [v, v, v];
    }
    const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)].map((v) => Math.round(v * 255));
}

const rgba = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const DEFAULT_PALETTE = {
    accent: [124, 140, 255],
    accent2: [255, 124, 164],
    deep: [8, 8, 12],
};

/**
 * Pulls two vivid colours out of the artwork (weighted by saturation) and a deep,
 * tinted near-black that is used as the card's base colour.
 */
function extractPalette(img) {
    const S = 48;
    const c = createCanvas(S, S);
    const x = c.getContext('2d');
    coverDraw(x, img, 0, 0, S, S);
    const { data } = x.getImageData(0, 0, S, S);

    const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let ar = 0;
    let ag = 0;
    let ab = 0;
    const n = S * S;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        ar += r; ag += g; ab += b;
        const [h, s, l] = rgbToHsl(r, g, b);
        const vib = s * (1 - Math.abs(2 * l - 1));
        const w = vib * vib;
        const bin = bins[Math.floor(h / 30) % 12];
        bin.w += w;
        bin.r += r * w;
        bin.g += g * w;
        bin.b += b * w;
    }

    const avg = [ar / n, ag / n, ab / n];
    const ranked = bins
        .map((b, i) => ({ ...b, i }))
        .filter((b) => b.w > 0.8)
        .sort((a, b) => b.w - a.w);

    // Keep the cover's hue but calm it down: low saturation, mid lightness. No neon.
    const tune = (rgb) => {
        const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
        return hslToRgb(h, clamp(s * 0.9, 0.4, 0.8), clamp(l, 0.52, 0.7));
    };

    let accent;
    let accent2;
    if (ranked.length) {
        const first = ranked[0];
        accent = tune([first.r / first.w, first.g / first.w, first.b / first.w]);
        const other = ranked.find((b) => {
            const d = Math.abs(b.i - first.i);
            return Math.min(d, 12 - d) >= 2;
        });
        if (other) {
            accent2 = tune([other.r / other.w, other.g / other.w, other.b / other.w]);
        } else {
            const [h, s, l] = rgbToHsl(accent[0], accent[1], accent[2]);
            accent2 = hslToRgb(h + 28, clamp(s * 0.9, 0.14, 0.34), clamp(l + 0.03, 0.5, 0.68));
        }
    } else {
        // greyscale / very muted artwork: stay soft and neutral-cool
        const [, , l] = rgbToHsl(avg[0], avg[1], avg[2]);
        accent = hslToRgb(222, 0.16, clamp(l + 0.4, 0.58, 0.72));
        accent2 = hslToRgb(280, 0.14, clamp(l + 0.4, 0.58, 0.72));
    }

    const [dh, ds] = rgbToHsl(accent[0], accent[1], accent[2]);
    const deep = hslToRgb(dh, clamp(ds * 0.7, 0.12, 0.5), 0.045);
    return { accent, accent2, deep };
}

/* ───────────────────────── drawing helpers ───────────────────────── */

function coverDraw(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function ellipsize(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let out = text;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
    return `${out.trimEnd()}…`;
}

/** Largest size from the list that fits, otherwise the smallest one with an ellipsis. */
function fitText(ctx, text, maxW, family, sizes) {
    for (const size of sizes) {
        ctx.font = `${size}px ${family}`;
        if (ctx.measureText(text).width <= maxW) return { size, text };
    }
    const size = sizes[sizes.length - 1];
    ctx.font = `${size}px ${family}`;
    return { size, text: ellipsize(ctx, text, maxW) };
}

function formatClock(ms) {
    if (typeof ms !== 'number' || Number.isNaN(ms) || ms < 0) return '0:00';
    const total = Math.floor(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/* small vector icons (so the card never depends on emoji / symbol fonts) */

function iconNote(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.translate(cx - s / 2, cy - s / 2);
    ctx.scale(s / 24, s / 24);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(7.2, 18.4, 4.4, 3.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11.3, 17.4);
    ctx.lineTo(11.3, 4.2);
    ctx.lineTo(19.6, 2.4);
    ctx.lineTo(19.6, 14.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(15.6, 15.6, 4.4, 3.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/* ───────────────────────── scene pieces ───────────────────────── */

/* ───────────────────────── the card ───────────────────────── */

class MusicCard {
    constructor() {
        registerFonts();
    }

    formatDuration(ms) {
        return formatClock(ms);
    }

    async #load(url, timeoutMs = 4500) {
        if (!url) return null;
        try {
            return await Promise.race([
                loadImage(url),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
            ]);
        } catch (_) {
            return null;
        }
    }

    /**
     * Now playing card.
     * options: { track, position, player }
     * returns a PNG buffer
     */
    async generateNowPlayingCard({ track, position = 0, player } = {}) {
        registerFonts();

        // drawn on a 900 x 350 board, saved at 1.5x so it stays sharp
        const BW = 900, BH = 350, SC = 1.5;
        const canvas = createCanvas(BW * SC, BH * SC);
        const ctx = canvas.getContext('2d');
        ctx.scale(SC, SC);

        const info = track?.info || {};
        const length = Number(info.length) || 0;
        const isStream = !!info.isStream;
        const artworkUrl = info.artworkUrl || info.image || track?.pluginInfo?.artworkUrl || null;
        const requester = info.requester || null;

        const art = await this.#load(artworkUrl);
        const pal = art ? extractPalette(art) : DEFAULT_PALETTE;

        const U = require('../../../kit/cardArt'), K = require('../../../kit/cardKit');
        U.registerFonts();
        const hex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
        const paused = !!player?.isPaused;
        const tint = hex(mix(mix(pal.deep, pal.accent, 0.12), [0, 0, 0], 0.2));
        const cream = hex(mix(pal.accent, [255, 255, 255], 0.78));
        const dim = (a) => rgba(mix(pal.accent, [255, 255, 255], 0.78), a);

        /* ---- page: tinted fade, blurred cover underneath, brackets and two small tags ---- */
        ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, BW, BH, 22); ctx.clip();
        K.page(ctx, BW, BH, { tint, art, tagLeft: 'veil / fm', tagRight: 'veil' });
        ctx.restore();
        const T = (str, x, y, o = {}) => U.text(ctx, str, x, y, o);
        const tag = (str, x, y, o = {}) => T(String(str).toUpperCase(), x, y, { font: U.FONT.regular, size: 9.5, color: dim(0.62), spacing: 1.4, ...o });

        /* ---- cover: soft shadow, light edge, fine diagonal lines over the picture ---- */
        const cs = 226, cx0 = 52, cy0 = 62;
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
        ctx.beginPath(); ctx.roundRect(cx0, cy0, cs, cs, 8); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.roundRect(cx0, cy0, cs, cs, 8); ctx.clip();
        if (art) coverDraw(ctx, art, cx0, cy0, cs, cs);
        else { ctx.fillStyle = rgba(mix(pal.deep, pal.accent, 0.25)); ctx.fillRect(cx0, cy0, cs, cs); iconNote(ctx, cx0 + cs / 2, cy0 + cs / 2, 90, rgba(pal.accent, 0.55)); }
        ctx.strokeStyle = dim(0.22); ctx.lineWidth = 0.8;
        for (let d = -cs; d < cs; d += 7) { ctx.beginPath(); ctx.moveTo(cx0 + d, cy0 + cs); ctx.lineTo(cx0 + d + cs, cy0); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = dim(0.55); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(cx0, cy0, cs, cs, 8); ctx.stroke();

        // under the cover: NOW  PLAYING and a bar
        const state = isStream ? 'live' : paused ? 'paused' : 'playing';
        tag('now', cx0, 312, { color: dim(0.45) });
        tag(state, cx0 + 52, 312, { color: dim(0.95) });
        ctx.fillStyle = dim(0.7); ctx.fillRect(cx0, 322, cs, 3);

        // vertical divider
        K.hairline(ctx, 316, 30, 316, 322, dim(0.2), 1);

        /* ---- right column ---- */
        const x0 = 356, x1 = 846, colW = x1 - x0;
        tag('now playing', x0, 62, { size: 10 });

        const title = fitText(ctx, info.title || "Unknown title", colW - 24, `"${U.FONT.serif}"`, [42, 38, 34, 30, 26]);
        T(title.text, x0, 108, { font: U.FONT.serif, size: title.size, color: cream, spacing: 1 });
        const artistName = String(info.author || 'Unknown artist').toUpperCase();
        const ar = fitText(ctx, artistName, colW - 24, `"${U.FONT.bold}"`, [17, 15, 13]);
        T(artistName.length > 40 ? artistName.slice(0, 39) + '…' : artistName, x0, 150, { font: U.FONT.bold, size: ar.size, color: dim(0.9), spacing: 1.2 });

        // status row
        const volume = Math.round(player?.volume ?? 100);
        const loopMode = player?.loop || 'NONE';
        const requesterName = String(requester?.globalName || requester?.username || 'Unknown');
        tag(state, x0, 178, { color: dim(0.95) });
        tag(loopMode === 'TRACK' ? 'loop track' : loopMode === 'QUEUE' ? 'loop queue' : 'loop off', x0 + 104, 178);
        tag(`vol ${volume}%`, x0 + 214, 178);
        tag(`by ${requesterName.length > 16 ? requesterName.slice(0, 15) + '…' : requesterName}`, x0 + 300, 178);

        // waveform progress: played bars bright, the rest dim, a thin marker at the position
        const progress = isStream || !length ? 1 : clamp(position / length, 0, 1);
        let seed = 0; for (const ch of String(info.title || 'x') + String(info.identifier || '')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        const bw = 6, gap = 5, n = Math.floor((colW + gap) / (bw + gap)), mid = 228;
        for (let i = 0; i < n; i++) {
            const smooth = 0.5 + 0.5 * Math.sin(i * 0.55) * Math.cos(i * 0.21);
            const h = 10 + (smooth * 0.55 + rnd() * 0.45) * 30;
            const x = x0 + i * (bw + gap), played = (i + 0.5) / n <= progress;
            ctx.fillStyle = played ? dim(0.9) : dim(0.2);
            ctx.beginPath(); ctx.roundRect(x, mid - h / 2, bw, h, 1.5); ctx.fill();
        }
        if (!isStream && length) {
            const mx = x0 + colW * progress;
            ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 1, mid - 28, 2, 56);
        }
        tag(formatClock(position), x0, 270, { size: 10, color: dim(0.7) });
        tag(isStream ? 'live' : formatClock(length), x1, 270, { size: 10, color: dim(0.5), align: 'right' });
        K.hairline(ctx, x0, 284, x1, 284, dim(0.18), 1);

        // up next
        const next = player?.queue?.[0];
        tag('up next', x0, 318, { size: 11, color: dim(0.8) });
        const nextTitle = next?.info?.title ? `${next.info.title}${next.info.author ? ` - ${next.info.author}` : ''}` : 'Queue ends after this track';
        ctx.font = `15px "${U.FONT.bold}"`;
        T(ellipsize(ctx, nextTitle, x1 - x0 - 120), x0 + 96, 318, { font: U.FONT.bold, size: 15, color: dim(0.92) });

        return canvas.toBuffer('image/png');
    }
}

module.exports = { MusicCard, musicCard: new MusicCard(), extractPalette };
