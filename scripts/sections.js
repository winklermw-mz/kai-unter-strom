/* sections.js – Level-Dramaturgie aus handgebauten Abschnitts-Bausteinen.
   Jedes reguläre Level folgt denselben Akten: Einführung der Level-Mechanik (ungefährlich), Höhenbaustein, Kombination
   (Mechanik + Abgrund + Gegner), Höhenbaustein, Höhepunkt (Set-Piece), Ruhepunkt, ggf. weiterer Höhenbaustein, Boss-Vorraum.
   Zwischen den Bausteinen erzeugt der bisherige Generator in script.js prozedurales „Füllmaterial“.
   Die Reihenfolge der Höhenbausteine, Abstände und Varianten wählt ein Seed – die Bausteine selbst sind fest und damit testbar.
   Muss VOR script.js geladen werden. Stellt KMW.createSections(api) bereit. */
(() => {
    window.KMW = window.KMW || {};
    const GY = 150, PH = 17, TILE = 20;

    KMW.createSections = api => {
        let zones = [], mechs = [], customPlatforms = [], levelIndex = 0, flashlight = 0, darkFade = 0, tick = 0; // tick: Physik-Takt (unabhängig von der Bildrate)
        const snap = x => Math.round(x / TILE) * TILE;

        /* ===================== Baustein-Katalog ===================== */
        // w = Breite, pits = Abgründe [von, bis] relativ zum Bausteinanfang, items = Stichpunkt-Plätze [dx, y], build = Aufbau
        // act: intro | height | combo | setpiece | rest | ante  (bestimmt u. a., ob Level-Ereignisse pausieren)
        const MODULES = {};
        const def = (id, spec) => (MODULES[id] = Object.assign({ id, pits: [] }, spec));

        /* ---------- Höhenbausteine (alle Level) ---------- */
        def("stairs", { act: "height", w: 320, build: (B, z) => { // Treppe hinauf, Plateau mit Münzbogen, Treppe hinunter
            B.block(20, 136, 40); B.block(60, 122, 40); B.block(100, 108, 110); B.block(210, 122, 40); B.block(250, 136, 40);
            B.arc(118, 92, 5, 18, 10);
            if (z.level >= 1) B.enemy("ground", 155, 40, 108);
            if (z.v > .5) B.plat(130, 70, 50), B.toks(140, 56, 3, 14)
        } });
        def("valley", { act: "height", w: 340, build: (B, z) => { // Senke zwischen zwei Plateaus, oben eine Bröckelbrücke als schneller Weg
            B.block(0, 136, 30); B.block(30, 124, 100); B.block(230, 124, 110);
            B.enemy("ground", 180, 40, GY);
            B.toks(150, 136, 4, 16);
            B.crumb(132, 124, 48); B.crumb(182, 124, 46);
            B.toks(142, 110, 5, 18);
            if (z.level >= 2) B.pulse(Object.assign({ x: 172, y: 104, w: 14, h: 46, period: 220, warn: 40, on: 55, phase: 0 }, B.lookFor("ground")))
        } });
        def("split", { act: "height", w: 500, build: (B, z) => { // Ober- und Unterebene: oben riskant mit mehr Münzen, unten sicherer mit mehr Gegnern
            B.block(0, 136, 30); B.block(30, 122, 30);
            B.sign(4, "OBEN: RISKANT · UNTEN: SICHER");
            B.plat(66, 98, 80); B.plat(168, 98, 66); B.crumb(256, 98, 56); B.plat(332, 98, 70); B.crumb(424, 98, 44);
            B.toks(76, 84, 4, 18); B.toks(176, 84, 3, 18); B.toks(264, 84, 3, 18); B.toks(436, 84, 2, 16);
            B.enemy("ground", 200, 60, GY); B.enemy("ground", 400, 50, GY);
            if (z.level >= 1) B.enemy("ground", 200, 26, 98);
            B.pulse(Object.assign({ x: 300, y: 112, w: 14, h: 38, period: 200, warn: 40, on: 50, phase: 60 }, B.lookFor("ground")))
        } });
        def("climb", { act: "height", w: 280, build: (B, z) => { // kleiner Kletterschacht (Kesselhaus, Server-Balkon, Gerüst)
            B.block(40, 10, 150, 10, "wall");      // Decke
            B.block(40, 20, 10, 106, "wall");      // linke Wand, unten offen (Eingang)
            B.block(180, 60, 10, 90, "wall");      // rechte Wand bis zum Boden, oben offen (Ausgang)
            B.plat(52, 126, 40); B.plat(130, 104, 48); B.plat(52, 82, 40); B.plat(118, 60, 62); B.plat(190, 60, 40); B.plat(234, 98, 40);
            B.toks(64, 112, 2, 14); B.toks(142, 90, 2, 14); B.toks(62, 68, 2, 14); B.toks(130, 46, 3, 14);
            B.pickup(206, 44);
            B.sign(-6, z.level == 1 ? "KESSELHAUS" : z.level == 3 ? "SERVER-BALKON" : "GERÜST")
        } });


        /* ---------- Weitere Höhenbausteine: jedes Level bekommt ein eigenes Paar (siehe HEIGHT_PAIRS) ---------- */
        const SHAFT = ["SCHORNSTEIN", "KESSELHAUS", "BUNKERTURM", "SERVER-BALKON", "MESSMAST", "GERÜST", "KABELSCHACHT", "KÜHLTURM", "BAUMKRONE", "BAUGERÜST", "TANNENTURM", "NARRENTURM"];
        // Aufzugsschacht: eine Hebebühne fährt auf und ab, an den Wänden hängen Münz-Simse; oben rechts geht's raus
        def("lift", { act: "height", w: 300, build: (B, z) => {
            B.block(40, -96, 120, 10, "wall"); B.block(40, -86, 10, 212, "wall"); B.block(150, -30, 10, 180, "wall");
            B.mover({ x: 74, y: 138, w: 40, axis: "y", min: -52, max: 138, speed: .75, dir: -1, style: "scaffold" });
            [100, 56, 12].forEach((y, k) => { B.plat(k % 2 ? 50 : 120, y, 30); B.toks(k % 2 ? 58 : 128, y - 14, 2, 12) });
            B.plat(116, -30, 94); B.toks(150, -44, 3, 14); B.pickup(186, -48);
            B.plat(214, 20, 36); B.plat(246, 80, 40); B.toks(222, 6, 2, 14);
            B.sign(-6, SHAFT[z.level] + " · AUFZUG")
        } });
        // Säulenfeld: frei stehende Säulen steigen an und fallen wieder ab, darunter Abgrund
        def("pillars", { act: "height", w: 380, pits: [[44, 336]], build: (B, z) => {
            const tops = [128, 104, 80, 54, 30, 60, 92, 120];
            tops.forEach((y, k) => { B.block(42 + k * 36, y, 24, GY + 30 - y, "terrain"); B.toks(54 + k * 36, y - 14, 1, 0) });
            B.toks(170, 0, 3, 16); B.enemy("fly", 200, 60);
            B.sign(-6, z.level == 8 ? "BAUMSTÄMME" : "PFEILERFELD")
        } });
        // Bröckelturm: offene Zickzack-Kletterei, jede zweite Stufe zerfällt
        def("crumble", { act: "height", w: 300, build: (B, z) => {
            [[40, 128, 0], [92, 108, 1], [40, 86, 0], [92, 64, 1], [40, 42, 0], [92, 20, 1]].forEach(([x, y, c]) => { c ? B.crumb(x, y, 44) : B.plat(x, y, 40); B.toks(x + 12, y - 14, 2, 14) });
            B.block(150, 4, 20, GY - 4, "wall");
            B.plat(170, 4, 50); B.plat(222, 50, 40); B.plat(256, 100, 40); B.pickup(196, -12);
            B.sign(-6, SHAFT[z.level] + " · BRÖCKELT!")
        } });
        // Zinnen: Treppenstufen mit Lücken über dem Abgrund, mal hoch, mal tief
        def("ramparts", { act: "height", w: 380, pits: [[70, 100], [150, 180], [230, 262], [316, 344]], build: (B, z) => {
            [[20, 132, 50], [100, 112, 50], [180, 88, 50], [262, 118, 54], [344, 136, 36]].forEach(([x, y, w]) => B.block(x, y, w));
            B.toks(110, 96, 3, 14); B.toks(190, 72, 3, 14); B.arc(150, 70, 4, 20, 14);
            B.enemy("ground", 200, 20, 88); if (z.level >= 3) B.enemy("hop", 280, 20, 118);
            B.sign(-6, "ACHTUNG STUFEN")
        } });
        // Hochbrücke: über eine Rampe auf einen langen Steg über dem Abgrund, in der Mitte bröckelnd, mit Flug-Gegner
        def("bridge", { act: "height", w: 400, pits: [[100, 330]], build: (B, z) => {
            B.block(20, 132, 40); B.block(60, 114, 40); B.block(100, 96, 14, GY + 30 - 96, "wall");
            B.plat(100, 86, 80); B.crumb(180, 86, 50); B.plat(230, 86, 100); B.block(316, 96, 14, GY + 30 - 96, "wall");
            B.block(330, 114, 40); B.toks(110, 72, 4, 16); B.toks(186, 64, 3, 14); B.toks(240, 72, 5, 16);
            B.enemy("fly", 210, 50); B.enemy("ground", 270, 50, 86);
            B.sign(-6, "HOCHSTEG")
        } });
        // Unterführung: unten enge Passage mit Gegnern, oben auf dem Dach Münzen und eine taktende Gefahr
        def("overhang", { act: "height", w: 380, build: (B, z) => {
            B.block(20, 132, 30); B.block(50, 116, 30);
            B.block(80, 104, 230, 12, "wall");
            B.toks(100, 90, 6, 20); B.toks(120, 136, 4, 24);
            B.enemy("ground", 180, 60, GY); B.enemy("ground", 120, 40, 104);
            B.pulse(Object.assign({ x: 220, y: 66, w: 14, h: 38, period: 200, warn: 40, on: 50, phase: 20 }, B.lookFor("ground")));
            B.block(310, 120, 40);
            B.sign(-6, "OBEN ODER UNTEN?")
        } });


        /* ===================== Spielplatz-Abschnitte: Schrägen, Rollfässer, Seilrutsche, Kisten, Stromkästen ===================== */
        const ROLL_LOOK = ["barrel", "barrel", "trash", "fan", "drum", "drum", "cell", "plasma", "coconut", "barrel", "snow", "kamelle"];
        const bumpBox = b => {
            if (b.hits <= 0) { api.sfx("locked", b.x); return }
            b.hits--; b.anim = 8;
            if (b.content == "pickup") { b.pickups.push({ x: b.x + 8, y: b.y - 12, type: b.power(), collected: 0 }); api.sfx("powerup", b.x) }
            else { const P = api.player(); b.tokens.push({ x: P.x + 5, y: P.y + 6, collected: 0 }); api.burst(b.x + 8, b.y - 2, ["#ffd84a", "#fff"], 6, 1.2); api.text(b.x, b.y - 10, "+Münze") }
            for (const e of api.state().enemies) if (e.isAlive && e.x + 12 > b.x && e.x < b.x + b.w && Math.abs(e.y + 14 - b.y) < 6) api.killEnemy(e)
        };
        // Hügel: hinauf gegen herabrollende Fässer, oben ein Stromkasten, hinten die Abfahrt (im Winter vereist)
        def("hill", { act: "play", w: 420, build: (B, z) => {
            B.sign(-6, ["ACHTUNG ROLLENDE FÄSSER", "", "MÜLLSÄCKE IM ANROLLEN", "LÜFTER LOSE!", "KABELTROMMELN!", "KABELTROMMELN!", "AKKUZELLEN ROLLEN!", "PLASMAKUGELN!", "KOKOSNÜSSE!", "BIERFÄSSER!", "SCHNEEBÄLLE!", "KAMELLE-KUGELN!"][z.level] || "ACHTUNG ROLLGUT");
            B.slope(40, GY, 160, 93); B.block(160, 96, 80, null, "terrain"); B.slope(240, 93, 350, GY, z.level == 10);
            B.roller([[230, 96], [160, 96], [40, GY], [-30, GY]], 160, 0);
            B.box(192, 44, z.level % 2 ? "pickup" : "coin");
            B.toks(70, 120, 3, 22); B.toks(256, 92, 4, 22);
            B.enemy("ground", 190, 30, 96)
        } });
        // Seilrutsche: Rampe hoch, am Mast ins Seil springen und über den Abgrund gleiten; springen löst
        def("zipdown", { act: "play", w: 440, pits: [[196, 384]], build: (B, z) => {
            B.sign(-6, "SEILRUTSCHE · SPRINGEN ZUM LÖSEN");
            B.slope(30, GY, 150, 69); B.block(150, 72, 46, null, "terrain");
            B.zip(188, 60, 404, 116);
            for (let k = 0; k < 6; k++) B.tok(220 + k * 30, Math.round(60 + 56 * (32 + k * 30) / 216) + 10);
            B.enemy("fly", 300, 60);
            B.toks(400, 132, 2, 16)
        } });
        // Kiste auf die Druckplatte: Das Tor bleibt nur offen, solange etwas auf der Platte steht
        def("crate_gate", { act: "play", w: 400, build: (B, z) => {
            B.sign(-6, "DRUCKPLATTE · KISTE SCHIEBEN");
            const crate = B.crate(60, 40);
            const gate = B.block(300, 0, 8, GY, "gate");
            B.plate(176, 32, gate, crate);
            B.block(210, 142, 10, 8, "wall");             // Anschlag: hier bleibt die Kiste liegen
            B.box(120, 96, "coin"); B.toks(236, 132, 3, 16);
            B.toks(330, 132, 3, 16); B.enemy("ground", 360, 30, GY)
        } });
        // Kiste an die Mauer: zu hoch zum Springen, mit der Kiste als Tritt geht's hinauf; hinten eine Schräge hinab
        def("crate_wall", { act: "play", w: 400, build: (B, z) => {
            B.sign(-6, "ZU HOCH? KISTE HOLEN!");
            B.crate(70, 40);
            B.block(250, 88, 90, null, "terrain"); B.slope(340, 85, 396, GY);
            B.toks(262, 74, 4, 16); B.box(150, 92, "coin");
            B.enemy("ground", 300, 30, 88)
        } });
        // Stromkästen: von unten anstoßen; einer enthält ein Power-up, der obere Reihe erreicht man über das Gerüst
        def("boxes", { act: "play", w: 380, build: (B, z) => {
            B.sign(-6, "STROMKÄSTEN ANSTOSSEN");
            B.box(60, 96); B.box(76, 96); B.box(92, 96, "pickup"); B.box(108, 96);
            B.plat(170, 112, 70); B.box(190, 58); B.box(206, 58); B.box(222, 58);
            B.slope(270, GY, 330, 113); B.block(330, 116, 50, null, "terrain");
            B.enemy("ground", 100, 50, GY); B.enemy("hop", 220, 20, GY)
        } });


        /* ===================== Leitmotiv-Abschnitte (leicht/schwer), Weggabelung, Geheimverstecke ===================== */
        // Rutschen leicht: Kabelkanäle, unter denen man nur rutschend durchkommt
        /* Übungsstationen: ungefährliche Ersteinführung einer Bewegung (keine Gegner, keine Abgründe, Belohnung für Ausprobieren) */
        def("learn_slide", { act: "play", w: 300, build: (B, z) => {
            B.sign(-6, "ÜBUNG · RUTSCHEN: ▼ BEIM LAUFEN"); B.checkpoint(10);
            B.learn(40, 180, "slide", "Übung: Beim Laufen ▼ drücken (am Handy: Rutsch-Taste) – KAI rutscht unter dem Kanal durch.", "Rutschen gelernt!");
            B.duct(110, 70); B.toks(116, 140, 4, 14);
            B.toks(220, 136, 3, 18)
        } });
        def("learn_roll", { act: "play", w: 300, build: (B, z) => {
            B.sign(-6, "ÜBUNG · ABROLLEN: VOM VORSPRUNG LAUFEN");
            B.learn(20, 260, "roll", "Übung: Vom Vorsprung herunterlaufen – bei harter Landung in voller Fahrt rollt KAI ab und behält das Tempo.", "Abrollen gelernt!");
            B.slope(20, GY, 100, 103); B.block(100, 106, 50, null, "terrain");
            B.toks(60, 112, 3, 16); B.toks(190, 136, 5, 16)
        } });
        def("learn_pound", { act: "play", w: 300, build: (B, z) => {
            B.sign(-6, "ÜBUNG · STAMPFEN: IN DER LUFT ▼");
            B.learn(10, 250, "pound", "Übung: Auf den Kasten springen und in der Luft ▼ drücken – der Stampfer bricht den Deckel.", "Stampfer gelernt!");
            B.cache(80, "coins");
            B.toks(220, 136, 3, 18)
        } });
        def("learn_zip", { act: "play", w: 340, build: (B, z) => {
            B.sign(-6, "ÜBUNG · SEILRUTSCHE: INS SEIL SPRINGEN");
            B.learn(10, 310, "zip", "Übung: Von der Kante ins Seil springen und gleiten – Sprung löst wieder.", "Seilrutsche gelernt!");
            B.slope(20, GY, 120, 81); B.block(120, 84, 40, null, "terrain");
            B.zip(152, 72, 320, 128);
            for (let k = 0; k < 4; k++) B.tok(190 + k * 30, Math.round(72 + 56 * (38 + k * 30) / 168) + 10)
        } });
        def("slide_a", { act: "play", w: 400, build: (B, z) => {
            B.sign(-6, "▼ BEIM LAUFEN: RUTSCHEN");
            B.duct(90, 50); B.toks(98, 140, 3, 14);
            B.enemy("ground", 180, 24, GY);
            B.duct(250, 80); B.toks(258, 140, 5, 14);
            B.block(360, 126, 30, 10, "duct"); B.toks(366, 112, 2, 16)
        } });
        // Rutschen schwer: Abfahrt mit Schwung in einen langen Kanal, danach Strahlen auf Kopfhöhe
        def("slide_b", { act: "play", w: 480, build: (B, z) => {
            B.sign(-6, "RUTSCHPARTIE · ▼ GEDRÜCKT HALTEN");
            B.slope(20, GY, 100, 107); B.block(100, 110, 40, null, "terrain"); B.slope(140, 107, 230, GY);
            B.duct(240, 120); B.toks(250, 140, 6, 18); B.enemy("ground", 300, 20, GY);
            B.pulse({ x: 390, y: 114, w: 10, h: 20, period: 160, warn: 30, on: 90, phase: 0, look: "beam" });
            B.pulse({ x: 430, y: 114, w: 10, h: 20, period: 160, warn: 30, on: 90, phase: 80, look: "beam" });
            B.toks(388, 140, 4, 14)
        } });
        // Stampfen leicht: zwei Verstecke mit brüchigem Deckel, dazwischen Gegner für die Schockwelle
        def("pound_a", { act: "play", w: 400, build: (B, z) => {
            B.sign(-6, "IN DER LUFT ▼: STAMPFEN");
            B.cache(30, "coins");
            B.enemy("ground", 160, 16, GY); B.enemy("ground", 200, 16, GY);
            B.cache(270)
        } });
        // Stampfen schwer: Turm von oben nach unten durchschlagen, auf jeder Etage ein Gegner
        def("pound_b", { act: "play", w: 440, build: (B, z) => {
            B.sign(-6, "ABSTIEG · ETAGEN DURCHSCHLAGEN");
            B.slope(20, GY, 140, 57);
            B.block(140, 60, 10, null, "terrain"); B.block(250, -70, 10, 200, "wall");
            [60, 90, 120].forEach((y, k) => { B.cracked(150, y, 100, 8); B.toks(170, y + 18, 4, 16); if (k) B.enemy("ground", 200, 30, y) });
            B.toks(290, 132, 3, 16)
        } });
        // Stromkästen schwer: Trittsteine über dem Abgrund, oben Kästen, auf einem Kasten steht ein Gegner
        def("boxes_b", { act: "play", w: 420, pits: [[96, 320]], build: (B, z) => {
            B.sign(-6, "KÄSTEN ALS TRITTSTEINE");
            [104, 152, 200, 248, 296].forEach(dx => B.plat(dx, 112, 28));
            B.box(158, 50); B.box(254, 50, "pickup"); B.box(206, 50);
            B.enemy("ground", 214, 0, 50);
            B.enemy("fly", 230, 40);
            B.toks(112, 96, 5, 48)
        } });
        // Hügel schwer: oben steht ein Werfer, der das Rollgut anstößt; besiegt man ihn, ist Ruhe
        def("hill_b", { act: "play", w: 460, build: (B, z) => {
            B.sign(-6, "DER WERFER OBEN STÖSST AN!");
            B.enemy("ground", 20, 20, GY);
            B.slope(60, GY, 200, 83); B.block(200, 86, 90, null, "terrain"); B.slope(290, 83, 400, GY, z.level == 10);
            const thrower = B.enemy("ground", 250, 30, 86);
            const r1 = B.roller([[220, 86], [200, 86], [60, GY], [-40, GY]], 120, 0); r1.owner = thrower;
            B.roller([[280, 86], [290, 86], [400, GY], [470, GY]], 200, 60);
            B.toks(90, 120, 4, 24); B.box(236, 40)
        } });
        // Seilrutsche schwer: zwei Seile hintereinander, dazwischen eine kleine Insel
        def("zip_b", { act: "play", w: 540, pits: [[196, 500]], build: (B, z) => {
            B.sign(-6, "DOPPEL-SEILRUTSCHE");
            B.slope(30, GY, 150, 69); B.block(150, 72, 46, null, "terrain");
            B.zip(188, 60, 330, 96); B.plat(316, 124, 50);
            B.zip(370, 92, 520, 124);
            for (let k = 0; k < 4; k++) B.tok(214 + k * 30, Math.round(60 + 36 * (26 + k * 30) / 142) + 10);
            for (let k = 0; k < 4; k++) B.tok(396 + k * 30, Math.round(92 + 32 * (26 + k * 30) / 150) + 10);
            B.enemy("fly", 260, 60); B.enemy("fly", 440, 60)
        } });
        // Weggabelung: oben Laufsteg mit Bröckelstück und mehr Münzen, unten Kabelkanal mit Gegnern; am Ende ein Versteck
        def("fork", { act: "play", w: 520, build: (B, z) => {
            B.sign(-6, "OBEN ODER UNTEN?");
            B.plat(20, 124, 30); B.plat(60, 102, 40); B.plat(110, 90, 100); B.crumb(214, 90, 40); B.plat(258, 84, 100);
            B.toks(118, 76, 5, 18); B.toks(266, 70, 5, 18); B.pickup(340, 66); B.enemy("fly", 200, 50);
            B.duct(140, 60, 98); B.toks(146, 140, 3, 18); B.enemy("ground", 240, 40, GY); B.enemy("ground", 320, 30, GY);
            B.cache(400)
        } });


        /* ===================== Rätsel: je Level eine eigene Schalterlogik ===================== */
        // 0 · Kohlenkiste: Die Kiste steht oben auf der Rampe und muss über die Kante auf die Platte fallen
        def("puz_drop", { act: "puzzle", w: 400, build: (B, z) => {
            B.sign(-6, "RÄTSEL · KISTE AUF DIE PLATTE");
            B.block(100, 90, 120, 18, "terrain"); B.plat(66, 120, 24); B.plat(232, 120, 24);
            B.crate(104, 60, 90); B.toks(150, 76, 3, 16);
            const plate = B.plate(76, 32), gate = B.gate(320);
            B.lock(gate, () => plate.on);
            B.toks(340, 132, 3, 16)
        } });
        // 1 · Zwei Platten: Eine hält die Kiste, die andere startet den Sprint zum Tor
        def("puz_two", { act: "puzzle", w: 420, build: (B, z) => {
            B.sign(-6, "RÄTSEL · BEIDE PLATTEN");
            const a = B.plate(80, 32); B.crate(150, 20);
            const b = B.plate(210, 32), gate = B.gate(330);
            B.lock(gate, () => a.on && b.on, 70);
            B.lamps(316, 22, [() => a.on, () => b.on]);
            B.toks(250, 120, 3, 16); B.toks(350, 132, 3, 16)
        } });
        // 2 · Stampfschalter: oben auf dem Turm drücken, dann rutschend zum Tor
        def("puz_pound", { act: "puzzle", w: 420, build: (B, z) => {
            B.sign(-6, "RÄTSEL · SCHALTER STAMPFEN");
            B.slope(20, GY, 110, 77); B.block(110, 80, 60, null, "terrain");
            const sw = B.pswitch(130, 80, 190), gate = B.gate(330);
            B.lock(gate, () => sw.on);
            B.duct(230, 50); B.toks(236, 140, 3, 14); B.toks(350, 132, 3, 16)
        } });
        // 3 · Rutsch-Sprint: Die Platte gibt das Tor nur kurz frei – laufend zu langsam, rutschend schnell genug
        def("puz_sprint", { act: "puzzle", w: 400, build: (B, z) => {
            B.sign(-6, "RÄTSEL · ZU WEIT ZUM LAUFEN?");
            const plate = B.plate(30, 32), gate = B.gate(250);
            B.lock(gate, () => plate.on, 92);
            B.duct(130, 50); B.toks(70, 140, 6, 26); B.toks(280, 132, 4, 16)
        } });
        // 4 · Sicherung holen: Aufwind nach oben, Zelle greifen, per Seil über den Abgrund und einsetzen
        def("puz_cell", { act: "puzzle", w: 480, pits: [[150, 300]], build: (B, z) => {
            B.sign(-6, "RÄTSEL · ZELLE ZUM SCHALTKASTEN");
            B.updraft(30, 30, 50, z.level == 4 ? "gust" : "fan"); B.plat(66, 60, 70); B.cell(100, 60);
            B.zip(128, 50, 312, 106);
            const gate = B.gate(410); let ok = 0;
            B.socket(370, 1, () => { ok = 1 }); B.lock(gate, () => ok);
            B.toks(420, 132, 3, 16)
        } });
        // 5 · Schaltfolge: Die Lampen über dem Tor zeigen die Reihenfolge; falsch gedrückt = alles zurück
        def("puz_order", { act: "puzzle", w: 400, build: (B, z) => {
            B.sign(-6, "RÄTSEL · REIHENFOLGE BEACHTEN");
            const order = [[1, 2, 0], [2, 0, 1], [0, 2, 1]][z.level % 3], boxes = [];
            let pos = 0;
            const hit = bb => {
                if (pos >= 3 || bb.lit) return;
                if (boxes[order[pos]] == bb) { bb.lit = 1; pos++; api.text(bb.x, bb.y - 10, pos + ".") }
                else { boxes.forEach(q => q.lit = 0); pos = 0; api.sfx("locked", bb.x); api.text(bb.x - 10, bb.y - 10, "Falsch!") }
            };
            [80, 140, 200].forEach((dx, k) => boxes.push(B.sbox(dx, 96, hit, "" + (k + 1))));
            const gate = B.gate(310);
            B.lock(gate, () => pos >= 3);
            B.lamps(296, 22, [0, 1, 2].map(k => () => (api.frame() >> 5) % 4 == k ? 1 : 0));
            B.sign(250, "FOLGE: " + order.map(k => k + 1).join(" › "));
            B.enemy("ground", 140, 50, GY); B.toks(330, 132, 3, 16)
        } });
        // 6 · Drei Akkuzellen: eine im Kanal, eine oben, eine unter dem Bröckeldeckel
        def("puz_cells", { act: "puzzle", w: 540, build: (B, z) => {
            B.sign(-6, "RÄTSEL · DREI ZELLEN EINSETZEN");
            B.duct(60, 70); B.cell(96, GY);
            B.plat(160, 116, 30); B.plat(200, 90, 40); B.cell(220, 90);
            B.block(270, 110, 10, null, "terrain"); B.block(350, 110, 10, null, "terrain"); B.cracked(280, 110, 70, 10); B.cell(316, GY);
            const gate = B.gate(480); let ok = 0;
            B.socket(440, 3, () => { ok = 1 }); B.lock(gate, () => ok);
            B.enemy("ground", 400, 20, GY); B.toks(490, 132, 2, 16)
        } });
        // 7 · Plasma-Schleuse: Jeder Kasten schaltet ein Feld ab – und das andere wieder ein
        def("puz_lock", { act: "puzzle", w: 400, build: (B, z) => {
            B.sign(-6, "RÄTSEL · SCHLEUSE");
            const st = [0, 0], a = B.pulse({ x: 151, y: 0, w: 6, h: GY, period: 0, look: "efence" }), b = B.pulse({ x: 291, y: 0, w: 6, h: GY, period: 0, look: "efence" });
            B.lock(B.gate(150), () => st[0]); B.lock(B.gate(290), () => st[1]);
            const boxes = [];
            boxes.push(B.sbox(100, 96, bb => { st[0] = 1; st[1] = 0; a.off = 1; b.off = 0; boxes.forEach(q => q.lit = q == bb ? 1 : 0); api.text(bb.x - 10, bb.y - 10, "Tor 1 auf, Tor 2 zu") }, "1"));
            boxes.push(B.sbox(230, 96, bb => { st[1] = 1; st[0] = 0; b.off = 1; a.off = 0; boxes.forEach(q => q.lit = q == bb ? 1 : 0); api.text(bb.x - 10, bb.y - 10, "Tor 2 auf, Tor 1 zu") }, "2"));
            B.toks(190, 120, 3, 14); B.toks(320, 132, 3, 16)
        } });
        // 8 · Abrissbirne: Der Kasten lässt eine Kugel die Rampe hinabrollen, die die Bretterwand durchschlägt
        def("puz_ball", { act: "puzzle", w: 420, build: (B, z) => {
            B.sign(-6, "RÄTSEL · WAND DURCHBRECHEN");
            B.plat(4, 116, 30); B.block(40, 80, 100, null, "terrain"); B.slope(140, 77, 240, GY);
            const r = B.roller([[100, 80], [140, 80], [240, GY], [400, GY]], 999, 0); r.manual = 1;
            B.sbox(48, 32, bb => { if (!r.balls.length) { r.balls.push({ x: B.X(100), vx: 0, spin: 0 }); bb.lit = 1; api.text(bb.x, bb.y - 10, "Rollt!") } });
            B.cracked(280, 20, 14, 130);
            B.toks(60, 66, 3, 16); B.toks(320, 132, 4, 16)
        } });
        // 9 · Demo-Zug: Ein Gegner läuft über die Platte – in diesem Moment die Kiste durchs Tor, dann als Tritt zum Kasten
        def("puz_demo", { act: "puzzle", w: 440, build: (B, z) => {
            B.sign(-6, "RÄTSEL · WARTEN, SCHIEBEN, KLETTERN");
            B.enemy("ground", 60, 40, GY); const plate = B.plate(70, 30);
            B.crate(140, 100); const g1 = B.gate(176); B.lock(g1, () => plate.on, 150);
            const g2 = B.gate(370); let ok = 0;
            B.sbox(262, 60, bb => { ok = 1; bb.lit = 1 }); B.lock(g2, () => ok);
            B.toks(200, 132, 3, 16); B.toks(390, 132, 3, 16)
        } });
        // 10 · Eiskeller: Durch den Deckel stampfen, unten die Platte drücken, schnell wieder hinaus
        def("puz_cellar", { act: "puzzle", w: 420, build: (B, z) => {
            B.sign(-6, "RÄTSEL · DER SCHALTER IST IM KELLER");
            B.block(60, 110, 10, null, "terrain"); B.block(150, 110, 10, null, "terrain"); B.cracked(70, 110, 80, 10);
            const plate = B.plate(94, 32), gate = B.gate(320);
            B.lock(gate, () => plate.on, 200);
            B.block(190, 110, 10, null, "terrain"); B.block(260, 110, 10, null, "terrain"); B.cracked(200, 110, 60, 10); B.toks(210, 136, 3, 16);
            B.toks(340, 132, 3, 16)
        } });
        // 11 · Schalterlogik: Jeder Kasten schaltet mehrere Tore um
        def("puz_toggle", { act: "puzzle", w: 420, build: (B, z) => {
            B.sign(-6, "RÄTSEL · JEDER KASTEN SCHALTET MEHRERE TORE");
            const gates = [B.gate(270), B.gate(300), B.gate(330)], st = [0, 0, 0];
            gates.forEach((g, k) => B.lock(g, () => st[k]));
            const sets = [[0, 1], [1, 2], [2]];
            [70, 130, 190].forEach((dx, k) => B.sbox(dx, 96, bb => { sets[k].forEach(i => st[i] ^= 1); bb.lit ^= 1 }, "ABC"[k]));
            B.lamps(262, 22, [0, 1, 2].map(k => () => st[k]));
            B.toks(350, 132, 3, 16)
        } });

        /* ===================== Weggabelung: zwei weitere Formen ===================== */
        // Oben die Seilrutsche, unten ein langer Kanal mit Gegnern und Versteck
        def("fork2", { act: "play", w: 520, build: (B, z) => {
            B.sign(-6, "SEIL ODER KANAL?");
            B.plat(30, 112, 30); B.plat(70, 80, 46);
            B.zip(110, 66, 340, 108);
            for (let k = 0; k < 6; k++) B.tok(140 + k * 34, Math.round(66 + 42 * (30 + k * 34) / 230) + 12);
            B.duct(150, 120, 112); B.toks(160, 140, 5, 22); B.enemy("ground", 300, 20, GY);
            B.enemy("fly", 240, 60); B.cache(390)
        } });
        // Oben Trittsteine mit Kästen, unten rollt es von vorn
        def("fork3", { act: "play", w: 520, build: (B, z) => {
            B.sign(-6, "KÄSTEN ODER ROLLBAHN?");
            B.plat(20, 120, 30); B.plat(60, 98, 30); B.plat(100, 86, 120); B.crumb(224, 86, 30); B.plat(258, 92, 90);
            B.box(120, 40); B.box(160, 40, "pickup"); B.box(200, 40); B.enemy("ground", 160, 40, 86);
            B.roller([[370, GY], [-20, GY]], 170, 0);
            B.toks(40, 136, 5, 50); B.cache(390, "coins")
        } });

        /* ===================== Zwischenstücke: kurze, verschiedene Passagen ===================== */
        def("i_hills", { act: "play", w: 260, build: (B, z) => {
            B.slope(10, GY, 60, 117); B.slope(60, 117, 110, GY); B.slope(140, GY, 190, 111); B.slope(190, 111, 240, GY);
            B.toks(118, 136, 2, 12); B.toks(52, 104, 2, 14); B.toks(182, 98, 2, 14); B.enemy("fly", 125, 60)
        } });
        def("i_dive", { act: "play", w: 300, pits: [[136, 198]], build: (B, z) => {
            B.sign(-6, "ANLAUF!"); B.slope(20, GY, 100, 115); B.block(100, 118, 36, null, "terrain");
            B.arc(140, 92, 4, 18, 14); B.enemy("ground", 260, 20, GY)
        } });
        def("i_ducts", { act: "play", w: 320, build: (B, z) => {
            B.duct(40, 40); B.block(120, 130, 12, 20, "wall"); B.duct(170, 50); B.block(260, 126, 12, 24, "wall");
            B.toks(46, 140, 2, 16); B.toks(176, 140, 3, 16); B.tok(126, 110); B.tok(266, 106)
        } });
        def("i_rollflat", { act: "play", w: 300, build: (B, z) => {
            B.roller([[300, GY], [-20, GY]], 110, 0); B.plat(120, 104, 50); B.toks(126, 90, 3, 16); B.toks(40, 136, 3, 40)
        } });
        def("i_crates", { act: "play", w: 280, build: (B, z) => {
            B.crate(100, 60); B.crate(116, 60); B.crate(116, 60, GY - 16);
            B.block(170, 104, 60, null, "terrain"); B.slope(230, 101, 270, GY);
            B.toks(176, 90, 3, 16); B.enemy("ground", 200, 20, 104)
        } });
        def("i_zipshort", { act: "play", w: 300, pits: [[90, 230]], build: (B, z) => {
            B.plat(20, 116, 30); B.plat(54, 90, 34); B.zip(80, 78, 260, 116);
            for (let k = 0; k < 4; k++) B.tok(110 + k * 36, Math.round(78 + 38 * (30 + k * 36) / 180) + 12)
        } });
        def("i_boxarc", { act: "play", w: 280, build: (B, z) => {
            B.slope(20, GY, 90, 115); B.block(90, 118, 100, null, "terrain"); B.slope(190, 115, 260, GY);
            [96, 114, 132, 150, 168].forEach((dx, k) => B.box(dx, [76, 68, 64, 68, 76][k], k == 2 ? "pickup" : "coin"));
            B.enemy("ground", 140, 36, 118)
        } });
        def("i_cellars", { act: "play", w: 320, build: (B, z) => {
            [20, 120, 220].forEach((dx, k) => { B.block(dx, 116, 8, null, "terrain"); B.block(dx + 68, 116, 8, null, "terrain"); B.cracked(dx + 8, 116, 60, 8); B.toks(dx + 20, 136, 3, 14) });
            B.enemy("ground", 160, 0, 116)
        } });
        def("i_lowceil", { act: "play", w: 320, build: (B, z) => {
            B.sign(-6, "NIEDRIGER GANG"); B.duct(40, 240, 100);
            B.enemy("ground", 120, 30, GY); B.enemy("ground", 220, 30, GY); B.toks(60, 140, 6, 36)
        } });
        def("i_shock", { act: "play", w: 300, build: (B, z) => {
            B.plat(60, 96, 120); B.toks(70, 82, 5, 22);
            B.enemy("ground", 100, 30, GY); B.enemy("ground", 150, 30, GY); B.enemy("ground", 210, 20, GY); B.sign(-6, "SCHOCKWELLE?")
        } });
        def("i_gauntlet", { act: "play", w: 320, build: (B, z) => {
            B.sign(-6, "DUCKEN ODER SPRINGEN");
            [[60, 112], [130, 140], [200, 112], [260, 140]].forEach(([dx, y], k) => B.pulse({ x: dx, y, w: 10, h: y == 112 ? 22 : 10, period: 180, warn: 30, on: 110, phase: k * 30, look: "beam" }));
            B.toks(90, 120, 4, 50)
        } });
        def("i_slalom", { act: "play", w: 340, build: (B, z) => {
            B.block(0, 104, 40, null, "terrain"); B.slope(40, 101, 120, GY); B.duct(130, 70); B.slope(210, GY, 290, 101); B.block(290, 104, 50, null, "terrain");
            B.plat(-30, 126, 26); B.toks(136, 140, 4, 18); B.toks(296, 90, 2, 16)
        } });

        /* ---------- Ruhepunkt und Boss-Vorraum ---------- */
        def("rest", { act: "rest", w: 300, build: (B, z) => {
            B.decor("rest", 40);
            B.checkpoint(30); B.cup(160, 138); B.npc(220, 1);
            B.toks(130, 122, 3, 14)
        } });
        def("ante", { act: "ante", w: 360, build: (B, z) => {
            B.decor("ante", 0);
            B.checkpoint(30);
            B.sign(150, "ACHTUNG: " + api.bossName().toUpperCase() + " VORAUS");
            const form = z.level % 3;
            if (form == 0) { B.cup(110, 138); B.toks(200, 120, 4, 16) }
            else if (form == 1) { B.block(90, 134, 50); B.block(140, 118, 60); B.block(200, 134, 50); B.cup(160, 106); B.toks(208, 118, 3, 14) }
            else { B.plat(96, 108, 50); B.plat(170, 82, 50); B.cup(186, 70); B.toks(104, 94, 3, 14); B.toks(240, 126, 4, 14) }
            const gate = B.block(z.w - 12, 0, 8, GY, "bossgate"); gate.open = 1;
            B.mech({ kind: "bossgate", block: gate })
        } });

        /* ---------- Level 0: Vergangenheit – Überdruckventile, Kohleschütte, Lore ---------- */
        const valve = (B, dx, phase) => { B.block(dx - 12, 134, 12, 16, "valve"); B.pulse({ x: dx, y: 128, w: 46, h: 18, period: 150, warn: 30, on: 48, phase, look: "valve" }) };
        def("past_intro", { act: "intro", w: 400, build: B => {
            B.sign(6, "ÜBERDRUCKVENTIL: TAKT ABWARTEN");
            valve(B, 90, 0); valve(B, 180, 50); valve(B, 270, 100);
            B.arc(80, 100, 6, 40, 8);
            B.pulse({ x: 352, y: 0, w: 14, h: GY, period: 180, warn: 40, on: 55, phase: 20, look: "coal" })
        } });
        def("past_combo", { act: "combo", w: 470, pits: [[80, 220]], build: B => {
            B.mover({ x: 60, y: 138, w: 34, axis: "x", min: 60, max: 186, speed: .8, style: "cart", carry: 1 });
            B.pulse({ x: 142, y: 0, w: 14, h: 128, period: 200, warn: 45, on: 55, phase: 0, look: "coal" });
            B.toks(100, 116, 6, 20);
            valve(B, 290, 30);
            B.enemy("ground", 400, 45, GY)
        } });
        def("past_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => {
            B.checkpoint(16); B.sign(40, "LORENFAHRT · BALKEN ÜBERSPRINGEN");
            const ride = B.mover({ x: 52, y: 138, w: 40, axis: "ride", min: 52, max: 748, speed: 1.3, style: "ride", carry: 1, look: "lore" });
            B.mech({ kind: "rail", from: 52, to: 788, y: 146, look: "lore", ride });
            for (const dx of [240, 420, 640]) B.pulse({ x: dx, y: 112, w: 8, h: 13, period: 0, look: "beam" });
            B.enemy("fly", 330, 50);
            for (let k = 0; k < 10; k++) B.tok(150 + k * 60, 104 - (k % 3) * 10);
            B.sign(772, "ENDSTATION")
        } });

        /* ---------- Level 1: Konventionelle Kraftwerke – Hebel/Druckventil, Rohrbrücke, Kranbahn, Dampfwand ---------- */
        def("konv_intro", { act: "intro", w: 400, pits: [[260, 316]], build: B => {
            B.sign(6, "HEBEL UMLEGEN = DAMPF AUS");
            const wall = B.pulse({ x: 160, y: 0, w: 14, h: GY, period: 0, look: "steamwall" });
            B.lever(70, GY, () => { wall.off = 1 });
            B.toks(190, 132, 3, 16);
            B.custom(240, 134, 96, "pipe"); B.toks(256, 118, 4, 18)
        } });
        def("konv_combo", { act: "combo", w: 500, pits: [[100, 300]], build: B => {
            B.custom(30, 120, 70, "pipe"); B.custom(290, 120, 70, "pipe");
            B.mover({ x: 100, y: 112, w: 34, axis: "x", min: 100, max: 254, speed: .8, style: "hook", carry: 1 });
            B.toks(120, 98, 6, 22);
            valve(B, 384, 40);
            B.enemy("ground", 450, 40, GY)
        } });
        def("konv_set", { act: "setpiece", w: 940, pits: [[220, 262], [440, 488], [660, 702]], build: B => {
            B.checkpoint(16); B.sign(54, "DAMPF! LAUF!");
            B.mech({ kind: "chase", x0: B.X(70), x1: B.X(880), look: "steam" });
            B.custom(424, 116, 80, "pipe");
            B.enemy("ground", 340, 40, GY); B.enemy("ground", 580, 30, GY);
            for (let k = 0; k < 12; k++) B.tok(110 + k * 62, k % 2 ? 120 : 132);
            B.plat(800, 100, 76); B.sign(800, "NOTABSCHALTUNG")
        } });

        /* ---------- Level 2: Müllheizkraftwerk – Feuerstoß-Rhythmus, Müllgreifer, absinkende Bunkerplattformen, Arena ---------- */
        def("muell_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "FEUERROST: DER WELLE FOLGEN");
            [90, 150, 210, 270].forEach((dx, k) => B.pulse({ x: dx, y: 100, w: 14, h: 50, period: 220, warn: 40, on: 60, phase: k * 45, look: "flame" }));
            B.toks(96, 128, 4, 60);
            B.mover({ x: 318, y: 138, w: 34, axis: "y", min: 82, max: 138, speed: .6, style: "grab" });
            B.plat(362, 82, 50); B.toks(372, 68, 3, 14)
        } });
        def("muell_combo", { act: "combo", w: 500, pits: [[80, 318]], build: B => {
            B.sign(4, "BUNKER SINKT · NICHT TRÖDELN");
            for (const dx of [96, 172, 248]) { B.mover({ x: dx, y: 140, w: 42, axis: "sink", min: 140, max: 232, speed: .45, style: "sinker" }); B.toks(dx + 14, 124, 2, 14) }
            B.pulse({ x: 360, y: 100, w: 14, h: 50, period: 200, warn: 40, on: 55, phase: 0, look: "flame" });
            B.enemy("ground", 440, 40, GY)
        } });
        def("muell_set", { act: "setpiece", w: 460, build: (B, z) => {
            B.checkpoint(16); B.sign(70, "MÜLLBUNKER");
            const gl = B.block(48, 0, 8, GY, "gate"), gr = B.block(z.w - 20, 0, 8, GY, "gate");
            gl.open = gr.open = 1;
            B.plat(120, 112, 56); B.plat(286, 112, 56); B.plat(196, 82, 56);
            B.pulse({ x: 222, y: 100, w: 14, h: 50, period: 260, warn: 50, on: 50, phase: 0, look: "flame" });
            const d = z.level;
            B.mech({ kind: "arena", x0: B.X(56), x1: B.X(z.w - 20), gates: [gl, gr], waves: [["ground", "ground"], ["special", "ground", "hop"], d >= 2 ? ["special", "special", "ground", "hop"] : ["special", "ground", "ground"]] })
        } });

        /* ---------- Level 3: Rechenzentrum – Lüfter-Aufwind, Rack-Plattformen im Takt, heiß/kalt-Kühlgänge, Dunkelabschnitt ---------- */
        def("rz_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "LÜFTER TRAGEN · RACKS BLINKEN");
            B.updraft(60, 30, 56, "fan"); B.plat(100, 70, 56); B.toks(110, 56, 3, 16);
            B.rack(200, 118, 0); B.rack(254, 100, 1); B.rack(308, 118, 0);
            B.toks(212, 104, 2, 14); B.toks(266, 86, 2, 14); B.toks(320, 104, 2, 14)
        } });
        def("rz_combo", { act: "combo", w: 520, pits: [[190, 396]], build: B => {
            B.sign(4, "KÜHLGANG: NUR AUF BLAU");
            // Drei Heizplatten schalten nacheinander von Blau über Warnblinken auf Orange (Takt 240, je 80 versetzt: immer höchstens eine glüht)
            [24, 84, 144].forEach((dx, k) => B.pulse({ x: dx, y: 136, w: 40, h: 14, period: 240, warn: 40, on: 70, phase: k * 80, look: "heat" }));
            B.rack(196, 124, 0); B.rack(246, 110, 1); B.rack(296, 124, 0); B.rack(346, 110, 1);
            B.toks(208, 110, 4, 50);
            B.enemy("special", 460, 40, GY)
        } });
        def("rz_set", { act: "setpiece", w: 740, pits: [[270, 440]], build: B => {
            B.checkpoint(16); B.sign(44, "NOTBELEUCHTUNG AUSGEFALLEN");
            B.mech({ kind: "flashlight", x: B.X(70) });
            B.mech({ kind: "dark", x0: B.X(84), x1: B.X(700) });
            B.pulse({ x: 120, y: 136, w: 40, h: 14, period: 200, warn: 40, on: 70, phase: 0, look: "heat" });
            B.pulse({ x: 196, y: 136, w: 40, h: 14, period: 200, warn: 40, on: 70, phase: 100, look: "heat" });
            B.rack(276, 124, 0); B.rack(326, 110, 1); B.rack(376, 124, 0);
            B.toks(288, 110, 3, 50);
            B.enemy("ground", 500, 40, GY); B.enemy("special", 640, 36, GY);
            B.plat(540, 96, 44);
            B.sign(704, "LICHT AN")
        } });

        /* ---------- Level 4: Windpark – Rotorblätter als drehende Plattformen, Böen-Röhren, Turmaufstieg ---------- */
        def("wind_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "ROTOR: MITFAHREN");
            B.rotor(140, 92, 38, .012, 0);
            B.toks(126, 40, 3, 14);
            B.updraft(270, 30, 50, "gust"); B.plat(316, 60, 56); B.toks(326, 46, 3, 16)
        } });
        def("wind_combo", { act: "combo", w: 480, pits: [[100, 340]], build: B => {
            B.rotor(162, 98, 36, .013, 0); B.rotor(282, 98, 36, .013, Math.PI);
            B.toks(150, 50, 2, 24); B.toks(270, 50, 2, 24);
            B.enemy("ground", 410, 40, GY)
        } });
        def("wind_set", { act: "setpiece", w: 540, pits: [[300, 446]], build: B => {
            B.checkpoint(16); B.sign(40, "WINDRAD-TURM · AUFSTIEG");
            B.block(140, 14, 120, 10, "tower");            // Turmkopf (Decke)
            B.block(140, 24, 10, 102, "tower");            // linke Wand, unten Eingang
            B.block(250, 44, 10, 106, "tower");            // rechte Wand bis zum Boden, oben Ausgang
            B.plat(150, 126, 40); B.plat(205, 102, 45); B.plat(150, 78, 40); B.plat(205, 54, 45); B.plat(232, 44, 70);
            B.updraft(152, 36, 64, "gust");
            B.toks(162, 112, 2, 14); B.toks(214, 88, 2, 14); B.toks(160, 64, 2, 14); B.toks(214, 40, 2, 14);
            B.rotor(372, 96, 36, .013, Math.PI * .75);
            B.toks(360, 46, 2, 24)
        } });

        /* ---------- Level 5: Baustelle Campus – Betoneimer mit Schattenwarnung, Gerüstaufzug, Kranhaken, Schalter-Parcours ---------- */
        def("campus_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "SCHATTEN = BETONEIMER KOMMT");
            B.dropper(80, 170, 0); B.dropper(150, 170, 57); B.dropper(220, 170, 114);
            B.toks(70, 132, 3, 70);
            B.mover({ x: 290, y: 138, w: 36, axis: "y", min: 80, max: 138, speed: .55, style: "scaffold" });
            B.plat(334, 80, 56); B.toks(344, 66, 3, 16)
        } });
        def("campus_combo", { act: "combo", w: 520, pits: [[80, 304]], build: B => {
            B.mover({ x: 60, y: 112, w: 34, axis: "x", min: 60, max: 280, speed: .75, style: "hook", carry: 1 });
            B.toks(90, 98, 6, 32);
            B.pendulum(370, 110, .033, 1);
            B.dropper(440, 180, 40);
            B.enemy("ground", 470, 30, GY)
        } });
        def("campus_set", { act: "setpiece", w: 700, build: (B, z) => {
            B.checkpoint(16); B.sign(30, "TOR ZU · HEBEL IM GERÜST");
            const gate = B.block(620, 0, 10, GY, "gate");
            B.mover({ x: 96, y: 138, w: 36, axis: "y", min: 70, max: 138, speed: .55, style: "scaffold" });
            B.custom(140, 70, 64, "scaffold"); B.custom(222, 70, 52, "scaffold");
            B.mover({ x: 282, y: 70, w: 34, axis: "x", min: 282, max: 420, speed: .7, style: "hook", carry: 1 });
            B.custom(460, 70, 70, "scaffold");
            B.lever(476, 70, () => { gate.open = 1; api.banner("Bauzauntor offen!", 2200) });
            B.toks(150, 56, 3, 18); B.toks(230, 56, 2, 18); B.toks(300, 56, 5, 26);
            B.dropper(200, 170, 0); B.dropper(310, 170, 60); B.dropper(420, 170, 120);
            B.enemy("ground", 260, 40, GY); B.enemy("special", 540, 50, GY);
            B.sign(636, "WEITER")
        } });

        /* ---------- Level 6: Batteriespeicher – Ladezustand-Plattformen, Sicherungskästen, Schaltersystem, Überspannungswelle ---------- */
        def("akku_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "SICHERUNG RAUS = ZAUN AUS");
            B.charge(40, 112, 0); B.charge(110, 94, 100); B.charge(180, 112, 200);
            B.toks(52, 98, 2, 14); B.toks(122, 80, 2, 14); B.toks(192, 98, 2, 14);
            const fence = B.pulse({ x: 320, y: 36, w: 10, h: 114, period: 0, look: "efence" });
            B.fuse(270, () => { fence.off = 1 });
            B.toks(350, 132, 3, 18)
        } });
        def("akku_combo", { act: "combo", w: 520, pits: [[60, 368]], build: B => {
            B.sign(-30, "SCHALTER LENKT DEN STROM");
            const sw = { s: 0 };
            B.group(70, 128, 40, 0, sw); B.group(130, 120, 40, 0, sw);
            B.plat(190, 112, 44);
            B.group(255, 120, 40, 1, sw); B.group(315, 128, 40, 1, sw);
            B.lever(206, 112, on => { sw.s = on ? 1 : 0 }, 1, sw);
            B.toks(80, 112, 2, 60); B.toks(264, 106, 2, 60);
            B.enemy("ground", 440, 40, GY)
        } });
        def("akku_set", { act: "setpiece", w: 940, pits: [[380, 440], [680, 722]], build: B => {
            B.checkpoint(16); B.sign(54, "ÜBERSPANNUNG! LAUF!");
            B.mech({ kind: "chase", x0: B.X(70), x1: B.X(880), look: "surge" });
            const f1 = B.pulse({ x: 250, y: 36, w: 10, h: 114, period: 0, look: "efence" }); B.fuse(206, () => { f1.off = 1 });
            const f2 = B.pulse({ x: 580, y: 36, w: 10, h: 114, period: 0, look: "efence" }); B.fuse(536, () => { f2.off = 1 });
            B.plat(396, 126, 30);
            B.enemy("ground", 320, 36, GY); B.enemy("ground", 630, 30, GY);
            for (let k = 0; k < 11; k++) B.tok(110 + k * 64, k % 2 ? 118 : 132);
            B.plat(800, 96, 76)
        } });

        /* ---------- Level 7: Fusionskraftwerk – Magnetschiene, Plasma-Takt, Teleporter, Hoverboard-Fahrt ---------- */
        def("fusion_intro", { act: "intro", w: 440, build: B => {
            B.sign(6, "MAGNETSCHIENE · PLASMA IM TAKT");
            B.plat(20, 128, 40);
            B.maglev(70, 110, 160, 1, 1.1);
            B.pulse({ x: 120, y: 94, w: 4, h: 18, period: 160, warn: 40, on: 40, phase: 0, look: "plasmaV" });
            B.pulse({ x: 190, y: 94, w: 4, h: 18, period: 160, warn: 40, on: 40, phase: 80, look: "plasmaV" });
            B.toks(90, 96, 7, 20);
            B.tele(276, GY, 344, 60); B.plat(320, 60, 64); B.toks(330, 46, 3, 16); B.tele(372, 60, 410, GY)
        } });
        def("fusion_combo", { act: "combo", w: 520, pits: [[80, 350]], build: B => {
            B.maglev(90, 120, 250, 1, .9);
            B.pulse({ x: 160, y: 0, w: 4, h: GY, period: 180, warn: 40, on: 50, phase: 0, look: "plasmaV" });
            B.pulse({ x: 260, y: 0, w: 4, h: GY, period: 180, warn: 40, on: 50, phase: 90, look: "plasmaV" });
            B.toks(110, 106, 6, 40);
            B.enemy("special", 440, 40, GY)
        } });
        def("fusion_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => {
            B.checkpoint(16); B.sign(40, "HOVERBOARD · PLASMA ÜBERSPRINGEN");
            const ride = B.mover({ x: 52, y: 132, w: 40, axis: "ride", min: 52, max: 748, speed: 1.5, style: "ride", carry: 1, look: "hover" });
            B.mech({ kind: "rail", from: 52, to: 788, y: 140, look: "hover", ride });
            for (const dx of [220, 380, 600]) B.pulse({ x: dx, y: 106, w: 8, h: 14, period: 0, look: "plasmaBar" });
            B.enemy("fly", 300, 50); B.enemy("fly", 690, 40);
            for (let k = 0; k < 10; k++) B.tok(140 + k * 62, 98 - (k % 3) * 10);
            B.sign(772, "LANDEZONE")
        } });


        /* ---------- Bonuslevel Faultierhaus – Lianen, Wasserdüsen, Seilbahn durchs Blätterdach ---------- */
        def("zoo_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "LIANE: AUFSPRINGEN, MITSCHWINGEN");
            B.vine(120, 18, 104, .5, .028, 0);
            B.toks(96, 96, 4, 16);
            B.pulse({ x: 250, y: 96, w: 12, h: 54, period: 200, warn: 40, on: 55, phase: 0, look: "waterjet" });
            B.pulse({ x: 320, y: 96, w: 12, h: 54, period: 200, warn: 40, on: 55, phase: 100, look: "waterjet" });
            B.toks(270, 132, 3, 18)
        } });
        def("zoo_combo", { act: "combo", w: 480, pits: [[80, 330]], build: B => {
            B.vine(150, 16, 104, .55, .03, 0); B.vine(262, 16, 104, .55, .03, 1.6);
            B.toks(134, 60, 2, 30); B.toks(246, 60, 2, 30);
            B.pulse({ x: 370, y: 96, w: 12, h: 54, period: 190, warn: 40, on: 50, phase: 40, look: "waterjet" });
            B.enemy("ground", 430, 40, GY)
        } });
        def("zoo_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => {
            B.checkpoint(16); B.sign(40, "SEILBAHN · ÄSTE ÜBERSPRINGEN");
            const ride = B.mover({ x: 52, y: 128, w: 40, axis: "ride", min: 52, max: 748, speed: 1.3, style: "ride", carry: 1, look: "gondola" });
            B.mech({ kind: "rail", from: 52, to: 788, y: 70, look: "cable", ride });
            for (const dx of [250, 430, 640]) B.pulse({ x: dx, y: 98, w: 10, h: 13, period: 0, look: "branch" });
            B.enemy("fly", 340, 50);
            for (let k = 0; k < 10; k++) B.tok(150 + k * 60, 94 - (k % 3) * 10);
            B.sign(772, "AUSSTIEG")
        } });

        /* ---------- Geheimlevel Demo – Megafon-Schallwellen, Ballon-Plattformen, Transparente, Demozug ---------- */
        def("demo_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "MEGAFON: DIE WELLE ÜBERSPRINGEN");
            B.pulse({ x: 70, y: 132, w: 90, h: 18, period: 170, warn: 40, on: 45, phase: 0, look: "sound" });
            B.toks(80, 112, 5, 18);
            B.mover({ x: 250, y: 138, w: 34, axis: "y", min: 72, max: 138, speed: .55, style: "balloon" });
            B.plat(296, 72, 70); B.toks(306, 58, 3, 18)
        } });
        def("demo_combo", { act: "combo", w: 500, pits: [[90, 330]], build: B => {
            B.mover({ x: 104, y: 130, w: 34, axis: "y", min: 92, max: 140, speed: .5, style: "balloon" });
            B.mover({ x: 186, y: 100, w: 34, axis: "y", min: 92, max: 140, speed: .5, style: "balloon", dir: -1 });
            B.mover({ x: 266, y: 136, w: 44, axis: "sink", min: 136, max: 232, speed: .4, style: "sinker", look: "banner" });
            B.toks(114, 80, 2, 82); B.toks(276, 120, 2, 16);
            B.pulse({ x: 360, y: 132, w: 70, h: 18, period: 170, warn: 40, on: 45, phase: 60, look: "sound" });
            B.enemy("ground", 460, 30, GY)
        } });
        def("demo_set", { act: "setpiece", w: 940, pits: [[220, 262], [440, 488], [660, 702]], build: B => {
            B.checkpoint(16); B.sign(54, "DER DEMOZUG KOMMT! LAUF!");
            B.mech({ kind: "chase", x0: B.X(70), x1: B.X(880), look: "crowd" });
            B.plat(424, 116, 80);
            B.enemy("ground", 340, 40, GY); B.enemy("ground", 580, 30, GY);
            for (let k = 0; k < 12; k++) B.tok(110 + k * 62, k % 2 ? 120 : 132);
            B.plat(800, 100, 76); B.sign(800, "KUNDGEBUNG ENDE")
        } });

        /* ---------- Weihnachtsmarkt – Karussell, Glühweindampf, Eiszapfen, Schlittenfahrt ---------- */
        def("xmas_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "KARUSSELL: AUFSITZEN · EISZAPFEN!");
            B.rotor(130, 94, 36, .012, 0, "carousel");
            B.toks(116, 42, 3, 14);
            B.dropper(260, 170, 0, "icicle"); B.dropper(320, 170, 85, "icicle");
            B.toks(250, 132, 5, 20)
        } });
        def("xmas_combo", { act: "combo", w: 480, pits: [[100, 340]], build: B => {
            B.rotor(162, 98, 36, .013, 0, "carousel"); B.rotor(282, 98, 36, .013, Math.PI, "carousel");
            B.toks(150, 50, 2, 24); B.toks(270, 50, 2, 24);
            B.pulse({ x: 380, y: 100, w: 14, h: 50, period: 200, warn: 40, on: 55, phase: 0, look: "steamjet" });
            B.dropper(430, 180, 40, "icicle");
            B.enemy("ground", 450, 24, GY)
        } });
        def("xmas_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => {
            B.checkpoint(16); B.sign(40, "SCHLITTENFAHRT · GIRLANDEN!");
            const ride = B.mover({ x: 52, y: 138, w: 40, axis: "ride", min: 52, max: 748, speed: 1.4, style: "ride", carry: 1, look: "sled" });
            B.mech({ kind: "rail", from: 52, to: 788, y: 146, look: "snow", ride });
            for (const dx of [230, 410, 630]) B.pulse({ x: dx, y: 112, w: 10, h: 13, period: 0, look: "garland" });
            B.enemy("fly", 330, 50);
            for (let k = 0; k < 10; k++) B.tok(150 + k * 60, 104 - (k % 3) * 10);
            B.sign(772, "SCHLITTEN-STOPP")
        } });

        /* ---------- Fastnachtsumzug – Konfettikanonen, Motivwagen, Kamelle, Narrhalla-Arena ---------- */
        def("fasnet_intro", { act: "intro", w: 420, build: B => {
            B.sign(6, "KONFETTIKANONE: TAKT ABWARTEN");
            B.cannon(60, 0); B.cannon(170, 60);
            B.toks(80, 110, 4, 20);
            B.dropper(290, 170, 0, "kamelle"); B.dropper(350, 170, 85, "kamelle");
            B.toks(280, 132, 4, 20)
        } });
        def("fasnet_combo", { act: "combo", w: 500, pits: [[80, 304]], build: B => {
            B.mover({ x: 60, y: 126, w: 46, axis: "x", min: 60, max: 258, speed: .75, style: "float", carry: 1 });
            B.toks(90, 110, 6, 30);
            B.dropper(180, 180, 0, "kamelle");
            B.cannon(340, 30);
            B.enemy("ground", 450, 30, GY)
        } });
        def("fasnet_set", { act: "setpiece", w: 460, build: (B, z) => {
            B.checkpoint(16); B.sign(70, "NARRHALLA · HELAU!");
            const gl = B.block(48, 0, 8, GY, "gate"), gr = B.block(z.w - 20, 0, 8, GY, "gate");
            gl.open = gr.open = 1;
            B.plat(120, 112, 56); B.plat(286, 112, 56); B.plat(196, 82, 56);
            B.cannon(212, 0, 1);
            B.mech({ kind: "arena", x0: B.X(56), x1: B.X(z.w - 20), gates: [gl, gr], waves: [["ground", "ground"], ["ground", "special", "hop"], ["ground", "ground", "special", "hop"]] })
        } });


        /* ===================== Überarbeitete Bausteine (Spielgefühl, Höhe) ===================== */
        // Höhenprofil der Fahrten (relativ zum Start der Fahrt): Anstieg, Senke, Tempo-Abschnitt
        const RIDE_PROFILE = [[0, 0], [170, 0], [230, -16], [330, -16], [390, 10], [480, 10], [540, 0], [800, 0]], RIDE_FAST = [400, 580];
        const profAt = (prof, d) => { for (let i = 1; i < prof.length; i++) if (d <= prof[i][0]) { const a = prof[i - 1], b = prof[i], t = (d - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t)) } return prof[prof.length - 1][1] };
        const rideSet = (B, o) => {
            B.checkpoint(16); B.sign(40, o.sign);
            const ride = B.mover({ x: 52, y: o.y, w: 40, axis: "ride", min: 52, max: 748, speed: o.speed, style: "ride", carry: 1, look: o.look, prof: RIDE_PROFILE, fast: RIDE_FAST, baseY: o.y });
            B.mech({ kind: "rail", from: 52, to: 788, y: o.railY, look: o.rail, ride });
            for (const dx of o.obs) B.pulse({ x: dx, y: o.obsY + Math.round(profAt(RIDE_PROFILE, dx - 52)), w: o.obsW || 8, h: o.obsH || 13, period: 0, look: o.obsLook });
            for (let k = 0; k < 10; k++) B.tok(150 + k * 60, o.y - 34 - (k % 3) * 10 + Math.round(profAt(RIDE_PROFILE, 150 + k * 60 - 52)));
            (o.enemies || []).forEach(e => B.enemy(e[0], e[1], e[2]));
            B.sign(772, o.end)
        };
        def("past_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => rideSet(B, { sign: "LORENFAHRT · BALKEN ÜBERSPRINGEN", y: 138, speed: 1.3, look: "lore", railY: 146, rail: "lore", obs: [250, 440, 650], obsY: 112, obsLook: "beam", enemies: [["fly", 330, 50]], end: "ENDSTATION" }) });
        def("fusion_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => rideSet(B, { sign: "HOVERBOARD · PLASMA ÜBERSPRINGEN", y: 132, speed: 1.5, look: "hover", railY: 140, rail: "hover", obs: [230, 410, 630], obsY: 106, obsH: 14, obsLook: "plasmaBar", enemies: [["fly", 300, 50]], end: "LANDEZONE" }) });
        def("zoo_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => rideSet(B, { sign: "SEILBAHN · ÄSTE ÜBERSPRINGEN", y: 128, speed: 1.3, look: "gondola", railY: 70, rail: "cable", obs: [250, 440, 650], obsY: 98, obsW: 10, obsLook: "branch", enemies: [["fly", 340, 50]], end: "AUSSTIEG" }) });
        def("xmas_set", { act: "setpiece", w: 840, pits: [[96, 770]], build: B => rideSet(B, { sign: "SCHLITTENFAHRT · GIRLANDEN!", y: 138, speed: 1.4, look: "sled", railY: 146, rail: "snow", obs: [240, 430, 640], obsY: 112, obsW: 10, obsLook: "garland", enemies: [["fly", 330, 50]], end: "SCHLITTEN-STOPP" }) });

        // Hoher Kletterschacht: reicht weit über den Bildrand, die Kamera folgt nach oben
        def("climb", { act: "height", w: 330, build: (B, z) => {
            B.block(40, -112, 150, 10, "wall");      // Decke
            B.block(40, -102, 10, 228, "wall");      // linke Wand, unten offen (Eingang)
            B.block(180, -50, 10, 200, "wall");      // rechte Wand bis zum Boden, oben offen (Ausgang)
            [126, 104, 82, 60, 38, 16, -6, -28].forEach((y, k) => { const left = k % 2 == 0; B.plat(left ? 52 : 130, y, left ? 40 : 48); B.toks(left ? 64 : 142, y - 14, 2, 14) });
            B.plat(118, -50, 62); B.plat(190, -50, 46); B.toks(126, -64, 4, 14);
            B.pickup(212, -66);
            B.plat(246, -10, 40); B.plat(276, 34, 40); B.plat(246, 80, 40); B.toks(256, -24, 2, 14); B.toks(286, 20, 2, 14);
            B.enemy("ground", 151, 24, 60);
            B.sign(-6, ["SCHORNSTEIN", "KESSELHAUS", "BUNKERTURM", "SERVER-BALKON", "MESSMAST", "GERÜST", "KABELSCHACHT", "KÜHLTURM", "BAUMKRONE", "BAUGERÜST", "TANNENTURM", "NARRENTURM"][z.level] || "SCHACHT")
        } });
        def("wind_set", { act: "setpiece", w: 560, pits: [[310, 456]], build: B => {
            B.checkpoint(16); B.sign(40, "WINDRAD-TURM · AUFSTIEG");
            B.block(140, -110, 120, 10, "tower");          // Gondel (Decke)
            B.block(140, -100, 10, 226, "tower");          // linke Wand, unten Eingang
            B.block(250, -64, 10, 214, "tower");           // rechte Wand bis zum Boden, oben Ausgang
            [126, 102, 78, 54, 30, 6, -18, -42].forEach((y, k) => { const left = k % 2 == 0; B.plat(left ? 150 : 205, y, left ? 40 : 45); B.toks(left ? 162 : 214, y - 14, 2, 14) });
            B.plat(232, -64, 74); B.toks(250, -78, 3, 14);
            B.updraft(152, 36, -40, "gust");
            B.plat(300, -20, 36); B.plat(330, 30, 36);
            B.rotor(392, 96, 36, .013, Math.PI * .75);
            B.toks(380, 46, 2, 24)
        } });

        // Mechanik-Wendung: Die Gefahr des Levels wird zur Sprunghilfe (Booster im Takt)
        const TWIST = [["DAMPFSTOSS TRÄGT DICH!", "steam"], ["DRUCKVENTIL ALS SPRUNGHILFE!", "steam"], ["FEUERSTOSS = AUFTRIEB!", "flame"], ["KALTLUFT VON UNTEN!", "cold"], ["BÖE NUTZEN!", "gust"], ["PRESSLUFT-RAMPE!", "air"], ["ÜBERSPANNUNG KATAPULTIERT!", "spark"], ["PLASMA-SPRUNGFELD!", "plasma"], ["WASSERDÜSE HEBT DICH!", "water"], ["MEGAFON-DRUCKWELLE!", "sound"], ["GLÜHWEIN-DAMPF!", "steam"], ["KONFETTI-KATAPULT!", "confetti"]];
        // Drei Bauformen der Wendung, reihum über die Level verteilt (twist, twist2, twist3)
        def("twist2", { act: "combo", w: 400, pits: [[70, 180], [260, 360]], build: (B, z) => { // Kaskade: Booster → Sims → Insel-Booster → Hochsitz
            const t = TWIST[z.level] || TWIST[0];
            B.sign(-10, t[0]);
            B.boost(30, GY, 26, t[1], 0);
            B.plat(86, 56, 60); B.toks(96, 42, 3, 16);
            B.boost(206, GY, 26, t[1], 80); B.toks(196, 120, 3, 14);
            B.plat(266, 70, 70); B.toks(276, 56, 3, 16); B.arc(222, 30, 4, 14, 12);
            B.enemy("ground", 380, 20, GY)
        } });
        def("twist3", { act: "combo", w: 380, build: (B, z) => { // Weggabelung: unten Gegner und Takt-Gefahr, oben per Booster auf den Münz-Laufsteg
            const t = TWIST[z.level] || TWIST[0];
            B.sign(-10, t[0] + " · ODER UNTEN DURCH");
            B.boost(40, GY, 26, t[1], 40);
            B.plat(84, 58, 136); B.toks(96, 44, 7, 16); B.pickup(206, 40);
            B.enemy("ground", 150, 40, GY); B.enemy("hop", 270, 40, GY);
            B.pulse(Object.assign({ x: 214, y: 104, w: 14, h: 46, period: 200, warn: 40, on: 50, phase: 0 }, B.lookFor("ground")));
            B.plat(250, 100, 40)
        } });
        def("twist", { act: "combo", w: 420, pits: [[70, 330]], build: (B, z) => {
            const t = TWIST[z.level] || TWIST[0];
            B.sign(-10, t[0]);
            B.boost(34, GY, 26, t[1], 0);
            B.plat(88, 62, 64); B.toks(98, 48, 3, 16);
            B.plat(160, 84, 64); B.boost(184, 84, 24, t[1], 80);
            B.toks(204, -8, 4, 16);
            B.plat(270, 110, 60);
            B.enemy("ground", 380, 30, GY)
        } });

        // Arenen mit Umgebung: Ein Hebel auf der Mittelplattform zündet eine Bodenwelle, die Gegner erwischt (und Kai, wenn er unten steht)
        const arenaTrap = (B, z, look, label) => {
            const wave = B.pulse({ x: 60, y: 136, w: z.w - 84, h: 14, period: 0, look, hurtEnemies: 1 }); wave.off = 1;
            // Ein einziger Hebeldruck scharf schaltet die Falle für die ganze Arena: Sie zündet danach von selbst in jeder Welle
            const trap = { wave, label, armed: 0, t: 0 };
            trap.lever = B.lever(222, 82, () => { trap.armed = 1; trap.t = 80; wave.off = 0; wave.timer = 50; api.sfx("thunder"); api.text(B.X(190), 60, label); api.banner("Falle scharf: zündet in jeder Welle von selbst!", 2200) });
            return trap
        };
        def("muell_set", { act: "setpiece", w: 460, build: (B, z) => {
            B.checkpoint(16); B.sign(70, "MÜLLBUNKER · ROST-ZÜNDUNG OBEN");
            const gl = B.block(48, 0, 8, GY, "gate"), gr = B.block(z.w - 20, 0, 8, GY, "gate");
            gl.open = gr.open = 1;
            B.plat(120, 112, 56); B.plat(286, 112, 56); B.plat(196, 82, 56);
            const trap = arenaTrap(B, z, "flamefloor", "Rost gezündet!");
            B.mech({ kind: "arena", trap, x0: B.X(56), x1: B.X(z.w - 20), gates: [gl, gr], waves: [["ground", "ground"], ["special", "ground", "hop"], z.level >= 2 ? ["special", "special", "ground", "hop"] : ["special", "ground", "ground"]] })
        } });
        def("fasnet_set", { act: "setpiece", w: 460, build: (B, z) => {
            B.checkpoint(16); B.sign(70, "NARRHALLA · KANONE OBEN!");
            const gl = B.block(48, 0, 8, GY, "gate"), gr = B.block(z.w - 20, 0, 8, GY, "gate");
            gl.open = gr.open = 1;
            B.plat(120, 112, 56); B.plat(286, 112, 56); B.plat(196, 82, 56);
            const trap = arenaTrap(B, z, "confettifloor", "Konfetti-Breitseite!");
            B.mech({ kind: "arena", trap, x0: B.X(56), x1: B.X(z.w - 20), gates: [gl, gr], waves: [["ground", "ground"], ["ground", "special", "hop"], ["ground", "ground", "special", "hop"]] })
        } });

        // Akte je Level: intro, combo und setpiece sind levelspezifisch; „H“ = Höhenbaustein aus dem Pool
        const LEVEL_KITS = {
            0: ["past_intro", "past_combo", "past_set"],
            1: ["konv_intro", "konv_combo", "konv_set"],
            2: ["muell_intro", "muell_combo", "muell_set"],
            3: ["rz_intro", "rz_combo", "rz_set"],
            4: ["wind_intro", "wind_combo", "wind_set"],
            5: ["campus_intro", "campus_combo", "campus_set"],
            6: ["akku_intro", "akku_combo", "akku_set"],
            7: ["fusion_intro", "fusion_combo", "fusion_set"],
            8: ["zoo_intro", "zoo_combo", "zoo_set"],
            9: ["demo_intro", "demo_combo", "demo_set"],
            10: ["xmas_intro", "xmas_combo", "xmas_set"],
            11: ["fasnet_intro", "fasnet_combo", "fasnet_set"]
        };
        const CLIMB_LEVELS = [1, 3, 5];

        /* ===================== Planung ===================== */
        // Reihenfolge der Bausteine je Level; die Lage im Level bestimmt script.js (saubere Schnittstellen im Füllmaterial)
        // Je Level ein eigenes Paar Höhenbausteine: ein vertikaler (Schacht, Aufzug, Säulen, Bröckelturm) und ein horizontaler; kein Paar wiederholt sich
        const HEIGHT_PAIRS = [["stairs", "climb"], ["lift", "ramparts"], ["valley", "pillars"], ["overhang", "crumble"], ["bridge", "split"], ["ramparts", "lift"],
            ["overhang", "climb"], ["crumble", "bridge"], ["split", "pillars"], ["stairs", "lift"], ["valley", "crumble"], ["bridge", "climb"]];
        // Ein Höhenabschnitt je Level (alle verschieden verteilt) und zwei Spielplatz-Abschnitte
        const HEIGHT_ONE = ["climb", "lift", "pillars", "crumble", "bridge", "ramparts", "overhang", "split", "crumble", "overhang", "valley", "climb"];
        const PLAY_PAIRS = [["boxes", "hill"], ["crate_wall", "zipdown"], ["hill", "crate_gate"], ["boxes", "zipdown"], ["zipdown", "hill"], ["crate_gate", "boxes"],
            ["hill", "crate_wall"], ["zipdown", "boxes"], ["crate_wall", "hill"], ["boxes", "crate_gate"], ["hill", "zipdown"], ["crate_gate", "hill"]];
        // Leitmotiv je Level: eine Mechanik zieht sich durch das Level – leicht eingeführt, später gesteigert, im Bosskampf entscheidend
        const MOTIF = ["roll", "crate", "pound", "slide", "zip", "box", "slide", "zip", "roll", "crate", "pound", "box"];
        const MOTIF_MODS = { roll: ["hill", "hill_b"], crate: ["crate_wall", "crate_gate"], pound: ["pound_a", "pound_b"], slide: ["slide_a", "slide_b"], zip: ["zipdown", "zip_b"], box: ["boxes", "boxes_b"] };
        const motif = lvl => MOTIF[lvl] || "roll";
        // Je Level ein eigenes Rätsel und zwei Zwischenstücke (jedes Zwischenstück kommt in genau zwei Leveln mit anderem Partner vor)
        const PUZZLES = ["puz_drop", "puz_two", "puz_pound", "puz_sprint", "puz_cell", "puz_order", "puz_cells", "puz_lock", "puz_ball", "puz_demo", "puz_cellar", "puz_toggle"];
        const INTER = [["i_hills", "i_boxarc"], ["i_dive", "i_cellars"], ["i_ducts", "i_lowceil"], ["i_rollflat", "i_shock"], ["i_crates", "i_gauntlet"], ["i_zipshort", "i_slalom"],
            ["i_boxarc", "i_dive"], ["i_cellars", "i_ducts"], ["i_lowceil", "i_crates"], ["i_shock", "i_rollflat"], ["i_gauntlet", "i_hills"], ["i_slalom", "i_zipshort"]];
        // Erste Einführung neuer Bewegungen: Level 1 Abrollen, Level 2 Seilrutsche, Level 3 Stampfen, Level 4 Rutschen
        const LEARN = ["learn_roll", "learn_zip", "learn_pound", "learn_slide"];
        const sequence = (lvl, rng, bullets) => {
            const kit = LEVEL_KITS[lvl], mm = MOTIF_MODS[motif(lvl)], x = lvl % 2 ? ["twist", "twist2", "twist3"][lvl % 3] : HEIGHT_ONE[lvl] || "climb",
                pz = PUZZLES[lvl] || "puz_drop", it = INTER[lvl] || INTER[0], fk = ["fork", "fork2", "fork3"][(lvl * 2 + 1) % 3];
            vSeed = rng;
            const learn = LEARN[lvl];
            // Drei Dramaturgien; mit „+“ verbundene Bausteine folgen direkt aufeinander (ohne prozedurales Füllstück dazwischen)
            const plan = [[kit[0], mm[0] + "+" + it[0], x, kit[1], fk, kit[2] + "+" + it[1], pz + "+rest", mm[1], "ante"],
                [kit[0], kit[1] + "+" + it[0], mm[0], fk, it[1] + "+" + kit[2], pz + "+rest", x, mm[1], "ante"],
                [kit[0] + "+" + it[0], mm[0], x, fk + "+" + it[1], kit[1], kit[2], pz + "+rest", mm[1], "ante"]][(lvl + 1) % 3];
            if (learn) plan.unshift(learn); // Übungsstation gleich am Anfang des Levels, an dem die Bewegung zum ersten Mal gebraucht wird
            return plan
        };
        let vSeed = Math.random;
        const B0 = { mech: o => { mechs.push(o); return o } };
        const width = id => id.split("+").reduce((sum, k) => sum + MODULES[k].w, 0);
        const setZones = (list, lvl) => {
            levelIndex = lvl;
            zones = list.map(e => { const m = MODULES[e.id]; return { id: e.id, act: m.act, x: e.x, w: m.w, level: lvl, v: vSeed(), pits: m.pits.map(p => [e.x + p[0], e.x + p[1]]) } })
        };
        let moduleCheckpoints = [], moduleCups = [], moduleSigns = [];
        const isReserved = (from, to, margin = 0) => zones.some(z => from < z.x + z.w + margin && to > z.x - margin);

        /* ===================== Aufbau ===================== */
        const build = ctx => {
            mechs = []; customPlatforms = []; flashlight = 0; darkFade = 0; moduleCheckpoints = []; moduleCups = []; moduleSigns = []; tick = 0;
            const S = ctx.state; buildState = S; gim = null;
            for (const z of zones) MODULES[z.id].build(makeBuilder(z, ctx, S), z)
        };

        const makeBuilder = (z, ctx, S) => {
            const X = dx => z.x + dx;
            let enemyCount = 0;
            const B = {
                X,
                block: (dx, y, w, h, look) => { const b = { x: X(dx), y, w, h: h == null ? GY - y : h, look: look || "terrain", open: 0 }; S.blocks.push(b); return b },
                plat: (dx, y, w, kind) => { const p = [X(dx), y, w, kind || "p"]; S.platforms.push(p); return p },
                custom: (dx, y, w, look) => { const p = [X(dx), y, w, "x"]; S.platforms.push(p); customPlatforms.push({ p, look }); return p },
                crumb: (dx, y, w) => S.crumblers.push({ x: X(dx), y, w, state: 0, timer: 0, styled: 1 }),
                tok: (dx, y) => S.tokens.push({ x: X(dx), y, collected: 0 }),
                toks: (dx, y, n, step) => { for (let k = 0; k < n; k++) B.tok(dx + k * step, y) },
                arc: (dx, y, n, step, h) => { for (let k = 0; k < n; k++) B.tok(dx + k * step, y - Math.round(Math.sin(k / Math.max(1, n - 1) * Math.PI) * h)) },
                enemy: (role, dx, half, floor) => { const e = ctx.enemy(role, enemyCount++, X(dx) - half, X(dx) + half, floor || GY); if (e) e.fromModule = 1; return e },
                mover: o => { const m = Object.assign({ dir: 1, dx: 0, dy: 0, custom: 1 }, o, { x: X(o.x) }); if (m.axis == "x" || m.axis == "ride") { m.min = X(o.min); m.max = X(o.max) } attachMover(m); S.movingPlatforms.push(m); return m },
                X,
                mech: o => { mechs.push(o); return o },
                // Schräge: Oberfläche von (dx0,y0) nach (dx1,y1); darunter massiv bis zum Boden
                slope: (dx0, y0, dx1, y1, ice) => B.mech({ kind: "slope", x0: X(dx0), y0, x1: X(dx1), y1, ice: ice ? 1 : 0 }),
                // Rollende Hindernisse folgen einem Pfad (Weltpunkte), Takt wie alle Taktgeber
                roller: (path, period, phase) => B.mech(Object.assign({ kind: "roller", path: path.map(q => [X(q[0]), q[1]]), balls: [], look: ROLL_LOOK[z.level] || ROLL_LOOK[0] }, beatFit({ period, phase }))),
                zip: (dx0, y0, dx1, y1) => B.mech({ kind: "zip", x0: X(dx0), y0, x1: X(dx1), y1, ride: 0, cool: 0 }),
                crate: (dx, minDx, y) => { const b = B.block(dx, (y == null ? GY : y) - 16, 16, 16, "crate"); return B.mech({ kind: "crate", block: b, home: b.x, homeY: b.y, vy: 0, minX: X(minDx == null ? dx - 30 : minDx) }) },
                /* ---- Rätsel-Baukasten: Tore, Schalter, Zellen ---- */
                gate: dx => B.block(dx, 0, 8, GY, "gate"),
                // Schloss: öffnet das Tor, solange test() gilt, bzw. noch hold Ticks danach (Zeitschloss mit Anzeige)
                lock: (gate, test, hold) => B.mech({ kind: "lock", gate, test, hold: hold || 0, t: 0 }),
                pswitch: (dx, y, hold) => { const b = B.block(dx, (y == null ? GY : y) - 5, 16, 5, "pswitch"); return b.sw = B.mech({ kind: "pswitch", block: b, on: 0, t: 0, hold: hold || 0 }) },
                sbox: (dx, y, onHit, label) => { const b = B.block(dx, y, 16, 14, "sbox"); b.anim = 0; b.lit = 0; b.label = label; b.onBump = bb => { if (bb.anim > 0) return; bb.anim = 8; api.sfx("zap", bb.x); api.burst(bb.x + 8, bb.y - 2, ["#00f0ff", "#fff"], 6, 1.2); onHit(bb) }; return b },
                cell: (dx, y) => B.mech({ kind: "cell", x: X(dx), y, hx: X(dx), hy: y, carried: 0, used: 0 }),
                socket: (dx, need, fn) => B.mech({ kind: "socket", x: X(dx), need, have: 0, fn, done: 0 }),
                lamps: (dx, y, list) => B.mech({ kind: "lamps", x: X(dx), y, list }),
                plate: (dx, w, gate, crate) => B.mech({ kind: "plate", x: X(dx), w, gate, crate, linger: 0, down: 0 }),
                // Übungsstation: erkennt, dass Kai die Bewegung ausgeführt hat, und lobt (kein Zwang – die Station ist ungefährlich)
                learn: (dx, w, test, hint, done) => B.mech({ kind: "learn", x: X(dx), w, test, hint, done: 0, shown: 0, msg: done }),
                cracked: (dx, y, w, h) => B.block(dx, y, w, h == null ? 8 : h, "cracked"),
                duct: (dx, w, top) => B.block(dx, top == null ? -90 : top, w, 136 - (top == null ? -90 : top), "duct"),
                // Geheimversteck: Mauerkasten mit brüchigem Deckel; nur per Stampfer zu öffnen
                cache: (dx, loot) => {
                    B.block(dx, 110, 10, null, "terrain"); B.block(dx + 90, 110, 10, null, "terrain"); B.cracked(dx + 10, 110, 80, 10);
                    B.toks(dx + 22, 136, 4, 16); if (loot != "coins") B.pickup(dx + 50, 126);
                    B.mech({ kind: "secret", x: X(dx + 10), w: 80, y: 122 })
                },
                box: (dx, y, content) => { const b = B.block(dx, y, 16, 14, "qbox"); b.hits = content == "pickup" ? 1 : 3; b.content = content || "coin"; b.anim = 0; b.tokens = S.tokens; b.pickups = S.pickups; b.power = ctx.powerType; b.onBump = bumpBox; return b },
                pulse: o => B.mech(Object.assign({ kind: "pulse", off: 0 }, o, o.period ? beatFit(o) : {}, { x: X(o.x) })), // x zuletzt setzen: beatFit liefert die Modul-lokale x-Koordinate zurück
                boost: (dx, y, w, look, phase) => B.mech(Object.assign({ kind: "boost", x: X(dx), y, w, look }, beatFit({ period: 160, warn: 40, on: 50, phase }))),
                lookFor: () => ({ look: ["steamjet", "steamjet", "flame", "heat", "flame", "flame", "spark", "plasmaV", "waterjet", "waterjet", "steamjet", "flame"][z.level] }),
                lever: (dx, floor, fn, toggle, sw) => B.mech({ kind: "lever", x: X(dx), y: floor, on: 0, fn, toggle: !!toggle, sw, touching: 0, look: "lever" }),
                fuse: (dx, fn) => B.mech({ kind: "lever", x: X(dx), y: GY, on: 0, fn, toggle: false, touching: 0, look: "fuse" }),
                updraft: (dx, w, top, look) => B.mech({ kind: "updraft", x: X(dx), w, top, look }),
                dropper: (dx, period, phase, look) => B.mech(Object.assign({ kind: "dropper", x: X(dx), w: 14, look }, beatFit({ period, phase }))),
                vine: (dx, ay, len, amp, speed, phase) => B.mover({ x: dx, y: ay + len, w: 30, axis: "custom", style: "vine", ax: X(dx), ay, len, amp, speed, phase, step: vineStep }),
                cannon: (dx, phase, up) => up ? B.pulse({ x: dx - 5, y: 0, w: 14, h: GY - 6, period: 210, warn: 45, on: 50, phase, look: "confettiUp" }) : B.pulse({ x: dx, y: 126, w: 80, h: 24, period: 180, warn: 40, on: 45, phase, look: "confetti" }),
                pendulum: (dx, len, speed, phase) => S.pendulums.push({ x: X(dx), len, speed, phase }),
                tele: (dx, y, tdx, ty) => B.mech({ kind: "tele", x: X(dx), y, tx: X(tdx), ty, cd: 0 }),
                maglev: (dx, y, w, dir, power) => { B.custom(dx, y, w, "maglev"); S.conveyors.push({ x: X(dx), w, y, dir, power, look: "maglev" }) },
                rack: (dx, y, group) => B.mover({ x: dx, y, w: 36, axis: "custom", style: "rack", group, step: rackStep }),
                charge: (dx, y, phase) => B.mover({ x: dx, y, w: 40, axis: "custom", style: "charge", phase, charge: 1, step: chargeStep }),
                group: (dx, y, w, g, sw) => B.mover({ x: dx, y, w, axis: "custom", style: "group", group: g, sw, step: groupStep }),
                rotor: (dx, cy, r, speed, phase, look) => {
                    const hub = { kind: "rotor", x: X(dx), y: cy, r, look }; B.mech(hub);
                    for (let k = 0; k < 3; k++) B.mover({ x: dx, y: cy, w: 30, axis: "custom", style: "blade", look, seat: k, cx: X(dx), cy, r, speed, phase: phase + k * 2.0944, step: rotorStep });
                },
                pickup: (dx, y) => S.pickups.push({ x: X(dx), y, type: ctx.powerType(), collected: 0 }),
                checkpoint: dx => { moduleCheckpoints.push(X(dx)); ctx.checkpoint(X(dx)) },
                cup: (dx, y) => { const c = { x: X(dx), y, collected: 0 }; moduleCups.push(c); S.coffeeCups.push(c) },
                npc: (dx, idx) => ctx.npc(X(dx), idx),
                sign: (dx, text) => { const sg = [X(dx), text]; moduleSigns.push(sg); S.signs.push(sg) },
                decor: (look, dx) => B.mech({ kind: "decor", look, x: X(dx) })
            };
            return B
        };

        /* ----- Sonderbewegungen für Plattformen (step wird von script.js pro Tick aufgerufen) ----- */
        // Gemeinsamer Takt: Alle Taktgeber eines Levels laufen auf einem Raster von 40 Ticks (Ausweichen fühlt sich rhythmisch an)
        const BEAT = 40, beatFit = o => Object.assign({}, o, { period: Math.max(BEAT * 3, Math.round(o.period / BEAT) * BEAT), phase: Math.round((o.phase || 0) / (BEAT / 2)) * (BEAT / 2) });
        const rackStep = m => { const c = (tick + m.group * 120) % 240; m.off = c >= 120 ? 1 : 0; m.warn = !m.off && c > 88 };
        const chargeStep = m => { const c = (tick + m.phase) % 300; m.charge = c < 150 ? 1 - c / 150 * .2 : c < 230 ? .8 - (c - 150) / 80 * .8 : (c - 230) / 70; m.off = m.charge < .1 ? 1 : 0; m.warn = !m.off && m.charge < .35 };
        const groupStep = m => { m.off = m.sw.s == m.group ? 0 : 1 };
        const vineStep = m => { const a = Math.sin(tick * m.speed + m.phase) * m.amp; m.x = m.ax + Math.sin(a) * m.len - m.w / 2; m.y = m.ay + Math.cos(a) * m.len };
        const rotorStep = m => { const a = tick * m.speed + m.phase; m.x = m.cx + Math.cos(a) * m.r - m.w / 2; m.y = m.cy + Math.sin(a) * m.r };
        const attachMover = m => {
            if (m.axis == "sink") m.step = mm => {
                if (api.player().riding === mm) mm.y = Math.min(mm.max, mm.y + mm.speed);
                else mm.y = Math.max(mm.min, mm.y - mm.speed * .7)
            };
            if (m.axis == "ride") { // Fahrabschnitt: wartet am Start, fährt los sobald Kai aufsteigt, hält am Ziel und kehrt dann leer zurück
                m.state = 0; m.t = 0; m.home = m.x;
                m.step = mm => {
                    const riding = api.player().riding === mm;
                    if (mm.state == 0 && riding) { mm.state = 1; api.sfx("spring", mm.x) }
                    else if (mm.state == 1) { const d = mm.x - mm.min, fast = mm.fast && d > mm.fast[0] && d < mm.fast[1]; mm.x = Math.min(mm.max, mm.x + mm.speed * (fast ? 1.55 : 1)); if (mm.x >= mm.max) { mm.state = 2; mm.t = 0 } }
                    else if (mm.state == 2) { if (!riding && ++mm.t > 90) mm.state = 3 }
                    else if (mm.state == 3) { mm.x = Math.max(mm.min, mm.x - 2.4); if (mm.x <= mm.min) mm.state = 0 }
                    if (mm.prof) mm.y = mm.baseY + profAt(mm.prof, mm.x - mm.min)
                }
            }
        };

        /* ===================== Logik pro Tick ===================== */
        const pulseState = m => {
            if (m.off) return 0;
            if (!m.period) return 2;
            const c = (tick * api.hazardMult() + m.phase) % m.period;
            return c < m.period - m.on - m.warn ? 0 : c < m.period - m.on ? 1 : 2
        };
        const dropState = m => { // 0 Ruhe, 1 Schatten (Warnung), 2 Fall, 3 Aufprall; y = Unterkante des Eimers
            const c = (tick * api.hazardMult() + m.phase) % m.period;
            if (c < m.period - 110) return [0, -20];
            if (c < m.period - 50) return [1, -20, (c - (m.period - 110)) / 60];
            const t = c - (m.period - 50), y = -20 + .14 * t * t;
            return y < GY ? [2, y] : [3, GY]
        };
        const inZone = (x, acts) => zones.find(z => x >= z.x && x < z.x + z.w && (!acts || acts.includes(z.act)));

        let lastFeet = null, lastX = 0, onSlope = null;
        const slopeAt = (m, x) => m.y0 + (m.y1 - m.y0) * (x - m.x0) / (m.x1 - m.x0);
        const pathAt = (path, x) => { for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if ((x - a[0]) * (x - b[0]) <= 0) return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1) } return path[path.length - 1][1] };

        /* ===================== Rutschen, Stampfen, Boss-Mechaniken ===================== */
        const downhill = dir => !!onSlope && Math.sign(onSlope.y1 - onSlope.y0) * Math.sign(onSlope.x1 - onSlope.x0) == dir;
        const breakBlock = b => { b.open = 1; b.broken = 1; api.sfx("crack", b.x); api.burst(b.x + b.w / 2, b.y + 3, ["#8a7a6a", "#c9b8a0", "#3a3020"], 16, 2) };
        const pound = (cx, feet) => {
            for (const b of api.state().blocks) {
                const tol = b.look == "pswitch" ? 9 : 4;
                if (b.open || Math.abs(b.y - feet) > 2 || cx < b.x - tol || cx > b.x + b.w + tol) continue;
                if (b.look == "cracked") breakBlock(b);
                else if (b.look == "pswitch" && b.sw) { b.sw.on = 1; b.sw.t = b.sw.hold; api.sfx("checkpoint", b.x); api.burst(b.x + 8, b.y, ["#3ddc84", "#fff"], 10, 1.4) }
                else if (b.look == "qbox" && b.onBump) b.onBump(b)          // Stromkasten von oben „anstampfen“
            }
            for (const m of mechs) if (m.kind == "roller") for (const ball of m.balls) if (Math.abs(ball.x - cx) < 44 && Math.abs(ball.y + 7 - feet) < 16) { ball.dead = 1; api.burst(ball.x, ball.y, ["#ffd84a", "#fff"], 8, 1.4); api.points(50) }
        };
        // Bossgimmick nach dem Leitmotiv des Levels; das Objekt liegt als Mechanik in der Arena
        let gim = null, buildState = null;
        /* Finale (Endgegner im letzten Level): sechs Phasen, in jeder gilt eines der Level-Motive. Je 2 Treffer, danach "Zeitsprung" in die nächste Phase. */
        const FINAL = 7, FINALE_STAGES = ["roll", "crate", "slide", "box", "zip", "pound"], FINALE_NAMES = ["Fässer", "Kisten", "Rutschen", "Stromkästen", "Seilrutsche", "Stampfer"], FINALE_MULT = .85;
        const finaleStage = boss => Math.min(FINALE_STAGES.length - 1, Math.floor((boss.maxHp - boss.hp) * FINALE_STAGES.length / boss.maxHp));
        const setupMotif = m => {
            const S = api.state(), mid = (m.x0 + m.x1) / 2;
            if (m.motif == "zip") { m.plat = [m.x0 + 10, 100, 34, "p"]; buildState.platforms.push(m.plat); m.zip = B0.mech({ kind: "zip", x0: m.x0 + 40, y0: 56, x1: m.x1 - 30, y1: 76, ride: 0, cool: 0 }) }
            if (m.motif == "box") m.boxes = [mid - 90, mid + 70].map(x => { const b = { x, y: 92, w: 16, h: 14, look: "qbox", open: 0, hits: 99, anim: 0, content: "zap", onBump: bumpZap }; S.blocks.push(b); return b })
        };
        // Räumt die Bauteile des bisherigen Motivs ab (Plattform, Seil, Stromkästen, Kisten, Fässer, Schüsse)
        const clearMotif = m => {
            const S = api.state();
            if (m.plat) { const k = buildState.platforms.indexOf(m.plat); if (k >= 0) buildState.platforms.splice(k, 1); m.plat = null }
            if (m.zip) { m.zip.ride = 0; mechs = mechs.filter(q => q !== m.zip); m.zip = null }
            if (m.boxes) { for (const b of m.boxes) { const k = S.blocks.indexOf(b); if (k >= 0) S.blocks.splice(k, 1) } m.boxes = null }
            for (let k = S.blocks.length - 1; k >= 0; k--) if (S.blocks[k].gim) S.blocks.splice(k, 1);
            mechs = mechs.filter(q => !(q.kind == "crate" && q.block && q.block.gim));
            m.balls = []; m.shots = []; m.drops = []
        };
        const bossTick = (boss, phase) => {
            if (!zones.length) return;
            const finale = levelIndex == FINAL;
            if (!gim || gim.boss != boss) {
                gim = B0.mech({ kind: "bossgim", motif: finale ? FINALE_STAGES[0] : motif(levelIndex), stage: 0, boss, balls: [], shots: [], drops: [], t: 0, x0: boss.minX - 20, x1: boss.maxX + 40 });
                setupMotif(gim)
            }
            if (finale) {
                const st = finaleStage(boss);
                if (gim.stage != st) { // Zeitsprung: Arena baut sich um, der Boss ist kurz benommen und unverwundbar
                    clearMotif(gim); gim.stage = st; gim.motif = FINALE_STAGES[st]; gim.t = 0; setupMotif(gim);
                    boss.stun = 110; boss.inv = 130; boss.tired = 0; api.clearShots(); api.shake(12);
                    api.sfx("bossIntro", boss.x); api.burst(boss.x + boss.w / 2, boss.y + boss.h / 2, ["#00f0ff", "#ff2e93", "#fff"], 36, 3);
                    api.banner("Zeitsprung! Phase " + (st + 1) + "/" + FINALE_STAGES.length + ": " + FINALE_NAMES[st], 3000)
                }
                boss.stage = st; boss.stageName = FINALE_NAMES[st]
            }
            gim.t++; gim.phase = phase; boss.motif = gim.motif;
            if (boss.tired > 0) boss.tired--;
            boss.armored = gim.motif == "pound" && !(boss.stun > 0);
        };
        const bumpZap = b => {
            b.anim = 8; const boss = gim && gim.boss; api.burst(b.x + 8, b.y - 2, ["#00f0ff", "#fff"], 10, 1.6);
            if (b.cool > 0) { api.sfx("locked", b.x); return }
            b.cool = 50; api.sfx("zap", b.x);
            if (boss && boss.isAlive && Math.abs(boss.x + boss.w / 2 - b.x - 8) < 44) { boss.stun = 60; api.hurtBoss("Stromschlag!") }
            else api.text(b.x - 6, b.y - 10, "Daneben!")
        };
        const updateGim = (m, P) => {
            const boss = m.boss, S = api.state();
            if (m.boxes) for (const b of m.boxes) { if (b.cool > 0) b.cool--; if (b.anim > 0) b.anim-- }
            if (!boss.isAlive || !boss.active) { m.balls = []; m.shots = []; m.drops = []; return }
            const bx = boss.x + boss.w / 2, stunned = boss.stun > 0, every = Math.round(Math.max(130, 260 - m.phase * 40) * (levelIndex == FINAL ? FINALE_MULT : 1));
            // Rollgut: Der Boss tritt Fässer los; draufspringen schickt sie zurück
            if (m.motif == "roll") {
                if (!stunned && m.t % every == 0) { const d = P.x < bx ? -1 : 1; m.balls.push({ x: bx + d * (boss.w / 2 + 8), y: GY - 7, vx: d * 1.4, spin: 0, back: 0 }); api.text(boss.x, boss.y - 10, "Rollt an!") }
                for (const b of m.balls) {
                    b.x += b.vx; b.spin += b.vx;
                    const feetY = P.y + PH, onTop = !b.back && P.vy > 0 && Math.abs(P.x + 5 - b.x) < 11 && feetY > b.y - 10 && feetY < b.y + 3;
                    if (onTop || api.overlaps(b.x - 6, b.y - 6, 12, 12)) {
                        if (onTop || P.vy > 0 && P.y + PH < b.y + 2) { P.vy = -4.6; b.vx = (bx > b.x ? 1 : -1) * 3; b.back = 1; api.sfx("stomp", b.x); api.text(b.x, b.y - 14, "Zurück!") }
                        else if (!b.back) { api.damage(); b.dead = 1 }
                    }
                    if (b.back && Math.abs(b.x - bx) < boss.w / 2 + 4) { b.dead = 1; api.hurtBoss("Volltreffer!"); api.burst(b.x, b.y, ["#ffd84a", "#fff"], 14, 2) }
                    if (b.x < m.x0 - 40 || b.x > m.x1 + 40) b.dead = 1
                }
                m.balls = m.balls.filter(b => !b.dead)
            }
            // Kisten: fallen in die Arena; geschoben oder von oben fallend treffen sie den Boss
            if (m.motif == "crate") {
                if (m.t % (every + 60) == 30 && m.drops.length + S.blocks.filter(b => b.look == "crate" && b.gim && !b.open).length < 3) m.drops.push({ x: Math.max(m.x0 + 20, Math.min(m.x1 - 40, P.x + (P.x < bx ? -30 : 30))), y: -40, vy: 0 });
                for (const d of m.drops) {
                    d.vy = Math.min(5, d.vy + .2); d.y += d.vy;
                    if (api.overlaps(d.x, d.y, 16, 16)) { api.damage(); d.y = GY - 16 }
                    if (boss.x < d.x + 16 && boss.x + boss.w > d.x && d.y + 16 > boss.y && d.y < boss.y + 6) { api.hurtBoss("Kiste!"); d.dead = 1; api.burst(d.x + 8, d.y + 8, ["#7a5a34", "#a0784a"], 14, 2); continue }
                    if (d.y >= GY - 16) { d.dead = 1; const b = { x: d.x, y: GY - 16, w: 16, h: 16, look: "crate", open: 0, gim: 1 }; S.blocks.push(b); mechs.push({ kind: "crate", block: b, home: b.x, minX: m.x0 }); api.sfx("land", d.x); api.burst(d.x + 8, GY, ["#a08a6a"], 6, 1) }
                }
                m.drops = m.drops.filter(d => !d.dead);
                for (const c of mechs) if (c.kind == "crate" && c.block.gim && !c.block.open && boss.x < c.block.x + 16 && boss.x + boss.w > c.block.x && boss.y + boss.h > GY - 16) {
                    // Der Boss läuft gegen eine Kiste: nur wenn Kai sie gerade schiebt, gibt es einen Treffer, sonst zertrümmert er sie
                    const pushing = P.onGround && Math.abs(P.y + PH - GY) < 2 && (Math.abs(P.x + 10 - c.block.x) < 2 || Math.abs(P.x - c.block.x - 16) < 2);
                    c.block.open = 1; c.block.broken = 1; api.burst(c.block.x + 8, GY - 8, ["#7a5a34", "#a0784a", "#fff"], 14, 2);
                    if (pushing) { boss.stun = 70; api.hurtBoss("Kistenstoß!") } else api.sfx("crack", c.block.x)
                }
            }
            // Rutschen: hohe Schüsse unterrutschen, flache überspringen; nach jeder Salve ist der Boss außer Puste
            if (m.motif == "slide") {
                if (!stunned && m.t % every == 0) { const hi = (m.t / every | 0) % 2 == 0; m.shots.push({ x: bx, y: hi ? 126 : 142, hi, vx: (P.x < bx ? -1 : 1) * (1.8 + m.phase * .3) }); boss.tired = 0; api.sfx("bossShot", bx) }
                if (!stunned && m.t % every == every - 90) { boss.tired = 70; api.text(boss.x, boss.y - 10, "Außer Puste!") }
                for (const s of m.shots) { s.x += s.vx; if (api.overlaps(s.x - 8, s.y, 16, 7)) { s.dead = 1; api.damage() } if (s.x < m.x0 - 60 || s.x > m.x1 + 60) s.dead = 1 }
                m.shots = m.shots.filter(s => !s.dead)
            }
        };
        const drawGim = (cameraX, f) => {
            const m = gim; if (!m || !mechs.includes(m)) return;
            const sx = x => Math.round(x - cameraX), cols = ROLL_COLORS[ROLL_LOOK[levelIndex]] || ROLL_COLORS.barrel;
            for (const b of m.balls) { const x = sx(b.x); C(b.back ? "#ffd84a" : cols[0], x, b.y, 7); C(cols[1], x, b.y, 4); const a = b.spin / 7; R(cols[2], Math.round(x + Math.cos(a) * 5) - 1, Math.round(b.y + Math.sin(a) * 5) - 1, 2, 2) }
            for (const d of m.drops) { const x = sx(d.x); R("rgba(0,0,0,.3)", x + 2, GY - 2, 12, 2); R("#7a5a34", x, d.y, 16, 16); R("#a0784a", x + 1, d.y + 1, 14, 2); R("#5a3e22", x, d.y + 14, 16, 2) }
            for (const s of m.shots) { const x = sx(s.x); R(s.hi ? "#ff2a85" : "#ff8a1f", x - 8, s.y, 16, 7); R("#fff", x - 6, s.y + 2, 12, 2); for (let k = 1; k < 4; k++) R("rgba(255,255,255,.35)", x - 8 - k * 5 * Math.sign(s.vx), s.y + 3, 3, 1) }
            if (m.boxes) for (const b of m.boxes) { const x = sx(b.x); if (!b.cool && (f >> 3 & 1)) R("#00f0ff", x + 6, b.y - 5, 4, 2) }
            if (m.plat) { const x = sx(m.plat[0]); R("#3a3f47", x, m.plat[1], m.plat[2], 4); R("#e8b020", x, m.plat[1], m.plat[2], 1); R("#3a3f47", x + 4, m.plat[1] + 4, 3, GY - m.plat[1] - 4) }
            const boss = m.boss;
            if (boss && boss.isAlive && boss.active) {
                const x = sx(boss.x);
                if (boss.armored) { R("rgba(200,210,220,.8)", x, boss.y - 3, boss.w, 3); if (f >> 4 & 1) R("#fff", x + 2, boss.y - 3, 4, 1) }
                if (boss.tired > 0 && (f >> 3 & 1)) { R("#bff9ff", x + boss.w, boss.y + 2, 2, 3); R("#bff9ff", x + boss.w + 3, boss.y - 2, 2, 2) }
                if (boss.stun > 0) for (let k = 0; k < 3; k++) { const a = f / 8 + k * 2.1; R("#ffd84a", Math.round(x + boss.w / 2 + Math.cos(a) * 10) - 1, Math.round(boss.y - 6 + Math.sin(a) * 3), 3, 3) }
            }
        };

        const updatePlay = (P, inp) => {
            const feet = P.y + PH, cx = P.x + 5, prevFeet = lastFeet == null ? feet : lastFeet;
            // Schrägen
            let stood = null;
            for (const m of mechs) {
                if (m.kind != "slope" || cx < m.x0 || cx > m.x1) continue;
                const sy = slopeAt(m, cx);
                if (P.vy >= 0 && feet >= sy - (onSlope ? 5 : 0) && prevFeet <= sy + 4) { P.y = sy - PH; P.vy = 0; P.onGround = 1; stood = m }
                else if (feet > sy + 4 && P.y < sy && P.vy >= 0) {
                    // In die Schräge geraten (Respawn, seitlicher Sprung): flach drin → hochheben, tief drin → zurück, sonst hochheben
                    const backCx = lastX + 5, backOut = backCx < m.x0 || backCx > m.x1 || feet <= slopeAt(m, backCx) + 4;
                    if (feet - sy > 12 && backOut && lastX != P.x) P.x = lastX;
                    else { P.y = sy - PH; P.vy = 0; P.onGround = 1; stood = m }
                }
            }
            onSlope = stood;
            if (stood && stood.ice) { const down = stood.y1 > stood.y0 ? 1 : -1; P.x += down * 1.1; if (tick % 4 == 0) api.burst(P.x + 5, P.y + PH, ["#ffffff", "#cfe8ff"], 1, .5) }
            // Seilrutsche
            for (const m of mechs) {
                if (m.kind != "zip") continue;
                if (m.cool > 0) m.cool--;
                if (m.ride) {
                    if (P.vy < -1) { m.ride = 0; m.cool = 20; continue }
                    if (inp.downTap > 0) { m.ride = 0; m.cool = 30; P.onGround = 0; P.pound = 1; P.vy = 0; inp.downTap = 0; api.sfx("poundStart", cx); continue } // vom Seil aus stampfen
                    m.pos = Math.min(m.x1, m.pos + 2.3);
                    P.x = m.pos - 5; P.y = slopeAt({ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 }, m.pos) + 3; P.vy = 0; P.onGround = 1; P.usedDouble = 0; P.carryX = 0;
                    if (tick % 3 == 0) api.burst(m.pos, P.y - 1, ["#ffd84a", "#fff"], 1, .6);
                    if (m.pos >= m.x1 - 4) { m.ride = 0; m.cool = 30; P.onGround = 0 }
                } else if (!m.cool && !P.onGround && cx > m.x0 && cx < m.x1 - 10) {
                    const ly = slopeAt({ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 }, cx);
                    if (Math.abs(P.y - ly - 3) < 7) { m.ride = 1; m.pos = cx; api.sfx("zip", cx) }
                }
            }
            // Kisten schieben
            const S = api.state();
            for (const m of mechs) {
                if (m.kind != "crate") continue;
                const b = m.block;
                if (!P.onGround || P.y + PH <= b.y + 2 || P.y >= b.y + b.h) continue;
                let dir = 0;
                if (inp.right && Math.abs(P.x + 10 - b.x) < 1.5) dir = 1;
                if (inp.left && Math.abs(P.x - b.x - b.w) < 1.5) dir = -1;
                if (!dir) continue;
                const nx = b.x + dir * .9;
                if (nx < m.minX || S.blocks.some(o => o != b && !o.open && o.y < b.y + b.h && o.y + o.h > b.y + 1 && nx < o.x + o.w && nx + b.w > o.x)) { if (tick % 30 == 0) api.sfx("locked", b.x); continue }
                b.x = nx; P.x += dir * .9;
                for (const e of S.enemies) if (e.isAlive && !e.type.canFly && e.x + 12 > nx && e.x < nx + b.w && Math.abs(e.y + 14 - GY) < 8) { api.killEnemy(e); api.combo(); api.text(e.x, e.y - 10, "Plattgeschoben!") }
                if (tick % 10 == 0) api.burst(b.x + (dir > 0 ? 0 : b.w), GY - 1, ["#a08a6a", "#776"], 1, .5)
            }
            // Kisten fallen über Kanten (auf Blöcke, andere Kisten oder den Boden)
            for (const m of mechs) {
                if (m.kind != "crate" || m.block.open) continue;
                const b = m.block;
                let floor = GY;
                for (const o of S.blocks) if (o != b && !o.open && o.x < b.x + b.w - 2 && o.x + o.w > b.x + 2 && o.y >= b.y + b.h - 1) floor = Math.min(floor, o.y);
                if (b.y + b.h < floor) { m.vy = Math.min(4, (m.vy || 0) + .25); b.y = Math.min(floor - b.h, b.y + m.vy); if (b.y + b.h >= floor) { m.vy = 0; api.sfx("land", b.x); api.burst(b.x + 8, floor, ["#a08a6a", "#776"], 6, 1); for (const e of S.enemies) if (e.isAlive && e.x + 12 > b.x && e.x < b.x + b.w && Math.abs(e.y + 14 - floor) < 10) api.killEnemy(e) } }
            }
            // Druckplatten
            for (const m of mechs) {
                if (m.kind != "plate") continue;
                const byCrate = S.blocks.some(cb => cb.look == "crate" && !cb.open && cb.x + cb.w > m.x + 4 && cb.x < m.x + m.w - 4 && cb.y + cb.h >= GY - 1),
                    byPlayer = P.onGround && Math.abs(P.y + PH - GY) < 1 && cx > m.x && cx < m.x + m.w,
                    byEnemy = S.enemies.some(e => e.isAlive && !e.type.canFly && e.x + 6 > m.x && e.x + 6 < m.x + m.w && Math.abs(e.y + 14 - GY) < 8);
                if (byCrate || byPlayer || byEnemy) m.linger = Math.max(m.linger, byCrate ? 2 : 20); else if (m.linger > 0) m.linger--;
                const down = m.linger > 0;
                if (down != m.down) { m.down = down; api.sfx(down ? "spring" : "locked", m.x) }
                m.on = down;
                if (!m.gate) continue;
                m.gate.open = down ? 1 : 0;
                if (!down && api.overlaps(m.gate.x, 0, m.gate.w, GY)) P.x = m.gate.x - 10
            }
            // Rollgut
            const hm = api.hazardMult() * api.slow();
            for (const m of mechs) {
                if (m.kind != "roller") continue;
                if (!m.manual && pulseState(m) == 2 && !m.spawned && !(m.owner && !m.owner.isAlive)) { m.spawned = 1; m.balls.push({ x: m.path[0][0], vx: 0, spin: 0 }); if (m.owner) api.text(m.owner.x, m.owner.y - 10, "Hau ruck!") }
                if (pulseState(m) != 2) m.spawned = 0;
                const end = m.path[m.path.length - 1][0], dir = end < m.path[0][0] ? -1 : 1;
                for (const ball of m.balls) {
                    const y0 = pathAt(m.path, ball.x), y1 = pathAt(m.path, ball.x + dir * 2), steep = Math.max(0, (y1 - y0) / 2);
                    ball.vx = Math.min(2.6, Math.max(.7, ball.vx + .03 + steep * .12)) ;
                    ball.x += dir * ball.vx * hm; ball.spin += ball.vx * dir;
                    ball.y = pathAt(m.path, ball.x) - 7;
                    if (api.overlaps(ball.x - 6, ball.y - 6, 12, 12)) {
                        if (P.vy > 0 && P.y + PH < ball.y + 2) { P.vy = -4.6; ball.dead = 1; api.burst(ball.x, ball.y, ["#ffd84a", "#fff", "#a07040"], 10, 1.6); api.points(50); api.combo(); api.sfx("stomp", ball.x) }
                        else api.damage()
                    }
                    if ((ball.x - end) * dir > 0) { ball.dead = 1; api.burst(ball.x, ball.y, ["#a07040", "#ddd"], 6, 1) }
                    for (const o of S.blocks) if (o.look == "cracked" && !o.open && ball.x + 7 > o.x && ball.x - 7 < o.x + o.w && ball.y + 7 > o.y && ball.y - 7 < o.y + o.h) { breakBlock(o); ball.dead = 1; api.text(o.x - 10, ball.y - 20, "Durchbruch!") }
                    for (const e of S.enemies) if (e.isAlive && e != m.owner && !e.type.canFly && Math.abs(e.x + 7 - ball.x) < 10 && Math.abs(e.y + 10 - ball.y) < 12) { api.killEnemy(e); api.text(e.x, e.y - 10, "Umgerollt!") }
                }
                m.balls = m.balls.filter(q => !q.dead)
            }
            for (const m of mechs) {
                if (m.kind == "secret" && !m.done && cx > m.x && cx < m.x + m.w && P.y + PH > m.y) { m.done = 1; api.secret() }
                else if (m.kind == "learn") {
                    if (!m.done && cx > m.x && cx < m.x + m.w) {
                        if (!m.shown) { m.shown = 1; api.banner(m.hint, 5200) }
                        const ok = m.test == "slide" ? P.slide > 0 : m.test == "roll" ? P.roll > 0 : m.test == "pound" ? P.pound : mechs.some(q => q.kind == "zip" && q.ride);
                        if (ok) { m.done = 1; api.sfx("powerup", cx); api.text(P.x - 20, P.y - 22, m.msg); api.points(100); api.burst(P.x + 5, P.y + 8, ["#3ddc84", "#fff", "#ffd84a"], 16, 1.8) }
                    }
                }
                else if (m.kind == "bossgim") updateGim(m, P)
                else if (m.kind == "pswitch") { if (m.hold && m.t > 0 && --m.t == 0) { m.on = 0; api.sfx("locked", m.block.x) } }
                else if (m.kind == "lock") {
                    const was = m.gate.open;
                    if (m.test()) m.t = Math.max(1, m.hold); else if (m.t > 0) m.t--;
                    m.gate.open = m.t > 0 ? 1 : 0;
                    if (m.gate.open != was) api.sfx(m.gate.open ? "checkpoint" : "locked", m.gate.x);
                    if (!m.gate.open && api.overlaps(m.gate.x, 0, m.gate.w, GY)) P.x = P.x + 5 < m.gate.x + 4 ? m.gate.x - 10 : m.gate.x + m.gate.w
                }
                else if (m.kind == "cell") {
                    if (m.used) continue;
                    if (!m.carried && api.overlaps(m.x - 5, m.y - 12, 10, 12)) { m.carried = 1; api.sfx("powerup", m.x); api.text(m.x - 16, m.y - 18, "Zelle eingepackt") }
                    if (m.carried) { m.x = P.x + 5; m.y = P.y - 2 }
                }
                else if (m.kind == "socket" && !m.done && api.overlaps(m.x - 8, GY - 30, 16, 30)) {
                    for (const c of mechs) if (c.kind == "cell" && c.carried && !c.used) { c.used = 1; c.carried = 0; m.have++; api.sfx("checkpoint", m.x); api.burst(m.x, GY - 22, ["#ffd84a", "#3ddc84", "#fff"], 10, 1.4) }
                    if (m.have >= m.need) { m.done = 1; m.fn(); api.text(m.x - 20, GY - 44, "Strom fließt!") }
                    else if (m.have) api.text(m.x - 14, GY - 40, m.have + " / " + m.need)
                }
            }
            for (const b of S.blocks) if (b.anim > 0) b.anim--;
        };

        const update = () => {
            tick++;
            const P = api.player(), f = api.frame();
            updatePlay(P, api.input());
            lastFeet = P.y + PH; lastX = P.x;
            for (const m of mechs) {
                if (m.kind == "pulse") {
                    if (m.timer > 0 && --m.timer == 0) m.off = 1;
                    if (pulseState(m) == 2) {
                        if (api.overlaps(m.x, m.y, m.w, m.h)) api.damage();
                        if (m.hurtEnemies) for (const e of api.state().enemies) if (e.isAlive && e.x + 12 > m.x && e.x < m.x + m.w && e.y + 14 > m.y && e.y < m.y + m.h) api.killEnemy(e)
                    }
                } else if (m.kind == "boost") {
                    if (pulseState(m) == 2 && P.vy >= 0 && P.x + 10 > m.x && P.x < m.x + m.w && P.y + PH >= m.y - 6 && P.y + PH <= m.y + 1) {
                        P.vy = -7.6; P.onGround = 0; P.usedDouble = 0; P.carryX = 0; api.sfx("spring", m.x); api.burst(P.x + 5, P.y + PH, BOOST_COLORS[m.look] || ["#fff"], 10, 1.6)
                    }
                } else if (m.kind == "updraft") {
                    if (P.x + 5 > m.x && P.x + 5 < m.x + m.w && P.y + PH > m.top && P.y < GY) { P.vy = Math.max(-2.3, P.vy - .5); P.usedDouble = 0 }
                } else if (m.kind == "dropper") {
                    const s = dropState(m);
                    if (s[0] == 2 && api.overlaps(m.x - m.w / 2, s[1] - 12, m.w, 12)) api.damage();
                    if (s[0] == 3 && m.lastState != 3) { api.burst(m.x, GY - 2, ["#9aa0a8", "#cfd3d8"], 8, 1); api.sfx("land", m.x) }
                    m.lastState = s[0]
                } else if (m.kind == "lever") {
                    const touch = api.overlaps(m.x - 3, m.y - 16, 10, 16);
                    if (m.cd > 0 && --m.cd == 0) m.on = 0;
                    if (touch && !m.touching && !m.cd && (!m.on || m.toggle)) {
                        if (m.cdMax) m.cd = m.cdMax;
                        m.on = m.on ? 0 : 1; m.fn(m.on);
                        api.sfx(m.look == "fuse" ? "locked" : "checkpoint", m.x);
                        api.burst(m.x + 2, m.y - 10, m.look == "fuse" ? ["#ffe14a", "#fff"] : ["#3ddc84", "#fff"], 10, 1.4);
                        api.text(m.x - 18, m.y - 24, m.look == "fuse" ? "Sicherung raus!" : m.toggle ? "Umgeschaltet!" : "Hebel umgelegt!")
                    }
                    m.touching = touch
                } else if (m.kind == "tele") {
                    if (m.cd > 0) m.cd--;
                    else if (api.overlaps(m.x - 7, m.y - 20, 14, 20)) {
                        api.burst(P.x + 5, P.y + 8, ["#00f0ff", "#ff2a85", "#fff"], 14, 1.6);
                        P.x = m.tx - 5; P.y = m.ty - PH; P.vy = 0; P.vx = 0; P.carryX = 0; m.cd = 30;
                        api.burst(P.x + 5, P.y + 8, ["#00f0ff", "#ff2a85", "#fff"], 14, 1.6); api.sfx("powerup", m.x)
                    }
                } else if (m.kind == "flashlight") {
                    if (!flashlight && P.x > m.x - 4) { flashlight = 1; api.sfx("powerup", m.x); api.banner("Taschenlampe eingeschaltet – der Lichtkegel zeigt in Blickrichtung.", 2600) }
                } else if (m.kind == "chase") {
                    if (m.x == null) m.x = m.x0 - 60;
                    if (!m.on && !m.done && P.x > m.x0 + 40) { m.on = 1; m.x = m.x0 - 20; api.sfx(m.look == "surge" ? "thunder" : "gust"); api.banner(m.look == "surge" ? "Überspannungswelle! Lauf!" : m.look == "crowd" ? "Der Demozug rollt an! Lauf!" : "Dampfwand! Lauf!", 2000) }
                    if (m.on) {
                        m.x += (1.25 + .2 * api.hazardMult()) * api.slow(); // knapp unter Kais Laufgeschwindigkeit (1,7)
                        if (P.x < m.x + 6) { api.damage(); P.x = m.x + 10; P.vx = Math.max(P.vx, 1.5) }
                        if (m.x >= m.x1 - 30) { m.on = 0; m.done = 1; m.fade = 40; api.banner("Geschafft – die Welle verebbt.", 2000); api.sfx("checkpoint") }
                    } else if (m.fade > 0) m.fade--
                } else if (m.kind == "arena") updateArena(m, P);
                else if (m.kind == "bossgate") {
                    if (!api.bossAlive()) m.block.open = 1;
                    else if (m.block.open && api.bossActive() && P.x > m.block.x + 40) { m.block.open = 0; api.sfx("locked", m.block.x); api.text(m.block.x - 10, 80, "Tor zu!") }
                }
            }
            const d = inZone(P.x, ["setpiece"]), darkNow = mechs.some(m => m.kind == "dark" && P.x > m.x0 && P.x < m.x1);
            darkFade += ((darkNow ? 1 : 0) - darkFade) * .06;
            void d; void f
        };
        const updateArena = (m, P) => {
            if (m.state == null) { m.state = 0; m.wave = 0; m.spawned = []; m.delay = 0 }
            if (m.state == 0 && P.x > m.x0 + 46 && P.x < m.x1 - 40 && P.onGround) {
                m.state = 1; m.wave = 0; m.delay = 50;
                m.gates.forEach(g => g.open = 0);
                api.sfx("bossIntro"); api.banner("Arena: Die Tore schließen sich!", 2000)
            } else if (m.state == 1) {
                if (m.delay > 0) {
                    if (--m.delay == 0) {
                        const wave = m.waves[m.wave];
                        m.spawned = wave.map((role, k) => {
                            const cx = m.x0 + 60 + (m.x1 - m.x0 - 120) * (wave.length == 1 ? .5 : k / (wave.length - 1)),
                                e = api.spawnEnemy(role, k, Math.max(m.x0 + 10, cx - 70), Math.min(m.x1 - 10, cx + 70), GY);
                            if (e) { e.y = 10; e.vy = 0 }
                            return e
                        }).filter(Boolean);
                        api.text(P.x - 12, P.y - 22, "Welle " + (m.wave + 1) + "/" + m.waves.length)
                    }
                }
                if (m.trap && m.trap.armed && m.delay == 0) { // scharfe Falle: alle 150 Ticks zündet der Boden erneut, solange Gegner da sind
                    if (++m.trap.t % 150 == 0 && m.spawned.some(e => e.isAlive)) { m.trap.wave.off = 0; m.trap.wave.timer = 50; api.sfx("thunder"); api.text(P.x - 12, P.y - 30, m.trap.label) }
                }
                if (m.delay == 0 && m.spawned.every(e => !e.isAlive)) {
                    if (++m.wave < m.waves.length) m.delay = 70;
                    else {
                        m.state = 2; m.gates.forEach(g => g.open = 1);
                        api.sfx("levelComplete"); api.banner("Arena geschafft! Die Tore sind offen.", 2200);
                        api.points(300); api.burst(P.x + 5, P.y, ["#ffd84a", "#fff", "#ff8a1f"], 30, 2.2)
                    }
                }
            }
        };

        // Nach einem Respawn: Set-Pieces hinter dem Kontrollpunkt zurücksetzen
        const onRespawn = checkpointX => {
            const P = api.player();
            P.carryX = 0;
            for (const m of mechs) {
                if (m.kind == "chase" && !m.done) { m.on = 0; m.x = m.x0 - 20 }
                if (m.kind == "arena" && m.trap && m.state != 2) { m.trap.armed = 0; m.trap.t = 0; m.trap.lever.on = 0; m.trap.lever.cd = 0; m.trap.wave.off = 1; m.trap.wave.timer = 0 }
                if (m.kind == "arena" && m.state == 1) { m.state = 0; m.wave = 0; m.delay = 0; m.spawned.forEach(e => { if (e) e.isAlive = 0 }); m.spawned = []; m.gates.forEach(g => g.open = 1) }
                if (m.kind == "bossgate" && api.bossAlive()) m.block.open = 1
                // Umschalt-Hebel hinter dem Checkpoint zurück in die Grundstellung, sonst bleiben geschaltete Plattformen/Tore im falschen Zustand
                if (m.kind == "lever" && m.toggle && m.on && m.x > checkpointX) { m.on = 0; m.cd = 0; m.touching = 0; m.fn(0) }
            }
            for (const mp of api.state().movingPlatforms) if (mp.axis == "ride" && mp.min >= checkpointX - 40) { mp.x = mp.home; mp.state = 0 }
            for (const m of mechs) {
                if (m.kind == "crate" && m.home >= checkpointX - 40 && !m.block.gim) { m.block.x = m.home; m.block.y = m.homeY == null ? m.block.y : m.homeY; m.vy = 0 }
                if (m.kind == "cell" && m.carried) { m.carried = 0; m.x = m.hx; m.y = m.hy }
                if (m.kind == "zip") { m.ride = 0; m.cool = 0 }
                if (m.kind == "roller") m.balls = []
                if (m.kind == "bossgim") { m.balls = []; m.shots = []; m.drops = [] }
            }
            lastFeet = null; onSlope = null;
        };

        // Kamera: Während einer Verfolgung schiebt die Wand das Bild nach rechts (Auto-Scroll)
        const camera = cameraX => {
            for (const m of mechs) if (m.kind == "chase" && m.on) cameraX = Math.max(cameraX, Math.round(m.x - 8));
            return Math.min(cameraX, api.state().levelWidth - 320)
        };
        // Level-Ereignisse (Gewitter, Stromausfall …) pausieren in Set-Pieces, Ruhepunkten und im Boss-Vorraum
        const calm = x => !!inZone(x, ["setpiece", "rest", "ante", "puzzle"]);

        /* ===================== Zeichnen ===================== */
        const R = (...a) => api.rect(...a), C = (...a) => api.circle(...a);

        const drawBlocks = cameraX => {
            const th = api.theme(), S = api.state();
            for (const b of S.blocks) {
                const x = Math.round(b.x - cameraX);
                if (x > 340 || x + b.w < -20) continue;
                if (b.look == "terrain") {
                    const bottom = b.y + b.h >= GY ? 180 : b.y + b.h;
                    R(th.groundColor, x, b.y, b.w, bottom - b.y);
                    R("rgba(255,255,255,.06)", x, b.y + 3, 3, bottom - b.y - 3);
                    R("rgba(0,0,0,.22)", x + b.w - 3, b.y + 3, 3, bottom - b.y - 3);
                    for (let yy = b.y + 9; yy < Math.min(bottom, GY); yy += 8) for (let xx = ((yy / 8 | 0) % 2) * 10; xx < b.w - 4; xx += 20) R("rgba(0,0,0,.16)", x + xx + 2, yy, 8, 1);
                    R(th.groundTopColor, x, b.y, b.w, 3); R("rgba(255,255,255,.22)", x, b.y, b.w, 1)
                } else if (b.look == "wall" || b.look == "tower" || b.look == "valve") {
                    const tower = b.look == "tower", base = tower ? "#e9edf1" : b.look == "valve" ? "#5a4a40" : "#56606b";
                    R(base, x, b.y, b.w, b.h); R(tower ? "#ffffff" : "rgba(255,255,255,.18)", x, b.y, b.w, 1);
                    R("rgba(0,0,0,.25)", x + b.w - 2, b.y, 2, b.h);
                    if (!tower && b.look == "wall") for (let yy = b.y + 6; yy < b.y + b.h; yy += 10) R("rgba(0,0,0,.18)", x, yy, b.w, 1);
                    if (tower) for (let yy = b.y + 8; yy < b.y + b.h; yy += 16) R("#c9d0d8", x, yy, b.w, 1);
                    if (b.look == "valve") { R("#8a7a6a", x + 2, b.y - 3, b.w - 4, 3); C("#c9a040", x + b.w / 2, b.y - 5, 3); R("#333", x + b.w - 1, b.y + 4, 2, 8) }
                } else if (b.look == "gate" || b.look == "bossgate") {
                    const shut = !b.open, boss = b.look == "bossgate";
                    R("#3a3f47", x - 2, 0, b.w + 4, 4); R("#3a3f47", x - 2, GY - 4, b.w + 4, 4);
                    if (shut) {
                        for (let yy = 4; yy < GY - 4; yy += 6) R(boss ? "#8e1b1b" : "#e8b020", x, yy, b.w, 4);
                        for (let yy = 4; yy < GY - 4; yy += 12) R("#222", x, yy + 4, b.w, 2);
                        if (api.frame() >> 4 & 1) R("#ff4040", x + b.w / 2 - 1, 8, 2, 2)
                    } else { R("rgba(80,90,100,.5)", x, 4, 2, GY - 8); R("rgba(80,90,100,.5)", x + b.w - 2, 4, 2, GY - 8); R("#3ddc84", x + b.w / 2 - 1, 8, 2, 2) }
                }
            }
        };

        const lookPalette = { pipe: ["#8a96a4", "#c9d2dc", "#5a6676"], scaffold: ["#e8b020", "#ffd84a", "#8a6a10"], maglev: ["#1b2a48", "#00f0ff", "#0b1326"] };
        const ROLL_COLORS = { barrel: ["#8a5a2a", "#5a3a1a", "#c0a060"], trash: ["#2f4a2a", "#1a2a18", "#6a8a4a"], fan: ["#9aa4b0", "#4a525c", "#e0e6ee"], drum: ["#a0703a", "#3a2a1a", "#e0c060"],
            cell: ["#2a6a3a", "#173a22", "#3ddc84"], plasma: ["#ff2a85", "#7a0f40", "#00f0ff"], coconut: ["#6a4a2a", "#3a2814", "#d8c8a8"], snow: ["#f2f6fb", "#c9d8e8", "#ffffff"], kamelle: ["#d52b2b", "#ffd84a", "#ffffff"] };
        const drawPlay = (cameraX, f, sx) => {
            const th = api.theme();
            for (const m of mechs) {
                if (m.kind == "slope") {
                    const a = Math.max(sx(m.x0), -2), b = Math.min(sx(m.x1), 322);
                    for (let x = a; x < b; x += 2) {
                        const sy = Math.round(slopeAt(m, x + cameraX + 1));
                        R(th.groundColor, x, sy, 2, 180 - sy);
                        if (((x + Math.round(cameraX)) >> 1) % 9 == 0) R("rgba(0,0,0,.14)", x, sy + 8, 2, 1);
                        R(m.ice ? "#e8f4ff" : th.groundTopColor, x, sy, 2, 3); R(m.ice ? "#ffffff" : "rgba(255,255,255,.22)", x, sy, 2, 1)
                    }
                    if (m.ice && (f >> 3) % 6 == 0) R("#ffffff", sx(m.x0 + (f * 3) % (m.x1 - m.x0)), Math.round(slopeAt(m, m.x0 + (f * 3) % (m.x1 - m.x0))) - 1, 2, 1)
                } else if (m.kind == "zip") {
                    const a = sx(m.x0), b = sx(m.x1);
                    if (b < -10 || a > 330) continue;
                    R("#3a3f47", a - 2, m.y0 - 8, 3, GY - m.y0 + 8); R("#3a3f47", b - 1, m.y1 - 8, 3, GY - m.y1 + 8); R("#e8b020", a - 4, m.y0 - 9, 7, 2); R("#e8b020", b - 3, m.y1 - 9, 7, 2);
                    for (let x = Math.max(a, -2); x < Math.min(b, 322); x += 2) R("#2a2a2a", x, Math.round(m.y0 + (m.y1 - m.y0) * (x - a) / (b - a)), 2, 1);
                    const hx = m.ride ? m.pos : m.x0 + 6, hy = slopeAt({ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 }, hx);
                    R("#8a929c", sx(hx) - 3, Math.round(hy) - 2, 6, 3); R("#e8b020", sx(hx) - 1, Math.round(hy) + 1, 2, 4)
                } else if (m.kind == "plate") {
                    const x = sx(m.x); if (x < -40 || x > 340) continue;
                    R("#3a3f47", x - 2, GY - 3, m.w + 4, 3); R(m.down ? "#3ddc84" : "#d52b2b", x, GY - (m.down ? 2 : 4), m.w, m.down ? 1 : 2);
                    if (m.gate) { const g = sx(m.gate.x); R(m.down ? "#3ddc84" : "#d52b2b", g - 6, 20, 3, 3) }
                } else if (m.kind == "roller") {
                    const cols = ROLL_COLORS[m.look] || ROLL_COLORS.barrel, sp = sx(m.path[0][0]);
                    if (pulseState(m) == 1 && (f >> 2 & 1)) R("#ffd84a", sp - 2, m.path[0][1] - 22, 4, 4);
                    for (const ball of m.balls) {
                        const x = sx(ball.x), y = Math.round(ball.y); if (x < -10 || x > 330) continue;
                        C(cols[0], x, y, 7); C(cols[1], x, y, 4);
                        const ang = ball.spin / 7;
                        for (let k = 0; k < 2; k++) { const a = ang + k * Math.PI / 2; R(cols[2], Math.round(x + Math.cos(a) * 5) - 1, Math.round(y + Math.sin(a) * 5) - 1, 2, 2); R(cols[2], Math.round(x - Math.cos(a) * 5) - 1, Math.round(y - Math.sin(a) * 5) - 1, 2, 2) }
                    }
                }
            }
            drawGim(cameraX, f);
            for (const m of mechs) {
                if (m.kind == "lock" && m.hold && m.t > 0 && m.t < m.hold) { const x = sx(m.gate.x); R("#222", x - 8, 10, 24, 4); R(m.t < 40 && (f >> 2 & 1) ? "#d52b2b" : "#3ddc84", x - 7, 11, Math.round(22 * m.t / m.hold), 2) }
                else if (m.kind == "cell" && !m.used) { const x = sx(m.x) - 4, y = Math.round(m.y) - 12 + (m.carried ? 0 : (f >> 4 & 1)); R("#2a2a2a", x, y, 9, 12); R("#ffd84a", x + 1, y + 2, 7, 9); R("#3ddc84", x + 1, y + 7, 7, 4); R("#2a2a2a", x + 3, y - 2, 3, 2) }
                else if (m.kind == "socket") { const x = sx(m.x) - 8; R("#3a3f47", x, GY - 30, 16, 30); R("#1a1f26", x + 3, GY - 26, 10, 8); for (let k = 0; k < m.need; k++) R(k < m.have ? "#3ddc84" : "#d52b2b", x + 3 + k * 4, GY - 14, 3, 3); if (!m.done && (f >> 4 & 1)) R("#ffd84a", x + 6, GY - 24, 4, 4) }
                else if (m.kind == "lamps") { const x = sx(m.x); m.list.forEach((on, k) => { R("#222", x + k * 8 - 1, m.y - 1, 7, 7); R(on() ? "#ffd84a" : "#4a4030", x + k * 8, m.y, 5, 5) }) }
            }
            // Kisten und Stromkästen (liegen in den festen Blöcken)
            const acc = (th.accent || th.groundTopColor);
            for (const b of api.state().blocks) {
                const x = sx(b.x); if (x + b.w < -20 || x > 340 || b.broken) continue;
                if (b.look == "pswitch") {
                    const on = b.sw && b.sw.on;
                    R("#3a3f47", x - 2, b.y + 3, 20, 2); R(on ? "#3ddc84" : "#d52b2b", x, on ? b.y + 2 : b.y, 16, on ? 3 : 4); R("rgba(255,255,255,.35)", x + 2, on ? b.y + 2 : b.y, 12, 1);
                    if (b.sw && b.sw.hold && on) R("#3ddc84", x, b.y - 4, Math.round(16 * b.sw.t / b.sw.hold), 2)
                } else if (b.look == "sbox") {
                    const y = b.y - (b.anim > 4 ? 8 - b.anim : b.anim > 0 ? b.anim : 0);
                    if (b.anim > 0) b.anim--;
                    R(b.lit ? "#1fa86a" : "#3a4a66", x, y, 16, 14); R(b.lit ? "#3ddc84" : "#5a6a88", x + 1, y + 1, 14, 2); R("rgba(0,0,0,.3)", x, y + 12, 16, 2);
                    R(b.lit ? "#bfffd8" : "#00f0ff", x + 7, y + 4, 2, 6); R(b.lit ? "#bfffd8" : "#00f0ff", x + 5, y + 6, 6, 2);
                    if (b.label) { api.ctx.fillStyle = "#fff"; api.ctx.font = "6px monospace"; api.ctx.fillText(b.label, x + 1, y + 7) }
                    R("#1a2030", x, y, 1, 14); R("#1a2030", x + 15, y, 1, 14)
                } else if (b.look == "cracked") {
                    R(th.groundColor, x, b.y, b.w, b.h); R(th.groundTopColor, x, b.y, b.w, 2); R("rgba(0,0,0,.25)", x, b.y + b.h - 1, b.w, 1);
                    for (let k = 6; k < b.w - 4; k += 14) { R("#1a1410", x + k, b.y + 2, 1, 3); R("#1a1410", x + k + 1, b.y + 4, 2, 1); R("#1a1410", x + k + 3, b.y + 5, 1, b.h - 6) }
                    if (f >> 5 & 1) R("rgba(255,255,255,.35)", x + 2, b.y + 1, 3, 1)
                } else if (b.look == "duct") {
                    R("#4a525c", x, b.y, b.w, b.h); R("#6a7480", x, b.y + b.h - 4, b.w, 4); R("#2a3038", x, b.y + b.h, b.w, 1);
                    for (let k = 4; k < b.w - 2; k += 12) { R("#e8b020", x + k, b.y + b.h - 3, 6, 2); R("#333", x + k + 6, b.y + b.h - 3, 6, 2) }
                    for (let yy = b.y + 6; yy < b.y + b.h - 8; yy += 14) R("rgba(0,0,0,.2)", x, yy, b.w, 1);
                    R("#d52b2b", x + 3, b.y + b.h - 10, 2, 2)
                }
                if (b.look == "crate") {
                    R("#7a5a34", x, b.y, 16, 16); R("#a0784a", x + 1, b.y + 1, 14, 2); R("#5a3e22", x, b.y + 14, 16, 2);
                    for (let k = 0; k < 14; k++) R("#5a3e22", x + 1 + k, b.y + 1 + k, 1, 1);
                    R(acc, x + 5, b.y + 6, 6, 4); R("#2a1a0a", x, b.y, 1, 16); R("#2a1a0a", x + 15, b.y, 1, 16)
                } else if (b.look == "qbox") {
                    const y = b.y - (b.anim > 4 ? 8 - b.anim : b.anim > 0 ? b.anim : 0), used = b.hits <= 0;
                    R(used ? "#5a5f66" : "#e8b020", x, y, 16, 14); R(used ? "#6a7078" : "#ffd84a", x + 1, y + 1, 14, 2); R("rgba(0,0,0,.3)", x, y + 12, 16, 2);
                    if (!used) { R("#2a2a2a", x + 8, y + 3, 2, 4); R("#2a2a2a", x + 6, y + 6, 4, 2); R("#2a2a2a", x + 6, y + 8, 2, 4); if (f >> 4 & 1) R("#fff", x + 2, y + 3, 1, 1) }
                    R("#3a3020", x, y, 1, 14); R("#3a3020", x + 15, y, 1, 14)
                }
            }
        };

        const drawBack = cameraX => {
            const f = api.frame(), sx = x => Math.round(x - cameraX), S = api.state();
            drawPlay(cameraX, f, sx);
            for (const m of mechs) {
                if (m.kind == "decor") drawDecor(m, sx(m.x));
                if (m.kind == "rail") {
                    const a = sx(m.from), b = sx(m.to), pr = m.ride && m.ride.prof, yAt = wx => m.y + (pr ? Math.round(profAt(pr, wx - m.ride.min)) : 0);
                    if (b < -10 || a > 330) continue;
                    const fastA = pr && m.ride.fast ? m.ride.min + m.ride.fast[0] : 1e9, fastB = pr && m.ride.fast ? m.ride.min + m.ride.fast[1] : -1e9;
                    for (let k = Math.max(0, -a - 12) - (Math.max(0, -a - 12) % 4); k < b - a && a + k < 330; k += 4) {
                        const wx = m.from + k, yy = yAt(wx), px = a + k;
                        if (m.look == "lore") { R("#2a241f", px, yy, 4, 2); R("#8a8078", px, yy - 1, 4, 1); if (k % 12 == 0) R("#4a3626", px, yy + 2, 6, 2); if (k % 92 == 0) R("#3a2e26", px, yy + 2, 4, GY + 30 - yy) }
                        else if (m.look == "cable") { R("#3a2a1c", px, yy, 4, 1); R("rgba(255,255,255,.15)", px, yy - 1, 4, 1); if (k % 160 == 0) { R("#5a3a22", px, yy, 5, GY + 30 - yy); R("#2f6b3a", px - 4, yy - 3, 13, 3) } }
                        else if (m.look == "snow") { R("#f2f6fb", px, yy - 1, 4, 3); R("#c9d8e8", px, yy + 2, 4, 1); if (k % 72 == 0) { R("#7a5434", px, yy + 2, 3, GY + 30 - yy); C("#f2f6fb", px + 1, yy, 3) } }
                        else if ((k / 4 + (f >> 2)) % 4 < 2) R((k / 4 + (f >> 3)) % 4 ? "rgba(0,240,255,.35)" : "#00f0ff", px, yy, 3, 1);
                        if (wx > fastA && wx < fastB && k % 24 == 0) { const c = (k / 24 + (f >> 3)) % 2 ? "#ffd84a" : "#ff8a1f"; R(c, px, yy - 5, 2, 1); R(c, px + 2, yy - 4, 2, 1); R(c, px, yy - 3, 2, 1) } // Tempo-Pfeile
                    }
                }
                if (m.kind == "rotor" && m.look == "carousel") { const x = sx(m.x); if (x < -60 || x > 380) continue; for (let yy = m.y; yy < GY; yy += 6) R((yy / 6 | 0) & 1 ? "#d52b2b" : "#f4f2e8", x - 2, yy, 4, 6); api.ctx.fillStyle = "#d52b2b"; api.ctx.beginPath(); api.ctx.moveTo(x - 20, m.y - 40); api.ctx.lineTo(x, m.y - 54); api.ctx.lineTo(x + 20, m.y - 40); api.ctx.fill(); for (let k = -18; k < 18; k += 6) R(k / 6 & 1 ? "#ffd84a" : "#fff", x + k, m.y - 41, 4, 3); C("#ffd84a", x, m.y - 55, 2); C("#ffd84a", x, m.y, 4); continue }
                if (m.kind == "rotor") { const x = sx(m.x); if (x < -60 || x > 380) continue; R("#e9edf1", x - 2, m.y, 4, GY - m.y); R("#c9d0d8", x + 1, m.y, 1, GY - m.y); C("#f4f6f8", x, m.y, 5); C("#9aa4b0", x, m.y, 2) }
            }
            for (const cp of customPlatforms) {
                const p = cp.p, x = sx(p[0]);
                if (x > 330 || x + p[2] < -10) continue;
                const pal = lookPalette[cp.look];
                if (cp.look == "pipe") { R("rgba(0,0,0,.35)", x, p[1] + 2, p[2], 8); R(pal[0], x, p[1], p[2], 7); R(pal[1], x, p[1] + 1, p[2], 2); R(pal[2], x, p[1] + 5, p[2], 2); for (let k = 6; k < p[2]; k += 22) R("#d52b2b", x + k, p[1], 3, 7); R("#5a6676", x + 4, p[1] + 7, 3, GY - p[1] - 7); R("#5a6676", x + p[2] - 7, p[1] + 7, 3, GY - p[1] - 7) }
                else if (cp.look == "scaffold") { R(pal[0], x, p[1], p[2], 3); R(pal[1], x, p[1], p[2], 1); for (let k = 0; k < p[2]; k += 8) R("#3a3a3a", x + k, p[1] + 3, 4, 3); for (const px of [2, p[2] - 4]) R("#6a7683", x + px, p[1] + 6, 2, GY - p[1] - 6); for (let yy = p[1] + 20; yy < GY; yy += 20) R("#6a7683", x + 2, yy, p[2] - 4, 1) }
                else if (cp.look == "maglev") { R(pal[0], x, p[1], p[2], 6); R(pal[1], x, p[1], p[2], 1); for (let k = 0; k < p[2]; k += 10) R((k / 10 + (f >> 2)) % 3 ? pal[2] : "#00f0ff", x + k + 2, p[1] + 3, 5, 1); R("rgba(0,240,255,.15)", x, p[1] + 6, p[2], 3); for (const px of [6, p[2] - 9]) R("#16233c", x + px, p[1] + 6, 3, GY - p[1] - 6) }
            }
            for (const m of mechs) {
                const x = sx(m.x);
                if (m.kind == "pulse") { if (x > -80 && x < 400) drawPulse(m, x, pulseState(m), f) }
                else if (m.kind == "updraft") { if (x > -40 && x < 360) drawUpdraft(m, x, f) }
                else if (m.kind == "dropper") { if (x > -30 && x < 350) drawDropper(m, x) }
                else if (m.kind == "boost") { if (x > -30 && x < 350) drawBoost(m, x, pulseState(m), f) }
                else if (m.kind == "lever") { if (x > -20 && x < 340) drawLever(m, x) }
                else if (m.kind == "tele") { if (x > -20 && x < 340) { C(m.cd > 0 ? "rgba(255,42,133,.35)" : "rgba(0,240,255,.3)", x, m.y - 9, 9); R("#1b2a48", x - 8, m.y - 3, 16, 3); R("#00f0ff", x - 8, m.y - 3, 16, 1); for (let k = 0; k < 4; k++) R("#bff9ff", x - 6 + (k * 5 + (f >> 1)) % 13, m.y - 4 - (f + k * 7) % 16, 1, 2) } const tx = sx(m.tx); if (tx > -20 && tx < 340) { R("rgba(0,240,255,.4)", tx - 6, m.ty - 1, 12, 1); R("rgba(255,42,133,.5)", tx - 1, m.ty - 3 - (f >> 3) % 3, 2, 2) } }
                else if (m.kind == "flashlight" && !flashlight && x > -20 && x < 340) { R("#2a2f35", x - 4, 140, 9, 4); R("#e8b020", x + 5, 139, 3, 6); R("rgba(255,240,150,.4)", x + 8, 136, 8, 12) }
            }
        };

        const drawPulse = (m, x, s, f) => {
            const y = m.y, w = m.w, h = m.h;
            switch (m.look) {
                case "valve": case "steamjet":
                    if (m.look == "steamjet") { R("#444b53", x - 2, GY - 4, w + 4, 4) }
                    if (s == 1) for (let k = 0; k < 3; k++) R("rgba(255,255,255,.6)", x + 2 + k * 5, y + h / 2 - 2 - ((f >> 2) + k) % 4, 2, 2);
                    if (s == 2) for (let k = 0; k < 8; k++) { const a = (f * 2 + k * 9) % w; R("rgba(240,244,248," + (.75 - a / w * .5).toFixed(2) + ")", x + a, y + 2 + (k * 5) % (h - 6), 7, 5) }
                    break;
                case "coal":
                    R("#3a2e26", x - 5, 0, w + 10, 8); R("#5a4a3a", x - 3, 8, w + 6, 4); R("#1a1512", x + 2, 12, w - 4, 2);
                    if (s == 1) for (let k = 0; k < 3; k++) R("#1a1512", x + 3 + k * 4, 14 + (f * 1.5 + k * 17) % 40, 2, 2);
                    if (s == 2) { R("rgba(30,24,20,.35)", x, 12, w, y + h - 12); for (let k = 0; k < 14; k++) R(k % 3 ? "#1a1512" : "#3a3028", x + (k * 5) % (w - 2), 12 + (f * 3 + k * 23) % (y + h - 14), 3, 3) }
                    R("rgba(0,0,0,.35)", x - 1, y + h - 2, w + 2, 2);
                    break;
                case "flame":
                    R("#333", x - 1, GY - 3, w + 2, 3);
                    if (s == 1) for (let k = 0; k < 3; k++) R("#fa3", x + 2 + k * 4, GY - 6 - ((f >> 2) + k) % 4, 2, 2);
                    if (s == 2) { const fl = (f >> 2) & 1; R("#f60", x + 1, y + fl * 2, w - 2, h - fl * 2); R("#fd3", x + 4, y + 10, w - 8, h - 12); R("#fff", x + w / 2 - 1, y + 22, 2, h - 24) }
                    break;
                case "heat": {
                    const hot = s == 2, warn = s == 1;
                    R(hot ? "#ff5a1a" : warn ? (f >> 2 & 1 ? "#ff9a3a" : "#4a6a8a") : "#3a9ad9", x, y + h - 4, w, 4);
                    for (let k = 2; k < w; k += 5) R(hot ? "#ffd33d" : "rgba(180,230,255,.7)", x + k, y + h - 3, 2, 1);
                    if (hot) for (let k = 0; k < 5; k++) R("rgba(255,140,60,.45)", x + (k * 9) % w, y + h - 6 - (f + k * 5) % 14, 3, 2);
                    else if (!warn) for (let k = 0; k < 3; k++) R("rgba(200,240,255,.35)", x + 4 + k * 12, y + h - 8 - (f / 2 + k * 4) % 8, 4, 1);
                    break
                }
                case "plasmaV":
                    R("#1b2a48", x - 2, y, w + 4, 4); R("#1b2a48", x - 2, y + h - 4, w + 4, 4);
                    if (s == 1 && (f >> 2 & 1)) R("rgba(255,42,133,.6)", x + 1, y + 4, 2, h - 8);
                    if (s == 2) { R("rgba(255,42,133,.3)", x - 2, y + 4, w + 4, h - 8); R("#ff2a85", x, y + 4, w, h - 8); R("#fff", x + 1, y + 4, w - 2, h - 8) }
                    break;
                case "plasmaBar":
                    R("#1b2a48", x - 1, 0, 2, y); R("#00f0ff", x - 1, y - 2, w + 2, 2);
                    R("rgba(0,240,255,.25)", x - 2, y, w + 4, h); R(f >> 1 & 1 ? "#ff2a85" : "#00f0ff", x, y + 1, w, h - 2); R("#fff", x + 3, y + 2, 2, h - 4);
                    break;
                case "beam":
                    R("#3a2e22", x + 2, 0, 3, y); R("#5a4030", x - 2, y, w + 4, h); R("#7a5a40", x - 2, y, w + 4, 2); R("#2a2018", x - 2, y + h - 2, w + 4, 2);
                    R("#e8b020", x - 2, y + 5, w + 4, 2);
                    break;
                case "flamefloor": case "confettifloor": {
                    const conf = m.look == "confettifloor";
                    for (let k = 0; k < w; k += 10) R(conf ? "#2a4a9a" : "#3a3030", x + k, GY - 2, 6, 2);
                    if (s == 2) for (let k = 0; k < w; k += 4) { const hh = 6 + ((k * 7 + f * 3) % 9); R(conf ? ["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff"][(k / 4 + (f >> 1)) % 4] : (k / 4 & 1 ? "#ff6a1a" : "#ffd33d"), x + k, GY - hh, 3, hh) }
                    break
                }
                case "waterjet":
                    R("#5a4a3a", x - 2, GY - 4, w + 4, 4); R("#3f8a4a", x - 3, GY - 6, 5, 3);
                    if (s == 1) for (let k = 0; k < 3; k++) R("#bfe8ff", x + 2 + k * 4, GY - 6 - ((f >> 2) + k) % 5, 2, 2);
                    if (s == 2) { R("rgba(120,200,255,.55)", x, y, w, h); R("#e8f8ff", x + 3, y, 3, h); for (let k = 0; k < 6; k++) R("#ffffff", x + (k * 5) % w, y + (f * 3 + k * 11) % h, 2, 2); C("rgba(200,240,255,.7)", x + w / 2, y, 6) }
                    break;
                case "sound": {
                    R("#2a2a2e", x - 12, y + 4, 8, 10); R("#d52b2b", x - 8, y + 2, 8, 14); R("#f4f2e8", x - 4, y, 4, 18); // Megafon
                    if (s >= 1) for (let k = 0; k < (s == 2 ? 6 : 2); k++) { const ox = s == 2 ? ((f * 2 + k * 16) % w) : k * 4 + 2; api.ctx.strokeStyle = s == 2 ? "rgba(255,216,74,.85)" : "rgba(255,216,74,.4)"; api.ctx.lineWidth = 1.5; api.ctx.beginPath(); api.ctx.arc(x + ox - 6, y + h / 2, 7, -1, 1); api.ctx.stroke() }
                    break
                }
                case "confetti": case "confettiUp": {
                    const up = m.look == "confettiUp", cols = ["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a"];
                    if (up) { R("#2a4a9a", x + 1, GY - 10, w - 2, 10); R("#d52b2b", x + 1, GY - 10, w - 2, 2); R("#ffd84a", x + 4, GY - 14, w - 8, 4) }
                    else { R("#2a4a9a", x - 14, y + 6, 14, 12); R("#ffd84a", x - 4, y + 8, 6, 8); C("#d52b2b", x - 9, y + 18, 4) }
                    if (s == 1) for (let k = 0; k < 4; k++) R(cols[k], up ? x + 3 + k * 2 : x + 2, up ? GY - 16 - k * 2 : y + 9 + k * 2, 2, 2);
                    if (s == 2) for (let k = 0; k < 30; k++) { const t = (f * 3 + k * 13) % (up ? h : w); R(cols[k % 5], up ? x + (k * 7) % w : x + t, up ? GY - 10 - t : y + (k * 7) % h, 2, k % 3 ? 2 : 1) }
                    break
                }
                case "branch":
                    R("#3a2a1c", x + 4, 0, 2, y); R("#6a4a2a", x - 4, y, w + 8, h); R("#8a6a3a", x - 4, y, w + 8, 2); C("#2f7a42", x - 4, y + 2, 5); C("#3f8a4a", x + w + 4, y + 4, 5); C("#5fb060", x + w / 2, y - 2, 4); R("#4a3020", x - 4, y + h - 2, w + 8, 2);
                    break;
                case "garland":
                    R("#c9d0d8", x + 4, 0, 1, y); C("#1f5a2a", x + w / 2, y + h / 2, 8); C("#2f7a42", x + 2, y + 4, 5); C("#2f7a42", x + w - 2, y + 9, 5); C("#d52b2b", x + 1, y + 10, 2); C("#ffd84a", x + w, y + 3, 2); C(f >> 3 & 1 ? "#fff" : "#ffd84a", x + w / 2, y + h - 1, 2);
                    break;
                case "steamwall":
                    R("#5a6676", x - 3, 0, w + 6, 8); R("#5a6676", x - 3, GY - 8, w + 6, 8); R("#c33", x - 3, 3, w + 6, 2);
                    if (!m.off) { R("rgba(235,240,245,.45)", x, 8, w, GY - 16); for (let k = 0; k < 12; k++) { const a = (f * 2.4 + k * 13) % (GY - 16); R("rgba(255,255,255,.7)", x + (k * 3) % (w - 4), GY - 8 - a, 5, 5) } }
                    break;
                case "efence": case "spark":
                    if (m.look == "spark") { R("#333", x - 1, GY - 3, w + 2, 3); if (s == 2) for (let yy = 0; yy < h; yy += 4) R(yy % 8 ? "#ff6" : "#7df", x + (yy % 8 ? 9 : 2), GY - 4 - yy, 3, 4); else if (s == 1) R("#ff6", x + 6, GY - 6 - (f >> 2) % 4, 2, 2); break }
                    R("#6b727c", x - 1, y, 3, h); R("#6b727c", x + w - 2, y, 3, h); R("#ffd84a", x - 1, y - 4, w + 2, 4); R("#222", x + 2, y - 3, 2, 2);
                    if (!m.off) for (let yy = y + 4; yy < y + h; yy += 7) R((yy + f) % 3 ? "#7df" : "#fff", x + 2 + ((yy * 7 + f) % 4), yy, 2, 4);
                    break
            }
        };
        const BOOST_COLORS = { steam: ["#ffffff", "#d8e0e8"], flame: ["#ff8a1f", "#ffd33d"], cold: ["#9ec8e8", "#e8f6ff"], gust: ["#ffffff", "#cfe4ff"], air: ["#e8b020", "#ffffff"], spark: ["#ffe14a", "#7df"], plasma: ["#ff2a85", "#00f0ff"], water: ["#7ac8ff", "#ffffff"], sound: ["#ffd84a", "#ffffff"], confetti: ["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff"] };
        const drawBoost = (m, x, s, f) => {
            const cols = BOOST_COLORS[m.look] || ["#fff"], y = m.y;
            R("#2a3038", x - 2, y - 4, m.w + 4, 4); R("#56606b", x - 2, y - 4, m.w + 4, 1); for (let k = 2; k < m.w; k += 5) R("#12181f", x + k, y - 3, 2, 2);
            R(s == 2 ? cols[0] : s == 1 ? (f >> 2 & 1 ? cols[0] : "#444") : "#3a3f47", x + m.w / 2 - 3, y - 6, 6, 2); // Anzeige: aus / Warnung / bereit
            if (s == 1) for (let k = 0; k < 3; k++) R(cols[k % cols.length], x + 4 + k * 7, y - 8 - ((f >> 2) + k) % 5, 2, 2);
            if (s == 2) { R("rgba(255,255,255,.12)", x, y - 70, m.w, 66); for (let k = 0; k < 12; k++) R(cols[k % cols.length], x + (k * 7) % m.w, y - 6 - (f * 2.5 + k * 13) % 64, 2, 3); for (let k = 0; k < 3; k++) R("rgba(255,255,255,.5)", x + 3 + k * 9, y - 12 - (f + k * 6) % 12, 1, 6) }
        };
        const drawUpdraft = (m, x, f) => {
            if (m.look == "fan") { R("#2a3038", x - 2, GY - 5, m.w + 4, 5); const ph = f >> 2 & 1; R(ph ? "#8a96a3" : "#56616c", x + 2, GY - 4, m.w - 4, 1); R("#12181f", x + m.w / 2 - 1, GY - 5, 2, 5) }
            else { R("rgba(200,235,255,.08)", x, m.top, m.w, GY - m.top); R("rgba(255,255,255,.35)", x, m.top, 1, GY - m.top); R("rgba(255,255,255,.35)", x + m.w - 1, m.top, 1, GY - m.top); R("#9aa4b0", x - 2, GY - 4, m.w + 4, 4) }
            for (let k = 0; k < 7; k++) R("rgba(220,240,255,.55)", x + 3 + (k * 7) % (m.w - 6), GY - 6 - (f * 1.8 + k * 19) % (GY - m.top - 6), 1, 5)
        };
        const drawDropper = (m, x) => {
            const s = dropState(m);
            if (m.look == "icicle" || m.look == "kamelle") { // Eiszapfen an der Budendach-Kante bzw. Kamelle vom Motivwagen
                const ice = m.look == "icicle", obj = (yy, wob) => ice ? (api.ctx.fillStyle = "#e8f6ff", api.ctx.beginPath(), api.ctx.moveTo(x - 5 + wob, yy - 14), api.ctx.lineTo(x + 5 + wob, yy - 14), api.ctx.lineTo(x + wob, yy), api.ctx.fill(), R("#ffffff", x - 3 + wob, yy - 14, 2, 8)) : (C("#d52b2b", x + wob - 3, yy - 6, 4), C("#ffd84a", x + wob + 3, yy - 5, 4), C("#2a5fc0", x + wob, yy - 10, 4), R("#fff", x + wob - 4, yy - 8, 2, 1));
                if (ice) { R("#7a2a1a", x - 10, 0, 20, 4); R("#f2f6fb", x - 10, 4, 20, 3) } else { R("#2a4a9a", x - 10, 0, 20, 4); R("#ffd84a", x - 10, 4, 20, 2) }
                if (s[0] == 0) obj(20, 0);
                if (s[0] == 1) { const k = s[2]; api.ctx.fillStyle = "rgba(0,0,0," + (.15 + k * .35).toFixed(2) + ")"; api.ctx.beginPath(); api.ctx.ellipse(x, GY, 3 + k * 6, 1.6, 0, 0, 6.28); api.ctx.fill(); obj(20, Math.round(Math.sin(api.frame() / 2) * k * 2)) }
                if (s[0] == 2) { api.ctx.fillStyle = "rgba(0,0,0,.45)"; api.ctx.beginPath(); api.ctx.ellipse(x, GY, 9, 1.8, 0, 0, 6.28); api.ctx.fill(); obj(s[1], 0) }
                if (s[0] == 3) { if (ice) { R("#e8f6ff", x - 7, GY - 2, 5, 2); R("#ffffff", x + 1, GY - 3, 4, 3); R("#c9e4f4", x + 5, GY - 2, 3, 2) } else { C("#d52b2b", x - 4, GY - 2, 2); C("#ffd84a", x + 3, GY - 2, 2); C("#2a5fc0", x, GY - 3, 2) } }
                return
            }
            R("#444", x - 1, 0, 2, 6); R("#e8b020", x - 6, 4, 12, 3);
            if (s[0] == 1) { const k = s[2]; api.ctx.fillStyle = "rgba(0,0,0," + (.15 + k * .35).toFixed(2) + ")"; api.ctx.beginPath(); api.ctx.ellipse(x, GY, 3 + k * 6, 1.6, 0, 0, 6.28); api.ctx.fill(); if (api.frame() >> 3 & 1) R("rgba(255,70,70,.6)", x - 1, GY - 8, 2, 4); const sw = Math.round(Math.sin(api.frame() / 3) * k * 2); R("#8a9098", x - 7 + sw, 8, 14, 12); R("#b8bdc4", x - 7 + sw, 8, 14, 2) }
            if (s[0] == 2) { const y = s[1]; api.ctx.fillStyle = "rgba(0,0,0,.45)"; api.ctx.beginPath(); api.ctx.ellipse(x, GY, 9, 1.8, 0, 0, 6.28); api.ctx.fill(); R("#8a9098", x - 7, y - 12, 14, 12); R("#b8bdc4", x - 7, y - 12, 14, 2); R("#5a6068", x - 5, y - 2, 10, 2); R("#444", x - 6, y - 16, 12, 1) }
            if (s[0] == 3) { R("#8a9098", x - 8, GY - 3, 16, 3); R("#b8bdc4", x - 4, GY - 5, 6, 2) }
        };
        const drawLever = (m, x) => {
            if (m.look == "fuse") {
                R("#3a424a", x - 4, m.y - 18, 12, 18); R("#5a646e", x - 4, m.y - 18, 12, 2); R(m.on ? "#16301f" : "#ffe14a", x, m.y - 14, 4, 6); R("#222", x + 1, m.y - 12, 2, 2);
                if (!m.on && api.frame() >> 4 & 1) R("#ff4040", x + 5, m.y - 17, 2, 2)
            } else {
                R("#3a3f47", x - 4, m.y - 5, 12, 5); R("#5a646e", x - 4, m.y - 5, 12, 1);
                const tip = m.on ? x + 6 : x - 2; api.ctx.strokeStyle = "#c9d0d8"; api.ctx.lineWidth = 1.2; api.ctx.beginPath(); api.ctx.moveTo(x + 2, m.y - 4); api.ctx.lineTo(tip, m.y - 14); api.ctx.stroke();
                C(m.on ? "#3ddc84" : "#d52b2b", tip, m.y - 15, 2);
                if (m.cdMax) { R("#222", x - 4, m.y - 30, 12, 3); R(m.cd ? "#ff8a1f" : "#3ddc84", x - 3, m.y - 29, Math.round(10 * (1 - (m.cd || 0) / m.cdMax)), 1) }
                if (!m.on && api.frame() >> 4 & 1) { R("#fff", x - 1, m.y - 26, 7, 7); R("#d52b2b", x + 1, m.y - 25, 2, 3); R("#d52b2b", x + 1, m.y - 21, 2, 1) }
            }
            if (m.sw) { // Stromleitungen zu den geschalteten Plattformen
                for (const mp of api.state().movingPlatforms) if (mp.sw === m.sw) { const a = Math.round(mp.x + mp.w / 2 - (m.x - x)); R(mp.off ? "rgba(80,90,100,.6)" : "#3ddc84", Math.min(a, x + 2), m.y + 8, Math.abs(a - x - 2), 1) }
            }
        };

        /* ----- Pausenraum: je Level eigene Kulisse (Hintergrund, Kai läuft davor) ----- */
        const shadeCache = {};
        const sh = (hex, k) => { // Farbe aufhellen (k > 1) oder abdunkeln (k < 1)
            const key = hex + k;
            if (shadeCache[key]) return shadeCache[key];
            const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(v * k)));
            return shadeCache[key] = "rgb(" + c(n >> 16) + "," + c(n >> 8 & 255) + "," + c(n & 255) + ")"
        };
        // Quader mit Lichtkante oben/links und Schattenkante rechts/unten
        const box = (x, y, w, h, c) => { R(c, x, y, w, h); R(sh(c, 1.25), x, y, w, 1); R(sh(c, 1.1), x, y + 1, 1, h - 1); R(sh(c, .72), x + w - 1, y + 1, 1, h - 1); R(sh(c, .6), x, y + h - 1, w, 1) };
        // Wand mit weichem Verlauf (Bänder), Sockel und Fußleiste
        const room = (x, wall, low, roof, top) => {
            top = top || 66;
            for (let k = 0; k < 6; k++) R(sh(wall, 1.12 - k * .05), x, top + k * (120 - top) / 6, 230, (120 - top) / 6 + 1);
            R(low, x, 120, 230, 30); R(sh(low, 1.2), x, 120, 230, 1); for (let k = 0; k < 230; k += 23) R(sh(low, .82), x + k, 121, 1, 27);
            R(sh(low, .55), x, 147, 230, 3);
            box(x - 4, top - 6, 238, 7, roof); R("rgba(0,0,0,.25)", x, top + 1, 230, 2);
            box(x + 80, top - 13, 70, 9, "#1c2026"); R("#d52b2b", x + 80, top - 5, 70, 1); api.ctx.fillStyle = "#f4f2e8"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText("PAUSENRAUM", x + 96, top - 6.5); // Schild auf dem Dach
            box(x - 4, top + 1, 5, 149 - top, sh(roof, .9)); box(x + 229, top + 1, 5, 149 - top, sh(roof, .9))
        };
        const mug = (x, y, c) => { R(c, x, y, 4, 5); R(sh(c, 1.3), x, y, 4, 1); R(sh(c, .7), x + 4, y + 1, 1, 3) };
        const steam = (x, y, f) => { for (let k = 0; k < 3; k++) { const t = (f / 2 + k * 9) % 26; R("rgba(255,255,255," + (.5 - t / 60).toFixed(2) + ")", x + Math.round(Math.sin((f + k * 20) / 9) * 2), y - t / 2, 1, 2) } };
        const plant = (x, y, pot) => { box(x, y, 9, 9, pot); C("#2f6b3a", x + 4, y - 4, 6); C("#3f8a4a", x + 2, y - 6, 4); C("#5fb060", x + 6, y - 7, 3); R("#2a5a30", x + 4, y - 2, 1, 2) };

        const drawRest = x => {
            const f = api.frame();
            switch (levelIndex) {
                case 0: { // Anno 1899: Kantine im Kesselhaus – Ziegel, Kanonenofen, Stechuhr, Gaslicht
                    room(x, "#8a4a32", "#5a3a26", "#3a2a20");
                    for (let yy = 68; yy < 120; yy += 5) for (let xx = (yy / 5 & 1) * 6; xx < 228; xx += 12) R("rgba(40,16,8,.35)", x + xx, yy, 11, 1), R("rgba(40,16,8,.25)", x + xx + 11, yy - 4, 1, 4);
                    box(x + 20, 76, 46, 30, "#2a2420"); R("#c9a06a", x + 22, 78, 42, 26); for (let k = 0; k < 3; k++) R("#2a2420", x + 22 + k * 14, 78, 1, 26); R("#2a2420", x + 22, 90, 42, 1); R("rgba(255,220,160,.35)", x + 23, 79, 10, 4);
                    box(x + 18, 105, 50, 3, "#4a3426");
                    box(x + 90, 74, 40, 12, "#2a2018"); context2().font = "bold 7px serif"; context2().fillStyle = "#d9c9a0"; context2().fillText("KANTINE", x + 94, 83);
                    const glow = .5 + .3 * Math.sin(f / 7); // Kanonenofen mit Glut und Rohr
                    box(x + 150, 112, 22, 36, "#2a2a2e"); box(x + 147, 108, 28, 5, "#3a3a40"); R("#1a1a1c", x + 158, 70, 6, 38); R("#4a4a50", x + 158, 70, 1, 38);
                    R("rgb(" + (200 + 55 * glow | 0) + "," + (70 + 60 * glow | 0) + ",20)", x + 154, 128, 14, 8); R("#ffe08a", x + 157, 131, 8, 2); R("rgba(255,140,40," + (.12 + .1 * glow).toFixed(2) + ")", x + 140, 110, 44, 40);
                    box(x + 152, 101, 12, 7, "#8a8a90"); R("#5a5a60", x + 164, 103, 3, 2); steam(x + 156, 99, f);
                    box(x + 196, 84, 14, 26, "#6a4a2a"); C("#e8dcc0", x + 203, 92, 5); R("#2a1a10", x + 203, 88, 1, 4); R("#2a1a10", x + 203, 92, 3, 1); R("#2a1a10", x + 199, 104, 8, 2); // Stechuhr
                    R("#c9a040", x + 118, 70, 2, 10); C("rgba(255,210,120,.35)", x + 119, 82, 8); C("#ffe7a0", x + 119, 82, 2); // Gaslampe
                    box(x + 76, 128, 60, 4, "#7a5434"); R("#4a3020", x + 80, 132, 3, 18); R("#4a3020", x + 129, 132, 3, 18); mug(x + 92, 123, "#e8e4dc"); mug(x + 112, 123, "#6a8aa0");
                    box(x + 214, 120, 12, 30, "#3a2a1c"); for (let k = 0; k < 4; k++) C(k & 1 ? "#1a1612" : "#2a2420", x + 217 + k * 2, 119 - k, 3); // Kohlenkiste
                    break
                }
                case 1: { // Konventionelle Kraftwerke: Leitwarte – Kacheln, Messinstrumente, Kaffeebecher-Berg, Blick auf die Turbine
                    room(x, "#d8dcd6", "#5d7a8a", "#4a5560");
                    for (let yy = 68; yy < 120; yy += 8) R("rgba(0,0,0,.06)", x, yy, 230, 1); for (let xx = 0; xx < 230; xx += 8) R("rgba(0,0,0,.05)", x + xx, 66, 1, 54);
                    box(x + 10, 72, 70, 38, "#3a4550"); R("#9ec8e8", x + 12, 74, 66, 34); R("#7aa8cc", x + 12, 92, 66, 16); // Fenster zur Maschinenhalle
                    box(x + 22, 92, 40, 14, "#c9d2dc"); C("#a8b4c0", x + 30, 92, 8); R("#e8b020", x + 22, 100, 40, 2); R("#ffffff", x + 13, 75, 2, 32); R("rgba(255,255,255,.35)", x + 18, 75, 8, 4);
                    box(x + 90, 76, 70, 34, "#6a7480"); for (let k = 0; k < 3; k++) { const cx = x + 102 + k * 22; C("#2a3038", cx, 88, 7); C("#f4f2e8", cx, 88, 6); const a = Math.sin(f / 30 + k) * .9 - .5; api.ctx.strokeStyle = "#d52b2b"; api.ctx.lineWidth = 1; api.ctx.beginPath(); api.ctx.moveTo(cx, 88); api.ctx.lineTo(cx + Math.cos(a) * 5, 88 + Math.sin(a) * 5); api.ctx.stroke() }
                    for (let k = 0; k < 8; k++) R((f >> 4) + k & 3 ? "#3ddc84" : "#ffb020", x + 96 + k * 8, 102, 3, 2);
                    box(x + 100, 124, 52, 4, "#8a96a4"); R("#56606b", x + 104, 128, 3, 22); R("#56606b", x + 145, 128, 3, 22);
                    for (let k = 0; k < 6; k++) mug(x + 104 + (k % 4) * 9 + (k > 3) * 4, 119 - (k > 3) * 5, ["#ffffff", "#d52b2b", "#2a6aa8", "#e8b020"][k % 4]); mug(x + 117, 109, "#ffffff"); // Kaffeebecher-Berg
                    box(x + 170, 98, 22, 50, "#2a3038"); R("#d52b2b", x + 172, 100, 18, 4); R("#111", x + 176, 110, 10, 8); R("#ffb44a", x + 177, 112, 8, 4); R("#3ddc84", x + 173, 120, 2, 2); R("#444", x + 177, 130, 8, 2); mug(x + 179, 125, "#fff"); steam(x + 180, 123, f);
                    box(x + 200, 76, 24, 72, "#8a96a4"); R(sh("#8a96a4", .7), x + 211, 78, 1, 68); R("#333", x + 206, 104, 2, 6); R("#333", x + 215, 104, 2, 6); C("#ffd84a", x + 212, 82, 5); R("#e8b020", x + 207, 84, 10, 2); // Spind mit Helm
                    break
                }
                case 2: { // Müllheizkraftwerk: Pausencontainer – Trapezblech, Wertstofftonnen, Warnschild, Heizkörper
                    room(x, "#c87a32", "#5a4a40", "#3a3430");
                    for (let xx = 0; xx < 230; xx += 6) R("rgba(0,0,0,.12)", x + xx, 66, 2, 54), R("rgba(255,255,255,.08)", x + xx + 2, 66, 1, 54);
                    box(x + 14, 76, 46, 26, "#2a2420"); R("#3a5a7a", x + 16, 78, 42, 22); R("#e07a2a", x + 16, 94, 42, 6); for (let k = 0; k < 3; k++) R("#5a4a40", x + 22 + k * 13, 84 - k * 3, 4, 16 + k * 3); R("rgba(255,255,255,.3)", x + 17, 79, 8, 3); // Blick auf Schornsteine
                    box(x + 72, 78, 30, 26, "#f4f2e8"); R("#d52b2b", x + 72, 78, 30, 5); api.ctx.fillStyle = "#222"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText("HEISS!", x + 76, 93); R("#222", x + 80, 97, 14, 2);
                    box(x + 112, 112, 40, 36, "#9aa4ae"); for (let k = 0; k < 8; k++) R(sh("#9aa4ae", .75), x + 115 + k * 5, 114, 2, 32); R("rgba(255,120,40,.15)", x + 110, 100, 44, 14); // Heizkörper (Fernwärme!)
                    box(x + 108, 104, 48, 4, "#6a5a4a"); box(x + 120, 96, 10, 8, "#d8d8d8"); steam(x + 124, 94, f); mug(x + 136, 99, "#e07a2a");
                    [["#2a6aa8", 164], ["#e8b020", 182], ["#2f9a4a", 200], ["#555", 218]].forEach(([c, dx], k) => { box(x + dx, 126, 14, 22, c); box(x + dx - 1, 122, 16, 5, sh(c, .8)); R("#fff", x + dx + 5, 134, 4, 4) }); // Wertstofftonnen
                    R(f >> 4 & 1 ? "#ff8a1f" : "#a0501a", x + 112, 68, 6, 4); C("rgba(255,138,31,.18)", x + 115, 72, 10);
                    break
                }
                case 3: { // Rechenzentrum: Lounge mit Glaswand zum Serverraum, Monitoring, Sitzsack, Siebträger
                    room(x, "#2a3240", "#1c222c", "#12161c");
                    box(x + 8, 72, 96, 48, "#3a4656"); R("#0b1520", x + 10, 74, 92, 44);
                    for (let k = 0; k < 4; k++) { box(x + 14 + k * 22, 78, 18, 40, "#1c2430"); for (let r = 0; r < 7; r++) R((f >> 3) + r * 3 + k & 7 ? "#3ddc84" : "#3a9ad9", x + 17 + k * 22 + (r & 1) * 6, 82 + r * 5, 3, 1) }
                    R("rgba(150,210,255,.12)", x + 10, 74, 92, 44); R("rgba(255,255,255,.2)", x + 14, 75, 20, 1); R("rgba(255,255,255,.1)", x + 60, 75, 30, 1);
                    box(x + 112, 78, 50, 30, "#0e131a"); R("#0b2030", x + 114, 80, 46, 26); for (let k = 0; k < 7; k++) { const h = 4 + ((k * 7 + (f >> 4)) % 9) * 2; R(k % 3 ? "#00f0ff" : "#3ddc84", x + 117 + k * 6, 104 - h, 4, h) } R("#e8b020", x + 116, 82, 20, 2); // PUE-Dashboard
                    api.ctx.fillStyle = "#9ec8e8"; api.ctx.font = "bold 5px Arial"; api.ctx.fillText("PUE 1,2", x + 138, 87);
                    box(x + 172, 104, 32, 5, "#c9d2dc"); box(x + 176, 109, 3, 39, "#8a96a4"); box(x + 197, 109, 3, 39, "#8a96a4"); box(x + 180, 92, 12, 12, "#c0c8d0"); R("#111", x + 183, 96, 6, 3); mug(x + 194, 99, "#fff"); steam(x + 196, 97, f); // Espresso
                    C("#d52b2b", x + 130, 140, 11); C("#ff4d4d", x + 127, 137, 6); R("#d52b2b", x + 119, 140, 22, 10); // Sitzsack
                    plant(x + 210, 139, "#e9edf1");
                    R("#3a4656", x, 66, 230, 2); for (let k = 0; k < 230; k += 18) R("rgba(160,220,255,.5)", x + k + 4, 69, 10, 1); // Lichtleiste
                    break
                }
                case 4: { // Windpark: Servicehütte aus Holz – Fenster aufs Feld, Windsack, Thermoskanne, Rotorblatt-Modell
                    room(x, "#b08050", "#7a5434", "#4a3020", 70);
                    for (let yy = 72; yy < 120; yy += 6) R("rgba(60,30,10,.22)", x, yy, 230, 1); for (let k = 0; k < 8; k++) C("rgba(70,40,20,.35)", x + 17 + k * 29, 78 + (k * 13) % 36, 1);
                    box(x + 16, 78, 64, 34, "#5a3a22"); R("#9fd4f4", x + 18, 80, 60, 20); R("#7ac06a", x + 18, 100, 60, 10); R("#5a3a22", x + 47, 80, 2, 30); R("#5a3a22", x + 18, 94, 60, 2);
                    R("#f4f6f8", x + 30, 88, 1, 12); const a = f / 20; for (let k = 0; k < 3; k++) { api.ctx.strokeStyle = "#ffffff"; api.ctx.lineWidth = 1; api.ctx.beginPath(); api.ctx.moveTo(x + 30, 88); api.ctx.lineTo(x + 30 + Math.cos(a + k * 2.09) * 6, 88 + Math.sin(a + k * 2.09) * 6); api.ctx.stroke() } // Windrad im Fenster
                    R("#f4f6f8", x + 62, 92, 1, 8); C("#ffd84a", x + 66, 85, 4);
                    box(x + 92, 80, 44, 28, "#e8e2d0"); R("#7ac06a", x + 95, 83, 38, 22); for (let k = 0; k < 6; k++) R("#d52b2b", x + 98 + (k * 11) % 32, 86 + (k * 7) % 16, 2, 2); R("#2a6aa8", x + 95, 98, 38, 2); // Lageplan Windpark
                    box(x + 148, 126, 56, 4, "#8a5a32"); R("#5a3a22", x + 152, 130, 4, 20); R("#5a3a22", x + 196, 130, 4, 20); box(x + 160, 112, 6, 14, "#2f7a42"); R("#c9d0d8", x + 160, 110, 6, 2); mug(x + 172, 121, "#2f7a42"); steam(x + 174, 119, f); // Thermoskanne
                    R("#c9d0d8", x + 214, 72, 1, 76); const sw = Math.sin(f / 15) * 2; for (let k = 0; k < 4; k++) R(k & 1 ? "#ffffff" : "#ff5500", x + 215 + k * 3, 74 + sw * k / 3, 3, 5 - k); // Windsack
                    box(x + 140, 78, 4, 30, "#4a3020"); api.ctx.fillStyle = "#f4f6f8"; api.ctx.beginPath(); api.ctx.moveTo(x + 144, 80); api.ctx.lineTo(x + 196, 86); api.ctx.lineTo(x + 144, 90); api.ctx.fill(); R("#d52b2b", x + 188, 85, 6, 2); // Rotorblatt an der Wand
                    break
                }
                case 5: { // Baustelle Campus: Bauwagen – Bauplan an der Pinnwand, Helmregal, Kühlbox, Paletten-Bank
                    room(x, "#e0d8c0", "#6a7683", "#2a2e34", 72);
                    for (let xx = 0; xx < 230; xx += 4) R(xx % 8 ? "rgba(0,0,0,.04)" : "rgba(0,0,0,.08)", x + xx, 72, 1, 48);
                    box(x - 4, 66, 238, 6, "#e8b020"); for (let k = 0; k < 238; k += 12) R("#222", x - 4 + k, 66, 6, 6); // Warnstreifen
                    box(x + 12, 80, 60, 34, "#a8784a"); R("#e9edf1", x + 15, 82, 54, 30); R("#2a6aa8", x + 15, 82, 54, 30); for (let k = 0; k < 6; k++) R("#cfe4ff", x + 18 + k * 8, 86, 1, 22); R("#cfe4ff", x + 18, 86, 40, 1); R("#cfe4ff", x + 18, 98, 40, 1); R("#cfe4ff", x + 18, 107, 40, 1); C("#d52b2b", x + 16, 83, 1.5); C("#d52b2b", x + 67, 83, 1.5); // Bauplan
                    box(x + 82, 78, 28, 14, "#8a96a4"); [["#ffd84a", 87], ["#ffffff", 96], ["#ff8a1f", 105]].forEach(([c, dx]) => { C(c, x + dx, 84, 4); R(sh(c, .7), x + dx - 4, 85, 9, 2) }); // Helmregal
                    box(x + 120, 80, 34, 24, "#2a3038"); R("#9ec8e8", x + 122, 82, 30, 20); R("#e8b020", x + 134, 84, 2, 18); R("#e8b020", x + 126, 84, 18, 2); R("rgba(255,255,255,.3)", x + 123, 83, 6, 3); // Fenster mit Kran
                    for (let k = 0; k < 3; k++) box(x + 84, 134 - k * 4, 48, 4, k == 2 ? "#c99a5a" : "#a8784a"); R("#7a5434", x + 88, 138, 3, 12); R("#7a5434", x + 124, 138, 3, 12); mug(x + 112, 121, "#ff8a1f"); // Paletten-Bank
                    box(x + 164, 128, 26, 20, "#2a6aa8"); box(x + 162, 124, 30, 5, "#e9edf1"); R("#d52b2b", x + 172, 136, 10, 2); // Kühlbox
                    box(x + 172, 112, 8, 12, "#e8e2d0"); R("#6b4a2a", x + 173, 110, 6, 3); steam(x + 175, 108, f);
                    for (const dx of [204, 218]) { api.ctx.fillStyle = "#ff5500"; api.ctx.beginPath(); api.ctx.moveTo(x + dx, 148); api.ctx.lineTo(x + dx + 4, 130); api.ctx.lineTo(x + dx + 8, 148); api.ctx.fill(); R("#ffffff", x + dx + 2, 138, 4, 2); R("#3a3a3a", x + dx - 1, 147, 10, 2) } // Pylonen
                    break
                }
                case 6: { // Batteriespeicher: Leitstand-Container – Ladezustandsanzeige, Ladesäule, Snackautomat, Warnschilder
                    room(x, "#5a6470", "#3a4048", "#2a3038");
                    for (let xx = 0; xx < 230; xx += 10) R("rgba(0,0,0,.14)", x + xx, 66, 2, 54);
                    box(x + 12, 76, 70, 32, "#1d2a22"); R("#0c1410", x + 14, 78, 66, 28); const soc = .5 + .45 * Math.sin(f / 120);
                    box(x + 18, 84, 44, 14, "#3a4048"); R(soc < .3 ? "#ff4040" : "#3ddc84", x + 20, 86, Math.round(40 * soc), 10); R("#c0c8d0", x + 62, 88, 3, 6);
                    api.ctx.fillStyle = "#3ddc84"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText(Math.round(soc * 100) + "%", x + 66, 102); api.ctx.fillText("22 MW", x + 18, 104);
                    for (let k = 0; k < 3; k++) { box(x + 94 + k * 18, 80, 14, 12, "#ffd84a"); api.ctx.fillStyle = "#222"; api.ctx.beginPath(); api.ctx.moveTo(x + 101 + k * 18, 82); api.ctx.lineTo(x + 97 + k * 18, 90); api.ctx.lineTo(x + 105 + k * 18, 90); api.ctx.fill(); R("#ffd84a", x + 100 + k * 18, 85, 2, 3) } // Warnschilder
                    box(x + 150, 92, 28, 56, "#2a6aa8"); R("#0b1520", x + 153, 96, 22, 32); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) R(["#d52b2b", "#ffd84a", "#3ddc84", "#ff8a1f"][(r + c) % 4], x + 155 + c * 7, 99 + r * 7, 5, 4); R("#111", x + 156, 134, 16, 6); R("#9ec8e8", x + 172, 100, 2, 8); // Snackautomat
                    box(x + 190, 100, 16, 48, "#e9edf1"); R("#3ddc84", x + 193, 104, 10, 6); R(f >> 3 & 1 ? "#3ddc84" : "#16301f", x + 196, 113, 4, 2); R("#2a3038", x + 205, 116, 6, 3); R("#2a3038", x + 210, 116, 2, 30); // Ladesäule
                    box(x + 96, 128, 44, 4, "#8a96a4"); R("#56606b", x + 100, 132, 3, 18); R("#56606b", x + 133, 132, 3, 18); mug(x + 110, 123, "#3ddc84"); steam(x + 112, 121, f);
                    for (let k = 0; k < 230; k += 14) R((k / 14 + (f >> 3)) % 5 ? "rgba(255,225,74,.25)" : "#ffe14a", x + k, 118, 8, 1); // Stromschiene
                    break
                }
                case 7: { // Fusionskraftwerk: Lounge 2050 – Rundfenster mit Plasma, Barista-Roboter, schwebende Pflanze, Hologramm
                    room(x, "#1b2a48", "#141c3a", "#0b1326");
                    for (let k = 0; k < 230; k += 16) R("rgba(0,240,255,.08)", x + k, 66, 1, 54);
                    const cx = x + 44, cy = 92; C("#27346a", cx, cy, 22); C("#0b0e1a", cx, cy, 19);
                    for (let k = 0; k < 3; k++) { api.ctx.strokeStyle = ["#ff2a85", "#00f0ff", "#b07aff"][k]; api.ctx.lineWidth = 1.5; api.ctx.beginPath(); api.ctx.ellipse(cx, cy, 13 - k * 3, 5 + k, f / 25 + k, 0, 6.28); api.ctx.stroke() }
                    C("rgba(255,255,255,.9)", cx, cy, 2); C("rgba(0,240,255,.15)", cx, cy, 24);
                    box(x + 80, 78, 54, 28, "#27346a"); R("#0b1326", x + 82, 80, 50, 24); api.ctx.fillStyle = "#00f0ff"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText("Q-KAFFEE", x + 86, 89); api.ctx.fillStyle = "#ff2a85"; api.ctx.fillText("∞ kWh", x + 86, 99); // Menütafel
                    const by = 118 + Math.round(Math.sin(f / 20) * 2); // Barista-Roboter
                    R("#3a4656", x + 152, 146, 18, 2); C("rgba(0,240,255,.3)", x + 161, 146, 6); box(x + 153, by, 16, 20, "#c0c8d0"); box(x + 155, by - 10, 12, 10, "#e9edf1"); R("#0b1326", x + 157, by - 7, 8, 4); R("#00f0ff", x + 158 + (f >> 4 & 1) * 4, by - 6, 2, 2); R("#ff2a85", x + 160, by - 13, 2, 3);
                    R("#c0c8d0", x + 169, by + 4, 8, 2); mug(x + 176, by, "#00f0ff"); steam(x + 178, by - 2, f);
                    box(x + 96, 126, 40, 4, "#27346a"); R("#00f0ff", x + 96, 126, 40, 1); R("rgba(0,240,255,.25)", x + 112, 130, 8, 20); // Neon-Tisch
                    const py = 100 + Math.round(Math.sin(f / 25) * 3); plant(x + 200, py, "#e9edf1"); C("rgba(0,240,255,.25)", x + 204, 146, 5); for (let k = 0; k < 3; k++) R("rgba(0,240,255,.4)", x + 203, py + 12 + k * 10, 2, 4); // schwebende Pflanze
                    R("rgba(255,42,133,.6)", x, 66, 230, 1); R("rgba(0,240,255,.6)", x, 119, 230, 1);
                    break
                }
                case 8: { // Faultierhaus: Tierpflegerhütte aus Bambus – Futterplan, Faultier-Poster, Blattwerk, Bananen
                    room(x, "#a8844a", "#5a6a2a", "#3a4a1a", 70);
                    for (let xx = 0; xx < 230; xx += 7) { R(sh("#a8844a", xx / 7 & 1 ? .9 : 1.05), x + xx, 70, 6, 50); for (let yy = 78; yy < 120; yy += 14) R("rgba(60,40,10,.4)", x + xx, yy, 6, 1) }
                    for (let k = 0; k < 230; k += 9) C(k / 9 & 1 ? "#2f7a42" : "#3f8a4a", x + k, 64, 5); for (let k = 0; k < 6; k++) R("#3f6a2a", x + 12 + k * 40, 66, 2, 10 + (k * 7) % 14); // Blätterdach mit Lianen
                    box(x + 14, 80, 42, 32, "#e8e2d0"); R("#7ac06a", x + 16, 82, 38, 28); C("#8a6a4a", x + 35, 96, 9); C("#c8a882", x + 35, 97, 6); R("#2a1a10", x + 31, 95, 2, 2); R("#2a1a10", x + 37, 95, 2, 2); R("#5a3a22", x + 33, 99, 4, 1); R("#5a3a22", x + 16, 86, 38, 2); // Faultier-Poster
                    api.ctx.fillStyle = "#2a1a10"; api.ctx.font = "bold 5px Arial"; api.ctx.fillText("LANGSAM IST", x + 18, 109); 
                    box(x + 66, 80, 40, 30, "#f4f2e8"); api.ctx.fillStyle = "#2f6b3a"; api.ctx.font = "bold 5px Arial"; api.ctx.fillText("FUTTERPLAN", x + 69, 88); for (let k = 0; k < 4; k++) { R("#c9c2b0", x + 69, 92 + k * 4, 34, 1); R(["#ffd84a", "#7ac06a", "#ff8a1f", "#7ac06a"][k], x + 70 + (k * 9) % 26, 90 + k * 4, 5, 2) }
                    box(x + 118, 126, 60, 4, "#8a6a3a"); R("#5a4020", x + 122, 130, 3, 20); R("#5a4020", x + 171, 130, 3, 20);
                    for (let k = 0; k < 4; k++) { api.ctx.fillStyle = "#ffd84a"; api.ctx.beginPath(); api.ctx.ellipse(x + 128 + k * 3, 122, 5, 2, -.6 + k * .3, 0, 6.28); api.ctx.fill() } R("#5a4020", x + 131, 118, 2, 2); // Bananenbund
                    mug(x + 150, 121, "#7ac06a"); steam(x + 152, 119, f); box(x + 160, 116, 10, 10, "#6a8aa0"); R("#2f6b3a", x + 162, 114, 6, 2); // Tee & Gießkanne
                    box(x + 186, 76, 4, 72, "#7a5a2a"); box(x + 214, 76, 4, 72, "#7a5a2a"); for (let yy = 84; yy < 148; yy += 12) box(x + 186, yy, 32, 3, "#9a7a3a"); C("#8a6a4a", x + 202 + Math.round(Math.sin(f / 60) * 2), 93, 5); C("#c8a882", x + 202 + Math.round(Math.sin(f / 60) * 2), 94, 3); // Kletterleiter mit dösendem Faultier
                    plant(x + 96, 139, "#a8583a"); for (let k = 0; k < 4; k++) R("rgba(255,255,220,.25)", x + 30 + k * 50, 70, 2, 50); // Lichtstrahlen
                    break
                }
                case 9: { // Demo: Zelt der Bürgerinitiative – Plakate, Thermoskanne, Flugblätter, Lautsprecher
                    room(x, "#e8e2d0", "#6a5a3a", "#d52b2b", 72);
                    for (let xx = 0; xx < 230; xx += 20) R("rgba(213,43,43,.18)", x + xx, 72, 10, 48); // Zeltbahn rot-weiß
                    for (let k = 0; k < 238; k += 10) { api.ctx.fillStyle = k / 10 & 1 ? "#ffffff" : "#d52b2b"; api.ctx.beginPath(); api.ctx.moveTo(x - 4 + k, 72); api.ctx.lineTo(x + 6 + k, 72); api.ctx.lineTo(x + 1 + k, 78); api.ctx.fill() } // Volant
                    [["#ffd84a", "KEIN BAU", 14], ["#7ac06a", "AUE BLEIBT", 70], ["#9ec8e8", "FRAGEN?", 126]].forEach(([c, t, dx], k) => { box(x + dx, 84 + (k & 1) * 4, 46, 22, c); R("#7a5a3a", x + dx + 22, 106 + (k & 1) * 4, 2, 14); api.ctx.fillStyle = "#2a1a10"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText(t, x + dx + 4, 97 + (k & 1) * 4) });
                    box(x + 20, 126, 80, 4, "#e9edf1"); R("#9aa4b0", x + 24, 130, 2, 20); R("#9aa4b0", x + 94, 130, 2, 20); for (let k = 0; k < 5; k++) box(x + 26 + k * 7, 121 - k, 8, 5, k & 1 ? "#ffffff" : "#efe3bc"); // Flugblatt-Stapel
                    box(x + 70, 112, 7, 14, "#d52b2b"); R("#c9d0d8", x + 70, 110, 7, 2); mug(x + 82, 121, "#ffffff"); steam(x + 84, 119, f);
                    box(x + 186, 82, 22, 30, "#2a2a2e"); C("#56606b", x + 197, 92, 6); C("#1a1a1c", x + 197, 92, 3); C("#56606b", x + 197, 105, 4); R("#2a2a2e", x + 196, 112, 2, 36); // Lautsprecher
                    if (f >> 3 & 1) for (let k = 0; k < 3; k++) { api.ctx.strokeStyle = "rgba(255,216,74,.5)"; api.ctx.lineWidth = 1; api.ctx.beginPath(); api.ctx.arc(x + 197, 92, 9 + k * 4, -.8, .8); api.ctx.stroke() }
                    for (let k = 0; k < 4; k++) { const by = 70 + Math.round(Math.sin(f / 25 + k) * 2); R("rgba(60,60,60,.6)", x + 220 + (k % 2) * 5, by + 4, 1, 26); C(["#d52b2b", "#ffd84a", "#2a5fc0", "#2f9a4a"][k], x + 220 + (k % 2) * 5, by - k * 3, 4) } // Ballons
                    break
                }
                case 10: { // Weihnachtsmarkt: Glühweinbude – Budendach mit Schnee, Lichterkette, Lebkuchenherzen, Tannengrün
                    room(x, "#7a4a2a", "#5a3420", "#b02a2a", 72);
                    for (let xx = 0; xx < 230; xx += 10) R(sh("#7a4a2a", xx / 10 & 1 ? .88 : 1.05), x + xx, 72, 10, 48);
                    R("#f2f6fb", x - 4, 63, 238, 4); for (let k = 0; k < 238; k += 7) C("#f2f6fb", x - 2 + k, 63, 3 + (k % 3)); // Schneehaube
                    for (let k = 0; k < 238; k += 6) R("#2f7a42", x - 4 + k, 72, 6, 3 + (k / 6 & 1)); for (let k = 0; k < 22; k++) { const c = ["#ffd84a", "#d52b2b", "#9ec8e8", "#2f9a4a"][(k + (f >> 4)) % 4]; C(c, x + 5 + k * 10.5, 76 + (k & 1) * 2, 1.5); C("rgba(255,240,180,.25)", x + 5 + k * 10.5, 76, 4) } // Girlande & Lichterkette
                    box(x + 14, 84, 70, 36, "#3a2010"); R("#2a1408", x + 16, 86, 66, 32); for (let k = 0; k < 4; k++) { const hx = x + 22 + k * 16; C("#a0522d", hx, 96, 4); C("#a0522d", hx + 5, 96, 4); api.ctx.fillStyle = "#a0522d"; api.ctx.beginPath(); api.ctx.moveTo(hx - 4, 97); api.ctx.lineTo(hx + 9, 97); api.ctx.lineTo(hx + 2.5, 105); api.ctx.fill(); R("#fff", hx, 96, 5, 1); R(["#d52b2b", "#2f9a4a"][k & 1], hx + 1, 98, 3, 1); R("#c9a040", hx + 2, 86, 1, 8) } // Lebkuchenherzen
                    box(x + 96, 86, 50, 20, "#f4f2e8"); api.ctx.fillStyle = "#b02a2a"; api.ctx.font = "bold 7px serif"; api.ctx.fillText("GLÜHWEIN", x + 100, 99);
                    box(x + 90, 120, 120, 6, "#5a3420"); R("#7a4a2a", x + 90, 120, 120, 2); // Tresen
                    box(x + 106, 106, 18, 14, "#8a8a90"); R("#b02a2a", x + 108, 108, 14, 3); steam(x + 114, 104, f); steam(x + 110, 104, f + 30); // Glühweintopf
                    for (let k = 0; k < 4; k++) { const mx = x + 134 + k * 9; box(mx, 113, 6, 7, k & 1 ? "#2a5fc0" : "#b02a2a"); R("#fff", mx + 1, 115, 4, 1) } // Weihnachtstassen
                    for (let t = 0; t < 2; t++) { const tx = x + 184 + t * 26; api.ctx.fillStyle = "#1f5a2a"; for (let k = 0; k < 3; k++) { api.ctx.beginPath(); api.ctx.moveTo(tx - 10 + k * 2, 112 - k * 10); api.ctx.lineTo(tx + 10 - k * 2, 112 - k * 10); api.ctx.lineTo(tx, 98 - k * 10); api.ctx.fill() } R("#5a3420", tx - 1, 112, 3, 8); C(f >> 4 & 1 ? "#ffd84a" : "#fff", tx, 78, 2) }
                    for (let k = 0; k < 9; k++) R("rgba(255,255,255,.8)", x + (k * 37 + f / 3) % 230, 70 + (k * 23 + f / 2) % 80, 1, 1); // Schneeflocken
                    break
                }
                case 11: { // Fastnacht: Garderobe der Narrhalla – Rot-Weiß-Blau-Gelb, Narrenkappen, Kreppel, Orden, Spiegel
                    room(x, "#2a4a9a", "#d52b2b", "#ffd84a", 70);
                    for (let xx = 0; xx < 230; xx += 24) { R("rgba(255,255,255,.12)", x + xx, 70, 12, 50); R("rgba(255,216,74,.25)", x + xx + 11, 70, 1, 50) }
                    for (let k = 0; k < 24; k++) { const c = ["#d52b2b", "#ffffff", "#2a5fc0", "#ffd84a"][k % 4]; api.ctx.fillStyle = c; api.ctx.beginPath(); api.ctx.moveTo(x + k * 9.6, 71); api.ctx.lineTo(x + k * 9.6 + 9, 71); api.ctx.lineTo(x + k * 9.6 + 4.5, 79); api.ctx.fill() } // Wimpelkette
                    box(x + 14, 82, 44, 36, "#c9a040"); R("#cfe4f4", x + 17, 85, 38, 30); R("rgba(255,255,255,.5)", x + 20, 87, 10, 3); for (let k = 0; k < 6; k++) C("#fff6c0", x + 15 + k * 8, 82, 1.5); // Schminkspiegel mit Lampen
                    [["#d52b2b", 76], ["#2a5fc0", 98], ["#ffd84a", 120]].forEach(([c, dx], k) => { R("#5a4030", x + dx + 6, 84, 2, 4); api.ctx.fillStyle = c; api.ctx.beginPath(); api.ctx.moveTo(x + dx, 100); api.ctx.lineTo(x + dx + 14, 100); api.ctx.lineTo(x + dx + 7 + (k - 1) * 4, 88); api.ctx.fill(); C("#ffd84a", x + dx + 7 + (k - 1) * 4, 88, 2); R("#ffffff", x + dx, 99, 14, 2) }); // Narrenkappen am Haken
                    box(x + 144, 80, 30, 34, "#f4f2e8"); C("#c9a040", x + 159, 94, 8); C("#ffd84a", x + 159, 94, 6); api.ctx.fillStyle = "#d52b2b"; api.ctx.font = "bold 6px Arial"; api.ctx.fillText("11.11.", x + 149, 110); R("#d52b2b", x + 156, 80, 2, 8); R("#2a5fc0", x + 160, 80, 2, 8); // Orden
                    box(x + 70, 126, 96, 4, "#7a4a2a"); R("#5a3420", x + 74, 130, 3, 20); R("#5a3420", x + 159, 130, 3, 20);
                    for (let k = 0; k < 4; k++) { C("#c8843a", x + 82 + k * 9, 122, 4); C("#f4f2e8", x + 82 + k * 9, 120, 2); C("#b02a2a", x + 83 + k * 9, 122, 1) } // Kreppel mit Puderzucker
                    mug(x + 124, 121, "#2a5fc0"); steam(x + 126, 119, f); box(x + 136, 114, 6, 12, "#2f7a42"); R("#c9a040", x + 136, 112, 6, 2); // Kaffee & Sekt
                    for (let k = 0; k < 14; k++) { const t = (f * .6 + k * 17) % 80; R(["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a"][k % 5], x + 180 + (k * 13) % 48 + Math.round(Math.sin((f + k * 9) / 10) * 2), 70 + t, 2, 1) } // rieselndes Konfetti
                    box(x + 188, 116, 30, 32, "#d52b2b"); R("#ffd84a", x + 188, 116, 30, 3); api.ctx.fillStyle = "#ffffff"; api.ctx.font = "bold 7px Arial"; api.ctx.fillText("HELAU", x + 190, 134); // Kiste mit Wurfmaterial
                    break
                }
            }
        };
        const context2 = () => api.ctx;
        const drawDecor = (m, x) => {
            if (x < -200 || x > 360) return;
            if (m.look == "rest") drawRest(x);
            else if (m.look == "ante") {
                for (let k = 0; k < 330; k += 16) R(k / 16 % 2 ? "#222" : "#e8b020", x + k, GY - 2, 8, 2);
                R("#3a3f47", x + 296, 44, 50, 6); R("#8e1b1b", x + 296, 50, 50, 2);
                if (api.frame() >> 4 & 1) { C("#ff4040", x + 300, 40, 3); C("#ff4040", x + 342, 40, 3) }
            }
        };

        // Vordergrund: Verfolgungswand, Dunkelheit mit Taschenlampe
        const drawFront = cameraX => {
            const f = api.frame(), ctx = api.ctx, P = api.player();
            for (const m of mechs) if (m.kind == "chase" && (m.on || m.fade > 0) && m.x != null) {
                const x = Math.round(m.x - cameraX), surge = m.look == "surge", alpha = m.on ? 1 : m.fade / 40;
                if (x < -10) { // Welle noch außerhalb des Bildes: Warnsignal am linken Rand, stärker je näher sie ist
                    if (m.on) { const near = Math.max(0, 1 - (-x) / 160); ctx.globalAlpha = .35 + .6 * near * (f >> 2 & 1); R(surge ? "#ffe14a" : "#f0f4f8", 0, 0, 3, 180); ctx.font = "bold 9px Arial"; ctx.fillStyle = surge ? "#ffe14a" : "#ffffff"; ctx.fillText("«", 5, 80); ctx.globalAlpha = 1 }
                    continue
                }
                ctx.globalAlpha = alpha;
                R(m.look == "crowd" ? "rgba(60,40,50,.35)" : surge ? "rgba(40,40,10,.55)" : "rgba(225,230,235,.75)", 0, m.look == "crowd" ? 86 : 0, x, m.look == "crowd" ? 94 : 180);
                for (let yy = 0; yy < 180; yy += 6) {
                    const edge = x + Math.round(Math.sin(f / 6 + yy / 9) * 4);
                    if (m.look == "crowd") { if (yy >= 96) { const k = yy / 6 | 0, bob = Math.round(Math.sin(f / 5 + k) * 2); C(["#f0c8a0", "#c89068", "#8a5a3a"][k % 3], edge - 8 - (k % 3) * 9, 120 + bob, 4); R(["#d52b2b", "#2a6aa8", "#2f9a4a", "#e8b020"][k % 4], edge - 12 - (k % 3) * 9, 124 + bob, 8, 26); if (k % 4 == 0) { R("#7a5a3a", edge - 6, 96 + bob, 1, 24); box(edge - 16, 88 + bob, 22, 10, "#efe3bc"); R("#d52b2b", edge - 13, 92 + bob, 16, 2) } } }
                    else if (surge) { R((yy / 6 + (f >> 1)) % 3 ? "#ffe14a" : "#fff", edge - 3, yy, 4, 6); if ((yy + f) % 18 < 6) R("#7df", edge - 10 - (f + yy) % 14, yy, 6, 1) }
                    else { C("rgba(255,255,255,.85)", edge - 2, yy + 3, 4); C("rgba(200,208,216,.7)", edge - 9, yy + ((f >> 2) % 3), 5) }
                }
                ctx.globalAlpha = 1
            }
            if (darkFade > .02) { // Dunkelabschnitt: zwei Schichten Dunkelheit mit Aussparung für den Lichtkegel
                const cx = Math.round(P.x - cameraX) + 5, cy = P.y + 7, dir = P.direction || 1, holes = (spread, len, r) => {
                    ctx.beginPath(); ctx.rect(0, -140, 320, 330);
                    if (flashlight) { ctx.moveTo(cx, cy); ctx.lineTo(cx + dir * len, cy - spread); ctx.lineTo(cx + dir * len, cy + spread + 20); ctx.closePath() }
                    ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, 6.2832, true)
                };
                holes(34, 150, 22); ctx.fillStyle = "rgba(4,8,14," + (.55 * darkFade).toFixed(3) + ")"; ctx.fill("evenodd");
                holes(56, 190, 30); ctx.fillStyle = "rgba(4,8,14," + (.82 * darkFade).toFixed(3) + ")"; ctx.fill("evenodd");
                // Gefahren und Rack-LEDs leuchten im Dunkeln weiter (fair: man sieht, was gefährlich ist)
                const sx = x => Math.round(x - cameraX);
                for (const m of mechs) if (m.kind == "pulse" && m.look == "heat") { const s = pulseState(m), x = sx(m.x); if (x > -50 && x < 340) R(s == 2 ? "rgba(255,90,26,.75)" : s == 1 ? "rgba(255,154,58,.6)" : "rgba(58,154,217,.55)", x, m.y + m.h - 2, m.w, 2) }
                for (const mp of api.state().movingPlatforms) if (mp.style == "rack" && !mp.off) { const x = sx(mp.x); if (x > -40 && x < 340) { R(mp.warn ? "#ffb020" : "#3ddc84", x + 2, mp.y, mp.w - 4, 1) } }
                for (const e of api.state().enemies) if (e.isAlive) { const x = sx(e.x); if (x > -30 && x < 340 && f >> 5 & 1) { R("#ff4040", x + 6, e.y + 6, 2, 1); R("#ff4040", x + 12, e.y + 6, 2, 1) } }
                ctx.font = "bold 7px Arial"; ctx.fillStyle = "#fff"; ctx.fillText(flashlight ? "Taschenlampe" : "Dunkel", 132, 24)
            }
        };

        // Zeichnet Sonder-Plattformen (Racks, Ladezustand, Rotorblätter, Lore, Hoverboard, Kranhaken, Gerüstaufzug, Bunkerplattform)
        const drawMover = (m, x, y) => {
            const f = api.frame();
            switch (m.style) {
                case "rack":
                    if (m.off) { R("rgba(40,50,60,.45)", x, y, m.w, 8); R("rgba(120,140,160,.3)", x, y, m.w, 1); return }
                    R("rgba(0,0,0,.4)", x - 1, y, m.w + 2, 10); R("#2b3540", x, y, m.w, 9); R("#3e4a57", x, y, m.w, 2);
                    for (let k = 3; k < m.w - 3; k += 5) R((k + (f >> 3)) % 3 ? "#3ddc84" : "#16301f", x + k, y + 4, 2, 2);
                    if (m.warn && (f >> 2 & 1)) R("#ffb020", x, y - 1, m.w, 1);
                    R("#10161d", x + 2, y + 9, 3, GY - y - 9 > 0 ? 3 : 0);
                    return;
                case "charge": {
                    const c = m.charge;
                    R("#2a3038", x, y, m.w, 8); R(m.off ? "#3a3f47" : "#c0c8d0", x - 2, y + 2, 2, 3); R("#c0c8d0", x + m.w, y + 2, 2, 3);
                    R("#0c1410", x + 2, y + 2, m.w - 4, 4);
                    R(m.off ? "#3a3f47" : c < .35 ? (f >> 2 & 1 ? "#ff4040" : "#e0a020") : "#3ddc84", x + 2, y + 2, Math.round((m.w - 4) * Math.max(0, c)), 4);
                    R(m.off ? "rgba(120,130,140,.3)" : "#7a828a", x, y, m.w, 1);
                    return
                }
                case "group":
                    R("rgba(0,0,0,.4)", x - 1, y, m.w + 2, 8); R(m.off ? "#2a3038" : "#1d2a22", x, y, m.w, 7); R(m.off ? "#4b535b" : "#3ddc84", x, y, m.w, 2);
                    if (!m.off) for (let k = 2; k < m.w - 2; k += 6) R((k + (f >> 2)) % 4 ? "#ffe14a" : "#fff", x + k, y - 2 - (k + f) % 3, 1, 2);
                    else R("rgba(255,255,255,.08)", x, y + 2, m.w, 5);
                    return;
                case "blade":
                    if (m.look == "carousel") { // Karussell-Sitz an Stange
                        api.ctx.strokeStyle = "#ffd84a"; api.ctx.lineWidth = 1; api.ctx.beginPath(); api.ctx.moveTo(x + m.w / 2, y); api.ctx.lineTo(Math.round(m.cx - (m.x - x)), m.cy); api.ctx.stroke();
                        const c = ["#d52b2b", "#2a5fc0", "#2f9a4a"][m.seat % 3]; R(c, x, y, m.w, 5); R(sh(c, 1.3), x, y, m.w, 1); R("#ffd84a", x, y + 4, m.w, 1);
                        R("#f4f2e8", x + 8, y - 8, 12, 6); R("#f4f2e8", x + 18, y - 11, 4, 5); R("#2a2420", x + 20, y - 10, 1, 1); R(c, x + 6, y - 8, 3, 3); // Holzpferd
                        return
                    }
                    R("#f4f6f8", x, y, m.w, 5); R("#c9d0d8", x, y + 4, m.w, 2); R("#d52b2b", x, y, 3, 5); R("#d52b2b", x + m.w - 3, y, 3, 5);
                    api.ctx.strokeStyle = "rgba(220,226,232,.9)"; api.ctx.lineWidth = 2; api.ctx.beginPath(); api.ctx.moveTo(x + m.w / 2, y + 3); api.ctx.lineTo(Math.round(m.cx - (m.x - x)), m.cy); api.ctx.stroke();
                    return;
                case "cart": case "ride":
                    if (m.look == "gondola") {
                        R("#3a2a1c", x + m.w / 2 - 6, 70, 1, y - 82); R("#3a2a1c", x + m.w / 2 + 6, 70, 1, y - 82); box(x + m.w / 2 - 8, 66, 16, 5, "#5a3a22");
                        box(x, y - 12, m.w, 12, "#8a5a32"); R("#6a4a2a", x, y - 12, m.w, 2); for (let k = 4; k < m.w; k += 8) R("#5a3a22", x + k, y - 10, 1, 9); C("#3f8a4a", x + 3, y - 12, 3); C("#5fb060", x + m.w - 4, y - 12, 3); R("#4a3020", x, y, m.w, 2);
                        if (m.state == 0 && f >> 4 & 1) R("#ffd84a", x + m.w / 2 - 6, y - 18, 12, 2);
                        return
                    }
                    if (m.look == "sled") {
                        R("#c9a040", x - 2, y + 6, m.w + 4, 2); R("#c9a040", x + m.w + 1, y + 2, 2, 5); R("#7a5434", x + 6, y + 2, 2, 4); R("#7a5434", x + m.w - 8, y + 2, 2, 4);
                        box(x, y - 4, m.w, 7, "#b02a2a"); R("#ffd84a", x, y - 4, m.w, 1); R("#f2f6fb", x + 2, y - 2, m.w - 4, 1); C("#2f7a42", x + m.w - 5, y - 6, 3); C("#d52b2b", x + m.w - 5, y - 6, 1);
                        if (m.state == 0 && f >> 4 & 1) R("#ffd84a", x + m.w / 2 - 6, y - 12, 12, 2);
                        return
                    }
                    if (m.look != "hover") {
                        R("#241d18", x, y, m.w, 4); R("#5e4430", x + 1, y - 6, m.w - 2, 6); R("#6a4e38", x + 1, y - 6, m.w - 2, 1); R("#1c1815", x + 6, y - 6, 2, 6); R("#1c1815", x + m.w - 8, y - 6, 2, 6);
                        C("#1c1815", x + 8, y + 6, 3); C("#1c1815", x + m.w - 8, y + 6, 3); C("#8a8078", x + 8, y + 6, 1); C("#8a8078", x + m.w - 8, y + 6, 1);
                        if (m.state == 0 && f >> 4 & 1) R("#ffd84a", x + m.w / 2 - 6, y - 12, 12, 2)
                    } else {
                        R("#ff5500", x, y, m.w, 4); R("#ff9944", x, y, m.w, 1); R("#991b1b", x + 2, y + 4, m.w - 4, 2);
                        R("rgba(0,240,255,.5)", x + 4, y + 6 + (f >> 2 & 1), 8, 2); R("rgba(0,240,255,.5)", x + m.w - 12, y + 6 + (f >> 2 & 1), 8, 2);
                        if (m.state == 0 && f >> 4 & 1) R("#00f0ff", x + m.w / 2 - 6, y - 8, 12, 2)
                    }
                    return;
                case "hook":
                    R("#3a3f47", x - 20, 12, m.w + 40, 3); R("#e8b020", x - 20, 11, m.w + 40, 1);
                    R("#222", x + m.w / 2, 15, 1, y - 15); R("#e8b020", x + m.w / 2 - 4, y - 8, 9, 5); R("#222", x + m.w / 2 - 2, y - 4, 5, 2);
                    R("rgba(0,0,0,.4)", x - 1, y, m.w + 2, 8); R("#5a6068", x, y, m.w, 6); R("#9aa0a8", x, y, m.w, 2); for (let k = 0; k < m.w; k += 8) R("#e8b020", x + k, y + 4, 4, 2);
                    return;
                case "scaffold":
                    R("#e8b020", x, y, m.w, 4); R("#ffd84a", x, y, m.w, 1); R("#6a7683", x, y - 18, 1, 18); R("#6a7683", x + m.w - 1, y - 18, 1, 18); R("#6a7683", x, y - 18, m.w, 1);
                    R("#444", x + m.w / 2, 0, 1, y - 18);
                    return;
                case "vine": { // Liane mit Blattpolster
                    api.ctx.strokeStyle = "#3f6a2a"; api.ctx.lineWidth = 2; api.ctx.beginPath(); api.ctx.moveTo(Math.round(m.ax - (m.x - x)), m.ay); api.ctx.lineTo(x + m.w / 2, y); api.ctx.stroke();
                    R("#4f7a2a", Math.round(m.ax - (m.x - x)) - 6, m.ay - 3, 12, 4); R("#2f5a1a", Math.round(m.ax - (m.x - x)) - 6, m.ay - 3, 12, 1);
                    box(x, y, m.w, 6, "#6a4a2a"); C("#2f7a42", x + 3, y + 1, 4); C("#3f8a4a", x + m.w - 4, y + 1, 4); C("#5fb060", x + m.w / 2, y - 1, 3);
                    return
                }
                case "balloon": { // Plakat-Planke an Luftballons
                    const cols = ["#d52b2b", "#ffd84a", "#2a5fc0", "#2f9a4a", "#ffffff"];
                    for (let k = 0; k < 5; k++) { const bx = x + 4 + k * 6.5, by = y - 22 - (k % 2) * 6 + Math.round(Math.sin(f / 20 + k) * 1); R("rgba(60,60,60,.6)", bx, by + 5, 1, y - by - 5); C(cols[k], bx, by, 4); C(sh(cols[k] == "#ffffff" ? "#e0e0e0" : cols[k], 1.35), bx - 1, by - 2, 1) }
                    box(x, y, m.w, 5, "#cdb98a"); R("#d52b2b", x + 4, y + 2, m.w - 8, 1);
                    return
                }
                case "float": { // Motivwagen
                    box(x, y, m.w, 12, "#2a4a9a"); R("#d52b2b", x, y, m.w, 2); for (let k = 0; k < m.w; k += 8) R(k / 8 & 1 ? "#ffd84a" : "#fff", x + k, y + 4, 4, 3);
                    C("#1a1a1c", x + 8, y + 14, 4); C("#1a1a1c", x + m.w - 8, y + 14, 4); C("#8a8078", x + 8, y + 14, 1); C("#8a8078", x + m.w - 8, y + 14, 1);
                    for (let k = 0; k < 4; k++) R(["#d52b2b", "#ffd84a", "#2a5fc0", "#fff"][k], x + 4 + k * 11, y - 3 - (k & 1) * 2, 3, 3); // Wimpel
                    return
                }
                case "sinker": {
                    if (m.look == "banner") { // Transparent zwischen zwei Stangen, gibt unter Last nach
                        R("#7a5a3a", x + 1, y - 12, 2, 20); R("#7a5a3a", x + m.w - 3, y - 12, 2, 20); box(x, y, m.w, 7, "#efe3bc"); R("#d52b2b", x + 3, y + 2, m.w - 6, 1); R("#2a6aa8", x + 3, y + 4, m.w - 10, 1); R("#222", x + 4, 0, 1, y - 12); R("#222", x + m.w - 5, 0, 1, y - 12);
                        return
                    }
                    const sunk = Math.max(0, (y - m.min) / (m.max - m.min));
                    R("rgba(0,0,0,.4)", x - 1, y, m.w + 2, 9); R("#4a4038", x, y, m.w, 8); R(sunk > .3 && f >> 2 & 1 ? "#ff6a1a" : "#9a6a44", x, y, m.w, 2); R("#2a241e", x, y + 6, m.w, 2);
                    for (let k = 3; k < m.w - 3; k += 5) R("#2a241e", x + k, y + 3, 2, 2);
                    R("#222", x + 4, 0, 1, y); R("#222", x + m.w - 5, 0, 1, y);
                    return
                }
            }
        };

        return {
            sequence, width, setZones, checkpoints: () => moduleCheckpoints, cups: () => moduleCups, signs: () => moduleSigns, build, update, onRespawn, camera, calm, isReserved, drawBlocks, drawBack, drawFront, drawMover,
            // Ist x ein freier Bodenplatz für ein Sammelobjekt (kein Rätsel/Set-Piece, keine Schräge, kein Hindernis in der Nähe)?
            slotOK: x => {
                const z = zones.find(q => x > q.x - 4 && x < q.x + q.w + 4);
                if (z && ["setpiece", "puzzle", "height"].includes(z.act)) return false;
                if (api.state().blocks.some(b => b.x < x + 22 && b.x + b.w > x - 22)) return false;
                for (const m of mechs) {
                    if (m.kind == "decor" || m.kind == "bossgim") continue;
                    const lo = m.path ? m.path[0][0] : m.x0 != null ? m.x0 : m.x != null ? m.x : null, hi = m.path ? m.path[m.path.length - 1][0] : m.x1 != null ? m.x1 : m.x != null ? m.x + (m.w || 0) : null;
                    if (lo == null) continue;
                    if (x > Math.min(lo, hi) - 34 && x < Math.max(lo, hi) + 34) return false
                }
                return true
            },
            hasZones: () => zones.length > 0, downhill, pound, bossTick, motif: () => motif(levelIndex),
            hasKit: lvl => !!LEVEL_KITS[lvl],
            balls: () => mechs.filter(m => m.kind == "roller").flatMap(m => m.balls), zipping: () => mechs.some(m => m.kind == "zip" && m.ride),
            reset: () => { zones = []; mechs = []; customPlatforms = [] },
            zones: () => zones,
            debugMechs: () => mechs
        }
    };
})();
