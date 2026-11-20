(() => {
    // DOM-Referenzen und Hilfsfunktionen für Zufallswerte (inkl. deterministischem Seed-RNG)
    const querySelector = selector => document.querySelector(selector),
        canvas = querySelector("#c"),
        context = canvas.getContext("2d"),
        overlayElement = querySelector("#ov"),
        bannerElement = querySelector("#bn");
    const getRandomElement = array => array[Math.random() * array.length | 0],
        createSeededRng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

    // Inhaltliche Säulen/Level-Beschreibungen (Historie, Anlagen, Projekte und Ausblick 2050)
    const PILLARS = [
        {
            title: "Vergangenheit",
            summary: "Anno 1899: Strom entsteht auf einer Rheininsel außerhalb der Stadt, mit Kohle, Dampf und viel Muskelkraft. Von Strategie 2030 oder gar KI ist noch lange keine Rede.",
            bullets: [
                ["1899: Stromerzeugung auf der Ingelheimer Aue in Mainz beginnt"],
                ["1931: Die beiden heutigen Landeshauptstädte erkennen in der Weltwirtschaftskrise ihr gemeinsames Potenzial und gründen die Kraftwerke Mainz-Wiesbaden AG"],
                ["1958: Der erste Block unseres Kohlekraftwerks geht ans Netz, der zweite Block folgt 1963, der dritte schließlich 1966."],
                ["1977: Das Kombikraftwerk wird in Betrieb genommen, noch heute steht es als Reserve bereit."],
                ["1984: Wir beginnen mit der Lieferung von Heißwasser in das Netz der Mainzer Fernwärme GmbH, die u.a. die Mainzer Innenstadt mit Fernwärme versorgt."],
                ["2000: Das Kohlekraftwerk wird vom Netz genommen, 2001 wird es durch das Gas- & Dampfkraftwerk mit 400 MW Leistung ersetzt."],
                ["2004: Wir verfolgen unseren Erweiterungs- und Investitionskurs weiter und nehmen unser neues Müllheizkraftwerk in Betrieb."],
                ["2012: Ein Investment in die Zukunft: Wir steigen bei der ALTUS renewables GmbH ein, einem Projektentwickler für Windenergie- und Photovoltaikanlagen aus Karlsruhe."],
                ["2015: In der Nähe von Biedesheim (Rheinland-Pfalz) geht die erste eigene KMW-Windkraftanlage in Betrieb"],
                ["2020: Unser neues Gas-Motoren-Kraftwerk geht in Betrieb. Das Blockheizkraftwerk ergänzt unseren Anlagenpark perfekt. Parallel dazu Wir übernehmen die Wind to Gas Energy GmbH & Co. KG und erschließen weitere Geschäftsfelder im Bereich Wasserstofferzeugung sowie Batteriespeicherung."],
            ]
        },
        {
            title: "Konventionelle Kraftwerke",
            summary: "Den Kern der Stromerzeugung bei KMW bilden die konventionellen Gaskraftwerke auf der Ingelheimer Aue.",
            bullets: [
                ["Gas- und Dampfturbinenkraftwerk mit 406 MW Leistung, Wirkungsgrad > 58%, Einsparung CO2 jährlich ca. 1.500.000 t"],
                ["Blockheizkraftwerk für Strom und Fernwärme, 10 x 10 MW, Wirkungsgrad > 45%, Startzeit 3 Minuten für Blockheizkraftwerk"],
                ["Motorenkraftwerk - bereits H2-ready - mit 12 x 4,5 MW Leistung, Notstromversorgung des Rechenzentrums"],
                ["33%ig Beteiligung am Konsortium Energieversorgung Opel (KEO) für die Energieversorgung des Openwerks in Rüsselsheim mit ca. 245 MW Leistung"],
                ["Kombikraftwerk als wichtige Notreserve"],
            ]
        },
        {
            title: "Müllheizkraftwerke",
            summary: "Das Müllheizkraftwerk leistet einen wesentlichen Beitrag zur Abfallentsorgung von Mainz und Umgebung.",
            bullets: [
                ["Müllverwertung für eine Region mit rund 500.000 Einwohnern"],
                ["Stromproduktion 20 MW, Fernwärmeproduktion 25 MW"],
                ["Mülldurchsatz ca. 1.000 t pro Tag"],
                ["Ausspeisung ins Mainzer Fernwärmenetz"],
                ["Inbetriebnahme 2004 durch Tochter EGM"],
            ]
        },
        {
            title: "Rechenzentrum",
            summary: "Gemeinsam mit unserem Partner, dem norwegischen Rechenzentrums-Unternehmen Green Mountain, bauen wir als Green Rocks auf unserem Betriebsgelände auf der Ingelheimer Aue ein Rechenzentrum.",
            bullets: [
                ["Baustart 2023, Fertigstellung 1. Bauabschnitt Q4/2026"],
                ["Grundstücksfläche von 25.000 Quadratmetern mit drei Gebäuden und 80 MW Gesamtleistung"],
                ["Kühlung durch Fernwärmeauskopplung, Rheinwasserkühlung und Dachkühlung"],
                ["Abwärme für das Mainzer Fernwärmenetz, Temperaturhub von ca. 30°C auf 125°C über zusätzlich Wärmepumpe mit 30 MW Leistung"],
            ]
        },
        {
            title: "Windparks",
            summary: "Zur Umsetzung unserer Strategie 2030 setzen wir vermehr auf Wind- und Solarenergie. Zusammen mit unserer Tochter Altus erzeugen wir so bis zu 150 MW.",
            bullets: [
                ["Mit frischem Wind in die Zukunft"],
                ["Mehr als 10 Windparks sowie zwei Solarparks in ganz Deutschland"],
                ["Unterstützung für Strategie 2030 und ein wichtiger Bestandteil für die Energiewende"],
                ["Zusätzlich zwei Solarparks mit insgesamt ca. 10 MW Leistung"],
            ]
        },
        {
            title: "Campus",
            summary: "Neubau des Bürogebäude - hier entsteht eine neue Art des Zusammenarbeitens: Werkstätten, Verwaltung und Technik kommen unter einem Dach zusammen.",
            bullets: [
                ["Ersetzt das in die Jahre gekommene Verwaltungsgebäude"],
                ["Gesamtfläche: 16.000 m², davon 2.500 m² für Werkstätten und 1.500 m² Büros"],
                ["Durch Verzögerungen beim Bau Fertigstellung voraussichtlich erst 2029"],
            ]
        },
        {
            title: "Batteriespeicher",
            summary: "Mit unserem geplanten Batteriespeicher erweitern wir unsere KMW-Anlagen um eine zentrale Zukunftstechnologie. Ziel ist es, erneuerbare Energien noch besser in das Energiesystem zu integrieren, Lastspitzen abzufedern und damit die Voraussetzungen für eine stabile und sichere Energieversorgung in der Region Mainz und Wiesbaden zu unterstützen.",
            bullets: [
                ["Batteriespeicher als Schlüsseltechnologie unserer Strategie 2030"],
                ["Elektrische Leistung: 22 MW, Speicherkapazität: 60 MWh"],
                ["Besteht aus 12 Batteriecontainer"],
                ["Sekundenschnelle Stabilität für das Stromnetz"],
                ["Inbetriebnahme Q2/2027"],
            ]
        },
        {
            title: "Eine mögliche Zukunft mit Fusionsenergie",
            summary: "Blick nach vorn ins Jahr 2050: Auf der Ingelheimer Aue liefert ein modernes Kernfusionskraftwerk nahezu unbegrenzte, saubere Grundlastenergie für die Metropolregion Mainz-Wiesbaden.",
            bullets: [
                ["Kommerzieller Fusionsreaktor nach dem Tokamak-Prinzip mit 1.200 MW elektrischer Leistung"],
                ["Brennstoff aus Deuterium und Lithium – emissionsfrei, grundlastfähig und ohne langlebige Abfälle"],
                ["Direkte Versorgung von Elektrolyseuren, KI-Rechenzentren und dem Fernwärmenetz der Zukunft"],
                ["Vollautomatische KI-Netzsteuerung regelt Stromflüsse in Echtzeit für Stadt und Mobilität"],
                ["KAI ist mittlerweile Chef-Ingenieur für Plasmastabilität"],
                ["Oder vielleicht kommt es aber auch ganz anders..."],
            ]
        },
    ];

    // Visuelle Level-Themen, Farben, Gefahrentypen (0: Dampf, 1: Flammen, 2: Funken) und Schildtexte
    const LEVEL_THEMES = [{
        name: "Die Vergangenheit",
        startSign: "ELEKTRICITÄTSWERK · ANNO 1899",
        skyColors: ["#6f5d4b", "#a58c68", "#d8c294"],
        groundColor: "#3b3029",
        groundTopColor: "#6e5a46",
        liquidColor: "#2f4044",
        platformColor: "#8a6a42",
        hazardType: 0,
        introMessage: "Anno 1899: Kohle, Dampf und Ruß. Strom gibt es nur für Licht und Straßenbahn. Und KI? Davon ahnt noch niemand etwas.",
        signs: ["KOHLENLAGER", "KESSELHAUS: ZUTRITT VERBOTEN", "ARBEITSSCHUTZ: KOMMT SPÄTER", "SCHICHTDAUER: 12 STUNDEN"]
    }, {
        name: "Konventionelle Kraftwerke",
        skyColors: ["#5aa2e0", "#8cc4f0", "#c8e4f8"],
        groundColor: "#8d97a3",
        groundTopColor: "#fdd835",
        liquidColor: "#2f78b8",
        platformColor: "#c9a040",
        hazardType: 0,
        introMessage: "Ingelheimer Aue: Hier entstehen Strom, Fernwärme und Dampf. Und ein Berg an Kaffeebechern.",
        signs: ["GASTURBINE", "FERNWÄRME-SPEICHER", "INGELHEIMER AUE", "BITTE HELM AUFSETZEN"]
    }, {
        name: "Müllheizkraftwerk",
        skyColors: ["#3a2c50", "#8a4a50", "#e0904a"],
        groundColor: "#4d3d34",
        groundTopColor: "#a87",
        liquidColor: "#f55a10",
        platformColor: "#7a6a60",
        hazardType: 1,
        introMessage: "Müllheizkraftwerk: Entsorgung für über 500.000 Menschen. Und für Altlasten.",
        signs: ["MÜLLHEIZKRAFTWERK", "KRANKANZEL: BITTE NICHT WINKEN", "ANLIEFERUNG", "MÜLLBUNKER: NUR MIT BADGE"]
    }, {
        name: "Rechenzentrum Green Rocks",
        skyColors: ["#0a0e13", "#10161d", "#18212b"],
        groundColor: "#262d35",
        groundTopColor: "#59656f",
        liquidColor: "#17465f",
        platformColor: "#56616c",
        hazardType: 2,
        introMessage: "Green Rocks: Rheinwasser-Kühlung, Abwärme für 20.000 Haushalte. Beliebt auch bei Demonstranten.",
        signs: ["GREEN ROCKS", "JOINT VENTURE", "ABWÄRME FÜR 20.000 HAUSHALTE", "RHEINWASSER-KÜHLUNG"]
    }, {
        name: "Windpark",
        skyColors: ["#4aa0e8", "#86c4f4", "#cde8fa"],
        groundColor: "#5a8a3a",
        groundTopColor: "#8acb4a",
        liquidColor: "#2f78b8",
        platformColor: "#a08050",
        hazardType: 2,
        introMessage: "Windpark: Hier weht der Wind für die Energiewende.",
        signs: ["WINDPARK", "WIND-TO-GAS-PARK", "UMSPANNWERK: NICHT ANFASSEN", "BÖEN BITTE NICHT PERSÖNLICH NEHMEN"]
    }, {
        name: "Baustelle Campus",
        skyColors: ["#7ab0d8", "#a8cce4", "#d8e8f0"],
        groundColor: "#a8844c",
        groundTopColor: "#d9b36a",
        liquidColor: "#6a4a2a",
        platformColor: "#e8b020",
        hazardType: 2,
        introMessage: "Baustelle Campus: Endlich geht es weiter.",
        signs: ["BAUSTELLE CAMPUS", "NEUES BÜROGEBÄUDE", "HELMPFLICHT", "SCHWEISSFUNKEN: ABSTAND HALTEN"]
    }, {
        name: "Batteriespeicher",
        skyColors: ["#242a32", "#39424c", "#5d6873"],
        groundColor: "#4b5158",
        groundTopColor: "#7a828a",
        liquidColor: "#25323c",
        platformColor: "#66707b",
        hazardType: 2,
        introMessage: "Batteriespeicher: Hier wartet der Strom auf seinen großen Auftritt. Bitte nicht schütteln.",
        signs: ["BATTERIESPEICHER", "LADEZUSTAND: 87 %", "BITTE NICHT KURZSCHLIESSEN", "TRAFOSTATION: NICHT ANFASSEN"]
    }, {
        name: "Fusionskraftwerk",
        startSign: "KMW FUSION · ANNO 2050",
        skyColors: ["#070b1e", "#122147", "#1e3f6e"],
        groundColor: "#263042",
        groundTopColor: "#00f0ff",
        liquidColor: "#00b8d4",
        platformColor: "#3a506b",
        hazardType: 2,
        introMessage: "Anno 2050: Willkommen in der Zukunft! Fusionskraftwerke liefern saubere Energie im Überfluss – und die Autos haben endlich fliegen gelernt.",
        signs: ["FUSIONSREAKTOR", "PLASMA-EINSCHLUSS: STABIL", "FLUGKORRIDOR MAINZ-WIESBADEN", "KAFFEEAUTOMAT: QUANTENGEBRÜHT"]
    }];
    const LEVEL_COUNT = LEVEL_THEMES.length;
    // Basis-Koordinaten (interne virtuelle Auflösung: 320px Breite) und Spielerhöhe
    const GROUND_Y = 150,
        PLAYER_HEIGHT = 17;

    /* ===== Gegner mit individuellen 16x16 Pixel-Art-Designs ===== */
    const ENEMY_TYPES = [{
        name: "Regulatorik-Drache",
        speed: .6,
        points: 100,
        defeatMessage: "Rechtsgrundlage geklärt!",
        palette: { g: "#2ea043", d: "#196127", y: "#ffd33d", w: "#ffffff", k: "#111111", r: "#e5534b" },
        rows: [
            "..y.......y.....",
            ".yg......ygg....",
            "..gg....ggggg...",
            "..ggg..gggwkg...",
            ".dgggggggggggg..",
            "dggggggggyyyyyy.",
            ".dgggggggyryry..",
            "..gggggggggggg..",
            ".dgggggggggg....",
            "dgggggyyyygg....",
            ".dgggyyyyygg....",
            "..ggggyyyygg....",
            "..ggggggggg.....",
            "...ggg..ggg.....",
            "...ddd..ddd.....",
            "..dddd..dddd...."
        ]
    }, {
        name: "IT-Security-Wächter",
        speed: 1,
        points: 150,
        defeatMessage: "Zugriff gewährt!",
        palette: { s: "#8b949e", d: "#484f58", l: "#c9d1d9", r: "#ff3b30", b: "#388bfd", y: "#ffd33d", k: "#111111" },
        rows: [
            "....ssssssss....",
            "...slllllllls...",
            "..slllllllllls..",
            "..sdddddddddds..",
            "..sdrrrrrrrrds..",
            "..sdrrrrrrrrds..",
            "..sdddddddddds..",
            "...ssssssssss...",
            ".ddssssssssssdd.",
            "dsssbbyyyybssssd",
            "dsssbbyyyybssssd",
            "dsssbbbbbbbssssd",
            ".ddssssssssssdd.",
            "...dddd..dddd...",
            "...ssss..ssss...",
            "..ddddd..ddddd.."
        ]
    }, {
        name: "Gaspreis-Krake",
        speed: .5,
        canHop: 1,
        points: 150,
        defeatMessage: "Gasspeicher gefüllt!",
        palette: { p: "#9e47d8", d: "#662894", l: "#c785f2", y: "#ffd33d", o: "#d29922", w: "#ffffff", k: "#111111" },
        rows: [
            ".....pppppp.....",
            "...pplllllppp...",
            "..ppllyyyyllpp..",
            "..pplyyyyyylpp..",
            ".pppllyyyyllppp.",
            ".pppppppppppppp.",
            ".ppwwkppppwwkpp.",
            ".ppwwkppppwwkpp.",
            ".pppppppppppppp.",
            "..dddddddddddd..",
            ".pp.dd.pp.dd.pp.",
            "pp..dd.pp.dd..pp",
            "pp.dd..pp..dd.pp",
            ".ppdd..pp..ddpp.",
            "pp.....pp.....pp",
            "dd.....dd.....dd"
        ]
    }, {
        name: "NIS2-Monster",
        speed: .4,
        maxHp: 2,
        points: 200,
        defeatMessage: "Förderung genehmigt!",
        palette: { m: "#6e5638", d: "#463520", g: "#56d364", l: "#2ea043", y: "#e3b341", k: "#111111" },
        rows: [
            "....gg..........",
            "...gggg...mm....",
            "....ll..mmmmmm..",
            "..mmmmmmmmmmmm..",
            ".mmmmmmmmmmmmmm.",
            ".mmmyykmmmyykmm.",
            ".mmmmmmmmmmmmmm.",
            "mmmmggmmmmmmmmmm",
            "mmmggggmmkkkkkmm",
            "mmmmllmmkgggggkm",
            "mmmmmmmmmmmmmmmm",
            "dmmmmmmmmmmmmmmd",
            "ddmmmmmmmmmmmmdd",
            "dddmmmmmmmmmmddd",
            "dddddddddddddddd",
            "d.ddd.dddd.ddd.d"
        ]
    }, {
        name: "Fachkräfte-Engpass-Gespenst",
        speed: .7,
        canFly: 1,
        points: 150,
        defeatMessage: "Mitarbeiter gefunden!",
        palette: { w: "#f0f6fc", s: "#c9d1d9", b: "#8b949e", k: "#161b22", p: "#a371f7" },
        rows: [
            ".....wwwwww.....",
            "...wwwwwwwwww...",
            "..wwwwwwwwwwww..",
            "..wwwkkwwkkwww..",
            "..wwwkkwwkkwww..",
            ".wwwwwwwwwwwwww.",
            ".wwwwwppppwwwww.",
            ".wwwwppwwppwwww.",
            ".wwwwwwwwppwwww.",
            ".wwwwwwwppwwwww.",
            ".wwwwwwwwwwwwww.",
            "..wwwwwwppwwww..",
            "..wwwwwwwwwwww..",
            "...wwswwwwsww...",
            "...ws..ww..sw...",
            ".......bb......."
        ]
    }, {
        name: "Schon-immer-so-Geist",
        speed: .9,
        canHop: 1,
        maxHp: 4,
        scale: 2,
        points: 500,
        defeatMessage: "Ok, wir probieren’s mal anders!",
        palette: { g: "#8b949e", d: "#484f58", l: "#c9d1d9", w: "#f0f6fc", r: "#da3633", k: "#111111", b: "#30363d" },
        rows: [
            "....gggggggg....",
            "...gllllllllg...",
            "..gllllllllllg..",
            "..gddllllllddg..",
            "..glkdlllldklg..",
            "..gllllllllllg..",
            "..gllkkkkkkllg..",
            "..glkllllllklg..",
            ".ggllllllllllgg.",
            ".ggllllrrllllgg.",
            ".ggllllrrllllgg.",
            ".gglllrrrrlllgg.",
            "..glllrrrrlllg..",
            "..ggllrrrrllgg..",
            "...gg..gg..gg...",
            "....d..dd..d...."
        ]
    }, {
        name: "Prozess-Schnecke",
        speed: .15,
        maxHp: 3,
        points: 250,
        defeatMessage: "Ticket geschlossen! Nach nur 6 Wochen!",
        tauntMessage: "Ihr Ticket wird in 5–10 Werktagen bearbeitet.",
        palette: { y: "#ffd33d", o: "#d29922", b: "#9e6a03", s: "#79c0ff", d: "#388bfd", w: "#ffffff", k: "#111111" },
        rows: [
            "....yyyyyy......",
            "..yyyyyyyyyy....",
            ".yyyybbbbbbbb...",
            ".yyybyyyyyyyyb..",
            "yyyybyybbbbyyyb.",
            "yyyybybyyyybyyb.",
            "yyyybybybbybyyb.",
            "yyyybyyyyyyyyb..",
            ".yyyybbbbbbbb.w.",
            "..yyyyyyyyyy..s.",
            "...bbbbbbbb..ws.",
            ".sssssssssssswkw",
            "ssssssssssssssss",
            "dssssssssssssssd",
            "dddddddddddddddd",
            ".ddddddddddddd.."
        ]
    }];

    // Sprüche bei Treffern gegen den Spieler oder Gegner
    const DAMAGE_QUOTES = [
        "Bitte erstellen Sie ein Ticket!", 
        "Das muss der Betriebsrat sehen!", 
        "Ist das auch sicher?", 
        "Das bedeutet Überstunden!",
        "Das war schon immer so!",
        "Das braucht doch niemand!"
    ];
    const ENEMY_HIT_QUOTES = [
        "Aua!", 
        "Hey!", 
        "Lass das!",
        "Pass doch auf!",
        "So nicht!"
    ];

    /* ===== Sprites ===== */
    // Pixel-genaue Zeichenhelfer auf dem Canvas
    const drawRect = (color, x, y, width, height) => {
        context.fillStyle = color;
        context.fillRect(Math.round(x), Math.round(y), width, height)
    };
    const drawCircle = (color, centerX, centerY, radius) => {
        for (let deltaY = -radius; deltaY <= radius; deltaY++)
            for (let deltaX = -radius; deltaX <= radius; deltaX++)
                if (deltaX * deltaX + deltaY * deltaY <= radius * radius) drawRect(color, centerX + deltaX, centerY + deltaY, 1, 1)
    };
    // Rendert ein ASCII-Sprite anhand einer Farbpalette (optional horizontal gespiegelt)
    const drawSprite = (rows, palette, x, y, scale, flipHorizontal) => rows.forEach((row, rowIndex) => {
        const rowLength = row.length;
        for (let colIndex = 0; colIndex < rowLength; colIndex++) {
            const color = palette[flipHorizontal ? row[rowLength - 1 - colIndex] : row[colIndex]];
            if (color) drawRect(color, x + colIndex * scale, y + rowIndex * scale, scale, scale)
        }
    });
    
    // Gemeinsamer Kopf von Spielerfigur KAI (Helm, Gesicht, Augen, Mund)
    const PLAYER_HEAD = [
        "...yyyyyy...",
        "..yyyyyyyy..",
        ".yyyyyyyyyy.",
        ".oooooooooo.",
        "..ssssssss..",
        "..sesssses..",
        "..ssssssss..",
        "...ssmmss..."
    ];

    // Stand-Pose (Blaumann mit Trägern und hellem Hemd darunter)
    const PLAYER_FRAME_IDLE = PLAYER_HEAD.concat([
        "..wbwwwwbw..",
        ".wwbbbbbbww.",
        ".wwbybbybww.",
        "ss.bbbbbb.ss",
        "...bbbbbb...",
        "...bbbbbb...",
        "...bb..bb...",
        "...bb..bb...",
        "..kkk..kkk.."
    ]);

    // 4-Phasen-Laufzyklus mit Arm- und Beinbewegung + leichtem Wippen
    const PLAYER_WALK_FRAMES = [
        // Schritt 1: Rechtes Bein vor, linkes zurück
        PLAYER_HEAD.concat([
            "..wbwwwwbw..",
            ".wwbbbbbbww.",
            "ss.bybbyb.ss",
            "...bbbbbb...",
            "...bbbbbb...",
            "..bbbbbbbb..",
            ".bb......bb.",
            ".kk......kk.",
            "............"
        ]),
        // Zwischenschritt (Körper leicht angehoben)
        PLAYER_HEAD.concat([
            "..wbwwwwbw..",
            ".wwbbbbbbww.",
            ".wwbybbybww.",
            ".ssbbbbbbss.",
            "...bbbbbb...",
            "...bbbbbb...",
            "...bb..bb...",
            "..kkk..kkk..",
            "............"
        ]),
        // Schritt 2: Linkes Bein vor, rechts zurück (versetzte Beinstellung)
        PLAYER_HEAD.concat([
            "..wbwwwwbw..",
            ".wwbbbbbbww.",
            ".ssbybbybss.",
            "...bbbbbb...",
            "...bbbbbb...",
            "...bbbbbb...",
            "..bb....bb..",
            ".bb......bb.",
            "kk........kk"
        ]),
        // Zwischenschritt
        PLAYER_HEAD.concat([
            "..wbwwwwbw..",
            ".wwbbbbbbww.",
            ".wwbybbybww.",
            ".ssbbbbbbss.",
            "...bbbbbb...",
            "...bbbbbb...",
            "...bb..bb...",
            "..kkk..kkk..",
            "............"
        ])
    ];

    // Sprung-Pose (Arme hoch, ein Bein angewinkelt)
    const PLAYER_FRAME_JUMP = PLAYER_HEAD.concat([
        "sswbwwwwbwss",
        ".wwbbbbbbww.",
        "..wbybbybw..",
        "...bbbbbb...",
        "...bbbbbb...",
        "..bbbb.bb...",
        ".bb....kk...",
        ".kk.........",
        "............"
    ]);

    const PLAYER_PALETTE = {
        y: "#fd3",     // Helm & Messingknöpfe
        o: "#c90",     // Helmkrempe
        s: "#f0b080",  // Haut
        e: "#000",     // Augen
        m: "#c55",     // Mund
        w: "#e6edf3",  // Arbeitshemd
        b: "#1f5aa6",  // Blaumann (Arbeitsblau)
        k: "#222"      // Arbeitsschuhe
    };
    
    // Standardwerte für Skalierung und Lebenspunkte der Gegnertypen setzen
    ENEMY_TYPES.forEach(enemyType => {
        enemyType.scale = enemyType.scale || 1;
        enemyType.maxHp = enemyType.maxHp || 1
    });

    /* ===== Zustand und Levelaufbau ===== */
    // Globale Spiel-, Fortschritts- und Animationsvariablen
    let currentLevelIndex = 0,
        levelWidth = 3000,
        gaps, groundSegments, platforms, signs, enemies, collectibles, hazards, coffeeCups, checkpoints, player, collectedCount = 0,
        movingPlatforms = [], crumblers = [], springs = [], tokens = [],
        hearts = 3,
        totalScore = 0,
        levelScore = 0,
        activeCheckpointX = 40,
        isPaused = 1,
        overlayCloseCallback = null,
        floatingTexts = [],
        particles = [],
        frameTick = 0,
        jumpBufferFrames = 0,
        lastHudText = "",
        bannerTimeoutId;
    const inputState = {
            left: 0,
            right: 0
        },
        // Liefert das Bodenstück an der X-Position (mit 8px Randpuffer zu Abgründen)
        getGroundSegmentAt = x => groundSegments.find(segment => x >= segment[0] + 8 && x < segment[1] - 8);

    // Generiert prozedural Bodenabschnitte, Plattformen, Sammelobjekte, Gegner, Gefahren und Checkpoints
    function buildLevel(levelIndex) {
        currentLevelIndex = levelIndex;
        const theme = LEVEL_THEMES[levelIndex],
            bulletCount = PILLARS[levelIndex].bullets.length,
            seededRandom = createSeededRng(levelIndex ? (levelIndex - 1) * 977 + 13 : 1899),
            isPastLevel = levelIndex == 0,
            isFinalLevel = levelIndex == LEVEL_COUNT - 1,
            difficulty = Math.max(0, levelIndex - 1);
        levelWidth = 1500 + bulletCount * 420;

        // X-Positionen der Level-Details (Sammelobjekte) gleichmäßig im Level verteilen
        const collectibleXPositions = [];
        for (let index = 0; index < bulletCount; index++) collectibleXPositions.push(Math.round((520 + index * (levelWidth - 1040) / (bulletCount - 1)) / 20) * 20);

        // Abgründe einfügen, dabei Sammelobjekte aussparen
        gaps = [];
        movingPlatforms = [];
        crumblers = [];
        springs = [];
        tokens = [];
        let gapIndex = 0,
            wideGapCount = 0;
        const ferryEvery = levelIndex < 2 ? 3 : 2;
        for (let x = 640; x < levelWidth - 560; x += 380 + (seededRandom() * 220 | 0)) {
            const gapStart = Math.round(x / 20) * 20,
                isWide = gapIndex % ferryEvery == ferryEvery - 1,
                isVertical = isWide && levelIndex >= 2 && wideGapCount % 2 == 1,
                gapWidth = !isWide ? 40 : isVertical ? 90 : 120;
            if (!collectibleXPositions.some(itemX => itemX > gapStart - 110 && itemX < gapStart + gapWidth + 70)) {
                gaps.push([gapStart, gapStart + gapWidth]);
                if (isWide) {
                    wideGapCount++;
                    if (isVertical) {
                        // Vertikale Plattform in der Mitte des Abgrunds (pendelt zwischen Boden- und Hochniveau)
                        movingPlatforms.push({
                            x: gapStart + (gapWidth - 44) / 2,
                            y: GROUND_Y - 4,
                            w: 44,
                            axis: "y",
                            min: 100,
                            max: GROUND_Y - 4,
                            speed: Math.min(.9, .5 + .05 * difficulty),
                            dir: -1,
                            dx: 0,
                            dy: 0
                        });
                        tokens.push({ x: gapStart + gapWidth / 2, y: 78, collected: 0 })
                    } else {
                        // Fähre, die waagerecht über den Abgrund pendelt (bündig mit dem Boden)
                        movingPlatforms.push({
                            x: gapStart - 24,
                            y: GROUND_Y,
                            w: 44,
                            axis: "x",
                            min: gapStart - 24,
                            max: gapStart + gapWidth - 20,
                            speed: Math.min(1.4, .8 + .08 * difficulty),
                            dir: 1,
                            dx: 0,
                            dy: 0
                        });
                        for (let tokenIndex = 0; tokenIndex < 3; tokenIndex++) tokens.push({ x: gapStart + gapWidth * (tokenIndex + 1) / 4, y: 122 - (tokenIndex == 1) * 8, collected: 0 })
                    }
                }
            }
            gapIndex++
        }
        const wideGaps = gaps.filter(gap => gap[1] - gap[0] > 40);

        // Zusammenhängende Bodensegmente zwischen den Abgründen ableiten
        groundSegments = [];
        let segmentStart = 0;
        gaps.forEach(gap => {
            groundSegments.push([segmentStart, gap[0]]);
            segmentStart = gap[1]
        });
        groundSegments.push([segmentStart, levelWidth]);

        // Boden als begehbare Plattformen übernehmen und zusätzliche Sprungplattformen ergänzen
        platforms = groundSegments.map(segment => [segment[0], GROUND_Y, segment[1] - segment[0]]);
        for (let index = 0; 140 + index * 230 < levelWidth - 300; index++)
            if (!wideGaps.some(gap => 140 + index * 230 < gap[1] + 10 && 140 + index * 230 + 56 > gap[0] - 10)) platforms.push([140 + index * 230, index % 2 ? 110 : 116, 40 + (index % 3) * 8]);

        // Sammelobjekte (jedes zweite erhöht mit Hilfsplattformen) anlegen
        collectibles = collectibleXPositions.map((x, index) => {
            const isHigh = index % 2 == 1;
            if (isHigh) {
                platforms.push([x - 30, 116, 40]);
                if (difficulty >= 2) crumblers.push({ x: x - 10, y: 84, w: 44, state: 0, timer: 0 });
                else platforms.push([x - 10, 84, 44])
            }
            return {
                x,
                y: isHigh ? 68 : 132,
                index,
                collected: 0
            }
        });

        // Hilfsfunktion zum Spawnen eines Gegners innerhalb eines sicheren Bodensegments
        enemies = [];
        const spawnEnemy = (enemyTypeIndex, centerX, patrolHalfWidth) => {
            const segment = getGroundSegmentAt(centerX);
            if (!segment) return;
            const enemyType = ENEMY_TYPES[enemyTypeIndex],
                width = 16 * enemyType.scale,
                minX = Math.max(segment[0] + 8, centerX - patrolHalfWidth),
                maxX = Math.min(segment[1] - 8, centerX + patrolHalfWidth + width);
            if (maxX - minX < width + 20) return;
            enemies.push({
                type: enemyType,
                x: minX,
                minX,
                maxX,
                direction: 1,
                y: GROUND_Y - width,
                vy: 0,
                hopCooldown: 30 + (seededRandom() * 60 | 0),
                hp: enemyType.maxHp,
                isAlive: 1,
                invulnerableTimer: 0,
                phase: seededRandom() * 6
            })
        };

        // Gegner bei den Sammelobjekten platzieren (im Finale am Ende den Bossgegner Typ 5)
        collectibleXPositions.forEach((x, index) => {
            let enemyTypeIndex;
            if (isPastLevel) {
                enemyTypeIndex = Math.floor(seededRandom() * 3);
            } else if (isFinalLevel) {
                enemyTypeIndex = (index === bulletCount - 1) ? 5 : Math.floor(seededRandom() * 5);
            } else {
                enemyTypeIndex = (levelIndex === 6) ? 6 : levelIndex - 1;
            }
            spawnEnemy(enemyTypeIndex, x, isFinalLevel && index === bulletCount - 1 ? 80 : 60);
        });

        // Zusätzliche Patrouillen-Gegner zwischen den Sammelobjekten verteilen
        const extraEnemiesPerGap = 1 + (difficulty >> 1);
        for (let index = -1; index < bulletCount; index++) {
            const rangeStart = index < 0 ? 300 : collectibleXPositions[index],
                rangeEnd = index < bulletCount - 1 ? collectibleXPositions[index + 1] : levelWidth - 300;
            for (let subIndex = 0; subIndex < extraEnemiesPerGap; subIndex++) spawnEnemy(seededRandom() < .3 + .05 * difficulty ? 6 : Math.floor(seededRandom() * 5), rangeStart + (rangeEnd - rangeStart) * (subIndex + 1) / (extraEnemiesPerGap + 1), 50)
        }

        // Zyklische Gefahrenstellen (Dampf/Flammen/Funken) auf festem Boden platzieren
        hazards = [];
        for (let x = 420; x < levelWidth - 350; x += 420 + (seededRandom() * 200 | 0)) {
            const hazardX = Math.round(x / 20) * 20;
            if (getGroundSegmentAt(hazardX) && getGroundSegmentAt(hazardX + 14) && !collectibleXPositions.some(itemX => Math.abs(itemX - hazardX) < 70)) hazards.push([hazardX, theme.hazardType])
        }

        // Sucht die nächste sichere Boden-X-Position ausgehend von einem relativen Anteil der Levelbreite
        const findSafeGroundX = fraction => {
            let x = Math.round(levelWidth * fraction / 20) * 20 + 10;
            while (!getGroundSegmentAt(x)) x += 20;
            return x
        };

        // Kaffeebecher (Heilung/Motivation), Kontrollpunkte und Hinweisschilder anlegen
        coffeeCups = [.3, .55, .8].map(fraction => ({
            x: findSafeGroundX(fraction),
            y: 138,
            collected: 0
        }));
        checkpoints = [40, findSafeGroundX(.33), findSafeGroundX(.66)];
        signs = [
            [10, theme.startSign || "KMW · " + theme.name.toUpperCase()]
        ];
        for (let x = 620, index = 0; x < levelWidth - 400; x += 820, index++) signs.push([x, theme.signs[index % theme.signs.length]]);
        signs.push([levelWidth - 170, "AUSGANG"]);

        // Optionale Bonus-Strukturen zwischen den Details: Aufzug, Sprungfeder oder bröckelnde Treppe mit Token
        const hasGroundBetween = (fromX, toX) => groundSegments.some(segment => fromX >= segment[0] + 8 && toX <= segment[1] - 8),
            hasHazardBetween = (fromX, toX) => hazards.some(hazard => hazard[0] > fromX - 20 && hazard[0] < toX + 20),
            hasSignBetween = (fromX, toX) => signs.some(sign => sign[0] < toX + 10 && sign[0] + 100 > fromX - 10),
            hasCupBetween = (fromX, toX) => coffeeCups.some(cup => cup.x > fromX - 10 && cup.x < toX + 10),
            // Probiert für eine Struktur mehrere Verschiebungen im Abschnitt und nimmt die erste freie Position
            findFreeX = (centerX, minX, maxX, isFree) => [0, -80, 80, -160, 160].map(offset => centerX + offset).find(x => x >= minX && x <= maxX && isFree(x));
        for (let index = 0; index < bulletCount - 1; index++) {
            const centerX = Math.round((collectibleXPositions[index] + collectibleXPositions[index + 1]) / 40) * 20,
                minX = collectibleXPositions[index] + 90,
                maxX = collectibleXPositions[index + 1] - 190,
                structure = (index + levelIndex) % 3;
            let placedX;
            if (structure == 0 && (placedX = findFreeX(centerX, minX, maxX, x => hasGroundBetween(x - 10, x + 130) && !hasHazardBetween(x - 10, x + 46) && !hasSignBetween(x - 10, x + 130) && !hasCupBetween(x - 10, x + 130))) !== undefined) {
                movingPlatforms.push({ x: placedX, y: 138, w: 36, axis: "y", min: 92, max: 138, speed: .6, dir: -1, dx: 0, dy: 0 });
                platforms.push([placedX + 44, 78, 72]);
                for (let tokenIndex = 0; tokenIndex < 4; tokenIndex++) tokens.push({ x: placedX + 54 + tokenIndex * 16, y: 64, collected: 0 })
            } else if (structure == 1 && (placedX = findFreeX(centerX, minX, maxX, x => hasGroundBetween(x - 10, x + 20) && !hasHazardBetween(x - 10, x + 20) && !hasCupBetween(x - 10, x + 20))) !== undefined) {
                springs.push({ x: placedX, cooldown: 0, anim: 0 });
                platforms.push([placedX + 40, 72, 66]);
                for (let tokenIndex = 0; tokenIndex < 4; tokenIndex++) tokens.push({ x: placedX + 48 + tokenIndex * 14, y: 58, collected: 0 })
            } else if (structure == 2 && (placedX = findFreeX(centerX, minX + 60, maxX, x => !hasSignBetween(x - 60, x + 120))) !== undefined) {
                [[-50, 116], [-4, 100], [42, 84], [88, 100]].forEach(step => {
                    crumblers.push({ x: placedX + step[0], y: step[1], w: 30, state: 0, timer: 0 });
                    tokens.push({ x: placedX + step[0] + 15, y: step[1] - 14, collected: 0 })
                })
            }
        }

        // Level-Zustand und Spieler zurücksetzen
        collectedCount = 0;
        hearts = 3;
        levelScore = 0;
        activeCheckpointX = 40;
        floatingTexts = [];
        particles = [];
        lastHudText = "";
        player = {
            x: 40,
            y: 100,
            vx: 0,
            vy: 0,
            onGround: 0,
            direction: 1,
            invulnerableTimer: 0
        };
    }

    // Blendet eine zeitgesteuerte Banner-Meldung ein
    function showBanner(text, durationMs) {
        bannerElement.textContent = text;
        bannerElement.style.display = "block";
        clearTimeout(bannerTimeoutId);
        bannerTimeoutId = setTimeout(() => bannerElement.style.display = "none", durationMs || 2500)
    }

    // Erzeugt einen nach oben steigenden Hinweistext in der Spielwelt
    const spawnFloatingText = (x, y, text) => floatingTexts.push({
        x,
        y,
        text,
        life: 80
    });

    // Verarbeitet Schaden am Spieler inkl. Unverwundbarkeits-Cooldown und Respawn bei 0 Herzen
    function damagePlayer() {
        if (player.invulnerableTimer > 0) return;
        player.invulnerableTimer = 90;
        player.vy = -3.5;
        hearts--;
        spawnFloatingText(player.x, player.y - 6, getRandomElement(DAMAGE_QUOTES));
        if (hearts < 1) {
            hearts = 3;
            showBanner("Zu viele Arbeitskreise! Kaffee nachgefüllt.", 2500);
            respawnPlayer()
        }
    }

    // Setzt den Spieler an den zuletzt aktivierten Kontrollpunkt zurück
    function respawnPlayer() {
        player.x = activeCheckpointX;
        player.y = 100;
        player.vy = 0;
        player.vx = 0;
        player.riding = null
    }

    // Berechnet den aktuellen Gefahrenzustand (0 = aus, 1 = Vorwarnung, 2 = aktiv/schädlich)
    const getHazardState = hazard => {
        const cycle = (frameTick + hazard[0] * 7) % 200;
        return cycle < 110 ? 0 : cycle < 140 ? 1 : 2
    };

    /* ===== Update ===== */
    // Aktualisiert Physik, Kollisionen, Gegner-KI, Sammelobjekte und Levelziel
    function updateGame() {
        const wasOnGround = player.onGround;
        // Beweglichen Plattformen ihren Schritt machen lassen und den mitfahrenden Spieler mitnehmen
        const previousBottom = player.y + PLAYER_HEIGHT;
        for (const movingPlatform of movingPlatforms) {
            const previousX = movingPlatform.x,
                previousY = movingPlatform.y;
            if (movingPlatform.axis == "x") {
                movingPlatform.x += movingPlatform.dir * movingPlatform.speed;
                if (movingPlatform.x <= movingPlatform.min || movingPlatform.x >= movingPlatform.max) {
                    movingPlatform.x = Math.max(movingPlatform.min, Math.min(movingPlatform.max, movingPlatform.x));
                    movingPlatform.dir *= -1
                }
            } else {
                movingPlatform.y += movingPlatform.dir * movingPlatform.speed;
                if (movingPlatform.y <= movingPlatform.min || movingPlatform.y >= movingPlatform.max) {
                    movingPlatform.y = Math.max(movingPlatform.min, Math.min(movingPlatform.max, movingPlatform.y));
                    movingPlatform.dir *= -1
                }
            }
            movingPlatform.dx = movingPlatform.x - previousX;
            movingPlatform.dy = movingPlatform.y - previousY
        }
        if (player.riding) {
            player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.riding.dx));
            player.y += player.riding.dy;
            player.riding = null
        }
        // Bröckelnde Plattformen: wackeln, fallen herunter und kommen später wieder
        for (const crumbler of crumblers) {
            if (crumbler.state == 1 && --crumbler.timer <= 0) {
                crumbler.state = 2;
                crumbler.timer = 200;
                for (let index = 0; index < 8; index++) particles.push({ x: crumbler.x + crumbler.w * index / 8, y: crumbler.y + 3, vx: (index % 3 - 1) * .5, vy: .5 + (index % 2), life: 30, color: "#9aa0a8" })
            } else if (crumbler.state == 2 && --crumbler.timer <= 0) crumbler.state = 0
        }
        for (const spring of springs) if (spring.cooldown > 0) spring.cooldown--; else if (spring.anim > 0) spring.anim--;
        player.vx = (inputState.right - inputState.left) * 1.7;
        if (player.vx) player.direction = player.vx > 0 ? 1 : -1;

        // Gepufferten Sprung ausführen, sobald der Spieler Bodenkontakt hat
        if (jumpBufferFrames > 0) {
            jumpBufferFrames--;
            if (wasOnGround) {
                player.vy = -5.4;
                jumpBufferFrames = 0
            }
        }

        // Gravitation anwenden und horizontale Bewegung begrenzen
        player.vy = Math.min(6, player.vy + .28);
        player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.vx));

        // Vertikale Bewegung und One-Way-Plattform-Kollision beim Fallen prüfen
        player.y += player.vy;
        player.onGround = 0;
        // Sprungfedern: schleudern den Spieler nach oben
        for (const spring of springs)
            if (spring.cooldown <= 0 && player.vy >= 0 && player.x + 10 > spring.x && player.x < spring.x + 16 && player.y + PLAYER_HEIGHT >= GROUND_Y - 6 && player.y + PLAYER_HEIGHT < GROUND_Y + 8) {
                player.vy = -7.4;
                spring.cooldown = 15;
                spring.anim = 12;
                spawnFloatingText(spring.x - 4, GROUND_Y - 14, "Boing!")
            }
        if (player.vy >= 0) {
            for (const platform of platforms)
                if (player.x + 10 > platform[0] && player.x < platform[0] + platform[2] && previousBottom <= platform[1] + .5 && player.y + PLAYER_HEIGHT >= platform[1]) {
                    player.y = platform[1] - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1
                }
            for (const movingPlatform of movingPlatforms)
                if (player.x + 10 > movingPlatform.x && player.x < movingPlatform.x + movingPlatform.w && previousBottom <= movingPlatform.y - movingPlatform.dy + .5 && player.y + PLAYER_HEIGHT >= movingPlatform.y) {
                    player.y = movingPlatform.y - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1;
                    player.riding = movingPlatform
                }
            for (const crumbler of crumblers)
                if (crumbler.state < 2 && player.x + 10 > crumbler.x && player.x < crumbler.x + crumbler.w && previousBottom <= crumbler.y + .5 && player.y + PLAYER_HEIGHT >= crumbler.y) {
                    player.y = crumbler.y - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1;
                    if (crumbler.state == 0) {
                        crumbler.state = 1;
                        crumbler.timer = 40
                    }
                }
        }

        if (player.invulnerableTimer > 0) player.invulnerableTimer--;

        // Absturz in einen Abgrund prüfen
        if (player.y > 200) {
            player.invulnerableTimer = 0;
            damagePlayer();
            respawnPlayer()
        }

        // Kontrollpunkte freischalten
        for (const checkpointX of checkpoints)
            if (player.x > checkpointX && checkpointX > activeCheckpointX) {
                activeCheckpointX = checkpointX;
                spawnFloatingText(checkpointX, GROUND_Y - 40, "Kontrollpunkt!")
            }

        // Kollision mit aktiven Gefahrenstellen prüfen
        for (const hazard of hazards)
            if (getHazardState(hazard) == 2 && player.x + 10 > hazard[0] && player.x < hazard[0] + 14 && player.y + PLAYER_HEIGHT > GROUND_Y - 44) damagePlayer();

        // Gegner bewegen und Sprung-Angriffe von oben ("Stomp") auswerten
        for (const enemy of enemies) {
            if (!enemy.isAlive) continue;
            const enemyType = enemy.type,
                scale = enemyType.scale,
                width = 16 * scale;
            enemy.x += enemy.direction * enemyType.speed;
            if (enemy.x < enemy.minX || enemy.x + width > enemy.maxX) enemy.direction *= -1;
            if (enemyType.canFly) enemy.y = 108 + Math.sin(frameTick / 25 + enemy.phase) * 14;
            else {
                enemy.vy += .25;
                enemy.y += enemy.vy;
                if (enemy.y >= GROUND_Y - width) {
                    enemy.y = GROUND_Y - width;
                    enemy.vy = 0;
                    if (enemyType.canHop && --enemy.hopCooldown <= 0) {
                        enemy.vy = -4.4;
                        enemy.hopCooldown = 60
                    }
                }
            }
            if (enemyType.tauntMessage && Math.abs(enemy.x - player.x) < 100 && (frameTick + (enemy.phase * 37 | 0)) % 260 == 0) spawnFloatingText(enemy.x - 30, enemy.y - 8, enemyType.tauntMessage);
            if (enemy.invulnerableTimer > 0) {
                enemy.invulnerableTimer--;
                continue
            }
            if (player.x + 10 > enemy.x + 2 && player.x < enemy.x + width - 2 && player.y + PLAYER_HEIGHT > enemy.y + 2 && player.y < enemy.y + width - 2) {
                if (player.vy > 0 && previousBottom <= enemy.y + 6) {
                    enemy.hp--;
                    player.vy = -4.5;
                    enemy.invulnerableTimer = 25;
                    if (enemy.hp < 1) {
                        enemy.isAlive = 0;
                        const gainedPoints = enemyType.points || 100;
                        levelScore += gainedPoints;
                        totalScore += gainedPoints;
                        spawnFloatingText(enemy.x, enemy.y - 12, "+" + gainedPoints + " Pkt.");
                        spawnFloatingText(enemy.x, enemy.y - 4, enemyType.defeatMessage);
                    } else spawnFloatingText(enemy.x, enemy.y - 4, getRandomElement(ENEMY_HIT_QUOTES))
                } else damagePlayer();
            }
        }

        // Sammelobjekte einsammeln und Partikel-Explosion auslösen
        for (const item of collectibles)
            if (!item.collected && player.x + 10 > item.x && player.x < item.x + 12 && player.y + PLAYER_HEIGHT > item.y && player.y < item.y + 14) {
                item.collected = 1;
                collectedCount++;
                for (let index = 0; index < 26; index++) {
                    const angle = Math.random() * 6.28,
                        speed = .6 + Math.random() * 1.8;
                    particles.push({
                        x: item.x + 6,
                        y: item.y + 7,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 1,
                        life: 45,
                        color: index % 3 ? "#ffd84a" : "#fff"
                    })
                }
            }

        // Token einsammeln (Bonuspunkte)
        for (const token of tokens)
            if (!token.collected && player.x + 10 > token.x - 4 && player.x < token.x + 4 && player.y + PLAYER_HEIGHT > token.y - 4 && player.y < token.y + 4) {
                token.collected = 1;
                levelScore += 25;
                totalScore += 25;
                spawnFloatingText(token.x - 6, token.y - 6, "+25");
                for (let index = 0; index < 6; index++) particles.push({ x: token.x, y: token.y, vx: Math.cos(index * 1.05) * 1.2, vy: Math.sin(index * 1.05) * 1.2 - .5, life: 20, color: "#ffd84a" })
            }

        // Kaffeebecher für Motivation/Herzen einsammeln
        for (const cup of coffeeCups)
            if (!cup.collected && player.x + 10 > cup.x && player.x < cup.x + 8 && player.y + PLAYER_HEIGHT > cup.y) {
                cup.collected = 1;
                if (hearts < 3) {
                    hearts++;
                    spawnFloatingText(cup.x, cup.y - 6, "+1 Motivation")
                } else spawnFloatingText(cup.x, cup.y - 6, "Lecker!")
            }

        // Partikelbewegung und Lebensdauer aktualisieren
        particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += .05;
            particle.life--
        });
        particles = particles.filter(particle => particle.life > 0);

        // Ausgangstür am Ende des Levels prüfen (erfordert alle Details des Levels)
        if (player.x > levelWidth - 50) {
            if (collectedCount < collectibles.length) {
                player.x = levelWidth - 52;
                showBanner("Tür verschlossen: Es fehlen noch " + (collectibles.length - collectedCount) + " Details!", 2500)
            } else showLevelCompleteOverlay()
        }
    }

    /* ===== Overlays ===== */
    // Zeigt ein modales Overlay an und pausiert das Spielgeschehen
    function showOverlay(htmlContent, onClose) {
        overlayElement.innerHTML = "<div class=card>" + htmlContent + "</div>";
        overlayElement.style.display = "block";
        isPaused = 1;
        overlayCloseCallback = onClose || null;
        inputState.left = inputState.right = 0
    }

    // Schließt das aktive Overlay und setzt das Spiel fort
    function hideOverlay() {
        overlayElement.style.display = "none";
        isPaused = 0;
        overlayCloseCallback = null
    }

    const renderBulletList = pillar => "<ul>" + pillar.bullets.map(bullet => "<li>" + bullet + "</li>").join("") + "</ul>";

    // Baut das gewählte Level auf und zeigt den Intro-Dialog
    function startLevel(levelIndex) {
        buildLevel(levelIndex);
        const pillar = PILLARS[levelIndex];
        showOverlay("<div class=eb>Level " + (levelIndex + 1) + " von " + LEVEL_COUNT + " · " + pillar.title + "</div><h1>" + LEVEL_THEMES[levelIndex].name + "</h1><p>" + LEVEL_THEMES[levelIndex].introMessage + "</p><p><button id=go>Los geht’s (Enter)</button></p>", () => hideOverlay());
        querySelector("#go").onclick = hideOverlay;
    }

    // Zeigt nach Abschluss eines Levels Punktzahl und inhaltliche Fakten zur Säule
    function showLevelCompleteOverlay() {
        const pillar = PILLARS[currentLevelIndex],
            isLastLevel = currentLevelIndex == LEVEL_COUNT - 1;
        showOverlay(
            "<div class=eb>Level " + (currentLevelIndex + 1) + " geschafft</div>" +
            "<h1>" + pillar.title + "</h1>" +
            "<p class=score-box><strong>Level-Score:</strong> +" + levelScore + " Punkte &nbsp;|&nbsp; <strong>Gesamt-Score:</strong> " + totalScore + " Punkte</p>" +
            "<h2>" + pillar.summary + "</h2>" +
            renderBulletList(pillar) +
            "<p><button id=nx>" + (isLastLevel ? "Zum Finale" : "Weiter zu Level " + (currentLevelIndex + 2)) + " (Enter)</button></p>",
            () => isLastLevel ? showGameCompleteOverlay() : startLevel(currentLevelIndex + 1)
        );
        querySelector("#nx").onclick = overlayCloseCallback;
    }

    // Zeigt den Abschlussbildschirm nach dem letzten Level
    function showGameCompleteOverlay() {
        showOverlay(
            "<div class=eb>Rundgang abgeschlossen</div>" +
            "<h1>KAI hat seinen Rundgang durch die Geschichte der KMW und ihrer Anlagen abgeschlossen</h1>" +
            "<p class=score-box>🏆 <strong>Finaler Score: " + totalScore + " Punkte</strong></p>" +
            "<ol>" + PILLARS.map(pillar => "<li><b>" + pillar.title + "</b>: " + pillar.summary + "</li>").join("") + "</ol>" +
            "<p><button id=ag>Nochmal spielen</button></p>"
        );
        querySelector("#ag").onclick = showTitleScreen;
    }

    // Erzeugt ein kleines Data-URL-Vorschaubild eines Gegners für die Titelgalerie
    function createEnemyPreviewDataUrl(enemyType) {
        const previewCanvas = document.createElement("canvas");
        previewCanvas.width = 16;
        previewCanvas.height = 16;
        const previewCtx = previewCanvas.getContext("2d");
        enemyType.rows.forEach((row, rowIndex) => {
            for (let colIndex = 0; colIndex < row.length; colIndex++) {
                const color = enemyType.palette[row[colIndex]];
                if (color) {
                    previewCtx.fillStyle = color;
                    previewCtx.fillRect(colIndex, rowIndex, 1, 1);
                }
            }
        });
        return previewCanvas.toDataURL();
    }

    // Erzeugt ein Data-URL-Vorschaubild von KAI für den Startbildschirm
    function createPlayerPreviewDataUrl() {
        const previewCanvas = document.createElement("canvas");
        previewCanvas.width = 12;
        previewCanvas.height = 17;
        const previewCtx = previewCanvas.getContext("2d");
        PLAYER_FRAME_IDLE.forEach((row, rowIndex) => {
            for (let colIndex = 0; colIndex < row.length; colIndex++) {
                const color = PLAYER_PALETTE[row[colIndex]];
                if (color) {
                    previewCtx.fillStyle = color;
                    previewCtx.fillRect(colIndex, rowIndex, 1, 1);
                }
            }
        });
        return previewCanvas.toDataURL();
    }

    // Zeigt den Startbildschirm inklusive Gegnerübersicht und Steuerungshinweisen
    function showTitleScreen() {
        totalScore = 0;
        buildLevel(0);
        const enemyGalleryHtml = "<div class=enemy-gallery>" + ENEMY_TYPES.map(enemyType =>
            "<div class=enemy-card>" +
                "<img src='" + createEnemyPreviewDataUrl(enemyType) + "' alt='" + enemyType.name + "'>" +
                "<div class=enemy-info>" +
                    "<strong>" + enemyType.name + "</strong>" +
                    "<span>" + enemyType.points + " Pkt" + (enemyType.maxHp > 1 ? " · " + enemyType.maxHp + " ♡" : "") + "</span>" +
                "</div>" +
            "</div>"
        ).join("") + "</div>";

        showOverlay(
            "<div class=eb>Das Abenteuer KMW</div>" +
            "<h1>KAI unter Strom ⚡</h1>" +
            "<h2>Begleite KAI durch die Anlagen und Baustellen der KMW</h2>" +
            "<img src='" + createPlayerPreviewDataUrl() + "' alt='Kai im Blaumann' style='width:36px;height:51px;image-rendering:pixelated;flex-shrink:0'>" +
            "<p>Von der Stromerzeugung anno 1899 über unsere konventionellen Kraftwerke, das MHKW und das Rechenzentrum bis zur Baustelle des Campus und eine mögliche Zukunft unseres Standorts im Jahr 2050: Jedes Level stellt dir ein weiteres Puzzleteil der KMW vor.</p>" +
            "<p>Deine Gegner sind:</p>" +
            enemyGalleryHtml +
            "<p>Springe sie von oben an. Meide Abgründe, Dampf, Flammen und Funken. Nutze Fähren und Aufzüge, hüpfe über bröckelnde Plattformen und Sprungfedern und sammle Token für Bonuspunkte.</p>" +
            "<p>🕹 <small>Laufe mit den Pfeiltasten, springe mit der Leertaste.</small></p>" +
            "<p><button id=go>Schicht beginnen (Enter)</button></p>",
            () => startLevel(0)
        );
        querySelector("#go").onclick = () => startLevel(0);
    }

    /* ===== Zeichnen ===== */
    // Wiederholt Hintergrund-Elemente mit Parallax-Versatz im sichtbaren Bereich
    function drawParallaxLayer(spacing, parallaxFactor, cameraX, drawCallback) {
        const startIndex = Math.floor((cameraX * parallaxFactor - 130) / spacing);
        for (let index = startIndex; index < startIndex + Math.ceil(480 / spacing) + 2; index++) drawCallback(Math.abs(index), index * spacing - cameraX * parallaxFactor)
    }

    // Zeichnet eine animierte Windkraftanlage mit drei rotierenden Rotorblättern
    function drawWindTurbine(baseX, hubY, bladeRadius, phaseOffset) {
        drawRect("#eee", baseX, hubY, 2, GROUND_Y - hubY);
        context.strokeStyle = "#fff";
        context.lineWidth = 1;
        context.beginPath();
        for (let bladeIndex = 0; bladeIndex < 3; bladeIndex++) {
            const angle = frameTick / 40 + phaseOffset + bladeIndex * 2.09;
            context.moveTo(baseX + 1, hubY);
            context.lineTo(baseX + 1 + Math.cos(angle) * bladeRadius, hubY + Math.sin(angle) * bladeRadius)
        }
        context.stroke()
    }

    /* ===== Level "Die Vergangenheit" (1899): Kohlekraftwerk mit Dampfmaschine ===== */
    function drawSmoke(baseX, baseY, seed, strength) {
        for (let puffIndex = 0; puffIndex < 6; puffIndex++) {
            const age = (frameTick / 2 + puffIndex * 22 + seed * 13) % 132,
                size = 5 + age / 9;
            drawRect("rgba(34,27,24," + (strength - age / 260).toFixed(2) + ")", baseX + age * .35 + Math.sin(age / 12 + seed) * 2 - size / 2, baseY - age * .45 - size / 2, size, size * .8)
        }
    }

    // Zeichnet ein rotierendes Schwungrad samt Pleuelstange und Kreuzkopf
    function drawFlywheel(centerX, centerY, radius) {
        const angle = frameTick / 14;
        context.strokeStyle = "#1e1a18";
        context.lineWidth = 3;
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, 6.2832);
        context.stroke();
        context.strokeStyle = "#4a403a";
        context.lineWidth = 1;
        context.beginPath();
        for (let spokeIndex = 0; spokeIndex < 6; spokeIndex++) {
            context.moveTo(centerX, centerY);
            context.lineTo(centerX + Math.cos(angle + spokeIndex * 1.047) * radius, centerY + Math.sin(angle + spokeIndex * 1.047) * radius)
        }
        context.stroke();
        // Pleuelstange mit Kreuzkopf
        const pinX = centerX + Math.cos(angle) * (radius * .6),
            pinY = centerY + Math.sin(angle) * (radius * .6),
            crossheadX = centerX - radius * 2 + Math.cos(angle) * (radius * .6);
        context.strokeStyle = "#b8ab98";
        context.beginPath();
        context.moveTo(pinX, pinY);
        context.lineTo(crossheadX, centerY);
        context.stroke();
        drawRect("#8c8274", crossheadX - 3, centerY - 3, 6, 6);
        drawRect("#c9a040", centerX - 2, centerY - 2, 4, 4)
    }

    // Mehrstufiger Parallax-Hintergrund für das historische Level 1899
    function drawPastBackground(cameraX) {
        // fahle Sonne hinter dem Smog
        drawCircle("#ecdcae", 250, 34, 11);
        drawRect("rgba(120,98,74,.45)", 0, 24, 320, 16);
        // Ebene 1: Stadtsilhouette mit Giebeldächern und Kirchturm
        drawParallaxLayer(160, .25, cameraX, (index, screenX) => {
            const variant = index % 4,
                top = 106 + variant * 4;
            drawRect("#8a7762", screenX, top, 56, 150 - top);
            for (let step = 0; step < 9; step++) drawRect("#55453a", screenX - 2 + step * 3, top - 2 * (step + 1), 60 - step * 6, 2);
            drawRect(index % 2 ? "#d9a844" : "#4a3c30", screenX + 10, top + 8, 6, 8);
            drawRect("#4a3c30", screenX + 36, top + 8, 6, 8);
            if (variant == 3) {
                drawRect("#6e5d4d", screenX + 62, 62, 14, 88);
                for (let step = 0; step < 10; step++) drawRect("#55453a", screenX + 62 + step * .7, 59 - step * 3, 14 - step * 1.4, 3)
            }
        });
        // Ebene 2: Backstein-Schornsteine mit dichtem Rauch
        drawParallaxLayer(260, .45, cameraX, (index, screenX) => {
            const chimneyTop = 24 + (index % 3) * 14;
            drawRect("#7a3d2e", screenX, chimneyTop, 12, 150 - chimneyTop);
            drawRect("#5d2e22", screenX - 1, chimneyTop - 2, 14, 4);
            for (let bandY = chimneyTop + 14; bandY < 140; bandY += 22) drawRect("#5d2e22", screenX, bandY, 12, 2);
            drawSmoke(screenX + 6, chimneyTop - 2, index, .62)
        });
        // Ebene 3: Maschinenhaus mit Schwungrad, Rundbogenfenstern und Schriftzug
        drawParallaxLayer(380, .6, cameraX, (index, screenX) => {
            drawRect("#8c4b3a", screenX, 78, 150, 72);
            drawRect("#4a3a34", screenX - 4, 72, 158, 6);
            drawRect("#6e3a2d", screenX, 80, 150, 2);
            for (let windowIndex = 0; windowIndex < 3; windowIndex++) {
                const windowX = screenX + 10 + windowIndex * 26,
                    isFlicker = ((frameTick >> 3) + windowIndex + index) % 11 == 0;
                drawRect("#2a1e18", windowX, 94, 14, 28);
                drawRect("#2a1e18", windowX + 2, 92, 10, 2);
                drawRect(isFlicker ? "#f2c04e" : "#d99a30", windowX + 2, 96, 10, 24)
            }
            drawRect("#1c1512", screenX + 92, 88, 50, 62);
            drawRect("#1c1512", screenX + 96, 84, 42, 4);
            drawFlywheel(screenX + 122, 124, 18);
            context.fillStyle = "#e6d3a3";
            context.font = "bold 6px Arial";
            context.fillText("ELEKTRICITÄTSWERK", screenX + 8, 88);
            drawRect("#5a4a40", screenX + 140, 40, 8, 38);
            drawSmoke(screenX + 144, 40, index + 3, .5)
        });
        // Smogschleier
        drawRect("rgba(110,90,60,.14)", 0, 0, 320, 150);
        // Ebene 4: Vordergrund mit Kohlehalde, Kohlenwagen und Gaslaterne
        drawParallaxLayer(300, .85, cameraX, (index, screenX) => {
            const variant = index % 3;
            if (variant == 0) {
                for (let row = 0; row < 10; row++) drawRect("#1a1512", screenX + row * 3.5, 147 - row * 3, 80 - row * 7, 3);
                for (let glint = 0; glint < 4; glint++) drawRect("#5a5048", screenX + 14 + glint * 12, 140 - glint * 4, 2, 1)
            } else if (variant == 1) {
                drawRect("#3a322c", screenX - 10, 147, 110, 2);
                drawRect("#4a3a30", screenX, 132, 50, 14);
                drawRect("#2a2018", screenX, 132, 50, 2);
                for (let lump = 0; lump < 6; lump++) drawRect("#14100d", screenX + 2 + lump * 8, 127 - (lump % 2) * 2, 8, 6);
                drawRect("#222", screenX + 6, 143, 7, 7);
                drawRect("#222", screenX + 36, 143, 7, 7)
            } else {
                const isFlicker = ((frameTick >> 3) + index) % 13 == 0;
                drawRect("#2a2420", screenX + 10, 104, 2, 46);
                drawRect("#2a2420", screenX + 7, 98, 8, 7);
                drawRect(isFlicker ? "#ffe9a8" : "#ffd77a", screenX + 9, 100, 4, 4);
                drawRect("rgba(255,210,120,.10)", screenX - 4, 90, 30, 26);
                drawRect("rgba(255,210,120,.12)", screenX + 2, 95, 18, 16)
            }
        });
        // aufsteigende Funken und Ruß
        for (let emberIndex = 0; emberIndex < 12; emberIndex++) {
            const emberX = (emberIndex * 53 + frameTick * .3) % 320,
                emberY = 150 - (frameTick * .4 + emberIndex * 37) % 120;
            drawRect(emberIndex % 3 ? "#ff8a30" : "#2a211b", emberX, emberY, 1, 1)
        }
    }

/* ===== Level "Die Zukunft" (2050): Fusionskraftwerke & fliegende Autos ===== */
    function drawFutureBackground(cameraX) {
        // Sterne & entfernter Mond/Planet
        for (let starIndex = 0; starIndex < 28; starIndex++) {
            const starX = (starIndex * 73 + Math.floor(cameraX * .05)) % 320,
                starY = (starIndex * 29) % 75;
            if (((frameTick >> 4) + starIndex) % 9 !== 0) {
                drawRect(starIndex % 3 ? "#a8dadc" : "#ffffff", starX, starY, 1, 1);
            }
        }
        drawCircle("rgba(0, 240, 255, 0.12)", 265, 32, 18);
        drawCircle("#b8f2ff", 265, 32, 10);

        // Ebene 1: Entfernte futuristische Megastadt-Skyline (Parallax 0.25)
        drawParallaxLayer(140, .25, cameraX, (index, screenX) => {
            const variant = index % 3,
                height = 55 + variant * 18,
                top = 150 - height;
            // Hochhauskörper
            drawRect("#14223d", screenX, top, 36, height);
            drawRect("#1d3258", screenX + 2, top + 2, 10, height - 2);
            // Antenne / Spitze
            drawRect("#00f0ff", screenX + 17, top - 14, 2, 14);
            drawRect("#ff2a85", screenX + 16, top - 16, 4, 2);
            // Leuchtende vertikale Fensterbänder
            for (let wy = top + 8; wy < 142; wy += 8) {
                drawRect((wy + index) % 16 === 0 ? "#00f0ff" : "#3a6ea5", screenX + 6, wy, 24, 2);
            }
            // Futuristische Kuppel auf jedem 3. Gebäude
            if (variant === 2) {
                drawCircle("rgba(0, 240, 255, 0.25)", screenX + 68, 128, 22);
                drawRect("#1b3156", screenX + 46, 128, 44, 22);
                drawRect("#00f0ff", screenX + 46, 128, 44, 2);
            }
        });

        // Ebene 2: Fusionskraftwerke mit Torus-Kuppeln & pulsierendem Plasmakern (Parallax 0.5)
        drawParallaxLayer(320, .5, cameraX, (index, screenX) => {
            // Hauptgebäude des Fusionsreaktors
            drawRect("#1e2d4a", screenX, 86, 130, 64);
            drawRect("#2c4268", screenX - 4, 82, 138, 4);
            // Kühl- & Energietürme
            drawRect("#263859", screenX + 104, 44, 18, 106);
            drawRect("#00f0ff", screenX + 104, 52, 18, 2);
            drawRect("#00f0ff", screenX + 104, 68, 18, 2);

            // Gläserne Reaktorkammer mit pulsierendem Plasma-Torus
            drawRect("#0b1326", screenX + 16, 94, 72, 42);
            const pulse = Math.sin(frameTick / 8 + index) * 2;
            drawCircle("rgba(0, 240, 255, 0.25)", screenX + 52, 115, 16 + pulse);
            drawCircle("rgba(255, 42, 133, 0.45)", screenX + 52, 115, 11);
            drawCircle("#ffffff", screenX + 52, 115, 5);
            // Magnetspulen-Ringe
            drawRect("#5c7cfa", screenX + 26, 94, 4, 42);
            drawRect("#5c7cfa", screenX + 50, 94, 4, 42);
            drawRect("#5c7cfa", screenX + 74, 94, 4, 42);

            // Leuchtschrift
            context.fillStyle = "#00f0ff";
            context.font = "bold 6px Arial";
            context.fillText("KMW FUSION", screenX + 28, 90);
        });

        // Ebene 3: Fliegende Autos in verschiedenen Höhen & Richtungen
        for (let carIndex = 0; carIndex < 7; carIndex++) {
            const goesRight = carIndex % 2 === 0,
                speed = 1.1 + (carIndex % 3) * 0.45,
                laneY = 36 + (carIndex * 15) % 68 + Math.round(Math.sin(frameTick / 16 + carIndex) * 2),
                span = 460,
                rawX = ((frameTick * speed + carIndex * 95) % span) - 70,
                carX = goesRight ? rawX : (320 - rawX),
                bodyColor = carIndex % 3 === 0 ? "#e6edf3" : carIndex % 3 === 1 ? "#ff2a85" : "#ffd33d";

            // Antriebs-Leuchtspur (Schweif)
            drawRect("rgba(0, 240, 255, 0.35)", goesRight ? carX - 14 : carX + 14, laneY + 2, 14, 2);
            drawRect("rgba(0, 240, 255, 0.15)", goesRight ? carX - 24 : carX + 28, laneY + 2, 10, 1);

            // Karosserie & Cockpit-Kuppel
            drawRect(bodyColor, carX, laneY + 1, 14, 4);
            drawRect("#00f0ff", carX + 3, laneY - 1, 8, 2);
            // Scheinwerfer / Rücklicht
            drawRect(goesRight ? "#ffffff" : "#ff2a85", goesRight ? carX + 13 : carX, laneY + 2, 2, 2);
            // Schwebetriebwerke unten
            drawRect("#00f0ff", carX + 2, laneY + 5, 3, 1);
            drawRect("#00f0ff", carX + 9, laneY + 5, 3, 1);
        }

        // Ebene 4: Vordergrund-Leitplanken & Energie-Pylone (Parallax 0.85)
        drawParallaxLayer(280, .85, cameraX, (index, screenX) => {
            drawRect("#1c2b45", screenX, 126, 6, 24);
            drawRect("#00f0ff", screenX + 1, 128, 4, 4);
            drawRect("rgba(0, 240, 255, 0.3)", screenX + 6, 130, 60, 1);
        });
    }
    
    // Wählt und zeichnet den Himmel sowie die levelabhängige Hintergrundkulisse
    function drawBackground(cameraX) {
        const theme = LEVEL_THEMES[currentLevelIndex],
            skyColors = theme.skyColors,
            sceneIndex = currentLevelIndex - 1,
            accentColors = ["#e84a5f", "#ff9f1c", "#2ec4b6", "#8cb81f", "#3a86ff", "#9b5de5"];
        drawRect(skyColors[0], 0, 0, 320, 60);
        drawRect(skyColors[1], 0, 60, 320, 50);
        drawRect(skyColors[2], 0, 110, 320, 40);
        if (sceneIndex < 0) drawPastBackground(cameraX);
        if (sceneIndex == 6) drawFutureBackground(cameraX);
        // Level 2: Konventionelle Kraftwerke (Rhein, Schiff, Windräder, Anlagen)
        if (sceneIndex == 0) {
            drawRect("#3f7fb5", 0, 128, 320, 22);
            for (let x = 0; x < 340; x += 18) drawRect("#8cc4f0", x + ((frameTick >> 4) % 18), 134 + (x / 18 % 3 | 0) * 4, 6, 1);
            const shipX = ((frameTick / 4) % 1400) - 100;
            drawRect("#c33", shipX, 119, 24, 6);
            drawRect("#eee", shipX + 14, 112, 7, 7);
            drawParallaxLayer(210, .3, cameraX, (index, screenX) => drawWindTurbine(screenX, 56, 17, index));
            drawParallaxLayer(190, .6, cameraX, (index, screenX) => {
                const buildingVariant = index % 3;
                if (buildingVariant == 0) {
                    drawRect("#dfe6ee", screenX, 66, 54, 84);
                    drawRect("#c8d2de", screenX + 2, 62, 50, 4);
                    drawRect("#4b5262", screenX, 100, 54, 6);
                    drawRect("#d52b2b", screenX, 108, 54, 2)
                } else if (buildingVariant == 1) {
                    drawRect("#8a96a4", screenX, 88, 96, 62);
                    drawRect("#6c7888", screenX, 84, 96, 4);
                    for (let windowIndex = 0; windowIndex < 5; windowIndex++) drawRect("#bfe0ff", screenX + 6 + windowIndex * 18, 96, 10, 12);
                    drawRect("#aab", screenX + 100, 28, 10, 122);
                    drawRect("#d33", screenX + 100, 28, 10, 5);
                    drawRect("#d33", screenX + 100, 44, 10, 5)
                } else {
                    drawRect("#7a8694", screenX, 96, 80, 54);
                    for (let pipeIndex = 0; pipeIndex < 10; pipeIndex++) {
                        drawRect("#556", screenX + 4 + pipeIndex * 7, 78, 3, 18);
                        drawRect("#889", screenX + 4 + pipeIndex * 7, 76, 3, 2)
                    }
                }
            });
        }
        // Level 3: Müllheizkraftwerk (Kran, Rauch, Müllberge)
        if (sceneIndex == 1) {
            drawRect("#552a30", 0, 120, 320, 30);
            drawParallaxLayer(200, .6, cameraX, (index, screenX) => {
                drawRect("#2a2030", screenX, 70, 90, 80);
                for (let row = 0; row < 3; row++)
                    for (let col = 0; col < 5; col++) drawRect((((frameTick >> 4) + row + col + index) % 6) ? "#ffb040" : "#f60", screenX + 6 + col * 16, 78 + row * 20, 8, 10);
                drawRect("#3a2a30", screenX + 98, 24, 12, 126);
                drawRect("#a22", screenX + 98, 24, 12, 4);
                for (let smokeIndex = 0; smokeIndex < 3; smokeIndex++) drawRect("rgba(40,30,40,.6)", screenX + 94 + Math.sin(frameTick / 25 + smokeIndex) * 5, 12 - smokeIndex * 8, 18, 9);
                drawRect("#555", screenX - 20, 50, 150, 4);
                const craneX = screenX + Math.sin(frameTick / 50 + index) * 45 + 45;
                drawRect("#e8b020", craneX, 46, 14, 9);
                drawRect("#222", craneX + 7, 55, 1, 30 + Math.sin(frameTick / 20) * 4);
                drawRect("#444", craneX + 2, 84 + Math.sin(frameTick / 20) * 4, 10, 6);
                drawRect("#5a4030", screenX + 112, 126, 56, 24);
                drawRect("#6a4a34", screenX + 120, 118, 40, 8);
                drawRect("#7a5a40", screenX + 130, 112, 20, 6)
            });
        }
        // Level 4: Rechenzentrum Green Rocks (nüchterne Serverhalle: Racks, Kabeltrassen, Kühlung)
        if (sceneIndex == 2) {
            // LED-Farbe eines Server-Einschubs: überwiegend grün, selten aus oder gelb
            const serverLed = seed => {
                const v = (seed * 37 + (frameTick >> 3) * (seed % 3 + 1)) % 29;
                return v < 1 ? "#ffb020" : v < 4 ? "#16301f" : v < 6 ? "#3a9ad9" : "#3ddc84"
            };
            // Hallenwand und Decke
            drawRect("#0d1218", 0, 0, 320, 24);
            drawRect("#141b23", 0, 24, 320, 96);
            drawRect("#1a232d", 0, 120, 320, 30);
            // Deckenleuchten mit schwachem Lichtkegel
            drawParallaxLayer(70, .3, cameraX, (index, screenX) => {
                drawRect("rgba(190,220,255,.05)", screenX - 6, 16, 52, 60);
                drawRect("#cfe4f8", screenX, 14, 40, 2)
            });
            // Hintere Rack-Reihe (dunkel, weit entfernt)
            drawParallaxLayer(104, .4, cameraX, (index, screenX) => {
                for (let rack = 0; rack < 4; rack++) {
                    const rackX = screenX + rack * 26;
                    drawRect("#10161d", rackX, 84, 24, 66);
                    drawRect("#19222c", rackX, 84, 24, 2);
                    for (let unit = 0; unit < 5; unit++) drawRect(serverLed(index * 11 + rack * 5 + unit) , rackX + 3, 91 + unit * 12, 2, 1)
                }
            });
            // Kabeltrassen unter der Decke mit Kühlleitungen
            drawRect("#2a323b", 0, 30, 320, 5);
            drawRect("#1f5f82", 0, 36, 320, 2);
            drawRect("#7a3a3a", 0, 38, 320, 1);
            drawParallaxLayer(12, .6, cameraX, (index, screenX) => drawRect("#3a444f", screenX, 30, 1, 5));
            // Vordere Rack-Reihen und Kühleinheiten
            drawParallaxLayer(150, .6, cameraX, (index, screenX) => {
                if (index % 3 == 2) {
                    // Kühleinheit (CRAH) mit Ventilator und Rohranschluss zur Decke
                    drawRect("#6c7885", screenX, 80, 46, 70);
                    drawRect("#8a96a3", screenX, 80, 46, 3);
                    drawRect("#4d5864", screenX + 4, 88, 38, 54);
                    drawRect("#12181f", screenX + 8, 94, 30, 30);
                    const fanPhase = (frameTick >> 2) & 1;
                    drawRect(fanPhase ? "#46515d" : "#3a444f", screenX + 22, 96, 2, 26);
                    drawRect(fanPhase ? "#3a444f" : "#46515d", screenX + 10, 108, 26, 2);
                    drawRect("#2a8fb8", screenX + 40, 38, 4, 42);
                    drawRect("#2a8fb8", screenX + 40, 76, 8, 3);
                    drawRect("#3ddc84", screenX + 8, 130, 3, 3);
                    drawRect("#0d1218", screenX + 14, 130, 22, 6)
                } else {
                    // Rack-Reihe mit Einschüben und Status-LEDs
                    for (let rack = 0; rack < 5; rack++) {
                        const rackX = screenX + rack * 28;
                        drawRect("#2b3540", rackX, 64, 26, 86);
                        drawRect("#3e4a57", rackX, 64, 26, 2);
                        drawRect("#171e26", rackX + 2, 67, 22, 80);
                        for (let unit = 0; unit < 6; unit++) {
                            const unitY = 69 + unit * 13;
                            drawRect("#252f3a", rackX + 3, unitY, 20, 10);
                            drawRect("#10161d", rackX + 7, unitY + 3, 10, 1);
                            drawRect("#10161d", rackX + 7, unitY + 6, 10, 1);
                            drawRect(serverLed(index * 17 + rack * 7 + unit), rackX + 4, unitY + 2, 2, 2);
                            drawRect(serverLed(index * 13 + rack * 5 + unit + 3), rackX + 4, unitY + 6, 2, 2)
                        }
                    }
                    if (index % 3 == 1) {
                        // Wandschild mit dezentem KMW-Grün
                        drawRect("#0d1218", screenX + 6, 46, 62, 11);
                        drawRect("#7fb523", screenX + 6, 46, 2, 11);
                        context.fillStyle = "#cfd8e0";
                        context.font = "bold 7px Arial";
                        context.fillText("GREEN ROCKS", screenX + 12, 54)
                    }
                }
            });
            // Bodenlicht im Kaltgang
            drawRect("rgba(60,150,220,.07)", 0, 136, 320, 14)
        }
        // Level 5: Windpark (Hügelkette, Windräder, Trafohäuschen)
        if (sceneIndex == 3) {
            for (let x = 0; x < 320; x += 4) {
                const hillHeight = 22 + Math.sin((x + cameraX * .3) * .03) * 10;
                drawRect("#6fa84a", x, 150 - hillHeight, 4, hillHeight)
            }
            drawParallaxLayer(170, .5, cameraX, (index, screenX) => drawWindTurbine(screenX, 38, 28, index));
            drawParallaxLayer(420, .8, cameraX, (index, screenX) => {
                drawRect("#889", screenX, 118, 26, 32);
                drawRect("#fd3", screenX + 10, 110, 6, 8);
                drawRect("#556", screenX + 4, 124, 18, 4)
            });
        }
        // Level 6: Baustelle Campus (Rohbau, Kran, Baucontainer)
        if (sceneIndex == 4) {
            drawParallaxLayer(260, .6, cameraX, (index, screenX) => {
                for (let row = 0; row < 4; row++) drawRect("#9aa0a8", screenX, 50 + row * 26, 120, 4);
                for (let col = 0; col < 4; col++) drawRect("#8a9098", screenX + col * 38, 50, 4, 100);
                drawRect("#4b5262", screenX + 10, 34, 74, 12);
                context.fillStyle = "#fff";
                context.font = "bold 8px Arial";
                context.fillText("CAMPUS", screenX + 22, 43)
            });
            drawParallaxLayer(520, .7, cameraX, (index, screenX) => {
                drawRect("#e8b020", screenX + 130, 10, 5, 140);
                drawRect("#e8b020", screenX + 60, 10, 110, 4);
                const cableLength = 30 + Math.sin(frameTick / 40 + index) * 8;
                drawRect("#444", screenX + 90, 14, 1, cableLength);
                drawRect("#e8b020", screenX + 86, 14 + cableLength, 9, 5)
            });
            drawParallaxLayer(300, .9, cameraX, (index, screenX) => {
                drawRect("#3a86ff", screenX + 20, 138, 34, 12);
                drawRect("#e84a5f", screenX + 60, 138, 34, 12);
                drawRect("#2ec4b6", screenX + 40, 126, 34, 12)
            });
        }
        // Level 7: Batteriespeicher (Industrieanlage: Gittermasten, Container, Zaun, Trafo, Flutlicht)
        if (sceneIndex == 5) {
            // Dunstband am Horizont
            drawRect("rgba(150,165,180,.12)", 0, 100, 320, 50);
            // Gittermasten mit Leiterseilen (weit hinten)
            drawParallaxLayer(300, .4, cameraX, (index, screenX) => {
                drawRect("#20262d", screenX, 46, 3, 104);
                drawRect("#20262d", screenX - 18, 54, 39, 2);
                drawRect("#20262d", screenX - 12, 70, 27, 2);
                for (let brace = 0; brace < 6; brace++) drawRect("#2c333b", screenX - 2 + (brace % 2) * 3, 80 + brace * 12, 3, 2);
                context.strokeStyle = "#1a1f25";
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(screenX - 17, 56);
                context.quadraticCurveTo(screenX + 150, 82, screenX + 283, 56);
                context.stroke()
            });
            // Flutlichtmasten
            drawParallaxLayer(420, .5, cameraX, (index, screenX) => {
                for (let beam = 0; beam < 5; beam++) drawRect("rgba(255,240,180,.035)", screenX - 8 - beam * 3, 40 + beam * 12, 19 + beam * 6, 12);
                drawRect("#3a424a", screenX, 40, 3, 110);
                drawRect("#262c33", screenX - 8, 34, 19, 5);
                for (let lamp = 0; lamp < 3; lamp++) drawRect("#f0e6b4", screenX - 6 + lamp * 6, 38, 4, 2)
            });
            // Batteriecontainer (Wellblech, Klimageräte auf dem Dach)
            drawParallaxLayer(130, .6, cameraX, (index, screenX) => {
                drawRect("#7a848e", screenX, 118, 104, 32);
                drawRect("#a0a9b2", screenX, 118, 104, 2);
                drawRect("#4b535b", screenX, 147, 104, 3);
                for (let rib = 0; rib < 25; rib++) drawRect("#6a747d", screenX + 2 + rib * 4, 121, 1, 24);
                drawRect("#3f464e", screenX + 51, 119, 2, 28);
                drawRect("#2a3038", screenX + 44, 130, 3, 5);
                drawRect("#2a3038", screenX + 57, 130, 3, 5);
                drawRect("#c0651a", screenX, 143, 104, 2);
                drawRect("#2a3038", screenX + 8, 124, 12, 8);
                drawRect(((frameTick >> 5) + index) % 5 ? "#3ddc84" : "#e0a020", screenX + 10, 126, 2, 2);
                drawRect("#16301f", screenX + 14, 126, 2, 2);
                drawRect("#b8921a", screenX + 84, 124, 12, 9);
                drawRect("#222", screenX + 86, 127, 8, 1);
                drawRect("#222", screenX + 86, 129, 8, 1);
                if (index % 2) {
                    drawRect("#8c969f", screenX + 10, 96, 84, 22);
                    drawRect("#aab3bb", screenX + 10, 96, 84, 2);
                    for (let fan = 0; fan < 3; fan++) {
                        drawRect("#262c33", screenX + 18 + fan * 26, 101, 14, 13);
                        drawRect((frameTick >> 2) & 1 ? "#58626c" : "#444c55", screenX + 24 + fan * 26, 102, 2, 11);
                        drawRect((frameTick >> 2) & 1 ? "#444c55" : "#58626c", screenX + 19 + fan * 26, 107, 12, 2)
                    }
                    drawRect("#3a424a", screenX + 96, 100, 3, 18)
                }
            });
            // Maschendrahtzaun
            drawParallaxLayer(24, .8, cameraX, (index, screenX) => {
                drawRect("#2e343b", screenX, 126, 2, 24);
                drawRect("#2e343b", screenX, 126, 24, 1);
                drawRect("#2e343b", screenX, 148, 24, 1);
                for (let mesh = 0; mesh < 7; mesh++) drawRect("rgba(170,180,190,.16)", screenX + 3 + mesh * 3, 127, 1, 21)
            });
            // Leistungstransformator (Kühlrippen, Ausdehnungsgefäß, Durchführungen)
            drawParallaxLayer(340, .9, cameraX, (index, screenX) => {
                drawRect("#48505a", screenX, 126, 36, 24);
                drawRect("#5a646e", screenX + 3, 118, 30, 8);
                drawRect("#39414a", screenX, 126, 36, 2);
                for (let fin = 0; fin < 8; fin++) drawRect("#343b43", screenX + 3 + fin * 4, 130, 2, 18);
                for (let bushing = 0; bushing < 3; bushing++) {
                    drawRect("#9a9078", screenX + 5 + bushing * 12, 104, 4, 14);
                    drawRect("#b3a98f", screenX + 4 + bushing * 12, 108, 6, 2);
                    drawRect("#b3a98f", screenX + 4 + bushing * 12, 113, 6, 2);
                    drawRect("#2a3038", screenX + 5 + bushing * 12, 102, 4, 2)
                }
            });
        }
    }

    // Zeichnet ein animiertes Sammelobjekt (Detail-Marke) mit Lichtkegel, Glühen und Funken
    function drawCollectible(x, y, itemIndex) {
        const bobOffset = Math.round(Math.sin(frameTick / 12 + itemIndex) * 2),
            centerX = x + 6,
            centerY = y + bobOffset + 7,
            glowAlpha = .18 + .12 * Math.sin(frameTick / 9);
        drawRect("rgba(255,240,150,.10)", centerX - 9, 0, 18, centerY);
        drawRect("rgba(255,240,150,.14)", centerX - 4, 0, 8, centerY);
        drawCircle("rgba(255,230,120," + glowAlpha + ")", centerX, centerY, 13);
        drawCircle("#a87d12", centerX, centerY, 9);
        drawCircle("#ffd84a", centerX, centerY, 8);
        drawCircle("#d52b2b", centerX, centerY, 6);
        drawRect("rgba(255,255,255,.6)", centerX - 5, centerY - 5, 3, 2);
        context.fillStyle = "#fff";
        context.font = "bold 9px Arial";
        context.fillText(itemIndex + 1, centerX - 2.5 * String(itemIndex + 1).length, centerY + 3.5);
        for (let sparkleIndex = 0; sparkleIndex < 4; sparkleIndex++) {
            const angle = frameTick / 15 + sparkleIndex * 1.57;
            drawRect("#fff", centerX + Math.cos(angle) * 14, centerY + Math.sin(angle) * 11, 2, 2)
        }
    }

    // Rendert einen kompletten Frame inklusive Kamera, Boden, Plattformen, Entitäten und HUD
    function renderFrame() {
        frameTick++;
        // Kamera dem Spieler mit horizontalem Offset folgen lassen und an Levelgrenzen klemmen
        const cameraX = Math.max(0, Math.min(levelWidth - 320, Math.round(player.x - 140))),
            theme = LEVEL_THEMES[currentLevelIndex],
            sceneIndex = currentLevelIndex - 1;
        drawBackground(cameraX);

        // Kachelbasierten Boden und animierte Flüssigkeit in Abgründen zeichnen
        for (let worldX = Math.floor(cameraX / 20) * 20; worldX < cameraX + 340; worldX += 20) {
            const screenX = worldX - cameraX,
                isAlternateTile = (worldX / 20) & 1;
            if (groundSegments.some(segment => worldX >= segment[0] && worldX < segment[1])) {
                drawRect(theme.groundColor, screenX, GROUND_Y, 20, 30);
                drawRect(theme.groundTopColor, screenX, GROUND_Y, 20, 3);
                if (sceneIndex == 0) drawRect(isAlternateTile ? "#222" : "#fdd835", screenX, GROUND_Y + 3, 20, 2);
                if (sceneIndex == 5) {
                    drawRect(isAlternateTile ? "#40464d" : "#5c636a", screenX, GROUND_Y + 3, 20, 2);
                    drawRect("#2e3338", screenX, GROUND_Y + 3, 1, 27);
                    if (isAlternateTile) drawRect("#b8921a", screenX + 3, GROUND_Y + 9, 14, 1)
                }
                if (sceneIndex == 6) drawRect(isAlternateTile ? "#00f0ff" : "#ff2a85", screenX, GROUND_Y + 3, 20, 2);
                if (sceneIndex == 3) drawRect("#6aab3a", screenX + isAlternateTile * 10, GROUND_Y - 2, 2, 3);
                if (sceneIndex == 2) {
                    drawRect(isAlternateTile ? "#1c222a" : "#323b45", screenX, GROUND_Y + 3, 20, 2);
                    drawRect("#0f1419", screenX, GROUND_Y + 3, 1, 27);
                    for (let hole = 0; hole < 3; hole++) drawRect("#161c23", screenX + 4 + hole * 5, GROUND_Y + 10, 2, 2)
                }
                if (sceneIndex < 0) {
                    drawRect(isAlternateTile ? "#2a211b" : "#5b4a3b", screenX, GROUND_Y + 3, 20, 2);
                    drawRect("#0f0c0a", screenX + isAlternateTile * 9 + 3, GROUND_Y - 1, 3, 2);
                    drawRect("#0f0c0a", screenX + 12 - isAlternateTile * 6, GROUND_Y - 2, 2, 2)
                }
                drawRect("rgba(0,0,0,.22)", screenX + isAlternateTile * 8, 162, 6, 2)
            } else {
                drawRect(theme.liquidColor, screenX, GROUND_Y + 9 + Math.round(Math.sin(frameTick / 10 + worldX)), 20, 30);
                drawRect("rgba(255,255,255,.4)", screenX, GROUND_Y + 9, 20, 1)
            }
        }

        // Hochgelegene Plattformen mit Stützen zeichnen
        for (const platform of platforms) {
            if (platform[1] >= GROUND_Y) continue;
            const screenX = platform[0] - cameraX;
            if (screenX > 330 || screenX < -60) continue;
            drawRect(theme.platformColor, screenX, platform[1], platform[2], 7);
            drawRect("rgba(255,255,255,.3)", screenX, platform[1], platform[2], 2);
            drawRect("rgba(0,0,0,.35)", screenX + 3, platform[1] + 7, 3, GROUND_Y - platform[1] - 7);
            drawRect("rgba(0,0,0,.35)", screenX + platform[2] - 6, platform[1] + 7, 3, GROUND_Y - platform[1] - 7)
        }

        // Bewegliche Plattformen (Fähren und Aufzüge) mit Führungsschiene und Warnstreifen
        for (const movingPlatform of movingPlatforms) {
            const screenX = Math.round(movingPlatform.x - cameraX),
                platformY = Math.round(movingPlatform.y);
            if (screenX > 330 || screenX < -60) continue;
            if (movingPlatform.axis == "y") {
                drawRect("rgba(0,0,0,.4)", screenX + movingPlatform.w / 2 - 1, movingPlatform.min, 2, 200 - movingPlatform.min);
                drawRect("#2a3038", screenX + movingPlatform.w / 2 - 3, movingPlatform.min - 3, 6, 3)
            } else {
                drawRect("rgba(0,0,0,.35)", movingPlatform.min - cameraX, GROUND_Y + 7, movingPlatform.max - movingPlatform.min + movingPlatform.w, 1)
            }
            drawRect("#3a424a", screenX, platformY, movingPlatform.w, 8);
            drawRect("#8c969f", screenX, platformY, movingPlatform.w, 2);
            for (let stripe = 0; stripe < movingPlatform.w; stripe += 8) drawRect("#d9b01a", screenX + stripe, platformY + 5, 4, 3);
            drawRect(frameTick >> 3 & 1 ? "#3ddc84" : "#16301f", screenX + 3, platformY + 3, 2, 2)
        }

        // Bröckelnde Plattformen (wackeln kurz vor dem Absturz)
        for (const crumbler of crumblers) {
            if (crumbler.state == 2) continue;
            const screenX = Math.round(crumbler.x - cameraX) + (crumbler.state == 1 ? (frameTick >> 1 & 1 ? 1 : -1) : 0);
            if (screenX > 330 || screenX < -60) continue;
            drawRect("#7b6f5f", screenX, crumbler.y, crumbler.w, 7);
            drawRect("rgba(255,255,255,.3)", screenX, crumbler.y, crumbler.w, 2);
            drawRect("#3b342c", screenX + 6, crumbler.y + 2, 1, 5);
            drawRect("#3b342c", screenX + 7, crumbler.y + 4, 3, 1);
            drawRect("#3b342c", screenX + crumbler.w - 10, crumbler.y + 1, 1, 6);
            drawRect("#3b342c", screenX + crumbler.w - 12, crumbler.y + 5, 3, 1)
        }

        // Sprungfedern
        for (const spring of springs) {
            const screenX = spring.x - cameraX;
            if (screenX > 330 || screenX < -30) continue;
            const height = spring.anim > 0 ? 3 : 7;
            drawRect("#2a3038", screenX, GROUND_Y - 2, 16, 2);
            for (let coil = 0; coil < height - 2; coil += 2) drawRect("#b8c0c8", screenX + 3, GROUND_Y - 2 - coil - 1, 10, 1);
            drawRect("#c0651a", screenX, GROUND_Y - height - 2, 16, 3)
        }

        // Token (Bonuspunkte, drehen sich)
        for (const token of tokens) {
            if (token.collected) continue;
            const screenX = token.x - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            const halfWidth = 1 + Math.round(Math.abs(Math.cos(frameTick / 10 + token.x)) * 3);
            drawRect("#a87d12", screenX - halfWidth - 1, token.y - 5, halfWidth * 2 + 2, 10);
            drawRect("#ffd84a", screenX - halfWidth, token.y - 4, halfWidth * 2, 8);
            drawRect("#fff6c0", screenX - halfWidth, token.y - 4, Math.max(1, halfWidth - 1), 2)
        }

        // Kontrollpunkt-Fahnen zeichnen (rot = aktiv/erreicht, grau = noch offen)
        for (const checkpointX of checkpoints) {
            const screenX = checkpointX - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            drawRect("#ddd", screenX, GROUND_Y - 26, 2, 26);
            drawRect(checkpointX <= activeCheckpointX ? "#d52b2b" : "#4b5262", screenX + 2, GROUND_Y - 26, 12, 8)
        }

        // Hinweisschilder im Level zeichnen
        context.font = "bold 7px Arial";
        signs.forEach(sign => {
            const screenX = sign[0] - cameraX,
                signWidth = sign[1].length * 4.3 + 12;
            if (screenX > 330 || screenX < -signWidth) return;
            drawRect("#4b5262", screenX, 88, signWidth, 13);
            drawRect("#d52b2b", screenX, 101, signWidth, 2);
            context.fillStyle = "#fff";
            context.fillText(sign[1], screenX + 4, 98)
        });

        // Gefahrenstellen je nach Zustand (Vorwarnung vs. aktiver Ausstoß) zeichnen
        for (const hazard of hazards) {
            const screenX = hazard[0] - cameraX;
            if (screenX < -20 || screenX > 330) continue;
            const state = getHazardState(hazard),
                hazardType = hazard[1];
            drawRect("#333", screenX, GROUND_Y - 2, 14, 2);
            if (state == 1)
                for (let particleIndex = 0; particleIndex < 3; particleIndex++) drawRect(hazardType == 0 ? "rgba(255,255,255,.7)" : hazardType == 1 ? "#fa3" : "#ff6", screenX + 2 + particleIndex * 4, GROUND_Y - 5 - ((frameTick >> 2) % 4), 2, 2 + particleIndex % 2);
            if (state == 2) {
                if (hazardType == 0) {
                    for (let offsetY = 0; offsetY < 44; offsetY += 6) drawRect("rgba(255,255,255,.75)", screenX + (offsetY % 12 ? 1 : 3), GROUND_Y - 8 - offsetY, 10, 7)
                } else if (hazardType == 1) {
                    drawRect("#f60", screenX + 1, GROUND_Y - 40, 12, 38);
                    drawRect("#fd3", screenX + 4, GROUND_Y - 30, 6, 28);
                    drawRect("#fff", screenX + 6, GROUND_Y - 18, 2, 16)
                } else {
                    for (let offsetY = 0; offsetY < 44; offsetY += 4) drawRect(offsetY % 8 ? "#ff6" : "#7df", screenX + (offsetY % 8 ? 9 : 2), GROUND_Y - 4 - offsetY, 3, 4)
                }
            }
        }

        // Ausgangstür mit Statusampel (rot = Details fehlen, grün = bereit)
        const exitDoorScreenX = levelWidth - 45 - cameraX;
        if (exitDoorScreenX < 340) {
            drawRect("#445", exitDoorScreenX, 98, 30, 52);
            drawRect("#223", exitDoorScreenX + 3, 102, 24, 48);
            drawRect(collectedCount == collectibles.length ? "#7fb523" : "#f33", exitDoorScreenX + 10, 106, 10, 6)
        }

        // Noch nicht eingesammelte Sammelobjekte und Kaffeebecher zeichnen
        for (const item of collectibles)
            if (!item.collected) {
                const screenX = item.x - cameraX;
                if (screenX > -30 && screenX < 350) drawCollectible(screenX, item.y, item.index)
            }
        for (const cup of coffeeCups) {
            if (cup.collected) continue;
            const screenX = cup.x - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            drawRect("#fff", screenX, cup.y, 7, 8);
            drawRect("#6b4a2a", screenX + 1, cup.y + 1, 5, 2);
            drawRect("#fff", screenX + 7, cup.y + 2, 2, 4);
            drawRect("rgba(255,255,255,.6)", screenX + 2, cup.y - 4 - ((frameTick >> 3) % 3), 1, 2)
        }

        // Aktive Gegner inkl. Treffer-Blinken und Lebensbalken zeichnen
        for (const enemy of enemies) {
            if (!enemy.isAlive) continue;
            const enemyType = enemy.type,
                screenX = enemy.x - cameraX;
            if (screenX > 330 || screenX < -40) continue;
            if (enemy.invulnerableTimer > 0 && (frameTick >> 2) & 1) continue;
            drawSprite(enemyType.rows, enemyType.palette, screenX, enemy.y, enemyType.scale, enemy.direction < 0);
            if (enemyType.maxHp > 1)
                for (let hpIndex = 0; hpIndex < enemy.hp; hpIndex++) drawRect("#d33", screenX + hpIndex * 5, enemy.y - 5, 4, 3)
        }

        // Spielerfigur KAI je nach Zustand (Sprung, Laufanimation, Stand) mit Blinken bei Unverwundbarkeit zeichnen
        if (!(player.invulnerableTimer > 0 && (frameTick >> 2) & 1)) {
            let currentSprite = PLAYER_FRAME_IDLE;
            if (!player.onGround) {
                currentSprite = PLAYER_FRAME_JUMP;
            } else if (player.vx !== 0) {
                const walkIndex = (frameTick >> 2) % PLAYER_WALK_FRAMES.length;
                currentSprite = PLAYER_WALK_FRAMES[walkIndex];
            }
            drawSprite(currentSprite, PLAYER_PALETTE, player.x - 1 - cameraX, player.y, 1, player.direction < 0);
        }

        // Partikel und aufsteigende Floating-Texte zeichnen
        for (const particle of particles) drawRect(particle.color, particle.x - cameraX, particle.y, 2, 2);
        context.font = "bold 7px Arial";
        floatingTexts = floatingTexts.filter(floatingText => --floatingText.life > 0);
        for (const floatingText of floatingTexts) {
            floatingText.y -= .25;
            const screenX = floatingText.x - cameraX;
            context.fillStyle = "#000";
            context.fillText(floatingText.text, screenX + 1, floatingText.y + 1);
            context.fillStyle = "#fff";
            context.fillText(floatingText.text, screenX, floatingText.y)
        }

        // HUD nur aktualisieren, wenn sich der Anzeigetext geändert hat
        const hudText = "Level " + (currentLevelIndex + 1) + "/" + LEVEL_COUNT + " · " + LEVEL_THEMES[currentLevelIndex].name + " · " + "♥".repeat(hearts) + "♡".repeat(3 - hearts) + " · Details " + collectedCount + "/" + collectibles.length + " · Score: " + totalScore;
        if (hudText != lastHudText) {
            lastHudText = hudText;
            querySelector("#hud").textContent = hudText
        }
    }

    /* ===== Eingabe und Loop ===== */
    // Tastatursteuerung für Bewegung, Sprungpuffer und Overlay-Bestätigung per Enter
    addEventListener("keydown", event => {
        const keyCode = event.code;
        if (keyCode == "Enter" && overlayCloseCallback) {
            overlayCloseCallback();
            return
        }
        if (keyCode == "ArrowLeft" || keyCode == "KeyA") inputState.left = 1;
        if (keyCode == "ArrowRight" || keyCode == "KeyD") inputState.right = 1;
        if (keyCode == "ArrowUp" || keyCode == "KeyW" || keyCode == "Space") {
            jumpBufferFrames = 8;
            if (!isPaused) event.preventDefault()
        }
        if (keyCode.startsWith("Arrow")) event.preventDefault()
    });
    addEventListener("keyup", event => {
        const keyCode = event.code;
        if (keyCode == "ArrowLeft" || keyCode == "KeyA") inputState.left = 0;
        if (keyCode == "ArrowRight" || keyCode == "KeyD") inputState.right = 0
    });

    // Bindet Touch-/Pointer-Steuerbuttons mit sauberem Loslassen auch außerhalb des Buttons
    const bindHoldButton = (selector, onStateChange) => {
        const button = querySelector(selector);
        button.onpointerdown = event => {
            event.preventDefault();
            onStateChange(1)
        };
        ["pointerup", "pointerleave", "pointercancel"].forEach(eventName => button.addEventListener(eventName, () => onStateChange(0)))
    };
    bindHoldButton("#bl", isPressed => inputState.left = isPressed);
    bindHoldButton("#br", isPressed => inputState.right = isPressed);
    bindHoldButton("#bj", isPressed => {
        if (isPressed) jumpBufferFrames = 8
    });

    // Direkte Level-Schnellwahl-Buttons in der Navigation aufbauen
    for (let levelIndex = 0; levelIndex < LEVEL_COUNT; levelIndex++) {
        const button = document.createElement("button");
        button.textContent = levelIndex + 1;
        button.title = "Level " + (levelIndex + 1);
        button.onclick = () => {
            totalScore = Math.max(0, totalScore - levelScore);
            startLevel(levelIndex);
        };
        querySelector("#nav").appendChild(button);
    }

    // Fixed-Timestep-Loop (~60 Hz Logik-Ticks, entkoppelt von der Monitor-Bildwiederholrate)
    let lastTimestamp = 0,
        accumulatedTimeMs = 0;

    function gameLoop(timestamp) {
        accumulatedTimeMs += Math.min(50, timestamp - lastTimestamp);
        lastTimestamp = timestamp;
        while (accumulatedTimeMs >= 16.7) {
            if (!isPaused) updateGame();
            accumulatedTimeMs -= 16.7
        }
        renderFrame();
        requestAnimationFrame(gameLoop)
    }

    // Startbildschirm anzeigen und Hauptschleife starten
    showTitleScreen();
    requestAnimationFrame(gameLoop);
})();