# ⚡ KAI unter Strom – Das Abenteuer KMW

![KAI](assets/kai.jpg)

> **Keine** langweilige PowerPoint-Präsentation durch die Geschichte der KMW.

Willkommen beim (mehr oder weniger) offiziellen Betriebsrundgang durch die Kraftwerke, Baustellen und Zukunftsvisionen der **Kraftwerke Mainz-Wiesbaden AG (KMW)**! Schlüpfe in die Arbeitsschuhe von **KAI**, setz den Schutzhelm auf und bahne dir deinen Weg von den verrußten Kohle-Anfängen anno 1899 bis zum Fusionskraftwerk im Jahr 2050.

## Worum geht’s?

In **KAI unter Strom** rennst, springst und hüpfst du durch **8 reguläre Level** (plus ein streng geheimes Bonuslevel für aufmerksame Spürnasen). Unterwegs sammelst du Items ein, schlürfst Kaffee für die dringend benötigte Motivation, weichst Bürokratie und heißem Dampf aus und verpasst am Ende jedes Levels einem Mini-Boss dein persönliches Feedback.

### Die Stationen deiner Schicht

1. **Die Vergangenheit (Anno 1899)** – Kohle, Ruß, Dampfmaschinen und 12-Stunden-Schichten. Arbeitsschutz wird hier noch sehr klein geschrieben.
2. **Konventionelle Kraftwerke** – Willkommen auf der Ingelheimer Aue! Hier brummen Turbinen, und die Kaffeebecher-Berge in der Leitwarte wachsen in den Himmel. Psst: Hier soll irgendwo ein goldenes Ticket versteckt sein …
3. **Müllheizkraftwerk** – Ein heißes Pflaster, in dem aus Abfall Strom, Fernwärme und gelegentlich Altlasten werden.
4. **Rechenzentrum Green Rocks** – Rheinwasser-Kühlung, Server-Piepen und Abwärme für 20.000 Haushalte.
5. **Windpark** – Endlich frischer Wind für die Energiewende! Frisur festhalten und plötzliche Böen nicht persönlich nehmen.
6. **Baustelle Campus** – Zwischen Kränen, Bauzäunen und Schweißfunken wächst das neue Bürogebäude. Helmpflicht!
7. **Batteriespeicher** – 22 MW geballte Energie in Containern. Bitte weder schütteln noch mit dem Metallschlüssel daran herumspielen.
8. **Fusionskraftwerk (Anno 2050)** – Quantengebrühter Kaffee, fliegende Autos und der finale Showdown gegen den *Status-quo*.
9. **Bonuslevel** – Keine Hektik, gut verdauliches Futter und sehr gemächliche Dienstwege.

## Steuerung & Spielregeln

| Taste / Aktion | Funktion |
| :--- | :--- |
| `⬅️` / `➡️` oder `A` / `D` | Beinarbeit (Laufen) |
| `Leertaste` / `⬆️` / `W` | Höhenflug (Springen & Doppelsprung) |
| `Enter` | Dialoge bestätigen / Schicht starten / Abspann überspringen |
| `M` | 8-Bit-Sound & Hintergrundgeräusche an-/ausschalten |
| Touch-Buttons (`◀` `▶` `▲`) | Mobile Steuerung direkt im Browser |

### Überlebenstipps für den Betriebsalltag

* **Hausrecht durchsetzen:** Springe Gegnern klassisch von oben auf den Kopf.
* **Vorsicht beim Sicherheitsinspektor:** Der trägt seinen Vorschriften-Schild vorn – greife ihn taktisch **von hinten** an!
* **Kaffee = Leben:** Leere Motivations-Herzen füllst du mit frisch gebrühten Kaffeebechern wieder auf.
* **Power-ups einsammeln:**
  * 🟠 **Kaffee-Turbo (`T`):** Macht KAI deutlich flotter auf den Beinen.
  * 🟡 **Schutzhelm (`H`):** Fängt einen Treffer ab, bevor es wehtut.
  * 🔵 **Doppelsprung (`2`):** Für extra hohe Plattformen und elegantes Ausweichen.
  * 🟢 **KI-Assistent (`KI`):** Schwebt hinter dir her und pingt lästige Gegner automatisch weg.
* **Augen auf:** In jedem Level gibt es genau **einen versteckten Geheimraum** auf einer erhöhten Plattform. Wer alle Gegner ohne Pause abräumt, kassiert zudem saftige **Kombo-Punkte**.
* **Schwierigkeitsgrade:** Wähle vor Schichtbeginn zwischen **Einfach**, **Mittel** und **Schwer** (weniger Herzen, schnellere Gegner, aber deutlich mehr Punkte).

## Starten & Installation

Das Spiel läuft komplett im Browser – ganz ohne Build-Tools, Bundler oder externe Game-Engines.

1. Repository klonen oder herunterladen:
   ```bash
   git clone https://github.com/winklermw-mz/kai-unter-strom
   ```
2. Die Datei `kai-unter-strom.html` in einem Browser deiner Wahl öffnen.
3. Schwierigkeitsgrad wählen und Schicht beginnen!

## Technische Highlights

* **Pixel-Art aus ASCII-Matrizen:** Alle Figuren, Gegner und Bosse sind als textbasierte Farbmatrix definiert, werden zur Laufzeit mit Licht-/Schattenkanten gerendert und im `SPRITE_CACHE` zwischengespeichert.
* **Vorgerenderte Parallax-Kulissen:** `background.js` malt mehrschichtige Hintergründe inklusive Tiefenunschärfe vor dem Levelstart einmalig auf Offscreen-Canvases, während Rauch, Rotoren, Server-LEDs und Plasma-Ringe live animiert bleiben.
* **100 % Web Audio API:** Sämtliche Soundeffekte (vom Sprung bis zum Gewitterdonner) sowie die individuelle Geräuschkulisse jedes Levels werden live per Oszillatoren und Rauschfiltern synthetisiert – ganz ohne `.mp3`- oder `.wav`-Dateien.
* **Retro-CRT-Effekt:** Geht die Motivation komplett aus, schaltet sich der Bildschirm stilecht wie ein alter Röhrenfernseher aus und wieder ein.

*Hinweis aus der Rechtsabteilung: Bei der Entwicklung dieses Spiels wurden keine Kraftwerke beschädigt.*