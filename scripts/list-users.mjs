// Zeigt alle Nutzer aus der privaten Liste und prüft, ob sie in public/data/users.json stehen.
import { loadRoster, loadUsers } from './lib/users.mjs';
const db = loadUsers();
const roster = loadRoster();
const known = new Set();
for (const [email, info] of Object.entries(roster.users).sort()) {
  known.add(info.id);
  console.log(`${db.users[info.id] ? '✓' : '✗ fehlt online'}  ${email}  [${(info.areas ?? []).join(', ') || 'kein Bereich'}]  (angelegt ${info.created})`);
}
const unknown = Object.keys(db.users).filter((id) => !known.has(id)).length;
console.log(`\n${Object.keys(db.users).length} Zugänge online${unknown ? `, davon ${unknown} ohne Eintrag in der privaten Liste` : ''}.`);
