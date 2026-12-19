// ─────────────────────────────────────────────────────────────
//  veil · roleplay/commands · rpleaderboard
//  The global roleplay ranking (every server together)
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder } = require('discord.js');
const { Op } = require('sequelize');
const ui = require('../../music/engine/ui');
const { RoleplayStat } = require('../../../core/database');
const { send, userOf } = require('../../../kit/reply');

const KINDS = { sent: 'Most actions sent', received: 'Most actions received' };
const medal = (n) => `**${n}.**`;

module.exports = {
    data: new SlashCommandBuilder().setName('rpleaderboard').setDescription('The global roleplay leaderboard')
        .addStringOption((o) => o.setName('type').setDescription('What to rank by (sent by default)').addChoices({ name: 'Sent', value: 'sent' }, { name: 'Received', value: 'received' })),
    name: 'rpleaderboard',
    aliases: ['rplb', 'rptop', 'rpstats'],
    usage: '[sent | received]',
    description: 'The global roleplay leaderboard',
    category: 'roleplay',

    async execute(src, args = []) {
        const slash = !!src.isChatInputCommand?.();
        const kind = ((slash ? src.options.getString('type') : args[0]) || 'sent').toLowerCase() === 'received' ? 'received' : 'sent';
        const me = userOf(src);

        const top = await RoleplayStat.findAll({ where: { [kind]: { [Op.gt]: 0 } }, order: [[kind, 'DESC']], limit: 10 });
        const mine = await RoleplayStat.findByPk(me.id);

        const lines = [];
        for (const [i, row] of top.entries()) {
            const user = src.client.users.cache.get(row.userId) || await src.client.users.fetch(row.userId).catch(() => null);
            lines.push(`${medal(i + 1)} **${user ? (user.globalName || user.username) : 'Unknown user'}** : ${row[kind].toLocaleString('en-US')}`);
        }

        let footer = 'Nobody has used a roleplay command yet';
        if (mine && mine[kind] > 0) {
            const ahead = await RoleplayStat.count({ where: { [kind]: { [Op.gt]: mine[kind] } } });
            footer = `You are number ${ahead + 1} with ${mine[kind].toLocaleString('en-US')}. Sent ${mine.sent.toLocaleString('en-US')}, received ${mine.received.toLocaleString('en-US')}.`;
        } else if (lines.length) footer = 'You are not on the board yet, try `hug` on someone';

        const c = ui.box().addTextDisplayComponents(ui.text(`### Roleplay Leaderboard\n-# ${KINDS[kind]}, across every server`))
            .addSeparatorComponents(ui.divider())
            .addTextDisplayComponents(ui.text(lines.length ? lines.join('\n') : 'Nothing here yet.'))
            .addSeparatorComponents(ui.divider())
            .addTextDisplayComponents(ui.text(`-# ${footer}`));
        return send(src, { components: [c], flags: ui.V2_FLAGS });
    },
};
