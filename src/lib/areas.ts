/**
 * Die zwei Bereiche der Lernplattform: /schule/ und /kita/. Beide sind gleich aufgebaut
 * (Startseite + „Deine Module“), haben aber eigene Texte, Inhalte und Zertifikate.
 * Hier stehen nur die öffentlichen Kurztexte, die Kursinhalte selbst sind verschlüsselt.
 */
import type { IconName } from './icons';

export type AreaId = 'schule' | 'kita';

interface Tile {
  icon: IconName;
  title: string;
  text: string;
}
interface Step extends Tile {
  meta: string;
  live?: boolean;
}
interface Level extends Tile {
  eyebrow: string;
  topics: string[];
}

export interface Area {
  id: AreaId;
  /** Kurzname im Kopf der Seite und auf dem Wegweiser */
  name: string;
  path: string;
  title: string;
  subtitle: string;
  audience: string;
  description: string;
  /** Infoseite mit Anfrage auf ai4parents.de */
  offer: { url: string; label: string };
  kicker: string;
  lead: string;
  /** Illustration im Kopfbereich */
  art: 'schulhaus' | 'karton-robo';
  benefits: Tile[];
  stepsTitle: string;
  stepsLead: string;
  steps: Step[];
  levelsTitle: string;
  levelsLead: string;
  levels: Level[];
  how: [string, string][];
  faq: [string, string][];
  ready: string;
}

const schule: Area = {
  id: 'schule',
  name: 'Schule',
  path: '/schule/',
  title: 'KI spielend lehren',
  subtitle: 'Das Zertifikat für kindgerechte KI-Bildung, von Klasse 1 bis zum Abitur',
  audience: 'Für Lehrerinnen und Lehrer',
  description: 'Das Zertifikat für Lehrkräfte: Kindern und Jugendlichen altersgerecht den Umgang mit KI beibringen.',
  offer: { url: 'https://ai4parents.de/fuer-schulen/', label: 'Angebot für Schulen' },
  kicker: 'Zertifikat für Lehrkräfte',
  lead: 'Lerne, wie du Kindern und Jugendlichen spielerisch und altersgerecht zeigst, was KI ist, wie sie funktioniert und wie man klug mit ihr umgeht.',
  art: 'schulhaus',
  benefits: [
    { icon: 'clapperboard', title: 'Kurze Lerneinheiten', text: 'Jede Einheit: ein 5-Minuten-Video, ein kurzer Lesetext und ein Quiz. Du lernst, wann es dir passt.' },
    { icon: 'hammer', title: 'Projekte statt Tool-Klicks', text: 'Kleine KI-Projekte, die du direkt mit deiner Klasse wiederholen kannst, ohne Programmierkenntnisse.' },
    { icon: 'pencil', title: 'Ein Praxisprojekt mit Feedback', text: 'Eine Projektidee für deine Klasse, die mit jedem Modul wächst. Am Ende bekommst du persönliches schriftliches Feedback.' },
    { icon: 'calendar', title: 'Zwei gemeinsame Termine', text: 'Kick-off vor Ort oder remote, Abschluss 60 Minuten online: Fragen klären, austauschen und dein Projekt vorstellen.' },
    { icon: 'factory', title: 'Praxis aus der Industrie', text: 'Der Referent arbeitet beruflich mit KI und bringt Beispiele aus der Arbeitswelt mit, auf Schule übertragen.' },
    { icon: 'users', title: 'Eltern mitnehmen', text: 'Material für deinen Elternabend und auf Wunsch ein Online-Elternabend für eure Schule.' },
  ],
  stepsTitle: 'Der Aufbau: 12 Stunden in 6 bis 8 Wochen',
  stepsLead: 'Du wählst deine Altersstufe und bearbeitest darin vier Module aus kurzen Lerneinheiten: 5 Minuten Video, Lesetext, Quiz. Größtenteils zeitunabhängig, eingerahmt von Kick-off und Abschluss.',
  steps: [
    { icon: 'rocket', meta: 'Vor Ort oder remote · 90 Min.', title: 'Kick-off', text: 'Gemeinsamer Termin an eurer Schule oder per Videokonferenz: Kennenlernen, Ablauf, Erwartungen. Danach hast du einen klaren Plan.', live: true },
    { icon: 'target', meta: 'Deine Wahl', title: 'Altersstufe wählen', text: 'Klasse 1–4, 5–7, 8–10 oder Oberstufe. Du bearbeitest die folgenden vier Module, angepasst an deine Klassen.' },
    { icon: 'lightbulb', meta: 'Modul 1 · 3 Std.', title: 'Wie KI funktioniert', text: 'Daten, Muster, Wahrscheinlichkeit, warum KI Fehler macht und wie du das Kindern ohne Fachsprache erklärst.' },
    { icon: 'hammer', meta: 'Modul 2 · 3 Std.', title: 'KI unterrichten mit Projekten', text: 'Ein Bilderkennungsmodell selbst trainieren, Lernspiele und Bauanleitungen für deine Klasse anpassen.' },
    { icon: 'pencil', meta: 'Modul 3 · 3 Std.', title: 'Mit KI unterrichten', text: 'Unterricht mit KI vorbereiten und differenzieren, Ergebnisse prüfen, Datenschutz und Urheberrecht.' },
    { icon: 'handshake', meta: 'Modul 4 · 3 Std.', title: 'Haltung, Ethik und Eltern', text: 'Bias, Deepfakes, KI in Leistungsnachweisen und das Gespräch mit Eltern.' },
    { icon: 'party-popper', meta: 'Live online · 60 Min.', title: 'Abschluss', text: 'Du stellst dein erprobtes Unterrichtsprojekt kurz vor und erhältst dein Zertifikat.', live: true },
  ],
  levelsTitle: 'Vier Altersstufen zur Wahl',
  levelsLead: 'In jeder Stufe bearbeitest du dieselben vier Module, mit Unterrichtsbausteinen, die zum Alter deiner Klasse passen. Du wählst eine Stufe oder machst gleich alle vier für das Gesamtzertifikat.',
  levels: [
    { icon: 'search', eyebrow: 'Klasse 1–4 · 6–10 Jahre', title: 'KI-Entdecker', text: 'Staunen, sortieren, Roboter spielen. KI ohne Fachchinesisch und fast immer ohne Bildschirm.', topics: ['Mensch oder Maschine?', 'Wie lernt ein Computer?', 'Roboter-Parcours', 'Fehler-Detektive'] },
    { icon: 'flask-conical', eyebrow: 'Klasse 5–7 · 10–13 Jahre', title: 'KI-Forscher', text: 'Daten sammeln, eigene Modelle trainieren und herausfinden, wie ein Chatbot „schreibt“.', topics: ['Daten als Futter', 'Eigenes Modell trainieren', 'Wort-Raten-Spiel', 'Echt oder generiert?'] },
    { icon: 'hammer', eyebrow: 'Klasse 8–10 · 13–16 Jahre', title: 'KI-Gestalter', text: 'Sprachmodelle verstehen, klug prompten, Fairness diskutieren und eigene Projekte bauen.', topics: ['Sprachmodelle', 'KI als Lernpartner', 'Fairness & Bias', 'Projekt mit KI'] },
    { icon: 'graduation-cap', eyebrow: 'Oberstufe · Klasse 11–13', title: 'KI-Profis', text: 'Neuronale Netze, wissenschaftliches Arbeiten mit KI, Ethik und Recht auf Abiturniveau.', topics: ['Neuronale Netze', 'Facharbeit & KI', 'EU-KI-Verordnung', 'Planspiel Ethikrat'] },
  ],
  how: [
    ['Zugang erhalten.', 'Meist bucht deine Schule für das ganze Kollegium, du bekommst deine Zugangsdaten per E-Mail.'],
    ['Altersstufe wählen.', 'Klasse 1–4, 5–7, 8–10 oder Oberstufe.'],
    ['Module durcharbeiten.', 'Vier Module aus kurzen Lerneinheiten (Video, Lesen, Quiz), angepasst an deine Stufe. Mit jedem Modul wächst dein Praxisprojekt.'],
    ['Zertifikat erhalten.', 'Wenn dein Praxisprojekt bestanden ist (ab 6 von 8 Punkten) und du es im Abschluss vorgestellt hast. Für jedes Modul gibt es zusätzlich eine Teilnahmebescheinigung.'],
  ],
  faq: [
    ['Brauche ich Vorwissen oder Programmierkenntnisse?', 'Nein. Modul 1 holt dich dort ab, wo du stehst. Alle Unterrichtsideen sind für Lehrerinnen und Lehrer aller Fächer gemacht.'],
    ['Brauchen die Kinder und Jugendlichen Geräte oder Konten?', 'In den unteren Stufen fast nie: Die meisten Ideen funktionieren unplugged oder als Demo über deinen Rechner. Ab Klasse 8 kommen Werkzeuge dazu, immer mit Blick auf Altersgrenzen und Datenschutz.'],
    ['Wie viel Zeit muss ich einplanen?', 'Die vier Module umfassen 12 Zeitstunden über 6 bis 8 Wochen: je Modul ca. 2 Stunden Lerneinheiten (Video, Lesen, Quiz) plus ca. 1 Stunde für dein Praxisprojekt. Dazu kommen der Kick-off (90 Minuten, vor Ort oder remote) und der Abschluss (60 Minuten online).'],
    ['Was ist mit den Videos mit KI-Avatar?', 'Teile der Erklärvideos entstehen mit einem KI-Avatar des Referenten. Sie sind immer sichtbar gekennzeichnet. Wie das funktioniert, ist selbst Thema in Modul 4. Kick-off und Abschluss sind echt.'],
  ],
  ready: 'Starte mit dem Kick-off und wähle dann deine Altersstufe.',
};

const kita: Area = {
  id: 'kita',
  name: 'Kita',
  path: '/kita/',
  title: 'KI spielend entdecken',
  subtitle: 'Die Fortbildung für Kita-Fachkräfte zu KI im Vorschulalter',
  audience: 'Für Erzieherinnen und Erzieher',
  description: 'Das Zertifikat für Kita-Fachkräfte: Vorschulkindern spielerisch und ohne Bildschirm zeigen, was KI ist.',
  offer: { url: 'https://ai4parents.de/fuer-kitas/', label: 'Angebot für Kitas' },
  kicker: 'Zertifikat für Kita-Fachkräfte',
  lead: 'Lerne, wie du Kindern von 4 bis 6 Jahren im Spiel zeigst, was KI ist, wie sie lernt und wo sie sich irrt. Ganz ohne Bildschirm und ohne Lesen.',
  art: 'karton-robo',
  benefits: [
    { icon: 'clapperboard', title: 'Kurze Lerneinheiten', text: 'Jede Einheit: ein kurzes Video, ein Lesetext und ein Quiz, zusammen etwa 15 Minuten. Du lernst, wann es dir passt.' },
    { icon: 'toy-brick', title: '16 Spiele ohne Geräte', text: 'Alle Spiele funktionieren mit Pappe, Bausteinen und Bewegung. Kein Kind muss lesen können.' },
    { icon: 'pencil', title: 'Spiele-Tagebuch mit Feedback', text: 'Nach jedem Modul spielst du mit deiner Gruppe und hältst ein paar Sätze fest. Am Ende bekommst du persönliches Feedback.' },
    { icon: 'calendar', title: 'Zwei gemeinsame Termine', text: 'Kick-off vor Ort oder remote, Abschluss 60 Minuten online: Fragen klären, austauschen und dein Spiel vorstellen.' },
    { icon: 'printer', title: 'Bildkarten zum Ausdrucken', text: 'Zu jedem Modul gibt es fertige Bildkarten als PDF. Alles andere habt ihr meist schon in der Kita.' },
    { icon: 'users', title: 'Eltern mitnehmen', text: 'Ein fertiger Aushang für die Garderobe und der Ablauf für einen Elternabend, bei dem die Eltern selbst spielen.' },
  ],
  stepsTitle: 'Der Aufbau: rund 3 Stunden in etwa 8 Wochen',
  stepsLead: 'Du bearbeitest vier kurze Module aus Video, Lesetext und Quiz. Am besten machst du alle zwei Wochen ein Modul und probierst dazwischen ein Spiel mit deiner Gruppe aus. Eingerahmt wird das Ganze von Kick-off und Abschluss.',
  steps: [
    { icon: 'rocket', meta: 'Vor Ort oder remote · 90 Min.', title: 'Kick-off', text: 'Gemeinsamer Termin in eurer Kita oder per Videokonferenz: Kennenlernen, Ablauf, Erwartungen. Danach hast du einen klaren Plan.', live: true },
    { icon: 'bot', meta: 'Modul 1 · ca. 45 Min.', title: 'Mensch, Tier oder Maschine?', text: 'Was KI ist und was sie von Menschen unterscheidet. Ihr baut den Karton-Robo, der durch den ganzen Kurs begleitet.' },
    { icon: 'puzzle', meta: 'Modul 2 · ca. 45 Min.', title: 'So lernt eine Maschine', text: 'Befehle geben oder Beispiele zeigen: sortieren, Muster finden und selbst zur KI werden.' },
    { icon: 'search', meta: 'Modul 3 · ca. 45 Min.', title: 'Auch Maschinen irren sich', text: 'Warum KI Fehler macht, was das mit Fairness zu tun hat und wie Nachprüfen Spaß macht.' },
    { icon: 'heart', meta: 'Modul 4 · ca. 60 Min.', title: 'Das gehört mir', text: 'Privates, Zuhören, Nein sagen und Hilfe holen. Mit Aushang und Ablauf für den Elternabend.' },
    { icon: 'party-popper', meta: 'Live online · 60 Min.', title: 'Abschluss', text: 'Du stellst ein erprobtes Spiel kurz vor und erhältst dein Zertifikat.', live: true },
  ],
  levelsTitle: 'Vier Botschaften für die Kinder',
  levelsLead: 'Jedes Modul hat einen Satz, den die Kinder mitnehmen, eine Geste dazu und vier Spiele.',
  levels: [
    { icon: 'bot', eyebrow: 'Modul 1', title: '„Eine Maschine fühlt nichts.“', text: 'Der Karton-Robo spricht, aber er ist nie traurig oder müde. So erleben die Kinder den Unterschied.', topics: ['Karton-Robo', 'Drei Reifen', 'Robotertanz', 'Maschinen-Suche'] },
    { icon: 'puzzle', eyebrow: 'Modul 2', title: '„Eine KI lernt aus vielen Beispielen.“', text: 'Die Kinder erraten Regeln, setzen Muster fort und bringen dem Robo etwas bei.', topics: ['Teddy ins Bett', 'Die geheime Regel', 'Musterschlange', 'Schuh-Schule'] },
    { icon: 'search', eyebrow: 'Modul 3', title: '„Wir schauen selbst nach.“', text: 'Der Robo erzählt Unsinn, und die Kinder decken ihn auf.', topics: ['Quatsch, Robo!', 'Nur rote Äpfel', 'Fehler-Detektive', 'Das Tor für alle'] },
    { icon: 'heart', eyebrow: 'Modul 4', title: '„Trost gibt es bei Menschen.“', text: 'Was ist privat, wer hört zu, und wer hilft mir wirklich?', topics: ['Erzähl ich das?', 'Das große Ohr', 'Wer hilft mir?', 'Darf ich?'] },
  ],
  how: [
    ['Zugang erhalten.', 'Meist bucht deine Kita oder der Träger für das ganze Team, du bekommst deine Zugangsdaten per E-Mail.'],
    ['Modul machen.', 'Kurze Lerneinheiten mit Video, Lesen und Quiz, am Computer, Tablet oder Handy.'],
    ['Mit der Gruppe spielen.', 'Zu jedem Modul probierst du ein Spiel aus und schreibst ein paar Sätze in dein Spiele-Tagebuch.'],
    ['Zertifikat erhalten.', 'Wenn dein Spiele-Tagebuch vollständig ist und du im Abschluss ein Spiel vorgestellt hast. Für jedes Modul gibt es zusätzlich eine Teilnahmebescheinigung.'],
  ],
  faq: [
    ['Brauche ich technisches Vorwissen?', 'Nein. Modul 1 erklärt KI in einfachen Worten, mit Antworten auf typische Kinderfragen. In der Pädagogik bist du die Fachkraft, wir bringen die Technik mit.'],
    ['Brauchen wir in der Kita Tablets oder Computer?', 'Für die Spiele nicht. Sie funktionieren alle ohne Geräte. Du selbst brauchst für die Lerneinheiten einen Computer, ein Tablet oder ein Handy, und für die Bildkarten einen Drucker.'],
    ['Wie viel Zeit muss ich einplanen?', 'Die vier Module dauern zusammen rund 3 Stunden. Dazu kommen der Kick-off (90 Minuten, vor Ort oder remote), der Abschluss (60 Minuten online) und das Ausprobieren im Kita-Alltag.'],
    ['Was ist mit den Videos mit KI-Avatar?', 'Teile der Erklärvideos entstehen mit einem KI-Avatar des Referenten. Sie sind immer sichtbar gekennzeichnet. Kick-off und Abschluss sind echt.'],
  ],
  ready: 'Starte mit dem Kick-off und dann mit Modul 1.',
};

export const areas: Record<AreaId, Area> = { schule, kita };
export const areaList: Area[] = [schule, kita];

/** Für getStaticPaths: erzeugt /schule/… und /kita/… */
export const areaPaths = () => areaList.map((area) => ({ params: { area: area.id }, props: { area } }));
