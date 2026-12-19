// ─────────────────────────────────────────────────────────────
//  veil · events · ready
// ─────────────────────────────────────────────────────────────

const config = require('../core/config');
const { printSuccess, printError } = require('../core/logger');

module.exports = {
    name: 'clientReady',
    once: true,
    async execute(client) {
        printSuccess(`Logged in as ${client.user.tag}`);
        require('../kit/status').start(client);

        const body = [...client.commands.values()].filter((c) => c.data).map((c) => c.data.toJSON());
        try {
            const done = config.DEV_GUILD_ID ? await client.application.commands.set(body, config.DEV_GUILD_ID) : await client.application.commands.set(body);
            client.slashIds = new Map([...done.values()].map((c) => [c.name, c.id]));   // lets help show clickable /commands
            printSuccess(`Registered ${body.length} slash commands${config.DEV_GUILD_ID ? ' (dev server only)' : ''}`);
        } catch (e) {
            printError(`Could not register slash commands: ${e.message}`);
            const have = await client.application.commands.fetch().catch(() => null);
            if (have) client.slashIds = new Map([...have.values()].map((c) => [c.name, c.id]));
        }

        require('../modules/music/engine').start(client);
    },
};
