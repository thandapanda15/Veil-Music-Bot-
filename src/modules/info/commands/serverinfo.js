// ─────────────────────────────────────────────────────────────
//  veil · info/commands · serverinfo
//  The basics about the current server
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ChannelType, GuildVerificationLevel } = require('discord.js');
const ui = require('../../music/engine/ui');
const { send, fail } = require('../../../kit/reply');

const VERIFY = { [GuildVerificationLevel.None]: 'None', [GuildVerificationLevel.Low]: 'Low', [GuildVerificationLevel.Medium]: 'Medium', [GuildVerificationLevel.High]: 'High', [GuildVerificationLevel.VeryHigh]: 'Highest' };
const ts = (d, style = 'D') => `<t:${Math.floor(d.getTime() / 1000)}:${style}>`;

module.exports = {
    data: new SlashCommandBuilder().setName('serverinfo').setDescription('Show information about this server').setContexts(0),
    name: 'serverinfo',
    aliases: ['si', 'guildinfo', 'server'],
    description: 'Show information about this server',
    category: 'general',

    async execute(src) {
        const guild = src.guild;
        if (!guild) return fail(src, 'this only works in a server');
        await guild.members.fetch({ user: guild.ownerId }).catch(() => {});
        await guild.channels.fetch().catch(() => {});

        const channels = guild.channels.cache;
        const count = (...types) => channels.filter((ch) => types.includes(ch.type)).size;
        const bots = guild.members.cache.filter((m) => m.user.bot).size;

        const body =
            `### ${guild.name}\n` +
            `${guild.description ? `${guild.description}\n` : ''}` +
            `> - **Owner:** <@${guild.ownerId}>\n` +
            `> - **Created:** ${ts(guild.createdAt)} (${ts(guild.createdAt, 'R')})\n` +
            `> - **Members:** ${guild.memberCount.toLocaleString('en-US')}${bots ? ` (${bots} bots cached)` : ''}\n` +
            `> - **Channels:** ${channels.size} — ${count(ChannelType.GuildText, ChannelType.GuildAnnouncement)} text, ${count(ChannelType.GuildVoice, ChannelType.GuildStageVoice)} voice, ${count(ChannelType.GuildCategory)} categories\n` +
            `> - **Roles:** ${guild.roles.cache.size - 1}\n` +
            `> - **Emojis:** ${guild.emojis.cache.size} · **Stickers:** ${guild.stickers.cache.size}\n` +
            `> - **Boosts:** ${guild.premiumSubscriptionCount || 0} (level ${guild.premiumTier})\n` +
            `> - **Verification:** ${VERIFY[guild.verificationLevel] ?? 'Unknown'}`;

        const c = ui.box();
        const icon = guild.iconURL({ size: 256 });
        if (icon) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(ui.text(body)).setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)));
        else c.addTextDisplayComponents(ui.text(body));
        const banner = guild.bannerURL({ size: 1024 });
        if (banner) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(banner)));
        c.addSeparatorComponents(ui.divider()).addTextDisplayComponents(ui.text(`-# ID ${guild.id}`));
        return send(src, { components: [c], flags: ui.V2_FLAGS });
    },
};
