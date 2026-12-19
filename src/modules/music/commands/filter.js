// ─────────────────────────────────────────────────────────────
//  veil · music/commands · filter
//  A bare drop-down: a small line of text and the menu, nothing else
// ─────────────────────────────────────────────────────────────

const { ActionRowBuilder, StringSelectMenuBuilder, ComponentType } = require('discord.js');
const { command } = require('../engine/kit');

const FILTERS = [
    ['nightcore', 'Nightcore'], ['vaporwave', 'Vaporwave'], ['bassboost', 'Bass boost'], ['eightD', '8D'], ['karaoke', 'Karaoke'],
    ['vibrato', 'Vibrato'], ['tremolo', 'Tremolo'], ['slowed', 'Slowed'], ['distortion', 'Distortion'], ['pop', 'Pop'], ['soft', 'Soft'],
];
const POP = [[1, 0.35], [2, 0.25], [3, 0], [4, -0.25], [5, -0.3], [6, -0.2], [7, -0.1], [8, 0.15], [9, 0.25]];
const SOFT = [...Array(8).keys()].map((b) => [b, 0]).concat([8, 9, 10, 11, 12, 13].map((b) => [b, -0.25]));
const eq = (pairs) => pairs.map(([band, gain]) => ({ band, gain }));

function apply(f, id) {
    switch (id) {
        case 'nightcore': return f.setNightcore(true);
        case 'vaporwave': return f.setVaporwave(true);
        case 'bassboost': return f.setBassboost(true);
        case 'eightD': return f.set8D(true);
        case 'karaoke': return f.setKaraoke(true);
        case 'vibrato': return f.setVibrato(true);
        case 'tremolo': return f.setTremolo(true);
        case 'slowed': return f.setSlowmode(true);
        case 'distortion': return f.setDistortion(true);
        case 'pop': return f.setEqualizer(eq(POP));
        case 'soft': return f.setEqualizer(eq(SOFT));
        default: return null;
    }
}

module.exports = command({
    name: 'filter',
    aliases: ['filters', 'fx'],
    description: 'Pick an audio filter',
    guard: { player: true, control: true },
    async run(ctx, _p, player) {
        const { customFilter } = require('poru');
        if (!(player.filters instanceof customFilter)) player.filters = new customFilter(player);

        const menu = new StringSelectMenuBuilder().setCustomId('filter_pick').setPlaceholder('Choose a filter')
            .addOptions([...FILTERS.map(([value, label]) => ({ label, value })), { label: 'Turn all filters off', value: 'reset' }]);
        const msg = await ctx.respond({ content: '-# Choose a filter to apply to the music', components: [new ActionRowBuilder().addComponents(menu)], allowedMentions: { parse: [] } });

        const collector = msg.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 5 * 60 * 1000 });
        collector.on('collect', async (i) => {
            if (i.user.id !== ctx.user.id) return i.reply({ content: '**Only the person who ran the command can use this**', flags: 64 }).catch(() => {});
            const live = ctx.poru?.players?.get(ctx.guild.id);
            if (!live) return i.update({ content: '**The music has ended**', components: [] }).catch(() => {});
            if (!(live.filters instanceof customFilter)) live.filters = new customFilter(live);
            const id = i.values[0];
            try {
                if (id === 'reset') live.filters.clearFilters(true); else apply(live.filters, id);
                await live.filters.updateFilters();
                const label = FILTERS.find((f) => f[0] === id)?.[1];
                await i.update({ content: id === 'reset' ? '**All filters are off**' : `**${label} filter applied**`, components: [] });
            } catch (e) {
                await i.update({ content: '**Could not apply that filter**', components: [] }).catch(() => {});
            }
            collector.stop('done');
        });
        collector.on('end', (_c, reason) => { if (reason === 'time') msg.edit({ components: [] }).catch(() => {}); });
        return undefined;
    },
});
