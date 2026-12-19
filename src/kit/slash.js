// ─────────────────────────────────────────────────────────────
//  veil · kit · slash
//  clickable slash commands. ref(client, 'playlist create') gives </playlist create:id>, or `/playlist create` before ids are known
// ─────────────────────────────────────────────────────────────

const ref = (client, path) => {
    const name = String(path).trim().replace(/^\//, '');
    const id = client?.slashIds?.get(name.split(' ')[0]);
    return id ? `</${name}:${id}>` : `\`/${name}\``;
};

module.exports = { ref };
