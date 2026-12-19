// ─────────────────────────────────────────────────────────────
//  veil · core · database
//  SQLite out of the box (a file in ./data), PostgreSQL when DATABASE_URL is set.
// ─────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');
const config = require('./config');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const usePostgres = /^postgres(ql)?:\/\//i.test(config.DATABASE_URL);

if (!usePostgres) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    // the bot used to be called snow: carry the old database over once
    const oldDb = path.join(DATA_DIR, 'snow.sqlite');
    const newDb = path.join(DATA_DIR, 'veil.sqlite');
    if (fs.existsSync(oldDb) && !fs.existsSync(newDb)) fs.renameSync(oldDb, newDb);
}

const sequelize = usePostgres
    ? new Sequelize(config.DATABASE_URL, { dialect: 'postgres', logging: false })
    : new Sequelize({ dialect: 'sqlite', storage: path.join(DATA_DIR, 'veil.sqlite'), logging: false });

const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true };

const Favorite = sequelize.define('Favorite', {
    id,
    userId: { type: DataTypes.STRING, allowNull: false },
    identifier: { type: DataTypes.STRING, allowNull: false },
    title: { type: DataTypes.TEXT, allowNull: false },
    author: { type: DataTypes.TEXT, allowNull: false },
    length: { type: DataTypes.BIGINT, allowNull: false },
    uri: { type: DataTypes.TEXT, allowNull: false },
}, { tableName: 'favorites', indexes: [{ unique: true, fields: ['userId', 'identifier'] }] });

const Playlist = sequelize.define('Playlist', {
    id,
    userId: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    shareCode: { type: DataTypes.STRING, allowNull: true, unique: true },
}, { tableName: 'playlists' });

const PlaylistTrack = sequelize.define('PlaylistTrack', {
    id,
    playlistId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.TEXT, allowNull: false },
    identifier: { type: DataTypes.STRING, allowNull: false },
    author: { type: DataTypes.TEXT, allowNull: false },
    length: { type: DataTypes.BIGINT, allowNull: false },
    uri: { type: DataTypes.TEXT, allowNull: false },
    artworkUrl: { type: DataTypes.TEXT, allowNull: true },
}, { tableName: 'playlist_tracks', timestamps: false });

const Music247 = sequelize.define('Music247', {
    guildId: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    voiceChannelId: { type: DataTypes.STRING, allowNull: false },
    textChannelId: { type: DataTypes.STRING, allowNull: true },
    setBy: { type: DataTypes.STRING, allowNull: true },
}, { tableName: 'music_247' });

const Premium = sequelize.define('Premium', {
    guildId: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: true },          // empty = never expires
    grantedBy: { type: DataTypes.STRING, allowNull: true },
}, { tableName: 'premium' });

const GuildPrefix = sequelize.define('GuildPrefix', {
    guildId: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    prefix: { type: DataTypes.STRING, allowNull: false },
}, { tableName: 'guild_prefixes' });

const UserPrefix = sequelize.define('UserPrefix', {
    userId: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    prefix: { type: DataTypes.STRING, allowNull: false },
}, { tableName: 'user_prefixes' });

const PremiumCode = sequelize.define('PremiumCode', {
    code: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    days: { type: DataTypes.INTEGER, allowNull: true },            // empty = lifetime
    createdBy: { type: DataTypes.STRING, allowNull: true },
    usedBy: { type: DataTypes.STRING, allowNull: true },
    usedIn: { type: DataTypes.STRING, allowNull: true },
}, { tableName: 'premium_codes' });

const RoleplayStat = sequelize.define('RoleplayStat', {
    userId: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
    sent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    received: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { tableName: 'roleplay_stats' });

Playlist.hasMany(PlaylistTrack, { foreignKey: 'playlistId', as: 'tracks', onDelete: 'CASCADE' });
PlaylistTrack.belongsTo(Playlist, { foreignKey: 'playlistId', as: 'playlist' });

// a playlist counts as "updated" whenever one of its tracks changes
const touch = (track) => Playlist.update({ updatedAt: new Date() }, { where: { id: track.playlistId } });
for (const hook of ['afterCreate', 'afterUpdate', 'afterDestroy']) PlaylistTrack.addHook(hook, touch);

// older PostgreSQL databases have these columns as VARCHAR(255), which is too short for some titles and links
const WIDEN = { favorites: ['title', 'author', 'uri'], playlist_tracks: ['title', 'author', 'uri', 'artworkUrl'] };

/** Creates the tables that are missing and widens the text columns of older PostgreSQL databases. */
const connect = async () => {
    await sequelize.authenticate();
    await sequelize.sync();
    if (!usePostgres) return;
    for (const [table, columns] of Object.entries(WIDEN)) {
        for (const column of columns) {
            await sequelize.query(`ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE TEXT`).catch(() => {});
        }
    }
};

module.exports = { sequelize, connect, Favorite, Playlist, PlaylistTrack, Music247, Premium, PremiumCode, GuildPrefix, UserPrefix, RoleplayStat };
