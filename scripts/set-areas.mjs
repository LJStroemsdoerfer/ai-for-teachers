// Ändert die freigeschalteten Bereiche bestehender Nutzer. Das Passwort bleibt gleich.
//
//   AREA_KEYS_FILE=… USER_ROSTER=… npm run users:areas -- --bereich kita anna@kita.de
//   --bereich schule, kita oder beide. Der Wert ersetzt die bisherigen Bereiche.
import { emailId, loadAreaKeys, unb64, wrapAreas } from './lib/crypto.mjs';
import { collectEmails, loadRoster, loadUsers, saveRoster, saveUsers, takeAreas } from './lib/users.mjs';

const argv = process.argv.slice(2);
const areas = takeAreas(argv);
const emails = collectEmails(argv);
if (!areas || !emails.length) {
  console.error('Beispiel: npm run users:areas -- --bereich kita anna@kita.de');
  process.exit(1);
}

const areaKeys = loadAreaKeys();
const db = loadUsers();
const roster = loadRoster();
for (const email of emails) {
  const id = await emailId(email);
  const info = roster.users[email];
  if (!db.users[id] || !info?.key) {
    console.error(`${email}: kein Zugang oder kein Schlüssel in der privaten Liste. Nichts gespeichert.`);
    process.exit(1);
  }
  db.users[id].areas = await wrapAreas(unb64(info.key), areaKeys, areas);
  Object.assign(info, { areas, updated: new Date().toISOString().slice(0, 10) });
  console.log(`✓ ${email}: ${areas.join(', ')}`);
}
saveUsers(db);
saveRoster(roster);
