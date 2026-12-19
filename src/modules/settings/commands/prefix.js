// ─────────────────────────────────────────────────────────────
//  veil · settings/commands · prefix
//  The server's prefix (Manage Server) and a personal one that works everywhere
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const ui = require('../../music/engine/ui');
const prefixes = require('../prefixes');
const config = require('../../../core/config');
const { send, fail, say, isSlash, userOf } = require('../../../kit/reply');

const value = (src, args) => (isSlash(src) ? src.options.getString('value') : args[0]) || null;
const option = (o) => o.setName('value').setDescription('The new prefix, or reset').setRequired(false);

const prefix = {
    data: new SlashCommandBuilder().setName('prefix').setDescription("Show or change this server's prefix").setContexts(0).addStringOption(option),
    name: 'prefix',
    aliases: [],
    usage: '[new prefix | reset]',
    description: "Show or change this server's prefix",
    category: 'settings',

    async execute(src, args = []) {
        if (!src.guild) return fail(src, 'this only works in a server');
        const v = value(src, args);
        const current = prefixes.forGuild(src.guild.id);
        if (!v) return say(src, `My prefix in this server is \`${current}\``);

        if (!src.member.permissions.has(PermissionFlagsBits.ManageGuild)) return fail(src, 'you need the **Manage Server** permission to change the prefix');
        if (v.toLowerCase() === 'reset') { await prefixes.setGuild(src.guild.id, null); return send(src, ui.ok(`prefix is back to \`${config.PREFIX}\``)); }
        if (!prefixes.valid(v)) return fail(src, 'a prefix is up to 5 characters with no spaces');
        await prefixes.setGuild(src.guild.id, v);
        return send(src, ui.ok(`my prefix in this server is now \`${v}\``));
    },
};

const selfprefix = {
    data: new SlashCommandBuilder().setName('selfprefix').setDescription('Set a prefix only you can use, in every server').addStringOption(option),
    name: 'selfprefix',
    aliases: ['sp'],
    usage: '[new prefix | reset]',
    description: 'Set a prefix only you can use, in every server',
    category: 'settings',

    async execute(src, args = []) {
        const user = userOf(src);
        const v = value(src, args);
        const current = prefixes.forUser(user.id);
        if (!v) return say(src, current ? `Your self prefix is \`${current}\`. It works next to the server prefix.` : 'You have no self prefix. Set one with `selfprefix <prefix>`.');

        if (v.toLowerCase() === 'reset') { await prefixes.setUser(user.id, null); return send(src, ui.ok('your self prefix was removed')); }
        if (!prefixes.valid(v)) return fail(src, 'a prefix is up to 5 characters with no spaces');
        await prefixes.setUser(user.id, v);
        return send(src, ui.ok(`your self prefix is now \`${v}\`, it works next to the server prefix`));
    },
};

module.exports = prefix;
module.exports.selfprefix = selfprefix;
