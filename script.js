(() => {
    const querySelector = selector => document.querySelector(selector),
        canvas = querySelector("#c"),
        context = canvas.getContext("2d"),
        overlayElement = querySelector("#ov"),
        bannerElement = querySelector("#bn");
    const getRandomElement = array => array[Math.random() * array.length | 0],
        createSeededRng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

    const STRATEGY_PILLARS = [
        {
            title: "Zielbild und Nutzen",
            summary: "Bis 2029 ist KI ein etablierter Hebel zur Verbesserung von Effizienz, Qualität und Entscheidungsfähigkeit sowie zur Entwicklung neuer Leistungen. KI-Initiativen werden konsequent an ihrem nachweisbaren Nutzen für KMW ausgerichtet.",
            bullets: [
                ["KI dient der Wertschöpfung", "Einsatz dort, wo sie Prozesse vereinfacht, die Qualität verbessert, Entscheidungen unterstützt oder neue Leistungen ermöglicht"],
                ["Nutzen vor Technologie", "Anwendungsfälle werden anhand einheitlicher Kriterien für Nutzen, Risiko, Aufwand, Datenverfügbarkeit und strategische Bedeutung bewertet. Erfolgreiche Anwendungen werden skaliert, Vorhaben ohne ausreichenden Nutzen konsequent beendet"],
                ["Menschliche Verantwortung", "KI darf Aufgaben und Entscheidungen innerhalb eindeutig definierter Grenzen selbstständig übernehmen. Für wesentliche und kritische Entscheidungen bleiben menschliche Verantwortung, Eingriffsmöglichkeiten und geeignete Kontrollmechanismen erhalten"]
            ]
        },
        {
            title: "Daten und Wissen",
            summary: "Bis 2029 kann KMW relevante Daten und Unternehmenswissen kontrolliert, sicher und automatisiert für KI-Anwendungen nutzbar machen. Datenqualität, Verantwortlichkeiten, Schutzbedarf und Zugriffsrechte sind dabei transparent geregelt.",
            bullets: [
                ["Datenreife als Voraussetzung", "Datenqualität, Metadaten, Klassifikation und klare Verantwortlichkeiten bilden die Grundlage für verlässliche KI."],
                ["Unternehmenswissen erschließen", "Dokumente, Fachdaten und weitere Wissensquellen sollen kontrolliert für KI nutzbar gemacht werden."],
                ["Kontext gezielt bereitstellen", "KI-Systeme und Agenten erhalten nur die Informationen, die sie für ihre jeweilige Aufgabe benötigen. Berechtigungen und Schutzbedarf gelten dabei unverändert."],
                ["Interoperabilität und Datenräume", "KMW gestaltet Datenmodelle und Schnittstellen so, dass relevante Daten künftig kontrolliert und standardisiert mit Partnern sowie deutschen und europäischen Datenräumen ausgetauscht werden können."],
                ["Potenziale im Kerngeschäft erschließen", "Besonderes Potenzial besteht in domänenspezifischer KI auf Basis von Anlagen-, Prozess- und Betriebsdaten sowie perspektivisch in Industrial und Physical AI."],
            ]
        },
        {
            title: "Technologie und Architektur",
            summary: "Bis 2029 verfügt KMW über eine standardisierte und zugleich offene KI-Architektur, in der Assistenten, Modelle und KI-Agenten sicher integriert, betrieben und bei Bedarf ausgetauscht werden können.",
            bullets: [
                ["Zentrale KI-Plattformen", "KMW verfolgt einen Plattformansatz mit möglichst wenigen, standardisierten und integrierbaren KI-Plattformen."],
                ["Offenheit bewahren", "Andere Modelle, lokale Lösungen oder spezialisierte KI-Dienste bleiben möglich, wenn Datenschutz, Schutzbedarf, Kosten oder fachliche Anforderungen dies rechtigen."],
                ["KI-Agenten berücksichtigen", "Neben klassischen Assistenten werden zunehmend Systeme relevant, die Aufgaben selbstständig planen und ausführen. Darauf sollte die Architektur von Beginn an vorbereitet sein."]
            ]
        },
        {
            title: "Steuerung, Sicherheit und Qualität",
            summary: "Bis 2029 verfügt KMW über ein verbindliches Governance-, Risiko- und Betriebsmodell für KI. Umfang von Kontrolle, Freigabe und Überwachung richten sich nach den möglichen Auswirkungen einer Anwendung.",
            bullets: [
                ["Klare Regeln", "Zuständigkeiten, zulässige Daten, Freigaben, Schutzbedarf und Grenzen der Automatisierung werden verbindlich festgelegt."],
                ["Abgestufte Autonomie", "Je größer die möglichen Auswirkungen eines KI-Agenten sind, desto stärker müssen Bereigchtigungen, Überwachung und menschliche Freigaben sein."],
                ["Sicherheit von Anfang an", "Minimale Berechtigungen, abgeschottete Ausführungsumgebungen und systematische Bedrohungsanalysen werden insbesondere für KI-Agenten zum Standard."],
                ["Fortlaufende Qualitätskontrolle", "Genauigkeit, Fehlverhalten, Zuverlässigkeit und Sicherheit werden nicht nur bei der Einführung geprüft, sondern auch im laufenden Betrieb."],
                ["Regulatorische Anforderungen berücksichtigen", "KI-Systeme werden entsprechend ihrer rechtlichen und betrieblichen Risiken klassifiziert. Relevante Anforderungen werden bereits bei Auswahl und Entwicklung berücksichtigt."],
                ["Nachvollziehbarkeit sicherstellen", "Für relevante KI-Anwendungen muss nachvollziehbar bleiben, welche Modelle, Datenquellen, Anweisungen und Werkzeuge eingesetzt wurden und welche wesentlichen Aktionen das System ausgeführt hat."],
                ["KI-Systeme über ihren Lebenszyklus steuern", "Modelle, Agenten und Anwendungen werden versioniert, regelmäßig neu bewertet und bei verändertem Risiko, mangelndem Nutzen oder veralteter Technik kontrolliert ersetzt oder außer Betrieb genommen."],
                ["KI beherrschbar betreiben", "Für produktive KI-Anwendungen werden Verantwortlichkeiten, Überwachung, Protokollierung, Störungsmanagement und Rückfallverfahren festgelegt. Kritische Prozesse müssen auch bei Ausfall oder Fehlverhalten der KI kontrollierbar bleiben."],
                ["Kritische Infrastruktur besonders schützen", "Der Einsatz von KI in oder mit Zugriff auf betriebs- und versorgungskritische Systeme unterliegt erhöhten Anforderungen. Übergänge zwischen KI-Systemen, Unternehmens-IT und OT werden besonders abgesichert; autonome Eingriffe in kritische Prozesse bedürfen einer gesonderten Freigabe."]
            ]
        },
        {
            title: "Wirtschaftlichkeit und digitale Souveränität",
            summary: "Bis 2029 kann KMW Kosten, Nutzen und technologische Abhängigkeiten seiner wesentlichen KI-Anwendungen transparent bewerten und behält die Fähigkeit, Modelle, Technologien und Dienstleister bei Bedarf zu wechseln.",
            bullets: [
                ["Kosten transparent machen", "Lizenz-, Rechen-, Token- und Betriebskosten möglichst je Anwendungsfall erfassen, in Echtzeit auswerten und dem tatsächlichen Nutzen gegenüberstellen."],
                ["Abhängigkeiten begrenzen", "Daten, Wissen und Schnittstellen so gestalten, dass ein Wechsel von Modellen oder Anbietern grundsätzlich möglich bleibt."],
                ["Eigenes Wissen erhalten", "Kritisches Wissen über KI-Architektur, Daten, Sicherheit und Betrieb darf nicht vollständig bei externen Dienstleistern liegen."]
            ]
        },
        {
            title: "Organisation, Befähigung und Innovation",
            summary: "Bis 2029 verfügen Mitarbeitende, Führungskräfte und IT entsprechend ihrer Aufgaben über die notwendige KI-Kompetenz. Verantwortlichkeiten für Entwicklung, Freigabe und Betrieb von KI sind dauerhaft in der Organisation verankert.",
            bullets: [
                ["KI-Kompetenz breit aufbauen", "Mitarbeitende benötigen Kenntnisse über Möglichkeiten, Grenzen, Datenschutz und die kritische Bewertung von KI-Ergebnissen."],
                ["Spezialwissen gezielt entwickeln", "Die IT benötigt zusätzlich Kompetenz für KI-Architektur, Agenten, Modellbewertung, Datenintegration und sicheren Betrieb."],
                ["Experimentieren ermöglichen", "Neue Ansätze zunächst in kontrollierten Umgebungen erproben und erfolgreiche Lösungen anschließend standardisieren."],
                ["Externe Innovationspotenziale nutzen", "KMW nutzt gezielt Kooperationen mit Technologieanbietern, Startups, Hochschulen, Forschungseinrichtungen und anderen Unternehmen der Energiewirtschaft, wenn dadurch Zugang zu spezialisiertem Know-how, Daten, Technologien oder gemeinsamen KI-Lösungen entsteht."],
                ["Technologiebeobachtung etablieren", "Modelle, Agententechnologien, Standards und Plattformen regelmäßig bewerten und die KI-Strategie entsprechend weiterentwickeln."],
                ["Arbeitsprozesse bewusst weiterentwickeln", "KI soll nicht nur bestehende Arbeitsschritte beschleunigen. Prozesse, Rollen und Verantwortlichkeiten werden dort neu gestaltet, wo KI grundlegend andere Arbeitsweisen ermöglicht."],
                ["Verantwortung verbindlich organisieren", "Für KI-Anwendungen werden klare Rollen für fachliche Verantwortung, technische Verantwortung, Informationssicherheit, Datenschutz, Freigabe und Betrieb definiert. Verantwortung bleibt auch bei zunehmender Automatisierung eindeutig zugeordnet."]
            ]
        }
    ];

    const LEVEL_THEMES = [{
        name: "Kraftwerk",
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
        skyColors: ["#102040", "#1c3a6a", "#2a5a8a"],
        groundColor: "#aab6c2",
        groundTopColor: "#7fb523",
        liquidColor: "#2bd0f0",
        platformColor: "#4a7a9a",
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
        skyColors: ["#1b2c4f", "#2f5a86", "#7fb0cc"],
        groundColor: "#6b727c",
        groundTopColor: "#9aa3ad",
        liquidColor: "#4a90c8",
        platformColor: "#7d8896",
        hazardType: 2,
        introMessage: "Batteriespeicher: Hier wartet der Strom auf seinen großen Auftritt. Bitte nicht schütteln.",
        signs: ["BATTERIESPEICHER", "LADEZUSTAND: 87 %", "BITTE NICHT KURZSCHLIESSEN", "TRAFOSTATION: NICHT ANFASSEN"]
    }];
    const GROUND_Y = 150,
        PLAYER_HEIGHT = 17;

    /* ===== Gegner mit individuellen 16x16 Pixel-Art-Designs ===== */
    const ENEMY_TYPES = [{
        name: "DSGVO-Drache",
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
        name: "Token-Krake",
        speed: .5,
        canHop: 1,
        points: 150,
        defeatMessage: "Budget genehmigt!",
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
        name: "Datensumpf-Monster",
        speed: .4,
        maxHp: 2,
        points: 200,
        defeatMessage: "Daten bereinigt!",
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
        name: "Skill-Lücken-Gespenst",
        speed: .7,
        canFly: 1,
        points: 150,
        defeatMessage: "Schulung gebucht!",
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
        name: "Der IT-Dienstleister",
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
    const drawRect = (color, x, y, width, height) => {
        context.fillStyle = color;
        context.fillRect(Math.round(x), Math.round(y), width, height)
    };
    const drawCircle = (color, centerX, centerY, radius) => {
        for (let deltaY = -radius; deltaY <= radius; deltaY++)
            for (let deltaX = -radius; deltaX <= radius; deltaX++)
                if (deltaX * deltaX + deltaY * deltaY <= radius * radius) drawRect(color, centerX + deltaX, centerY + deltaY, 1, 1)
    };
    const drawSprite = (rows, palette, x, y, scale, flipHorizontal) => rows.forEach((row, rowIndex) => {
        const rowLength = row.length;
        for (let colIndex = 0; colIndex < rowLength; colIndex++) {
            const color = palette[flipHorizontal ? row[rowLength - 1 - colIndex] : row[colIndex]];
            if (color) drawRect(color, x + colIndex * scale, y + rowIndex * scale, scale, scale)
        }
    });
    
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
    
    ENEMY_TYPES.forEach(enemyType => {
        enemyType.scale = enemyType.scale || 1;
        enemyType.maxHp = enemyType.maxHp || 1
    });

    /* ===== Zustand und Levelaufbau ===== */
    let currentLevelIndex = 0,
        levelWidth = 3000,
        gaps, groundSegments, platforms, signs, enemies, collectibles, hazards, coffeeCups, checkpoints, player, collectedCount = 0,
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
        getGroundSegmentAt = x => groundSegments.find(segment => x >= segment[0] + 8 && x < segment[1] - 8);

    function buildLevel(levelIndex) {
        currentLevelIndex = levelIndex;
        const theme = LEVEL_THEMES[levelIndex],
            bulletCount = STRATEGY_PILLARS[levelIndex].bullets.length,
            seededRandom = createSeededRng(levelIndex * 977 + 13);
        levelWidth = 1500 + bulletCount * 420;
        const collectibleXPositions = [];
        for (let index = 0; index < bulletCount; index++) collectibleXPositions.push(Math.round((520 + index * (levelWidth - 1040) / (bulletCount - 1)) / 20) * 20);
        gaps = [];
        for (let x = 640; x < levelWidth - 560; x += 380 + (seededRandom() * 220 | 0)) {
            const gapStart = Math.round(x / 20) * 20;
            if (!collectibleXPositions.some(itemX => Math.abs(itemX - gapStart) < 110)) gaps.push([gapStart, gapStart + 40])
        }
        groundSegments = [];
        let segmentStart = 0;
        gaps.forEach(gap => {
            groundSegments.push([segmentStart, gap[0]]);
            segmentStart = gap[1]
        });
        groundSegments.push([segmentStart, levelWidth]);
        platforms = groundSegments.map(segment => [segment[0], GROUND_Y, segment[1] - segment[0]]);
        for (let index = 0; 140 + index * 230 < levelWidth - 300; index++) platforms.push([140 + index * 230, index % 2 ? 110 : 116, 40 + (index % 3) * 8]);
        collectibles = collectibleXPositions.map((x, index) => {
            const isHigh = index % 2 == 1;
            if (isHigh) platforms.push([x - 30, 116, 40], [x - 10, 84, 44]);
            return {
                x,
                y: isHigh ? 68 : 132,
                index,
                collected: 0
            }
        });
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
        collectibleXPositions.forEach((x, index) => spawnEnemy(levelIndex == 5 ? (index == bulletCount - 1 ? 5 : Math.floor(seededRandom() * 5)) : levelIndex, x, levelIndex == 5 && index == bulletCount - 1 ? 80 : 60));
        const extraEnemiesPerGap = 1 + (levelIndex >> 1);
        for (let index = -1; index < bulletCount; index++) {
            const rangeStart = index < 0 ? 300 : collectibleXPositions[index],
                rangeEnd = index < bulletCount - 1 ? collectibleXPositions[index + 1] : levelWidth - 300;
            for (let subIndex = 0; subIndex < extraEnemiesPerGap; subIndex++) spawnEnemy(seededRandom() < .3 + .05 * levelIndex ? 6 : Math.floor(seededRandom() * 5), rangeStart + (rangeEnd - rangeStart) * (subIndex + 1) / (extraEnemiesPerGap + 1), 50)
        }
        hazards = [];
        for (let x = 420; x < levelWidth - 350; x += 420 + (seededRandom() * 200 | 0)) {
            const hazardX = Math.round(x / 20) * 20;
            if (getGroundSegmentAt(hazardX) && getGroundSegmentAt(hazardX + 14) && !collectibleXPositions.some(itemX => Math.abs(itemX - hazardX) < 70)) hazards.push([hazardX, theme.hazardType])
        }
        const findSafeGroundX = fraction => {
            let x = Math.round(levelWidth * fraction / 20) * 20 + 10;
            while (!getGroundSegmentAt(x)) x += 20;
            return x
        };
        coffeeCups = [.3, .55, .8].map(fraction => ({
            x: findSafeGroundX(fraction),
            y: 138,
            collected: 0
        }));
        checkpoints = [40, findSafeGroundX(.33), findSafeGroundX(.66)];
        signs = [
            [10, "KMW · " + theme.name.toUpperCase()]
        ];
        for (let x = 620, index = 0; x < levelWidth - 400; x += 820, index++) signs.push([x, theme.signs[index % theme.signs.length]]);
        signs.push([levelWidth - 170, "AUSGANG"]);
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

    function showBanner(text, durationMs) {
        bannerElement.textContent = text;
        bannerElement.style.display = "block";
        clearTimeout(bannerTimeoutId);
        bannerTimeoutId = setTimeout(() => bannerElement.style.display = "none", durationMs || 2500)
    }
    const spawnFloatingText = (x, y, text) => floatingTexts.push({
        x,
        y,
        text,
        life: 80
    });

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

    function respawnPlayer() {
        player.x = activeCheckpointX;
        player.y = 100;
        player.vy = 0;
        player.vx = 0
    }
    const getHazardState = hazard => {
        const cycle = (frameTick + hazard[0] * 7) % 200;
        return cycle < 110 ? 0 : cycle < 140 ? 1 : 2
    };

    /* ===== Update ===== */
    function updateGame() {
        const wasOnGround = player.onGround;
        player.vx = (inputState.right - inputState.left) * 1.7;
        if (player.vx) player.direction = player.vx > 0 ? 1 : -1;
        if (jumpBufferFrames > 0) {
            jumpBufferFrames--;
            if (wasOnGround) {
                player.vy = -5.4;
                jumpBufferFrames = 0
            }
        }
        player.vy = Math.min(6, player.vy + .28);
        player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.vx));
        const previousBottom = player.y + PLAYER_HEIGHT;
        player.y += player.vy;
        player.onGround = 0;
        if (player.vy >= 0)
            for (const platform of platforms)
                if (player.x + 10 > platform[0] && player.x < platform[0] + platform[2] && previousBottom <= platform[1] + .5 && player.y + PLAYER_HEIGHT >= platform[1]) {
                    player.y = platform[1] - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1
                }
        if (player.invulnerableTimer > 0) player.invulnerableTimer--;
        if (player.y > 200) {
            player.invulnerableTimer = 0;
            damagePlayer();
            respawnPlayer()
        }
        for (const checkpointX of checkpoints)
            if (player.x > checkpointX && checkpointX > activeCheckpointX) {
                activeCheckpointX = checkpointX;
                spawnFloatingText(checkpointX, GROUND_Y - 40, "Kontrollpunkt!")
            }
        for (const hazard of hazards)
            if (getHazardState(hazard) == 2 && player.x + 10 > hazard[0] && player.x < hazard[0] + 14 && player.y + PLAYER_HEIGHT > GROUND_Y - 44) damagePlayer();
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
                showItemOverlay(item.index)
            }
        for (const cup of coffeeCups)
            if (!cup.collected && player.x + 10 > cup.x && player.x < cup.x + 8 && player.y + PLAYER_HEIGHT > cup.y) {
                cup.collected = 1;
                if (hearts < 3) {
                    hearts++;
                    spawnFloatingText(cup.x, cup.y - 6, "+1 Motivation")
                } else spawnFloatingText(cup.x, cup.y - 6, "Lecker!")
            }
        particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += .05;
            particle.life--
        });
        particles = particles.filter(particle => particle.life > 0);
        if (player.x > levelWidth - 50) {
            if (collectedCount < collectibles.length) {
                player.x = levelWidth - 52;
                showBanner("Tür verschlossen: Es fehlen noch " + (collectibles.length - collectedCount) + " Details!", 2500)
            } else showLevelCompleteOverlay()
        }
    }

    /* ===== Overlays ===== */
    function showOverlay(htmlContent, onClose) {
        overlayElement.innerHTML = "<div class=card>" + htmlContent + "</div>";
        overlayElement.style.display = "block";
        isPaused = 1;
        overlayCloseCallback = onClose || null;
        inputState.left = inputState.right = 0
    }

    function hideOverlay() {
        overlayElement.style.display = "none";
        isPaused = 0;
        overlayCloseCallback = null
    }
    const renderBulletList = pillar => "<ul>" + pillar.bullets.map(bullet => "<li><b>" + bullet[0] + "</b>: " + bullet[1] + "</li>").join("") + "</ul>";

    function showItemOverlay(itemIndex) {
        const bullet = STRATEGY_PILLARS[currentLevelIndex].bullets[itemIndex];
        showOverlay("<div class=eb>" + STRATEGY_PILLARS[currentLevelIndex].title + " · Detail " + (itemIndex + 1) + " von " + collectibles.length + "</div><h1>" + bullet[0] + "</h1><h2>" + bullet[1] + "</h2><p><button id=nx>Weiter (Enter)</button></p>", () => {
            hideOverlay();
            if (collectedCount == collectibles.length) showBanner("Alle Details gesammelt! Ab zum Ausgang!", 4000)
        });
        querySelector("#nx").onclick = overlayCloseCallback;
    }

    function startLevel(levelIndex) {
        buildLevel(levelIndex);
        const pillar = STRATEGY_PILLARS[levelIndex];
        showOverlay("<div class=eb>Level " + (levelIndex + 1) + " von 6 · " + pillar.title + "</div><h1>" + LEVEL_THEMES[levelIndex].name + "</h1><p>" + LEVEL_THEMES[levelIndex].introMessage + "</p><p>Sammle die " + pillar.bullets.length + " Details dieses Punktes und erreiche den Ausgang.</p><p><button id=go>Los geht’s (Enter)</button></p>", () => hideOverlay());
        querySelector("#go").onclick = hideOverlay;
    }

    function showLevelCompleteOverlay() {
        const pillar = STRATEGY_PILLARS[currentLevelIndex],
            isLastLevel = currentLevelIndex == 5;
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

    function showGameCompleteOverlay() {
        showOverlay(
            "<div class=eb>Strategie komplett</div>" +
            "<h1>KAI hat die Ingelheimer Aue KI-fit gemacht</h1>" +
            "<p class=score-box>🏆 <strong>Finaler Score: " + totalScore + " Punkte</strong></p>" +
            "<ol>" + STRATEGY_PILLARS.map(pillar => "<li><b>" + pillar.title + "</b>: " + pillar.summary + "</li>").join("") + "</ol>" +
            "<p>Herzlichen Glückwunsch! Der War-schon-immer-so-Geist ist besiegt. Der IT-Dienstleister hat sich zurückgemeldet. Betriebsrat, ISB und DSB wurden informiert.</p>" +
            "<p><button id=ag>Nochmal spielen</button></p>"
        );
        querySelector("#ag").onclick = showTitleScreen;
    }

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
            "<div class=eb>Das Abenteuer KI-Strategie</div>" +
            "<h1>KAI unter Strom ⚡</h1>" +
            "<h2>Begleite KAI durch die sechs Level der KI-Strategie</h2>" +
            "<img src='" + createPlayerPreviewDataUrl() + "' alt='Kai im Blaumann' style='width:36px;height:51px;image-rendering:pixelated;flex-shrink:0'>" +
            "<p>Von unseren konventionellen Kraftwerken, über das MHKW und das Rechenzentrum hin zur Baustelle des Campus: Jedes Level steht für einen Punkt der KI-Strategie, jedes Item liefert dir weitere Details.</p>" +
            "<p>Deine Gegner sind:</p>" +
            enemyGalleryHtml +
            "<p>Springe sie von oben an. Meide Abgründe, Dampf, Flammen und Funken.</p>" +
            "<p>🕹 <small>Laufe mit den Pfeiltasten, springe mit der Leertaste.</small></p>" +
            "<p><button id=go>Schicht beginnen (Enter)</button></p>",
            () => startLevel(0)
        );
        querySelector("#go").onclick = () => startLevel(0);
    }

    /* ===== Zeichnen ===== */
    function drawParallaxLayer(spacing, parallaxFactor, cameraX, drawCallback) {
        const startIndex = Math.floor((cameraX * parallaxFactor - 130) / spacing);
        for (let index = startIndex; index < startIndex + Math.ceil(480 / spacing) + 2; index++) drawCallback(Math.abs(index), index * spacing - cameraX * parallaxFactor)
    }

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

    function drawBackground(cameraX) {
        const theme = LEVEL_THEMES[currentLevelIndex],
            skyColors = theme.skyColors,
            accentColors = ["#e84a5f", "#ff9f1c", "#2ec4b6", "#8cb81f", "#3a86ff", "#9b5de5"];
        drawRect(skyColors[0], 0, 0, 320, 60);
        drawRect(skyColors[1], 0, 60, 320, 50);
        drawRect(skyColors[2], 0, 110, 320, 40);
        if (currentLevelIndex == 0) {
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
        if (currentLevelIndex == 1) {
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
        if (currentLevelIndex == 2) drawParallaxLayer(150, .6, cameraX, (index, screenX) => {
            const buildingHeight = 70 + (index % 3) * 18;
            drawRect("#e8edf2", screenX, 150 - buildingHeight, 62, buildingHeight);
            drawRect("#7fb523", screenX, 146 - buildingHeight, 62, 4);
            for (let row = 0; row < buildingHeight / 10 - 1; row++) drawRect(accentColors[(row + index) % 6], screenX + 4 + (row % 2) * 26, 154 - buildingHeight + row * 10, 26, 6);
            drawRect("#2bd0f0", screenX - 10, 140, 82, 3);
            drawRect("#2bd0f0", screenX + 20, 128, 3, 12);
            if (index % 3 == 1) {
                context.fillStyle = "#14263a";
                context.font = "bold 7px Arial";
                context.fillText("GREEN ROCKS", screenX + 1, 142 - buildingHeight)
            }
        });
        if (currentLevelIndex == 3) {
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
        if (currentLevelIndex == 4) {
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
        if (currentLevelIndex == 5) {
            drawParallaxLayer(300, .4, cameraX, (index, screenX) => {
                drawRect("#556", screenX, 46, 3, 104);
                drawRect("#556", screenX - 18, 54, 39, 2);
                drawRect("#556", screenX - 12, 70, 27, 2);
                context.strokeStyle = "#223";
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(screenX - 17, 56);
                context.quadraticCurveTo(screenX + 150, 82, screenX + 283, 56);
                context.stroke()
            });
            drawParallaxLayer(130, .6, cameraX, (index, screenX) => {
                drawRect("#dfe4ea", screenX, 118, 104, 32);
                drawRect("#9aa3ad", screenX, 118, 104, 2);
                drawRect("#d52b2b", screenX, 142, 104, 3);
                for (let cellIndex = 0; cellIndex < 4; cellIndex++) {
                    drawRect("#9aa3ad", screenX + cellIndex * 26, 120, 1, 22);
                    drawRect(((frameTick >> 4) + index + cellIndex) % 7 ? "#3c6" : "#fd3", screenX + 4 + cellIndex * 26, 126, 18, 3)
                }
                if (index % 2) {
                    drawRect("#cfd6de", screenX + 10, 94, 84, 24);
                    drawRect("#9aa3ad", screenX + 10, 94, 84, 2);
                    for (let fanIndex = 0; fanIndex < 3; fanIndex++) drawRect((frameTick >> 2) & 1 ? "#667" : "#889", screenX + 18 + fanIndex * 26, 102, 12, 12)
                }
            });
            drawParallaxLayer(520, .8, cameraX, (index, screenX) => {
                drawRect("#223", screenX, 64, 20, 86);
                drawRect("#445", screenX + 2, 66, 16, 4);
                for (let ledIndex = 0; ledIndex < 5; ledIndex++) drawRect(ledIndex < ((frameTick >> 5) + index) % 6 ? "#3c6" : "#1a3a2a", screenX + 3, 74 + ledIndex * 12, 14, 8)
            });
            drawParallaxLayer(340, .9, cameraX, (index, screenX) => {
                drawRect("#778", screenX, 126, 30, 24);
                drawRect("#556", screenX + 4, 122, 22, 4);
                for (let finIndex = 0; finIndex < 4; finIndex++) drawRect("#99a", screenX + 3 + finIndex * 7, 132, 3, 16);
                drawRect("#ddd", screenX + 4, 114, 3, 8);
                drawRect("#ddd", screenX + 23, 114, 3, 8)
            });
        }
    }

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

    function renderFrame() {
        frameTick++;
        const cameraX = Math.max(0, Math.min(levelWidth - 320, Math.round(player.x - 140))),
            theme = LEVEL_THEMES[currentLevelIndex];
        drawBackground(cameraX);
        for (let worldX = Math.floor(cameraX / 20) * 20; worldX < cameraX + 340; worldX += 20) {
            const screenX = worldX - cameraX,
                isAlternateTile = (worldX / 20) & 1;
            if (groundSegments.some(segment => worldX >= segment[0] && worldX < segment[1])) {
                drawRect(theme.groundColor, screenX, GROUND_Y, 20, 30);
                drawRect(theme.groundTopColor, screenX, GROUND_Y, 20, 3);
                if (currentLevelIndex == 0) drawRect(isAlternateTile ? "#222" : "#fdd835", screenX, GROUND_Y + 3, 20, 2);
                if (currentLevelIndex == 5) drawRect(isAlternateTile ? "#3c6" : "#222", screenX, GROUND_Y + 3, 20, 2);
                if (currentLevelIndex == 3) drawRect("#6aab3a", screenX + isAlternateTile * 10, GROUND_Y - 2, 2, 3);
                drawRect("rgba(0,0,0,.22)", screenX + isAlternateTile * 8, 162, 6, 2)
            } else {
                drawRect(theme.liquidColor, screenX, GROUND_Y + 9 + Math.round(Math.sin(frameTick / 10 + worldX)), 20, 30);
                drawRect("rgba(255,255,255,.4)", screenX, GROUND_Y + 9, 20, 1)
            }
        }
        for (const platform of platforms) {
            if (platform[1] >= GROUND_Y) continue;
            const screenX = platform[0] - cameraX;
            if (screenX > 330 || screenX < -60) continue;
            drawRect(theme.platformColor, screenX, platform[1], platform[2], 7);
            drawRect("rgba(255,255,255,.3)", screenX, platform[1], platform[2], 2);
            drawRect("rgba(0,0,0,.35)", screenX + 3, platform[1] + 7, 3, GROUND_Y - platform[1] - 7);
            drawRect("rgba(0,0,0,.35)", screenX + platform[2] - 6, platform[1] + 7, 3, GROUND_Y - platform[1] - 7)
        }
        for (const checkpointX of checkpoints) {
            const screenX = checkpointX - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            drawRect("#ddd", screenX, GROUND_Y - 26, 2, 26);
            drawRect(checkpointX <= activeCheckpointX ? "#d52b2b" : "#4b5262", screenX + 2, GROUND_Y - 26, 12, 8)
        }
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
        const exitDoorScreenX = levelWidth - 45 - cameraX;
        if (exitDoorScreenX < 340) {
            drawRect("#445", exitDoorScreenX, 98, 30, 52);
            drawRect("#223", exitDoorScreenX + 3, 102, 24, 48);
            drawRect(collectedCount == collectibles.length ? "#7fb523" : "#f33", exitDoorScreenX + 10, 106, 10, 6)
        }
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
        const hudText = "Level " + (currentLevelIndex + 1) + "/6 · " + LEVEL_THEMES[currentLevelIndex].name + " · " + "♥".repeat(hearts) + "♡".repeat(3 - hearts) + " · Details " + collectedCount + "/" + collectibles.length + " · Score: " + totalScore;
        if (hudText != lastHudText) {
            lastHudText = hudText;
            querySelector("#hud").textContent = hudText
        }
    }

    /* ===== Eingabe und Loop ===== */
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
    for (let levelIndex = 0; levelIndex < 6; levelIndex++) {
        const button = document.createElement("button");
        button.textContent = levelIndex + 1;
        button.title = "Level " + (levelIndex + 1);
        button.onclick = () => {
            totalScore = Math.max(0, totalScore - levelScore);
            startLevel(levelIndex);
        };
        querySelector("#nav").appendChild(button);
    }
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
    showTitleScreen();
    requestAnimationFrame(gameLoop);
})();