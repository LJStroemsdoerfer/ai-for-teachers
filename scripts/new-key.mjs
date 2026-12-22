// Erzeugt einen neuen Schlüssel für einen Bereich (32 Byte, Base64), einzutragen in AREA_KEYS_FILE.
// Danach `npm run content:encrypt` ausführen und mit `npm run users:areas` alle Nutzer des Bereichs
// neu freischalten. Passwörter bleiben gültig.
import { b64, randomKey } from './lib/crypto.mjs';
console.log(b64(randomKey()));
