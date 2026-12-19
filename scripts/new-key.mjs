// Erzeugt einen neuen Inhalts-Schlüssel (32 Byte, Base64).
// ACHTUNG: Ein neuer Schlüssel macht alle bisherigen Zugänge ungültig. Danach
// `npm run content:encrypt` und für alle Nutzer `npm run users:add -- --reset` ausführen.
import { b64, randomKey } from './lib/crypto.mjs';
console.log(b64(randomKey()));
