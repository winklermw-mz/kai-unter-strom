/* data.js – statische Spieldaten (Texte, Level-Themen, Gegner, Bosse, NPCs, Sprites). Enthält keinen Spielzustand.
   Muss VOR script.js geladen werden. Stellt window.KMW.data bereit. */
(() => {
    window.KMW = window.KMW || {};
    // Inhaltliche Säulen/Level-Beschreibungen (Historie, Anlagen, Projekte und Ausblick 2050)
    const PILLARS = [
        {
            title: "Vergangenheit",
            summary: "Die KMW (Kraftwerke Mainz-Wiesbaden AG) blickt auf eine lange Geschichte der Energieversorgung zurück. Ende des 19. Jahrhunderts entstand auf der Ingelheimer Aue ein Elektrizitätswerk, 1899 begann dort die Stromerzeugung. 1931 wurde die KMW gegründet, um die Energieversorgung von Mainz und Wiesbaden gemeinsam zu sichern. Im Laufe der Jahrzehnte wurden neue Kraftwerke gebaut und alte Anlagen stillgelegt. Neben Kohle und Gas setzte KMW zunehmend auf moderne, effizientere Technologien. Seit 2015 investiert das Unternehmen verstärkt in erneuerbare Energien wie Windkraft und Photovoltaik. Heute setzt KMW auch auf Wasserstoff und Batteriespeicher, um die Energieversorgung nachhaltiger und zukunftsfähiger zu gestalten.",
            bullets: 10,
        },
        {
            title: "Konventionelle Kraftwerke",
            summary: "KMW betreibt mehrere konventionelle Kraftwerke, die eine zuverlässige Strom- und Wärmeversorgung sicherstellen. Das 2020 fertiggestellte Blockheizkraftwerk erzeugt mit zehn Gasmotoren Strom und Fernwärme und kann innerhalb weniger Minuten hochgefahren werden. Das Gas- und Dampfturbinenkraftwerk (GuD) auf der Ingelheimer Aue ist seit 2001 in Betrieb und erzeugt durch die Kombination von Gas- und Dampfturbine besonders effizient Strom. Das ältere Kombikraftwerk von 1977 dient heute als Netzreserve und wird bei Engpässen eingesetzt. Die Anlagen ergänzen erneuerbare Energien und sichern die Versorgung, wenn Wind und Sonne nicht ausreichend Energie liefern.",
            bullets: 5,
        },
        {
            title: "Müllheizkraftwerke",
            summary: "Das Müllheizkraftwerk der KMW ist seit 2004 in Betrieb und sorgt für die Abfallentsorgung von rund 500.000 Menschen. Jährlich werden etwa 350.000 Tonnen Hausmüll und Gewerbeabfälle verbrannt. Die dabei entstehende Energie wird genutzt, um Strom und Fernwärme zu erzeugen. Das Kraftwerk verfügt über drei Verbrennungslinien und produziert etwa 20 MW Strom sowie 25 MW Fernwärme. Auch die verbleibende Schlacke wird weiterverwertet, beispielsweise im Straßenbau. Dadurch verbindet das Müllheizkraftwerk Abfallentsorgung mit Energiegewinnung und trägt zur effizienten Nutzung von Ressourcen bei.",
            bullets: 7,
        },
        {
            title: "Rechenzentrum",
            summary: "Das Rechenzentrum **Green Rocks** entsteht gemeinsam von KMW und dem norwegischen Unternehmen Green Mountain auf der Ingelheimer Aue. Auf 25.000 m² Grundstücksfläche werden drei Gebäude mit insgesamt 80 MW Leistung errichtet. Das Rechenzentrum soll besonders sicher und energieeffizient sein, indem alle wichtigen Systeme redundant vorhanden sind. Die Strom- und Notstromversorgung wird durch KMW-Kraftwerke gesichert. Zur Kühlung werden Rheinwasser, Dachkühlung und Fernwärme genutzt. Außerdem soll die entstehende Abwärme in das Mainzer Fernwärmenetz eingespeist werden, wodurch digitale Infrastruktur und nachhaltige Energieversorgung miteinander verbunden werden.",
            bullets: 5,
        },
        {
            title: "Windparks",
            summary: "KMW engagiert sich gemeinsam mit seiner Tochtergesellschaft ALTUS renewables für den Ausbau erneuerbarer Energien, insbesondere der Windkraft. Das Unternehmen ist an 46 Windenergieanlagen beteiligt und verfügt über eine anteilige Leistung von 102,1 MW. Zusätzlich betreibt KMW seit 2020 einen Wind-to-Gas-Park in Brunsbüttel. Dort wird überschüssiger Windstrom mithilfe von Elektrolyse in Wasserstoff umgewandelt und dadurch speicherbar gemacht. Der Wasserstoff kann anschließend ins Erdgasnetz eingespeist werden. Ergänzend wird ein Batteriespeicher mit 2 MW Leistung genutzt. Damit trägt KMW durch Windenergie und moderne Speichertechnologien zur Energiewende bei.",
            bullets: 4,
        },
        {
            title: "Campus",
            summary: "Der KMW Campus ist ein Zukunftsprojekt, das die Arbeitswelt bei KMW modernisieren soll. Bis voraussichtlich 2027 entsteht auf 16.000 m² ein gemeinsamer Standort für Werkstätten, Verwaltung und Technik. Ziel ist es, die Zusammenarbeit und den Austausch zwischen den verschiedenen Abteilungen zu verbessern. Dafür werden offene Kommunikationsbereiche, moderne Besprechungsräume und flexible Arbeitsplätze geschaffen. Gleichzeitig bleiben Rückzugsorte für konzentriertes Arbeiten erhalten. Der Campus soll den Teamgeist, das gegenseitige Verständnis und eine gemeinsame Unternehmenskultur stärken. Damit investiert KMW nicht nur in neue Gebäude, sondern auch in die Mitarbeiter und die Zukunft des Unternehmens.",
            bullets: 3,
        },
        {
            title: "Batteriespeicher",
            summary: "KMW plant, bis 2027 einen großen Batteriespeicher mit 22 MW Leistung und 60 MWh Speicherkapazität zu errichten. Dieser soll überschüssigen Strom aus erneuerbaren Energien speichern und bei höherem Bedarf wieder ins Stromnetz einspeisen. Dadurch können Lastspitzen ausgeglichen und Netzschwankungen innerhalb weniger Sekunden abgefangen werden. Der Speicher besteht aus zwölf Batteriecontainern und soll die Versorgungssicherheit in Mainz und Wiesbaden verbessern. Gleichzeitig ist er ein wichtiger Bestandteil der KMW-Strategie 2030, da er die Energiewende unterstützt, CO₂-Emissionen reduzieren hilft und neue wirtschaftliche Möglichkeiten schafft.",
            bullets: 6,
        },
        {
            title: "Eine mögliche Zukunft mit Fusionsenergie",
            summary: "Im Jahr 2050 betreibt KMW auf der Ingelheimer Aue ein modernes Fusionskraftwerk, das nahezu unerschöpfliche und CO₂-arme Energie erzeugt. Mithilfe der Kernfusion, bei der leichte Atomkerne miteinander verschmelzen, wird Wärme freigesetzt, die zur Strom- und Fernwärmeversorgung genutzt wird. Das Kraftwerk ergänzt Wind- und Solarenergie und sorgt gemeinsam mit Batteriespeichern und Wasserstofftechnologien für eine zuverlässige Energieversorgung in Mainz und Wiesbaden. Die Ingelheimer Aue entwickelt sich dadurch zu einem hochmodernen Energiezentrum. Mit dem Fusionskraftwerk setzt KMW ein Zeichen für Innovation, Klimaschutz und eine nachhaltige Energieversorgung zukünftiger Generationen (Fiktion).",
            bullets: 7,
        },
    ];

    // Name des Geheimraums auf einer erhöhten Plattform je Level
    const SECRET_ROOM_NAMES = [
        "Verstecktes Schichtarchiv",
        "Alte Schaltwarte",
        "Geheimer Schlackeschacht",
        "Versteckter Server-Balkon",
        "Windmesser-Plattform",
        "Altes Bau-Archiv",
        "Versteckter Zell-Tresor",
        "Verstecktes Plasma-Labor"
    ];

    // Wählbare Schwierigkeitsgrade
    const DIFFICULTIES = {
        einfach: {
            label: "Einfach",
            startHearts: 3,
            respawnHearts: 3,
            enemySpeedMult: 0.8,
            projectileSpeedMult: 0.75,
            shootCooldownMult: 1.35,
            hazardSpeedMult: 0.8,
            scoreMult: 0.8
        },
        mittel: {
            label: "Mittel",
            startHearts: 3,
            respawnHearts: 3,
            enemySpeedMult: 1.0,
            projectileSpeedMult: 1.0,
            shootCooldownMult: 1.0,
            hazardSpeedMult: 1.0,
            scoreMult: 1.0
        },
        schwer: {
            label: "Schwer",
            startHearts: 2,
            respawnHearts: 2,
            enemySpeedMult: 1.25,
            projectileSpeedMult: 1.3,
            shootCooldownMult: 0.72,
            hazardSpeedMult: 1.2,
            scoreMult: 1.35
        }
    };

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
        introMessage: "Anno 1899: Überall Kohle, zischender Dampf und jede Menge Ruß in der Luft. Strom ist hier noch purer Luxus für ein paar Glühbirnen und die Straßenbahn. Arbeitsschutz wird eher klein geschrieben – und von künstlicher Intelligenz ahnt zum Glück noch niemand etwas.",
        signs: ["KOHLENLAGER", "KESSELHAUS: ZUTRITT VERBOTEN", "ARBEITSSCHUTZ: KOMMT SPÄTER", "SCHICHTDAUER: 12 STUNDEN"]
    }, {
        name: "Konventionelle Kraftwerke",
        skyColors: ["#5aa2e0", "#8cc4f0", "#c8e4f8"],
        groundColor: "#8d97a3",
        groundTopColor: "#fdd835",
        liquidColor: "#2f78b8",
        platformColor: "#c9a040",
        hazardType: 0,
        introMessage: "Willkommen auf der Ingelheimer Aue: Wo riesige Turbinen brummen, entstehen zuverlässig Strom, Fernwärme und heißer Dampf für die ganze Region. Mindestens genauso beeindruckend wie die Leistung der Anlagen ist allerdings der tägliche Berg an leeren Kaffeebechern in den Leitwarten.",
        signs: ["GASTURBINE", "FERNWÄRME-SPEICHER", "INGELHEIMER AUE", "BITTE HELM AUFSETZEN"]
    }, {
        name: "Müllheizkraftwerk",
        skyColors: ["#3a2c50", "#8a4a50", "#e0904a"],
        groundColor: "#4d3d34",
        groundTopColor: "#a87",
        liquidColor: "#f55a10",
        platformColor: "#7a6a60",
        hazardType: 1,
        introMessage: "Müllheizkraftwerk: Hier wird der Abfall von über 500.000 Menschen thermisch verwertet und ganz nebenbei in wertvolle Energie verwandelt. Ein heißes Pflaster für alles, was weg muss – und der perfekte Ort, um auch ein paar alte Altlasten endgültig loszuwerden.",
        signs: ["MÜLLHEIZKRAFTWERK", "KRANKANZEL: BITTE NICHT WINKEN", "ANLIEFERUNG", "MÜLLBUNKER: NUR MIT BADGE"]
    }, {
        name: "Rechenzentrum Green Rocks",
        skyColors: ["#0a0e13", "#10161d", "#18212b"],
        groundColor: "#262d35",
        groundTopColor: "#59656f",
        liquidColor: "#17465f",
        platformColor: "#56616c",
        hazardType: 2,
        introMessage: "Rechenzentrum Green Rocks: Hightech trifft auf Nachhaltigkeit mit cleverer Rheinwasser-Kühlung und genug Abwärme, um mal eben 20.000 Haushalte zu beheizen. Ein echtes Vorzeigeprojekt für die digitale Zukunft – und regelmäßig ein äußerst beliebter Treffpunkt für motivierte Demonstranten.",
        signs: ["GREEN ROCKS", "JOINT VENTURE", "ABWÄRME FÜR 20.000 HAUSHALTE", "RHEINWASSER-KÜHLUNG"]
    }, {
        name: "Windpark",
        skyColors: ["#4aa0e8", "#86c4f4", "#cde8fa"],
        groundColor: "#5a8a3a",
        groundTopColor: "#8acb4a",
        liquidColor: "#2f78b8",
        platformColor: "#a08050",
        hazardType: 2,
        introMessage: "Willkommen im Windpark: Hier oben weht endlich der frische Wind für die Energiewende! Während die gewaltigen Rotorblätter unermüdlich sauberen Strom aus der Luft zaubern, solltest du deine Frisur festhalten – und plötzliche Böen bitte nicht persönlich nehmen.",
        signs: ["WINDPARK", "WIND-TO-GAS-PARK", "UMSPANNWERK: NICHT ANFASSEN", "BÖEN BITTE NICHT PERSÖNLICH NEHMEN"]
    }, {
        name: "Baustelle Campus",
        skyColors: ["#7ab0d8", "#a8cce4", "#d8e8f0"],
        groundColor: "#a8844c",
        groundTopColor: "#d9b36a",
        liquidColor: "#6a4a2a",
        platformColor: "#e8b020",
        hazardType: 2,
        introMessage: "Baustelle Campus: Kaum zu glauben, aber hier geht es endlich sichtbar weiter! Zwischen Kränen, Bauzäunen und fliegenden Schweißfunken wächst das neue Bürogebäude Stück für Stück in die Höhe. Also Helm auf, Bauch einziehen und bloß nicht über den Bauplan stolpern.",
        signs: ["BAUSTELLE CAMPUS", "NEUES BÜROGEBÄUDE", "HELMPFLICHT", "SCHWEISSFUNKEN: ABSTAND HALTEN"]
    }, {
        name: "Batteriespeicher",
        skyColors: ["#242a32", "#39424c", "#5d6873"],
        groundColor: "#4b5158",
        groundTopColor: "#7a828a",
        liquidColor: "#25323c",
        platformColor: "#3b3b3b",
        hazardType: 2,
        introMessage: "Batteriespeicher: Hinter diesen unscheinbaren Containern wartet geballte Energie geduldig auf ihren großen Auftritt im Stromnetz. Millionen Volt stehen hier jederzeit auf Abruf bereit – also bitte weder schütteln noch mit dem Metallschlüssel daran herumspielen.",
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
        introMessage: "Anno 2050: Willkommen in der glänzenden Zukunft! Unser Fusionskraftwerk liefert endlich saubere Energie im Überfluss, der Kaffee wird quantengebrüht und die Autos haben tatsächlich fliegen gelernt – zumindest solange der Flugkorridor zwischen Mainz und Wiesbaden nicht wieder im Stau steckt.",
        signs: ["FUSIONSREAKTOR", "PLASMA-EINSCHLUSS: STABIL", "FLUGKORRIDOR MAINZ-WIESBADEN", "KAFFEEAUTOMAT: QUANTENGEBRÜHT"]
    }];
    const LEVEL_COUNT = LEVEL_THEMES.length;

    /* ===== Gegner mit individuellen 16x16 Pixel-Art-Designs & Spezialverhalten ===== */
    const ENEMY_TYPES = [{
        name: "Regulator",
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
        name: "Cyberspion",
        speed: 1,
        points: 150,
        defeatMessage: "Eindringlich abgewehrt!",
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
        name: "Gaspreis",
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
        name: "Rheinmonster",
        speed: .4,
        maxHp: 2,
        points: 200,
        defeatMessage: "Ab in die Fluten!",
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
        name: "Fachkräftemangel",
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
        name: "Altlasten",
        speed: .9,
        canHop: 1,
        maxHp: 6,
        scale: 2,
        points: 500,
        defeatMessage: "Lager ausgemistet!",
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
        name: "Prozessschnecke",
        speed: .15,
        maxHp: 3,
        points: 250,
        defeatMessage: "Freigabe erteilt!",
        tauntMessage: "Mach dich auf was gefasst!",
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
    }, {
        // Spezieller Gegner 1: Fliegende Drohne, die Kai anvisiert und Schüsse abfeuert (Level 2–8)
        name: "Spionagedrohne",
        speed: .75,
        canFly: 1,
        aimDrone: 1,
        points: 200,
        defeatMessage: "Drohne außer Gefecht gesetzt!",
        palette: { d: "#363b42", m: "#6e7681", r: "#ff4d4d", y: "#ffd33d", c: "#79c0ff", k: "#111111" },
        rows: [
            "..mm..mmmmmm..mm..",
            ".mmmm.dddddddd.mmmm",
            "...mm.drrrrrrd.mm..",
            "......drrrrrrd.....",
            "....mmddddddddmm...",
            "..mm..dccccccd..mm.",
            "......dddddddddd...",
            ".......yy....yy....",
            "......dd......dd..."
        ]
    }, {
        // Spezieller Gegner 2: Sicherheitsinspektor – blockt Stomps von vorn, verwundbar nur von hinten/oben
        name: "Sicherheitsinspektor",
        speed: .45,
        frontShield: 1,
        maxHp: 2,
        points: 250,
        defeatMessage: "Audit bestanden!",
        palette: { s: "#8b949e", d: "#484f58", y: "#ffd33d", o: "#d29922", r: "#da3633", k: "#111111" },
        rows: [
            "....ssssss......",
            "...ssssssss.....",
            "...sskkkkss.....",
            "...ssssssss.yy..",
            "..sssssssss.yy..",
            "..ss.ssss.s.yy..",
            "..ss.ssss.s.yy..",
            "..ss.ssss.s.yy..",
            "..ss.ssss.s.yy..",
            "..ss.ssss.s.yy..",
            "..ss.ssss.s.yy..",
            "...s.ssss.s.yy..",
            "...d.dddd.d.yy..",
            "...d..dd..d.yy..",
            "..dd..dd..dd....",
            "..kk..kk..kk...."
        ]
    }, {
        // Spezieller Gegner 3: Teilt sich beim Besiegen in zwei kleine, flinke Ableger auf (nur Level 8)
        name: "Fusionsteiler",
        speed: .5,
        splitsOnDeath: 1,
        points: 200,
        defeatMessage: "Kernspaltung!",
        palette: { c: "#00f0ff", b: "#0088cc", p: "#ff2a85", w: "#ffffff", k: "#111111" },
        rows: [
            ".....cccccccc.....",
            "...ccbbbbbbbbcc...",
            "..ccbbbbbbbbbbcc..",
            "..cbppppppppppbc..",
            ".ccbppwwwwwwppbcc.",
            ".ccbpwwkkkkwwpbcc.",
            ".ccbpwwkkkkwwpbcc.",
            ".ccbppwwwwwwppbcc.",
            ".ccbbbbbbbbbbbbcc.",
            "..ccbbbbbbbbbbcc..",
            "..ccbb..bb..bbcc..",
            "...cc..cccc..cc...",
            "....c...cc...c...."
        ]
    }, {
        // Kleiner Ableger des Fusionsteilers (wird beim Teilen erzeugt)
        name: "Minifusionskern",
        speed: 1.15,
        canHop: 1,
        isSplitChild: 1,
        points: 100,
        defeatMessage: "Plasmakern stabilisiert!",
        palette: { c: "#7df9ff", b: "#00a8e8", p: "#ff5ca8", w: "#ffffff", k: "#111111" },
        rows: [
            "..cccc..",
            ".cbbbbc.",
            ".cbppbc.",
            ".cbpkwc.",
            ".cbbbbc.",
            "..cc.cc."
        ]
    }, {
        // Spezieller Gegner 4: Erzeugt in Intervallen Windböen, die Kai zur Seite schieben
        name: "Politik",
        speed: .55,
        canFly: 1,
        gustEmitter: 1,
        points: 200,
        defeatMessage: "Sturm abgeflaut!",
        palette: { w: "#e6edf3", c: "#88d8ff", b: "#4b8bbe", y: "#ffd33d", k: "#111111" },
        rows: [
            ".....wwwwww.....",
            "...wwccccccww...",
            "..wccbbbbbbccw..",
            "..wcbkwbbwkbcw..",
            "..wcbkwbbwkbcw..",
            ".wwcbbbbbbbbcww.",
            ".wwccyyyyyyccww.",
            "..wwwccccccwww..",
            "...cc..cc..cc...",
            "..cc....cc....cc"
        ]
    }];

    // Sprüche bei Treffern gegen den Spieler oder Gegner
    const DAMAGE_QUOTES = [
        "Das war wohl nichts.",
        "Aufgabe erfolgreich gescheitert.",
        "Schwerkraft: 1 – Du: 0.",
        "Pro-Tipp: Nicht sterben.",
        "Keine Sorge, das hat niemand gesehen.",
        "Dein Schutzengel hat gerade Mittagspause.",
        "Das sah in deinem Kopf bestimmt cooler aus.",
        "Autsch. Das gibt morgen Muskelkater.",
        "Respawn in 3, 2, 1 … versuch’s diesmal mit Talent.",
        "Herzlichen Glückwunsch, du hast den Boden gefunden!"
    ];
    const ENEMY_HIT_QUOTES = [
        "Aua!", 
        "Hey!", 
        "Lass das!",
        "Pass doch auf!",
        "So nicht!"
    ];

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

    const BOSSES = [
            ["Aktenordner-Golem", "AKTE", "#7a6a50", "#d9c9a0"], 
            ["Datenschutz-Koloss", "DSGVO", "#2f5f9f", "#ffd33d"], 
            ["Firewall-Wächter", "SEC", "#9f2f2f", "#ff9f1c"], 
            ["Token-Kraken", "TOKEN", "#6f3f9f", "#ffd84a"], 
            ["Daten-Silo", "DATEN", "#3f7f5f", "#9be3c0"], 
            ["Langsamer IT-Dienstleister", "TICKET", "#555a63", "#e0a020"], 
            ["Skill-Gap-Golem", "SKILL", "#9f5f2f", "#f0d090"]
        ],
        NPCS = [
            [
                ["Heinz", ["Früher alles ohne KI. Nur Muskeln!", "Das Schichtbuch? Hab ich im Kopf."]], 
                ["Lotte", ["Spring auf die Kohlewagen!", "Schichtende ist erst um acht."]]
            ],
            [
                ["Murat", ["Förderband: Gegenlaufen hilft!", "Fernwärme für halb Mainz. Gern!"]], 
                ["Petra", ["Gegner stapeln gibt Kombos!", "Stomps ohne Pause = mehr Punkte."]]
            ],
            [
                ["Jürgen", ["Der Greifer trägt dich. Hüpf drauf!", "Hier landet alles. Auch Altlasten."]], 
                ["Sabine", ["Flammen warnen erst. Beobachten!", "Müll ist unser Rohstoff."]]
            ],
            [
                ["Tim", ["Firewall-Laser: Takt abwarten!", "Die Lüfter schieben dich."]], 
                ["Nora", ["Rheinwasser kühlt die Server.", "Token sind teuer. Sammle sie!"]]
            ],
            [
                ["Olaf", ["Bei Böen nicht gegen den Wind!", "Wind liefert Strom, keinen Rückenwind."]], 
                ["Mia", ["Das Silo am Ende: aufs Haupt springen!", "Data Readiness fängt bei Daten an."]]
            ],
            [
                ["Karl", ["Kranlasten pendeln. Takt abpassen!", "Termin? Läuft... fast termingerecht."]], 
                ["Jule", ["Der IT-Dienstleister kommt gleich.", "Ticket 4711: in Bearbeitung."]]
            ],
            [
                ["Elif", ["Zäune stehen unter Strom. Warten!", "Wir speichern Sonne für den Winter."]], 
                ["Ben", ["Power-ups einsammeln lohnt sich!", "Skill-Gap? Wir bilden aus!"]]
            ],
            [
                ["Dr. Stein", ["Schwerelos! Spring, so hoch du willst.", "Fusion: in 10 Jahren. Immer."]], 
                ["Kai-Fan", ["Flugautos? Endlich Taxi in der Luft.", "Letzter Boss: Gib alles!"]]
            ]
        ],
        AMBIENT = [
            ["ash", "rgba(120,85,40,.16)"], 
            ["rain", "rgba(40,60,90,.18)"], 
            ["ember", "rgba(120,40,10,.12)"], 
            ["data", "rgba(0,30,50,.10)"], 
            ["wind", "rgba(255,255,255,.04)"], 
            ["dust", "rgba(255,140,40,.10)"], 
            ["spark", "rgba(20,30,60,.14)"], 
            ["mote", "rgba(0,200,255,.07)"]
        ],
        POWER_INFO = { 
            turbo: ["T", "#ff8a1f", "Kaffee-Turbo"], 
            helm: ["H", "#ffd33d", "Schutzhelm"], 
            jump2: ["2", "#3a9ad9", "Doppelsprung"], 
            bot: ["KI", "#3ddc84", "KI-Assistent"] 
        };

    window.KMW.data = {
        PILLARS,
        SECRET_ROOM_NAMES,
        DIFFICULTIES,
        LEVEL_THEMES,
        LEVEL_COUNT,
        ENEMY_TYPES,
        DAMAGE_QUOTES,
        ENEMY_HIT_QUOTES,
        PLAYER_HEAD,
        PLAYER_FRAME_IDLE,
        PLAYER_WALK_FRAMES,
        PLAYER_FRAME_JUMP,
        PLAYER_PALETTE,
        BOSSES,
        NPCS,
        AMBIENT,
        POWER_INFO
    };
})();