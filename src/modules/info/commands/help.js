// ─────────────────────────────────────────────────────────────
//  veil · info/commands · help
//  A short list per category, with pages when a list is long
//    help              the menu
//    help <command>    one command
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, SectionBuilder } = require('discord.js');
const ui = require('../../music/engine/ui');
const { send, userOf, fail } = require('../../../kit/reply');
const prefixes = require('../../settings/prefixes');
const { ref } = require('../../../kit/slash');
const { parseEmoji } = require('../../../kit/emoji');
const emojis = require('../../../kit/emojiMap');
const { inviteUrl } = require('../../../kit/invite');

const PER_PAGE = 8;
const CATEGORIES = [
    { key: 'music', name: 'Music', cmds: ['play', 'pause', 'resume', 'skip', 'skipto', 'back', 'stop', 'replay', 'seek', 'forward', 'backward', 'join', 'disconnect'] },
    { key: 'queue', name: 'Queue', cmds: ['queue', 'nowplaying', 'move', 'remove', 'clearqueue', 'shuffle', 'loop', 'autoplay'] },
    { key: 'sound', name: 'Sound', cmds: ['volume', 'filter', 'lyrics'] },
    { key: 'library', name: 'Library', cmds: ['like', 'favorite', 'playlist', '247'] },
    { key: 'roleplay', name: 'Roleplay', cmds: ['roleplay', 'rpleaderboard'], actions: true },
    { key: 'info', name: 'Info', cmds: ['stats', 'avatar', 'banner', 'serverinfo', 'ping', 'invite', 'help'] },
    { key: 'settings', name: 'Settings', cmds: ['prefix', 'selfprefix', 'premium'] },
];
const START = ['play', 'queue', 'nowplaying', 'playlist'];

/** The menu icon of a category (help_music, help_home ...). Not set in emojis.json, no icon. */
const iconOf = (key) => parseEmoji(emojis[`help_${key}`]);

const slashOf = (client, cmd) => (cmd.data ? ref(client, cmd.data.name) : `\`${cmd.name}\``);

/** One line per way to run a command: its subcommands when it has them, each one clickable. */
function entries(client, cmd) {
    const json = cmd.data?.toJSON?.();
    if (!json) return [{ text: `\`${cmd.name}\``, about: cmd.description }];
    const subs = (json.options || []).filter((o) => o.type === 1);
    if (!subs.length) return [{ text: ref(client, json.name), about: json.description }];
    return subs.map((o) => ({ text: ref(client, `${json.name} ${o.name}`), about: o.description }));
}

const bullet = (e) => `- ${e.text} : ${e.about}`;

function lines(client, cat) {
    const out = cat.cmds.map((n) => client.commands.get(n)).filter(Boolean).flatMap((c) => entries(client, c)).map(bullet);
    if (cat.actions) {
        const actions = require('../../roleplay/actions').names;
        out.push(`- Actions, used as commands: ${actions.map((n) => `\`${n}\``).join(' ')}`);
    }
    return out;
}

function menu(client, key) {
    const home = { label: 'Home', value: 'home', description: 'Back to the overview', default: !key };
    const options = [home, ...CATEGORIES.map((x) => ({
        label: x.name, value: x.key, default: x.key === key,
        description: `${x.cmds.filter((n) => client.commands.has(n)).length} commands`,
    }))];
    for (const o of options) { const e = iconOf(o.value); if (e) o.emoji = e; }   // no emoji set: plain text only
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId('help_category')
            .setPlaceholder(key ? CATEGORIES.find((x) => x.key === key).name : 'Select a category…').addOptions(options),
    );
}

function render({ client, prefix, key, page, cmd }) {
    const c = ui.box();
    let pages = 1;
    if (cmd) {
        const out = [`### ${cmd.name}`, `**${cmd.description}**`, '', ...entries(client, cmd).map(bullet), '',
            `-# Prefix: ${prefix}${cmd.name}${cmd.usage ? ` ${cmd.usage}` : ''}${cmd.aliases?.length ? `, aliases ${cmd.aliases.join(', ')}` : ''}`];
        c.addTextDisplayComponents(ui.text(out.join('\n')));
    } else if (!key) {
        const total = CATEGORIES.reduce((n, x) => n + x.cmds.filter((m) => client.commands.has(m)).length, 0);
        const start = START.map((n) => client.commands.get(n)).filter(Boolean).map((m) => bullet({ text: slashOf(client, m), about: m.description }));
        const head = `## ${client.user.displayName ?? 'Veil'}\n**Music, by slash command.**\n-# ${total} commands in ${CATEGORIES.length} categories`;
        c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(ui.text(head))
            .setThumbnailAccessory(new (require('discord.js').ThumbnailBuilder)().setURL(client.user.displayAvatarURL({ size: 256 }))));
        c.addSeparatorComponents(ui.divider());
        c.addTextDisplayComponents(ui.text(`**Start here**\n${start.join('\n')}`));
    } else {
        const cat = CATEGORIES.find((x) => x.key === key);
        const all = lines(client, cat);
        pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
        page = Math.min(page, pages - 1);
        c.addTextDisplayComponents(ui.text(`### ${cat.name} Commands`));
        c.addSeparatorComponents(ui.divider());
        c.addTextDisplayComponents(ui.text(all.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).join('\n')));
    }

    c.addActionRowComponents(menu(client, key));
    if (pages > 1) {
        c.addActionRowComponents(new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('help_prev').setLabel('Previous').setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
            new ButtonBuilder().setCustomId('help_page').setLabel(`${page + 1} of ${pages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
            new ButtonBuilder().setCustomId('help_next').setLabel('Next').setStyle(ButtonStyle.Secondary).setDisabled(page >= pages - 1),
        ));
    }
    c.addSeparatorComponents(ui.divider());
    c.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(ui.text(`-# Use ${ref(client, 'help')} command for details about a specific command`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Invite').setStyle(ButtonStyle.Link).setURL(inviteUrl(client))));
    return { view: { components: [c], flags: ui.V2_FLAGS, allowedMentions: ui.NO_PINGS }, page };
}

module.exports = {
    data: new SlashCommandBuilder().setName('help').setDescription('See what veil can do')
        .addStringOption((o) => o.setName('command').setDescription('A command to look at').setAutocomplete(true)),
    name: 'help',
    aliases: ['h', 'commands'],
    usage: '[command]',
    description: 'See what veil can do',

    async autocomplete(i) {
        const q = i.options.getFocused().toLowerCase();
        return i.respond([...i.client.commands.keys()].filter((n) => n.startsWith(q)).slice(0, 25).map((n) => ({ name: n, value: n }))).catch(() => {});
    },

    async execute(src, args = []) {
        const { client } = src;
        const user = userOf(src);
        const slash = !!src.isChatInputCommand?.();
        const state = { client, prefix: src.usedPrefix || (src.guild ? prefixes.forGuild(src.guild.id) : ','), key: null, page: 0, cmd: null };

        const wanted = (slash ? src.options.getString('command') : args[0])?.toLowerCase();
        if (wanted) {
            state.cmd = client.commands.get(wanted) || client.commands.get(client.aliases.get(wanted));
            if (!state.cmd) return fail(src, `there is no command called ${wanted}`);
        }

        const sent = await send(src, render(state).view);
        const message = slash ? await src.fetchReply() : sent;
        if (!message) return undefined;

        const col = message.createMessageComponentCollector({ time: 300000 });
        col.on('collect', async (i) => {
            if (i.user.id !== user.id) return i.reply({ ...ui.fail('this menu is for someone else, run help yourself'), flags: ui.V2_FLAGS | 64 }).catch(() => {});
            if (i.customId === 'help_category') { state.key = i.values[0] === 'home' ? null : i.values[0]; state.page = 0; state.cmd = null; }
            else if (i.customId === 'help_prev') state.page -= 1;
            else if (i.customId === 'help_next') state.page += 1;
            const r = render(state);
            state.page = r.page;
            return i.update(r.view).catch(() => {});
        });
        return undefined;
    },
};
