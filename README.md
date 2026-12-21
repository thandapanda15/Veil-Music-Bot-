<div align="center">

# veil

### A modern Discord music bot powered by Lavalink

[![Developer](https://img.shields.io/badge/Developer-Thanda%20Panda-5865F2?style=for-the-badge&logo=github&logoColor=white)](https://github.com/thandapanda15)
[![Discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.js.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20.17%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Built by [Thanda Panda](https://github.com/thandapanda15)**

[Discord Support](YOUR_SERVER_INVITE) · [GitHub](https://github.com/thandapanda15)

</div>

---

# veil

> A Discord music bot maintained by **Thanda Panda**.

**Developer:** [Thanda Panda](https://github.com/thandapanda15)  
**GitHub:** [@thandapanda15](https://github.com/thandapanda15)  
**Discord Support Server:** `YOUR_SERVER_INVITE`

A music bot for Discord. Lavalink for audio, [discord.js](https://discord.js.org) v14 for the bot, Components V2 for the look.
Every command works as a **slash command** and as a **prefix command**, from the same file.

- Play from YouTube, Spotify links, SoundCloud and anything else your Lavalink node supports
- A now playing card with one row of controls, and an image card from `nowplaying`. Queue, lyrics, filters, volume, loop, autoplay and the rest are commands
- Liked songs, personal playlists (shareable), 24/7 mode with a voice channel status
- Roleplay GIF actions with a global leaderboard
- `avatar`, `banner`, `serverinfo`, `ping`, `help`
- Plain SQLite by default, PostgreSQL if you want it. No account, no key needed except your bot token.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/wrench.svg" width="20" height="20" alt=""> What you need
- Node.js 20.17 or newer
- A Discord bot token ([developer portal](https://discord.com/developers/applications)). Under **Bot**, turn on **Message Content Intent** for prefix commands, or set `MESSAGE_CONTENT=false` in `.env` to use slash commands only.
- A [Lavalink](https://github.com/lavalink-devs/Lavalink) v4 node you can reach (your own, or a public one)

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/rocket.svg" width="20" height="20" alt=""> Setup
```bash
git clone <this repository>
cd veil
npm install
cp .env.example .env     # then fill in DISCORD_TOKEN and the LAVALINK_* lines
npm start
```

Invite the bot with the `bot` and `applications.commands` scopes. It needs *View Channel*, *Send Messages*,
*Connect* and *Speak*. *Set Voice Channel Status* is optional (24/7 mode and the "Playing" status line use it).

Slash commands are registered when the bot starts. Set `DEV_GUILD_ID` in `.env` while testing to get them instantly in one server.

### 🖥️ On a panel without a terminal (Pterodactyl and similar)

Upload the files, make sure the start command is `node src/main.js` (or `npm start`), and put the values from `.env.example`
in the **Startup** variables or in a `.env` file. Dependencies install on start if your egg runs `npm install`.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/terminal.svg" width="20" height="20" alt=""> Commands
Prefix defaults to `,` (set the default with `PREFIX`). A server manager can change it for the server with `prefix <new>`, and anyone can add a personal prefix that works everywhere with `selfprefix <new>`. Mentioning the bot always works.

The bot's custom status comes from `STATUS` (several lines separated by `|` rotate, `{servers}` `{playing}` `{prefix}` are filled in). The now playing card takes its stripe colour from the cover.

| | |
|---|---|
| **Music** | `play` `pause` `resume` `skip` `skipto` `back` `stop` `replay` `seek` `forward` `backward` `join` `disconnect` |
| **Queue** | `queue` `nowplaying` `move` `remove` `clearqueue` `shuffle` `loop` `autoplay` |
| **Sound** | `volume` `filter` `lyrics` |
| **Library** | `like` `favorite` `playlist` `247` |
| **Roleplay** | `roleplay` (or each action on its own: `hug` `kiss` `pat` `wave` `dance` and more), `rpleaderboard` |
| **Information** | `avatar` `banner` `serverinfo` `stats` `ping` `help` |
| **Settings** | `prefix` `selfprefix` `premium` |

`help` shows the categories, `help <command>` shows one command.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/crown.svg" width="20" height="20" alt=""> Premium
One plan per server, and it includes everything: 24/7 mode and the bot's own profile in your server: avatar, banner, bio and name.
You hand it out yourself, nothing is sold through the bot.

1. Put your user ID in `OWNER_IDS`.
2. `premium grant <server id> [days]` activates a server directly (leave the days out for lifetime), `premium revoke <server id>` removes it.
3. `premium code [days]` creates a code. A server manager redeems it with `premium redeem <code>`.
4. Premium servers can use `premium avatar`, `premium banner`, `premium bio`, `premium name` and `premium reset`. Avatar and banner take an attached image or a link.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/smile.svg" width="20" height="20" alt=""> Emojis
Emojis are only used for the music buttons and for success, warning and error lines. The bot uploads them to itself
(as application emojis), so there is nothing to set up in a server:

1. Every picture in `/emojis` is named after its key (`music_play.png` is the key `music_play`).
2. On start-up, pictures that have no tag in `emojis/emojis.json` yet are uploaded and the tags are written to that file.
   `npm run emojis` does the same by hand, and `EMOJI_AUTO_UPLOAD=false` turns the automatic upload off.
3. To use your own, replace a picture in `/emojis` before the first start, or paste a full tag (`<:name:id>`) into `emojis/emojis.json`.

Keys: `success` `error` `warning` `music_note` `music_wave` `music_position` `music_requester` `music_previous` `music_pause` `music_skip`
`help_home` `help_music` `help_queue` `help_sound` `help_library` `help_roleplay` `help_info` `help_settings`.
A key without an emoji is simply left out, and buttons show a text label.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/palette.svg" width="20" height="20" alt=""> Colours
Containers have a white accent bar. Success, warning and error messages use soft pastel bars instead
(`SUCCESS`, `WARNING`, `ERROR` in `src/modules/music/engine/ui.js`).

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/folder-tree.svg" width="20" height="20" alt=""> Project layout
```
src/
  main.js                    start-up
  core/                      config, logger, database, command and event loader
  events/                    ready, interactionCreate, messageCreate, voiceStateUpdate
  kit/                       replies, slash links, invite, emoji lookup and upload, palette, status
  modules/
    music/
      commands/              play, queue, skip, loop ...
      engine/                player, now playing card, queue UI, lyrics, 24/7
    info/commands/           help, stats, ping, avatar, banner, serverinfo
    settings/                prefixes and their commands
    premium/                 premium store and command
    roleplay/                actions, leaderboard
  assets/fonts/              fonts for the image cards
emojis/                      emoji pictures and emojis.json
data/                        database, created on first start
```

To add a command, create a file in `src/modules/<feature>/commands/` that exports `data` (a `SlashCommandBuilder`), `name`, `aliases`,
`description` and `execute(source, args)`. `source` is either the interaction or the message. Music commands use the small
helper in `src/modules/music/engine/kit.js`, which builds both sides from one definition; `src/modules/music/commands/skip.js` is a good short example.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/messages-square.svg" width="20" height="20" alt=""> Community & Support
Need help, want to report a bug, or have a suggestion? Join the Discord support server:

- **Discord:** `YOUR_SERVER_INVITE`
- **GitHub:** https://github.com/thandapanda15

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/heart-handshake.svg" width="20" height="20" alt=""> Credits
- Created by **Cosmin**.
- The music system's design and command flow are based on **AeroX Music** by **Aether Development**, rebuilt here with
  Components V2, slash + prefix commands and a database layer of its own.
- Fonts: Montserrat, Courier Prime and Space Mono, each under the SIL Open Font License (see `src/assets/fonts`).
- Audio by [Lavalink](https://github.com/lavalink-devs/Lavalink) through [Poru](https://github.com/parasop/poru).
- Roleplay GIFs from [itsfizys/gifcdn](https://github.com/itsfizys/gifcdn).
- Lyrics from [lrclib.net](https://lrclib.net), [lyrics.ovh](https://lyrics.ovh) and, optionally, Genius.

## <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/file-text.svg" width="20" height="20" alt=""> License
MIT, see `LICENSE`. Check the licence of AeroX Music before redistributing the parts based on it.
