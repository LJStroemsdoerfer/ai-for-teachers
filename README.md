# AI for Teachers

Kursbereich für zwei Zertifikate von [AI for Parents](https://ai4parents.de):

| Bereich | Zertifikat | Startseite | Deine Module |
|---|---|---|---|
| Schule | „KI spielend lehren“ | `/schule/` | `/schule/module/` |
| Kita | „KI spielend entdecken“ | `/kita/` | `/kita/module/` |

- Beide Bereiche nutzen dieselben Vorlagen. Die öffentlichen Kurztexte stehen in `src/lib/areas.ts`.
- **Login:** Ohne Anmeldung ist in beiden Bereichen nur das Login-Fenster sichtbar. Jeder Zugang ist für Schule, Kita
  oder beide freigeschaltet. Jeder Bereich hat einen eigenen Schlüssel, die Trennung ist also nicht nur optisch.
  „Zugang für Teilnehmende“ auf ai4parents.de führt je nach Seite zu `/schule/module/` oder `/kita/module/`.
- `/` ist absichtlich leer und soll nirgends verlinkt werden, immer auf `/schule/` oder `/kita/` verlinken.
  `/module/` und `/lernplattform/` leiten alte Links weiter.

Gebaut mit [Astro](https://astro.build) als statische Seite, veröffentlicht über GitHub Pages.

```sh
npm install
npm run dev     # lokal starten
npm run build   # statische Seite nach ./dist bauen
```

## Kursinhalte

Die Klartext-Inhalte liegen nicht im Repo (öffentlich), sondern im privaten Projektordner
(`lernplattform-inhalte/inhalte/`). Jedes Modul besteht aus Lerneinheiten (`type: einheit`):
5-Minuten-Video (Platzhalter mit Themenliste), Lesetext und Quiz, alle im selben 16:9-Rahmen.
`npm run content:encrypt` baut daraus je Bereich ein Paket (`public/data/schule.enc.json`, `kita.enc.json`).
Format siehe Kopf von `scripts/encrypt-content.mjs`.

## Zugänge

Schlüssel (`AREA_KEYS_FILE`) und Nutzerliste (`USER_ROSTER`) liegen nur im privaten Projektordner.

```sh
npm run users:add -- --bereich schule anna@schule.de    # neuer Zugang: schule, kita oder beide
npm run users:areas -- --bereich beide anna@schule.de   # Bereiche ändern, Passwort bleibt gleich
npm run users:list
npm run users:remove -- anna@schule.de
```
