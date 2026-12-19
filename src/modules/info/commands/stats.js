// ─────────────────────────────────────────────────────────────
//  veil · info/commands · stats
//  The bot at a glance: reach, what is playing now, and what it runs on
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, SectionBuilder, ThumbnailBuilder } = require('discord.js');
const ui = require('../../music/engine/ui');
const { send } = require('../../../kit/reply');
const { inviteUrl } = require('../../../kit/invite');
const config = require('../../../core/config');
const pkg = require('../../../../package.json');

const n = (v) => Number(v).toLocaleString('en-US');
const b = (v) => `**${n(v)}**`;
const MILESTONES = [100, 250, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];

function span(ms) {
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

module.exports = {
    data: new SlashCommandBuilder().setName('stats').setDescription('See how veil is doing'),
    name: 'stats',
    aliases: ['botinfo', 'about', 'bi'],
    description: 'See how veil is doing',
    category: 'general',

    async execute(src) {
        const { client } = src;
        const guilds = client.guilds.cache;
        const servers = guilds.size;
        const people = guilds.reduce((sum, g) => sum + (g.memberCount || 0), 0);
        const week = guilds.filter((g) => g.joinedTimestamp > Date.now() - 7 * 864e5).size;
        const day = guilds.filter((g) => g.joinedTimestamp > Date.now() - 864e5).size;

        const players = [...(client.poru?.players?.values() || [])].filter((p) => p.currentTrack || p.isPlaying);
        const listeners = players.reduce((sum, p) => sum + (client.channels.cache.get(p.voiceChannel)?.members?.filter((m) => !m.user.bot).size || 0), 0);
        const queued = players.reduce((sum, p) => sum + p.queue.length, 0);
        const nodes = [...(client.poru?.nodes?.values() || [])];
        const online = nodes.filter((x) => x.isConnected ?? x.connected).length;

        const next = MILESTONES.find((m) => m > servers) ?? servers;
        const made = Math.floor(client.user.createdTimestamp / 1000);

        const head = `## ${client.user.displayName ?? 'Veil'}\n-# Music, by slash command`;
        const reach = [
            '-# Reach',
            `${b(servers)} servers · ${b(people)} people`,
            `${b(week)} joined this week · ${b(day)} today`,
        ];
        const live = [
            '-# Right now',
            players.length ? `Playing in ${b(players.length)} ${players.length === 1 ? 'server' : 'servers'} for ${b(listeners)} ${listeners === 1 ? 'listener' : 'listeners'}` : 'Nothing is playing',
            client.poru ? `${b(queued)} songs queued · ${b(online)} of ${b(nodes.length)} audio nodes online` : 'Music is not set up',
        ];
        const under = [
            '-# Under the hood',
            `Up for **${span(client.uptime)}** · Ping **${Math.round(client.ws.ping)}ms**`,
            `Memory **${Math.round(process.memoryUsage().rss / 1048576)} MB** · ${b(client.commands.size)} commands`,
            `discord.js **${require('discord.js').version}** · Node **${process.versions.node}** · veil **${pkg.version}**`,
        ];

        const c = ui.box();
        c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(ui.text(head))
            .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 256 }))));
        c.addTextDisplayComponents(ui.text(reach.join('\n')), ui.text(live.join('\n')), ui.text(under.join('\n')));
        c.addTextDisplayComponents(ui.text(`> Around since <t:${made}:D>\n> -# ${next > servers ? `Next milestone **${n(next)}** servers, **${n(next - servers)}** to go` : 'Every milestone reached'}`));

        const buttons = [new ButtonBuilder().setLabel('Invite').setStyle(ButtonStyle.Link).setURL(inviteUrl(client))];
        if (config.SUPPORT_URL) buttons.push(new ButtonBuilder().setLabel('Support').setStyle(ButtonStyle.Link).setURL(config.SUPPORT_URL));
        return send(src, { components: [c, new ActionRowBuilder().addComponents(buttons)], flags: ui.V2_FLAGS });
    },
};
