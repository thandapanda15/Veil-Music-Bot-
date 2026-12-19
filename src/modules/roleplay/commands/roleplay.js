// ─────────────────────────────────────────────────────────────
//  veil · roleplay/commands · roleplay
//  Anime GIF actions
//    slash   /roleplay love hug user:@someone
//    prefix  ,hug @someone   ,wave   ,roleplay kiss @someone   (also works as a reply to someone's message)
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder } = require('discord.js');
const rp = require('../actions');
const { send, fail } = require('../../../kit/reply');

// action names that are already used by another command
const RESERVED = new Set();
const clip = (t, n = 100) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** The target from a mention, an id, or the message being replied to. */
async function targetFrom(message, args) {
    const mention = message.mentions.users.first();
    if (mention) return mention;
    const id = args.find((a) => /^\d{17,20}$/.test(a));
    if (id) return message.client.users.fetch(id).catch(() => null);
    if (message.reference?.messageId) return (await message.fetchReference().catch(() => null))?.author || null;
    return null;
}

const data = new SlashCommandBuilder().setName('roleplay').setDescription('Send an anime GIF to someone');
for (const [group, list] of Object.entries(rp.groups)) {
    data.addSubcommandGroup((g) => {
        g.setName(group).setDescription(clip(rp.GROUP_INFO[group]));
        for (const action of list) {
            g.addSubcommand((s) => s.setName(action).setDescription(clip(`${rp.actions[action].solo.replace('{a}', 'You')}, or do it to someone`))
                .addUserOption((o) => o.setName('user').setDescription('Who to do it to (optional)')));
        }
        return g;
    });
}

module.exports = {
    data,
    name: 'roleplay',
    aliases: ['rp', ...rp.names.filter((n) => !RESERVED.has(n))],
    usage: '<action> [@user]',
    description: 'Send an anime GIF to someone',
    category: 'roleplay',

    async execute(src, args = []) {
        const slash = !!src.isChatInputCommand?.();
        let action; let target = null; let author;

        if (slash) {
            action = src.options.getSubcommand();
            target = src.options.getUser('user');
            author = src.user;
        } else {
            author = src.author;
            const used = (src.invokedAs || '').toLowerCase();
            const rest = [...args];
            if (!rp.actions[used] && rp.groups[(rest[0] || '').toLowerCase()]) rest.shift();   // ",rp love hug @user"
            action = rp.actions[used] ? used : (rest.shift() || '').toLowerCase();
            target = await targetFrom(src, rest);
        }

        if (!rp.actions[action]) {
            const hint = rp.names.filter((n) => n.startsWith(action.slice(0, 2))).slice(0, 8).map((n) => `\`${n}\``).join(', ');
            return fail(src, `i don't know that action${hint ? `, try ${hint}` : ''}`);
        }

        await send(src, rp.build(action, author, target));
        return rp.record(author, target).catch(() => {});
    },
};
