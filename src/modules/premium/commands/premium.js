// ─────────────────────────────────────────────────────────────
//  veil · premium/commands · premium
//  One plan per server that unlocks everything
//    status / redeem                      for server managers
//    avatar / banner / bio / name / reset the bot's own profile in this server (premium)
//    grant / revoke / code                for the bot owner (OWNER_IDS)
// ─────────────────────────────────────────────────────────────

const dns = require('dns').promises;
const net = require('net');
const { SlashCommandBuilder, PermissionFlagsBits, Routes } = require('discord.js');
const ui = require('../../music/engine/ui');
const premium = require('../store');
const prefixes = require('../../settings/prefixes');
const { ref } = require('../../../kit/slash');
const { send, fail, isSlash, userOf } = require('../../../kit/reply');

const text = (name, description, max) => (o) => o.setName(name).setDescription(description).setRequired(true).setMaxLength(max);
const data = new SlashCommandBuilder().setName('premium').setDescription('Premium for this server').setContexts(0)
    .addSubcommand((s) => s.setName('status').setDescription('See what premium includes and if it is active'))
    .addSubcommand((s) => s.setName('redeem').setDescription('Activate premium with a code').addStringOption(text('code', 'Your premium code', 40)))
    .addSubcommand((s) => s.setName('avatar').setDescription("Change the bot's avatar in this server").addAttachmentOption((o) => o.setName('image').setDescription('PNG, JPG, GIF or WebP').setRequired(true)))
    .addSubcommand((s) => s.setName('banner').setDescription("Change the bot's banner in this server").addAttachmentOption((o) => o.setName('image').setDescription('PNG, JPG, GIF or WebP').setRequired(true)))
    .addSubcommand((s) => s.setName('bio').setDescription("Change the bot's bio in this server").addStringOption(text('text', 'The new bio', 190)))
    .addSubcommand((s) => s.setName('name').setDescription("Change the bot's name in this server").addStringOption(text('text', 'The new name', 32)))
    .addSubcommand((s) => s.setName('reset').setDescription("Put the bot's server profile back to normal"))
    .addSubcommand((s) => s.setName('grant').setDescription('Owner: give a server premium')
        .addStringOption(text('server', 'Server ID', 20)).addIntegerOption((o) => o.setName('days').setDescription('Leave empty for lifetime').setMinValue(1)))
    .addSubcommand((s) => s.setName('revoke').setDescription('Owner: remove premium from a server').addStringOption(text('server', 'Server ID', 20)))
    .addSubcommand((s) => s.setName('code').setDescription('Owner: create a redeem code').addIntegerOption((o) => o.setName('days').setDescription('Leave empty for lifetime').setMinValue(1)));

const card = (title, ...lines) => ({ components: [ui.box().addTextDisplayComponents(ui.text(`### ${title}\n${lines.join('\n')}`))], flags: ui.V2_FLAGS, allowedMentions: ui.NO_PINGS });
const until = (row) => (row.expiresAt ? `until <t:${Math.floor(new Date(row.expiresAt).getTime() / 1000)}:D>` : 'with no end date');
const canManage = (src) => premium.isOwner(userOf(src).id) || src.member?.permissions?.has(PermissionFlagsBits.ManageGuild);
const TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
const MAX_IMAGE = 8 * 1024 * 1024;

/** True for loopback, private, link-local and other addresses that must never be fetched. */
function isPrivate(ip) {
    if (net.isIPv6(ip)) {
        const v = ip.toLowerCase();
        if (v.startsWith('::ffff:')) return isPrivate(v.slice(7));
        return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
    }
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
        || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

/** Downloads an image (an attachment or a link) and returns it as a data URI. https only, no private addresses, 8 MB max. */
async function toDataUri(link) {
    let url;
    try { url = new URL(link); } catch { throw new Error('that is not a valid link'); }
    if (url.protocol !== 'https:') throw new Error('the image link must start with https://');
    const addresses = await dns.lookup(url.hostname, { all: true }).catch(() => []);
    if (!addresses.length || addresses.some((a) => isPrivate(a.address))) throw new Error('i can not download from that address');

    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!res?.ok) throw new Error('i could not download that image');
    const type = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (!TYPES.has(type)) throw new Error('that is not a png, jpg, gif or webp image');
    if (Number(res.headers.get('content-length')) > MAX_IMAGE) throw new Error('that image is bigger than 8 MB');

    // read in pieces so a huge body is cut off instead of loaded into memory
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
        size += chunk.length;
        if (size > MAX_IMAGE) throw new Error('that image is bigger than 8 MB');
        chunks.push(chunk);
    }
    return `data:${type};base64,${Buffer.concat(chunks).toString('base64')}`;
}

function readArgs(src, sub, args) {
    if (isSlash(src)) {
        const o = src.options;
        return { code: o.getString('code'), text: o.getString('text'), image: o.getAttachment('image')?.url, server: o.getString('server'), days: o.getInteger('days') };
    }
    const num = (v) => parseInt(v, 10) || null;
    const rest = args.slice(1).join(' ').trim();
    return {
        code: args[1], text: rest, server: args[1], days: num(sub === 'code' ? args[1] : args[2]),
        image: src.attachments?.first()?.url || args[1],
    };
}

/** Edits the bot's own member profile in a server. */
const editProfile = (guild, body) => guild.client.rest.patch(Routes.guildMember(guild.id, '@me'), { body });

module.exports = {
    data,
    name: 'premium',
    aliases: ['plan'],
    usage: '<status | redeem | avatar | banner | bio | name | reset>',
    description: 'Premium for this server',
    category: 'settings',

    async execute(src, args = []) {
        const sub = (isSlash(src) ? src.options.getSubcommand() : args[0] || 'status').toLowerCase();
        const a = readArgs(src, sub, args);
        const guild = src.guild;
        const owner = premium.isOwner(userOf(src).id);
        const prefix = guild ? prefixes.forGuild(guild.id) : ',';

        if (['grant', 'revoke', 'code'].includes(sub)) {
            if (!owner) return fail(src, 'only the bot owner can do that');
            if (sub === 'code') {
                const code = await premium.createCode(a.days, userOf(src).id);
                return send(src, card('Premium code', `\`${code}\``, `${a.days ? `Lasts ${a.days} days once redeemed` : 'Lifetime'}. Redeem it with ${ref(src.client, 'premium')}`));
            }
            if (!/^\d{17,20}$/.test(a.server || '')) return fail(src, 'give a valid server ID');
            if (sub === 'revoke') { await premium.revoke(a.server); return send(src, ui.ok(`premium removed from \`${a.server}\``)); }
            const row = await premium.grant(a.server, a.days, userOf(src).id);
            return send(src, ui.ok(`premium is active for \`${a.server}\` ${until(row)}`));
        }

        if (!guild) return fail(src, 'this only works in a server');
        const row = premium.get(guild.id);

        if (sub === 'status') {
            return send(src, card('Premium',
                row ? `Active ${until(row)}` : 'Not active on this server',
                '',
                '**Included**',
                '24/7 mode',
                'Custom avatar, banner, bio and name for the bot in your server',
                '',
                row ? `-# Customise with ${ref(src.client, 'premium')}: avatar, banner, bio or name` : `-# Activate with ${ref(src.client, 'premium')} redeem`));
        }

        if (!canManage(src)) return fail(src, 'you need the **Manage Server** permission for that');

        if (sub === 'redeem') {
            if (!a.code) return fail(src, `usage: \`${prefix}premium redeem <code>\``);
            const made = await premium.redeem(a.code, guild.id, userOf(src).id);
            return made ? send(src, ui.ok(`premium is now active ${until(made)}`)) : fail(src, 'that code is not valid or was already used');
        }

        if (!['avatar', 'banner', 'bio', 'name', 'reset'].includes(sub)) return fail(src, `usage: \`${prefix}premium <status | redeem | avatar | banner | bio | name | reset>\``);
        if (!row) return send(src, ui.warn(`This needs premium. See ${ref(src.client, 'premium')}`));

        // the profile edits can take a moment (downloading, then Discord), so slash commands defer first
        if (isSlash(src)) await src.deferReply();
        const answer = (payload) => (isSlash(src) ? src.editReply(payload) : src.reply(payload));
        try {
            if (sub === 'reset') {
                await editProfile(guild, { nick: null, avatar: null, banner: null, bio: null });
                return answer(ui.ok("the bot's profile in this server is back to normal"));
            }
            if (sub === 'avatar' || sub === 'banner') {
                if (!a.image) return answer(ui.fail(`attach an image or give a link: \`${prefix}premium ${sub} <image>\``));
                await editProfile(guild, { [sub]: await toDataUri(a.image) });
                return answer(ui.ok(`the ${sub} was updated`));
            }
            const value = (a.text || '').trim();
            if (!value) return answer(ui.fail(`usage: \`${prefix}premium ${sub} <text>\``));
            if (sub === 'name') {
                if (value.length > 32) return answer(ui.fail('a name can be up to 32 characters'));
                await editProfile(guild, { nick: value });
            } else {
                if (value.length > 190) return answer(ui.fail('a bio can be up to 190 characters'));
                await editProfile(guild, { bio: value });
            }
            return answer(ui.ok(`the ${sub} was updated`));
        } catch (e) {
            return answer(ui.fail(e.rawError?.message || e.message || 'discord did not accept that'));
        }
    },
};

