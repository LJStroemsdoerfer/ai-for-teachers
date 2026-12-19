# AI for Teachers

Website und Kursbereich für das Lehrkräfte-Zertifikat **„KI spielend lehren“**, ein Angebot von
[AI for Parents](https://ai4parents.de).

- **Eingang:** Login. Ohne Anmeldung ist nur das Login-Fenster sichtbar (Link „Zugang für Teilnehmende“ auf ai4parents.de führt über `/lernplattform/` hierher).
- **Startseite** (nach dem Login): erklärt den Aufbau des Zertifikats.
- **Deine Module** (`/module/`, nach dem Login): Kursinhalte, bisher „Lernplattform“.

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
Format siehe Kopf von `scripts/encrypt-content.mjs`.
