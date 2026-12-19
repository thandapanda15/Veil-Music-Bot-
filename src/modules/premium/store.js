// ─────────────────────────────────────────────────────────────
//  veil · premium · store
//  One plan, per server. It unlocks everything: 24/7 mode and the bot's own server profile (avatar, banner, bio, name).
//  The bot owner hands it out directly or through redeem codes (see the premium command).
// ─────────────────────────────────────────────────────────────

const crypto = require('crypto');
const config = require('../../core/config');
const { Premium, PremiumCode } = require('../../core/database');

const cache = new Map();   // guildId -> Premium row

const isActive = (row) => !!row && (!row.expiresAt || new Date(row.expiresAt).getTime() > Date.now());
const get = (guildId) => (isActive(cache.get(guildId)) ? cache.get(guildId) : null);
const has = (guildId) => !!get(guildId);
const isOwner = (userId) => config.OWNER_IDS.includes(userId);

async function load() {
    cache.clear();
    for (const row of await Premium.findAll()) cache.set(row.guildId, row);
}

/** Adds time (or makes it permanent when days is empty). */
async function grant(guildId, days, by) {
    const row = cache.get(guildId);
    let expiresAt = null;
    if (days) {
        const from = isActive(row) && row.expiresAt ? new Date(row.expiresAt).getTime() : Date.now();
        expiresAt = new Date(from + days * 86400000);
    }
    if (isActive(row) && !row.expiresAt) expiresAt = null;          // already permanent
    await Premium.upsert({ guildId, expiresAt, grantedBy: by });
    cache.set(guildId, await Premium.findByPk(guildId));
    return cache.get(guildId);
}

async function revoke(guildId) {
    cache.delete(guildId);
    return Premium.destroy({ where: { guildId } });
}

async function createCode(days, by) {
    const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `VEIL-${part()}-${part()}-${part()}`;
    await PremiumCode.create({ code, days: days || null, createdBy: by });
    return code;
}

/** Uses a code for a server. Returns the row, or null when the code is unknown or already used. */
async function redeem(code, guildId, userId) {
    const key = String(code).toUpperCase();
    // one conditional UPDATE: only a single caller can flip usedBy from empty, so a code can never be used twice
    const [claimed] = await PremiumCode.update({ usedBy: userId, usedIn: guildId }, { where: { code: key, usedBy: null } });
    if (!claimed) return null;
    const found = await PremiumCode.findByPk(key);
    return grant(guildId, found.days, userId);
}

module.exports = { load, has, get, isOwner, grant, revoke, createCode, redeem };
