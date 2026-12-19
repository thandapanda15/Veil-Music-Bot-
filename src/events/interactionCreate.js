// ─────────────────────────────────────────────────────────────
//  veil · events · interactionCreate
// ─────────────────────────────────────────────────────────────

const ui = require('../modules/music/engine/ui');
const { printError } = require('../core/logger');
const cooldown = require('../kit/cooldown');

module.exports = {
    name: 'interactionCreate',
    async execute(i) {
        if (i.isAutocomplete()) return i.client.commands.get(i.commandName)?.autocomplete?.(i).catch(() => {});
        if (i.isButton() && i.customId.startsWith('rp_back_')) return require('../modules/roleplay/actions').handleBack(i);
        if (!i.isChatInputCommand()) return undefined;

        const cmd = i.client.commands.get(i.commandName);
        if (!cmd) return undefined;
        if (!cooldown.take(i.user.id)) return i.reply({ ...ui.fail('slow down a little, try again in a second'), flags: ui.V2_FLAGS | 64 }).catch(() => {});
        try {
            await cmd.execute(i);
        } catch (e) {
            printError(`/${i.commandName}: ${e.stack || e.message}`);
            const body = { ...ui.fail('something went wrong running that command'), flags: ui.V2_FLAGS | 64 };
            if (i.deferred || i.replied) await i.followUp(body).catch(() => {});
            else await i.reply(body).catch(() => {});
        }
        return undefined;
    },
};
