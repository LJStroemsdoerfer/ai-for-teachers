# AI for Teachers · „KI spielend lehren“

Lernplattform für das Lehrkräfte-Zertifikat **„KI spielend lehren – Das Zertifikat für kindgerechte KI-Bildung,
von Klasse 1 bis zum Abitur“**. Schwesterseite von [ai4parents.de](https://ai4parents.de), gleiches Logo und gleiche Farben.

Gebaut mit [Astro](https://astro.build) als rein statische Seite, gehostet über GitHub Pages.

## Seiten

| Seite | Pfad | Login |
| --- | --- | --- |
| Startseite (was man bekommt, Stufen, FAQ) | `/` | nein |
| Lernplattform (Login-Fenster, danach Kurs) | `/lernplattform/` | ja |
| Impressum, Datenschutz | `/impressum/`, `/datenschutz/` | nein |

Aufbau des Zertifikats: **Basismodul** (Pflicht für alle) + vier Stufen: Klasse 1–4 (KI-Entdecker),
Klasse 5–7 (KI-Forscher), Klasse 8–10 (KI-Gestalter), Oberstufe (KI-Profis). Lehrkräfte machen eine
oder alle Stufen. Basismodul + mindestens eine Stufe = Zertifikat, alle vier Stufen = Gesamtzertifikat.

## Wie der Login funktioniert (ohne Server)

GitHub Pages liefert nur statische Dateien aus. Damit die Kursinhalte trotzdem nicht frei lesbar sind:

- Die Inhalte werden als Ganzes mit **AES-256-GCM** verschlüsselt → `public/data/content.enc.json`.
- Für jede Lehrkraft steht in `public/data/users.json` der Inhalts-Schlüssel, verpackt mit einem Schlüssel,
  der aus ihrem Passwort abgeleitet wird (**PBKDF2-SHA256, 600.000 Runden**). Die E-Mail-Adresse steht dort
  nur als SHA-256-Hash. **Passwörter stehen nirgends im Repo.**
- Beim Login rechnet der Browser alles selbst nach (`src/lib/auth.ts`). Stimmt das Passwort, wird der
  Inhalt entschlüsselt und angezeigt. Lernfortschritt und Sitzung liegen nur im Browser.

**Grenzen, bewusst in Kauf genommen:** Wer einmal eingeloggt war, kann den Inhalts-Schlüssel theoretisch
auslesen und weitergeben. Schwache Passwörter lassen sich offline erraten. Das Zertifikat wird im Browser
erzeugt, es gibt also keinen fälschungssicheren Nachweis. Für einen echten Betrieb mit vielen Schulen
ist ein gehosteter Login-Dienst (z. B. Supabase Auth oder Firebase Auth) der nächste Schritt.

### Wichtig: Klartext-Inhalte und Schlüssel liegen NICHT im Repo

Das Repo ist öffentlich. Deshalb sind `inhalte/` (Markdown-Quellen), `*.key` und `zugaenge/` in
`.gitignore`. Die Originale liegen privat (im Claude-Projekt unter `ai-for-teachers-privat/`).
Geht der Schlüssel verloren: neuen erzeugen, Inhalte neu verschlüsseln, alle Zugänge neu ausgeben.

## Befehle

Voraussetzung: Node.js 22.23 oder neuer (siehe `.nvmrc`), dann `npm install`.

```sh
npm run dev      # http://localhost:4321
npm run build    # baut nach ./dist

# Pfade zu Schlüssel, Inhalten und privater Nutzerliste
export CONTENT_KEY_FILE=/pfad/zu/content.key
export CONTENT_DIR=/pfad/zu/inhalte
export USER_ROSTER=/pfad/zu/nutzer.json

npm run content:encrypt                            # inhalte/ → public/data/content.enc.json
npm run users:add -- anna@schule.de liste.txt      # Zugänge anlegen + Excel (E-Mail, Passwort)
npm run users:add -- anna@schule.de --reset        # neues Passwort für bestehende Lehrkraft
npm run users:add -- anna@schule.de --password xy  # festes Passwort (nur eine Adresse)
npm run users:remove -- anna@schule.de             # Zugang entfernen
npm run users:list                                 # alle Zugänge anzeigen
npm run key:new                                    # neuen Inhalts-Schlüssel erzeugen
```

`users:add` akzeptiert Adressen direkt oder als Datei (eine pro Zeile, auch CSV/Excel-Export als Text).
Danach `public/data/users.json` committen und pushen, nach dem Deployment ist der Zugang live.

## Inhalte schreiben

```
inhalte/
  kurs.md                      Titel + Begrüßung der Lernplattform
  00-basis/_stufe.md           Metadaten einer Stufe (title, badge, grades, icon, summary, required)
  00-basis/01-was-ist-ki.md    Lektion (title, duration, summary), Reihenfolge = Dateiname
```

Sonderzeilen in Lektionen:

```md
::video Thema des Videos | ca. 5 Min.          → Video-Platzhalter
::material Bildkarten zum Ausschneiden | PDF   → Platzhalter für einen Download
```

Sobald ein Video fertig ist, wird die `::video`-Zeile durch die Einbettung ersetzt.

## Deployment über GitHub Pages

Jeder Push auf `main` baut die Seite über `.github/workflows/deploy.yml` und veröffentlicht sie.
Einmalige Einrichtung: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Aktuell: **https://ljstroemsdoerfer.github.io/ai-for-teachers/**. Geplante Domain: **www.the-ai-teacher.de**.

1. **Settings → Pages → Custom domain:** `www.the-ai-teacher.de` eintragen, nach der DNS-Prüfung „Enforce HTTPS“ anhaken.
2. **DNS beim Registrar:**
   - `www` → CNAME auf `ljstroemsdoerfer.github.io`
   - `@` (ohne www) → A-Records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     (dann leitet GitHub `the-ai-teacher.de` automatisch auf `www.` um)
3. Basispfad und Adresse passen sich beim nächsten Deployment automatisch an.
- Interne Links immer über `withBase()` aus `src/lib/paths.ts` bauen.
