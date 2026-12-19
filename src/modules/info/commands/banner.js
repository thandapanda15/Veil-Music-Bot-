// ─────────────────────────────────────────────────────────────
//  veil · info/commands · banner
//  A member's profile banner
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ui = require('../../music/engine/ui');
const { send, fail, pickUser } = require('../../../kit/reply');

module.exports = {
    data: new SlashCommandBuilder().setName('banner').setDescription("Show someone's profile banner")
        .addUserOption((o) => o.setName('user').setDescription('Whose banner (you by default)')),
    name: 'banner',
    aliases: ['bn'],
    description: "Show someone's profile banner",
    category: 'general',

    async execute(src, args = []) {
        const picked = await pickUser(src, args[0]);
        if (!picked) return fail(src, 'i could not find that user');
        const user = await picked.fetch(true).catch(() => picked);   // the banner is only sent when the user is fetched
        const url = user.bannerURL({ size: 1024 });
        if (!url) return fail(src, `**${user.globalName || user.username}** has no banner`);

        const c = ui.box()
            .addTextDisplayComponents(ui.text(`### ${user.globalName || user.username}'s banner`))
            .addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(url)))
            .addActionRowComponents(new ActionRowBuilder().addComponents(
                ...['png', 'jpg', 'webp'].map((f) => new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(f.toUpperCase()).setURL(url.replace(/\.(webp|png|jpg|jpeg|gif)/, `.${f}`))),
            ));
        return send(src, { components: [c], flags: ui.V2_FLAGS });
    },
};
