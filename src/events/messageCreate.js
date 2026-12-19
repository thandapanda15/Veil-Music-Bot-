// ─────────────────────────────────────────────────────────────
//  veil · events · messageCreate
// ─────────────────────────────────────────────────────────────

const ui = require('../modules/music/engine/ui');
const prefixes = require('../modules/settings/prefixes');
const { printError } = require('../core/logger');
const cooldown = require('../kit/cooldown');

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        if (message.author.bot || !message.guild) return undefined;

        const { client } = message;
        const own = prefixes.forGuild(message.guild.id);
        const self = prefixes.forUser(message.author.id);

        // only the bot was mentioned: tell people how to use it, as a plain message
        if (new RegExp(`^<@!?${client.user.id}>$`).test(message.content.trim())) {
            return message.reply(ui.statusPayload(`My prefix for this server is \`${own}\` or \`/\`\n-# Start with ${require('../kit/slash').ref(client, 'play')} or ${require('../kit/slash').ref(client, 'help')}`)).catch(() => {});
        }

        // the server prefix, the person's own prefix, or a mention: the longest match wins
        const text = message.content;
        const mention = text.match(new RegExp(`^<@!?${client.user.id}>\\s*`))?.[0];
        const candidates = [mention, own, self].filter(Boolean).filter((p) => text.toLowerCase().startsWith(p.toLowerCase()));
        if (!candidates.length) return undefined;
        const prefix = candidates.sort((a, b) => b.length - a.length)[0];

        const [word, ...args] = text.slice(prefix.length).trim().split(/\s+/);
        if (!word) return undefined;
        const name = word.toLowerCase();
        const cmd = client.commands.get(name) || client.commands.get(client.aliases.get(name));
        if (!cmd) return undefined;

        if (!cooldown.take(message.author.id)) return undefined;   // too fast: ignore quietly

        message.invokedAs = name;
        message.usedPrefix = prefix === mention ? own : prefix;
        try {
            await cmd.execute(message, args);
        } catch (e) {
            printError(`${own}${cmd.name}: ${e.stack || e.message}`);
            message.reply(ui.fail('something went wrong running that command')).catch(() => {});
        }
        return undefined;
    },
};
