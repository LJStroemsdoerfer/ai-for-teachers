// Entfernt Nutzer: npm run users:remove -- anna@schule.de
// Hinweis: Wer den Inhalt schon einmal entschlüsselt hat, kennt den Schlüssel seines Bereichs. Für einen harten
// Ausschluss zusätzlich den Bereichs-Schlüssel erneuern (npm run key:new). Passwörter bleiben dabei gültig.
import { emailId } from './lib/crypto.mjs';
import { collectEmails, loadRoster, loadUsers, saveRoster, saveUsers } from './lib/users.mjs';

const emails = collectEmails(process.argv.slice(2));
const db = loadUsers();
const roster = loadRoster();
for (const email of emails) {
  const id = await emailId(email);
  const had = Boolean(db.users[id]);
  delete db.users[id];
  delete roster.users[email];
  console.log(`${had ? '✓ entfernt' : '– nicht gefunden'}: ${email}`);
}
saveUsers(db);
saveRoster(roster);
