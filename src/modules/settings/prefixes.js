// ─────────────────────────────────────────────────────────────
//  veil · settings · prefixes
//  Every server has one prefix (set by a manager), and every person can add a self prefix that works
//  in all servers next to it. The bot mention always works.
// ─────────────────────────────────────────────────────────────

const config = require('../../core/config');
const { GuildPrefix, UserPrefix } = require('../../core/database');

const guilds = new Map();
const users = new Map();

async function load() {
    guilds.clear(); users.clear();
    for (const r of await GuildPrefix.findAll()) guilds.set(r.guildId, r.prefix);
    for (const r of await UserPrefix.findAll()) users.set(r.userId, r.prefix);
}

const forGuild = (guildId) => guilds.get(guildId) || config.PREFIX;
const forUser = (userId) => users.get(userId) || null;

async function setGuild(guildId, prefix) {
    if (!prefix) { guilds.delete(guildId); return GuildPrefix.destroy({ where: { guildId } }); }
    guilds.set(guildId, prefix);
    return GuildPrefix.upsert({ guildId, prefix });
}
async function setUser(userId, prefix) {
    if (!prefix) { users.delete(userId); return UserPrefix.destroy({ where: { userId } }); }
    users.set(userId, prefix);
    return UserPrefix.upsert({ userId, prefix });
}

/** A prefix is 1 to 5 characters without spaces. */
const valid = (v) => !!v && v.length <= 5 && !/\s/.test(v);

module.exports = { load, forGuild, forUser, setGuild, setUser, valid };
