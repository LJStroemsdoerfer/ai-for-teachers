// Legt Nutzer für einen Bereich (Schule, Kita oder beide) an und schreibt eine Excel-Datei mit E-Mail und Passwort.
//
//   AREA_KEYS_FILE=… USER_ROSTER=… npm run users:add -- --bereich schule liste.txt anna@schule.de …
//   Optionen:
//     --bereich <b>     schule, kita oder beide. Pflicht, außer bei --reset (dann bleiben die Bereiche)
//     --password <pw>   festes Passwort (nur sinnvoll für eine einzelne Adresse)
//     --reset           vorhandene Nutzer bekommen ein neues Passwort
//     --out <datei>     Pfad der Excel-Datei (Standard: zugaenge/zugaenge-<datum>.xlsx)
import ExcelJS from 'exceljs';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { b64, emailId, generatePassword, loadAreaKeys, randomKey, wrapAreas, wrapUserKey } from './lib/crypto.mjs';
import { collectEmails, loadRoster, loadUsers, saveRoster, saveUsers, takeAreas } from './lib/users.mjs';

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  if (i === -1) return undefined;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const flag = (name) => {
  const i = argv.indexOf(name);
  if (i === -1) return false;
  argv.splice(i, 1);
  return true;
};

const fixedPassword = opt('--password');
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const out = resolve(opt('--out') || `zugaenge/zugaenge-${stamp}.xlsx`);
const reset = flag('--reset');
const areas = takeAreas(argv);
const emails = collectEmails(argv);

if (!emails.length) {
  console.error('Keine E-Mail-Adressen gefunden. Beispiel: npm run users:add -- --bereich schule anna@schule.de liste.txt');
  process.exit(1);
}
if (fixedPassword && emails.length > 1) {
  console.error('--password nur mit genau einer Adresse verwenden.');
  process.exit(1);
}

const areaKeys = loadAreaKeys();
const db = loadUsers();
const roster = loadRoster();
const rows = [];

for (const email of emails) {
  const id = await emailId(email);
  const existed = Boolean(db.users[id]);
  if (existed && !reset) {
    rows.push({ email, password: '', areas: roster.users[email]?.areas?.join(', '), status: 'existiert bereits (unverändert)' });
    console.log(`– ${email} existiert bereits. Bereiche ändern: npm run users:areas`);
    continue;
  }
  const userAreas = areas ?? (existed ? roster.users[email]?.areas : undefined);
  if (!userAreas?.length) {
    console.error(`Für ${email} fehlt --bereich schule, kita oder beide. Nichts gespeichert.`);
    process.exit(1);
  }
  const password = fixedPassword || generatePassword();
  // Neues Passwort = neuer persönlicher Schlüssel
  const userKey = randomKey();
  db.users[id] = { ...(await wrapUserKey(userKey, password)), areas: await wrapAreas(userKey, areaKeys, userAreas) };
  const now = new Date().toISOString().slice(0, 10);
  roster.users[email] = { id, created: roster.users[email]?.created || now, updated: now, areas: userAreas, key: b64(userKey) };
  rows.push({ email, password, areas: userAreas.join(', '), status: existed ? 'Passwort zurückgesetzt' : 'neu' });
  console.log(`✓ ${email} (${userAreas.join(', ')})`);
}

saveUsers(db);
saveRoster(roster);

const wb = new ExcelJS.Workbook();
wb.creator = 'AI for Teachers';
const ws = wb.addWorksheet('Zugänge');
ws.columns = [
  { header: 'E-Mail', key: 'email', width: 38 },
  { header: 'Passwort', key: 'password', width: 22 },
  { header: 'Bereich', key: 'areas', width: 16 },
  { header: 'Status', key: 'status', width: 30 },
];
ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF7A59' } };
rows.forEach((r) => ws.addRow(r));
ws.getColumn('password').font = { name: 'Consolas' };
mkdirSync(dirname(out), { recursive: true });
await wb.xlsx.writeFile(out);

console.log(`\n${rows.filter((r) => r.password).length} Zugang/Zugänge angelegt. Excel: ${out}`);
console.log('Jetzt public/data/users.json committen und pushen, dann ist der Login live.');
