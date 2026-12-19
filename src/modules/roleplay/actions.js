// ─────────────────────────────────────────────────────────────
//  veil · roleplay · actions
//  GIFs come from https://github.com/itsfizys/gifcdn (thank you). Every action is one row in `actions`;
//  the command, its prefix aliases and the "back" buttons all read from it.
// ─────────────────────────────────────────────────────────────

const { MediaGalleryBuilder, MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ui = require('../music/engine/ui');
const { RoleplayStat } = require('../../core/database');

const CDN = 'https://raw.githubusercontent.com/itsfizys/gifcdn/main';

// count = number of GIFs in that folder. target / solo use {a} = author, {t} = target. back = the reply button label.
const actions = {
    hug: { count: 40, target: "{a} hugs {t}", solo: "{a} wants a hug", back: "Hug Back" },
    kiss: { count: 36, target: "{a} kisses {t}", solo: "{a} blows a kiss", back: "Kiss Back" },
    cuddle: { count: 29, target: "{a} cuddles {t}", solo: "{a} wants a cuddle", back: "Cuddle Back" },
    pat: { count: 27, target: "{a} pats {t}", solo: "{a} wants a pat", back: "Pat Back" },
    nuzzle: { count: 10, target: "{a} nuzzles {t}", solo: "{a} wants to nuzzle", back: "Nuzzle Back" },
    handhold: { count: 10, target: "{a} holds {t}'s hand", solo: "{a} wants to hold hands", back: "Hold Back" },
    airkiss: { count: 6, target: "{a} blows an air kiss to {t}", solo: "{a} blows an air kiss", back: "Blow One Back" },
    bite: { count: 20, target: "{a} bites {t}", solo: "{a} bites the air", back: "Bite Back" },
    tickle: { count: 9, target: "{a} tickles {t}", solo: "{a} wants to be tickled", back: "Tickle Back" },
    poke: { count: 17, target: "{a} pokes {t}", solo: "{a} pokes the air", back: "Poke Back" },
    slap: { count: 25, target: "{a} slaps {t}", solo: "{a} slaps the air", back: "Slap Back" },
    punch: { count: 15, target: "{a} punches {t}", solo: "{a} throws a punch", back: "Punch Back" },
    wave: { count: 22, target: "{a} waves at {t}", solo: "{a} waves", back: "Wave Back" },
    wink: { count: 32, target: "{a} winks at {t}", solo: "{a} winks", back: "Wink Back" },
    love: { count: 9, target: "{a} shows love to {t}", solo: "{a} is feeling the love", back: "Love Back" },
    blush: { count: 41, target: "{a} blushes around {t}", solo: "{a} is blushing" },
    brofist: { count: 9, target: "{a} gives {t} a brofist", solo: "{a} throws a brofist", back: "Brofist Back" },
    cheers: { count: 6, target: "{a} clinks glasses with {t}", solo: "{a} raises a glass", back: "Cheers Back" },
    cry: { count: 46, target: "{a} cries on {t}'s shoulder", solo: "{a} is crying" },
    laugh: { count: 17, target: "{a} laughs at {t}", solo: "{a} is laughing" },
    smile: { count: 20, target: "{a} smiles at {t}", solo: "{a} is smiling" },
    smug: { count: 21, target: "{a} gives {t} a smug look", solo: "{a} looks smug" },
    pout: { count: 29, target: "{a} pouts at {t}", solo: "{a} is pouting" },
    sad: { count: 5, target: "{a} is sad because of {t}", solo: "{a} is sad" },
    happy: { count: 15, target: "{a} is happy with {t}", solo: "{a} is happy" },
    shy: { count: 17, target: "{a} is shy around {t}", solo: "{a} is feeling shy" },
    scared: { count: 43, target: "{a} is scared of {t}", solo: "{a} is scared" },
    mad: { count: 25, target: "{a} is mad at {t}", solo: "{a} is mad" },
    nervous: { count: 18, target: "{a} is nervous around {t}", solo: "{a} is nervous" },
    stare: { count: 20, target: "{a} stares at {t}", solo: "{a} is staring", back: "Stare Back" },
    facepalm: { count: 5, target: "{a} facepalms at {t}", solo: "{a} facepalms" },
    shrug: { count: 3, target: "{a} shrugs at {t}", solo: "{a} shrugs" },
    sigh: { count: 8, target: "{a} sighs at {t}", solo: "{a} sighs" },
    yay: { count: 10, target: "{a} cheers for {t}", solo: "{a} says yay" },
    dance: { count: 33, target: "{a} dances with {t}", solo: "{a} is dancing", back: "Dance Too" },
    sing: { count: 19, target: "{a} sings to {t}", solo: "{a} is singing" },
    sleep: { count: 34, target: "{a} sleeps next to {t}", solo: "{a} is sleeping" },
    sip: { count: 12, target: "{a} sips tea with {t}", solo: "{a} sips their drink" },
    celebrate: { count: 7, target: "{a} celebrates with {t}", solo: "{a} is celebrating", back: "Celebrate Too" },
    headbang: { count: 8, target: "{a} headbangs with {t}", solo: "{a} is headbanging", back: "Headbang Too" },
    clap: { count: 8, target: "{a} claps for {t}", solo: "{a} is clapping" },
};

const names = Object.keys(actions);
const groups = {
    love: ['hug', 'kiss', 'cuddle', 'pat', 'nuzzle', 'handhold', 'airkiss', 'bite', 'tickle', 'poke', 'slap', 'punch', 'wave', 'wink', 'love', 'blush', 'brofist', 'cheers'],
    mood: ['cry', 'laugh', 'smile', 'smug', 'pout', 'sad', 'happy', 'shy', 'scared', 'mad', 'nervous', 'stare', 'facepalm', 'shrug', 'sigh', 'yay'],
};
const used = new Set(Object.values(groups).flat());
groups.fun = names.filter((n) => !used.has(n));
const GROUP_INFO = { love: 'Hugs, kisses and other things you do to someone', mood: 'Feelings and reactions', fun: 'Dancing, singing and everything else' };

const nameOf = (u) => u.displayName ?? u.username;
const fill = (tpl, actor, target) => tpl.replace(/\{a\}/g, `**${nameOf(actor)}**`).replace(/\{t\}/g, target ? `**${nameOf(target)}**` : '');
const gifFor = (action) => `${CDN}/${action}/${Math.floor(Math.random() * actions[action].count) + 1}.gif`;

// keep the GIF counts fresh without a redeploy: index.json is read once an hour
let lastSync = 0;
async function syncCounts() {
    if (Date.now() - lastSync < 36e5) return;
    lastSync = Date.now();
    try {
        const res = await fetch(`${CDN}/index.json`, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return;
        const data = await res.json();
        for (const [k, n] of Object.entries(data.categories || {})) if (actions[k] && Number.isInteger(n) && n > 0) actions[k].count = n;
    } catch { /* keep the bundled counts */ }
}

/** Adds one to the sent count of the author and, when someone else was the target, to their received count. */
async function record(actor, target) {
    const bump = async (userId, field) => {
        const [row] = await RoleplayStat.findOrCreate({ where: { userId }, defaults: { userId } });
        await row.increment(field);
    };
    await bump(actor.id, 'sent');
    if (target && target.id !== actor.id && !target.bot) await bump(target.id, 'received');
}

/** The reply: a GIF, one line, and a back button for two person actions. */
function build(action, actor, target) {
    const a = actions[action];
    syncCounts();
    const two = !!target && target.id !== actor.id;
    const box = ui.box()
        .addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(gifFor(action))))
        .addTextDisplayComponents(ui.text(fill(two ? a.target : a.solo, actor, target)));
    if (two && a.back && !target.bot) {
        box.addActionRowComponents(new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`rp_back_${action}_${actor.id}_${target.id}`).setLabel(a.back).setStyle(ButtonStyle.Secondary),
        ));
    }
    return { components: [box], flags: ui.V2_FLAGS, allowedMentions: ui.NO_PINGS };
}

/** The "back" button: only the person who was targeted can press it. */
async function handleBack(i) {
    const [, , action, actorId, targetId] = i.customId.split('_');
    if (i.user.id !== targetId) return i.reply({ ...ui.fail('this button is for the person it was sent to'), flags: ui.V2_FLAGS | 64 }).catch(() => {});
    const actor = await i.client.users.fetch(actorId).catch(() => null);
    if (!actor || !actions[action]) return undefined;
    await i.update({ components: i.message.components, flags: ui.V2_FLAGS }).catch(() => {});
    await record(i.user, actor).catch(() => {});
    return i.followUp(build(action, i.user, actor)).catch(() => {});
}

module.exports = { actions, names, groups, GROUP_INFO, build, record, handleBack };
