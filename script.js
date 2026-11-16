(() => {
    const $ = s => document.querySelector(s),
        cv = $("#c"),
        cx = cv.getContext("2d"),
        ov = $("#ov"),
        bn = $("#bn");
    const rnd = a => a[Math.random() * a.length | 0],
        rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

    const P = [
        {
            t: "Zielbild und Nutzen",
            s: "Bis 2029 ist KI ein etablierter Hebel zur Verbesserung von Effizienz, Qualität und Entscheidungsfähigkeit sowie zur Entwicklung neuer Leistungen. KI-Initiativen werden konsequent an ihrem nachweisbaren Nutzen für KMW ausgerichtet.",
            b: [
                ["KI dient der Wertschöpfung", "Einsatz dort, wo sie Prozesse vereinfacht, die Qualität verbessert, Entscheidungen unterstützt oder neue Leistungen ermöglicht"],
                ["Nutzen vor Technologie", "Anwendungsfälle werden anhand einheitlicher Kriterien für Nutzen, Risiko, Aufwand, Datenverfügbarkeit und strategische Bedeutung bewertet. Erfolgreiche Anwendungen werden skaliert, Vorhaben ohne ausreichenden Nutzen konsequent beendet"],
                ["Menschliche Verantwortung", "KI darf Aufgaben und Entscheidungen innerhalb eindeutig definierter Grenzen selbstständig übernehmen. Für wesentliche und kritische Entscheidungen bleiben menschliche Verantwortung, Eingriffsmöglichkeiten und geeignete Kontrollmechanismen erhalten"]
            ]
        },
        {
            t: "Daten und Wissen",
            s: "Bis 2029 kann KMW relevante Daten und Unternehmenswissen kontrolliert, sicher und automatisiert für KI-Anwendungen nutzbar machen. Datenqualität, Verantwortlichkeiten, Schutzbedarf und Zugriffsrechte sind dabei transparent geregelt.",
            b: [
                ["Datenreife als Voraussetzung", "Datenqualität, Metadaten, Klassifikation und klare Verantwortlichkeiten bilden die Grundlage für verlässliche KI."],
                ["Unternehmenswissen erschließen", "Dokumente, Fachdaten und weitere Wissensquellen sollen kontrolliert für KI nutzbar gemacht werden."],
                ["Kontext gezielt bereitstellen", "KI-Systeme und Agenten erhalten nur die Informationen, die sie für ihre jeweilige Aufgabe benötigen. Berechtigungen und Schutzbedarf gelten dabei unverändert."],
                ["Interoperabilität und Datenräume", "KMW gestaltet Datenmodelle und Schnittstellen so, dass relevante Daten künftig kontrolliert und standardisiert mit Partnern sowie deutschen und europäischen Datenräumen ausgetauscht werden können."],
                ["Potenziale im Kerngeschäft erschließen", "Besonderes Potenzial besteht in domänenspezifischer KI auf Basis von Anlagen-, Prozess- und Betriebsdaten sowie perspektivisch in Industrial und Physical AI."],
            ]
        },
        {
            t: "Technologie und Architektur",
            s: "Bis 2029 verfügt KMW über eine standardisierte und zugleich offene KI-Architektur, in der Assistenten, Modelle und KI-Agenten sicher integriert, betrieben und bei Bedarf ausgetauscht werden können.",
            b: [
                ["Zentrale KI-Plattformen", "KMW verfolgt einen Plattformansatz mit möglichst wenigen, standardisierten und integrierbaren KI-Plattformen."],
                ["Offenheit bewahren", "Andere Modelle, lokale Lösungen oder spezialisierte KI-Dienste bleiben möglich, wenn Datenschutz, Schutzbedarf, Kosten oder fachliche Anforderungen dies rechtfertigen."],
                ["KI-Agenten berücksichtigen", "Neben klassischen Assistenten werden zunehmend Systeme relevant, die Aufgaben selbstständig planen und ausführen. Darauf sollte die Architektur von Beginn an vorbereitet sein."]
            ]
        },
        {
            t: "Steuerung, Sicherheit und Qualität",
            s: "Bis 2029 verfügt KMW über ein verbindliches Governance-, Risiko- und Betriebsmodell für KI. Umfang von Kontrolle, Freigabe und Überwachung richten sich nach den möglichen Auswirkungen einer Anwendung.",
            b: [
                ["Klare Regeln", "Zuständigkeiten, zulässige Daten, Freigaben, Schutzbedarf und Grenzen der Automatisierung werden verbindlich festgelegt."],
                ["Abgestufte Autonomie", "Je größer die möglichen Auswirkungen eines KI-Agenten sind, desto stärker müssen Berechtigungen, Überwachung und menschliche Freigaben sein."],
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
            t: "Wirtschaftlichkeit und digitale Souveränität",
            s: "Bis 2029 kann KMW Kosten, Nutzen und technologische Abhängigkeiten seiner wesentlichen KI-Anwendungen transparent bewerten und behält die Fähigkeit, Modelle, Technologien und Dienstleister bei Bedarf zu wechseln.",
            b: [
                ["Kosten transparent machen", "Lizenz-, Rechen-, Token- und Betriebskosten möglichst je Anwendungsfall erfassen, in Echtzeit auswerten und dem tatsächlichen Nutzen gegenüberstellen."],
                ["Abhängigkeiten begrenzen", "Daten, Wissen und Schnittstellen so gestalten, dass ein Wechsel von Modellen oder Anbietern grundsätzlich möglich bleibt."],
                ["Eigenes Wissen erhalten", "Kritisches Wissen über KI-Architektur, Daten, Sicherheit und Betrieb darf nicht vollständig bei externen Dienstleistern liegen."]
            ]
        },
        {
            t: "Organisation, Befähigung und Innovation",
            s: "Bis 2029 verfügen Mitarbeitende, Führungskräfte und IT entsprechend ihrer Aufgaben über die notwendige KI-Kompetenz. Verantwortlichkeiten für Entwicklung, Freigabe und Betrieb von KI sind dauerhaft in der Organisation verankert.",
            b: [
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

    const TH = [{
        n: "Kraftwerk",
        sky: ["#5aa2e0", "#8cc4f0", "#c8e4f8"],
        g: "#8d97a3",
        t: "#fdd835",
        l: "#2f78b8",
        pl: "#c9a040",
        hz: 0,
        m: "Ingelheimer Aue: Hier entstehen Strom, Fernwärme und Dampf. Und ein Berg an Kaffeebechern.",
        s: ["GASTURBINE", "FERNWÄRME-SPEICHER", "INGELHEIMER AUE", "BITTE HELM AUFSETZEN"]
    }, {
        n: "Müllheizkraftwerk",
        sky: ["#3a2c50", "#8a4a50", "#e0904a"],
        g: "#4d3d34",
        t: "#a87",
        l: "#f55a10",
        pl: "#7a6a60",
        hz: 1,
        m: "Müllheizkraftwerk: Entsorgung für über 500.000 Menschen. Und für Altlasten.",
        s: ["MÜLLHEIZKRAFTWERK", "KRANKANZEL: BITTE NICHT WINKEN", "ANLIEFERUNG", "MÜLLBUNKER: NUR MIT BADGE"]
    }, {
        n: "Rechenzentrum Green Rocks",
        sky: ["#102040", "#1c3a6a", "#2a5a8a"],
        g: "#aab6c2",
        t: "#7fb523",
        l: "#2bd0f0",
        pl: "#4a7a9a",
        hz: 2,
        m: "Green Rocks: Rheinwasser-Kühlung, Abwärme für 20.000 Haushalte. Und Gegner.",
        s: ["GREEN ROCKS", "JOINT VENTURE", "ABWÄRME FÜR 20.000 HAUSHALTE", "RHEINWASSER-KÜHLUNG"]
    }, {
        n: "Windpark",
        sky: ["#4aa0e8", "#86c4f4", "#cde8fa"],
        g: "#5a8a3a",
        t: "#8acb4a",
        l: "#2f78b8",
        pl: "#a08050",
        hz: 2,
        m: "Windpark: Hier weht der Wind für die Energiewende.",
        s: ["WINDPARK", "WIND-TO-GAS-PARK", "UMSPANNWERK: NICHT ANFASSEN", "BÖEN BITTE NICHT PERSÖNLICH NEHMEN"]
    }, {
        n: "Baustelle Campus",
        sky: ["#7ab0d8", "#a8cce4", "#d8e8f0"],
        g: "#a8844c",
        t: "#d9b36a",
        l: "#6a4a2a",
        pl: "#e8b020",
        hz: 2,
        m: "Baustelle Campus: Endlich geht es weiter.",
        s: ["BAUSTELLE CAMPUS", "NEUES BÜROGEBÄUDE", "HELMPFLICHT", "SCHWEISSFUNKEN: ABSTAND HALTEN"]
    }, {
        n: "Batteriespeicher",
        sky: ["#1b2c4f", "#2f5a86", "#7fb0cc"],
        g: "#6b727c",
        t: "#9aa3ad",
        l: "#4a90c8",
        pl: "#7d8896",
        hz: 2,
        m: "Batteriespeicher: Hier wartet der Strom auf seinen großen Auftritt. Bitte nicht schütteln.",
        s: ["BATTERIESPEICHER", "LADEZUSTAND: 87 %", "BITTE NICHT KURZSCHLIESSEN", "TRAFOSTATION: NICHT ANFASSEN"]
    }];
    const GY = 150,
        KH = 17;

    /* ===== Gegner ===== */
    const ET = [{
        n: "DSGVO-Drache",
        B: "#3a3",
        d: "#165",
        a: "#fd3",
        q: "#fd3",
        top: 0,
        pat: 0,
        sp: .6,
        w: "Rechtsgrundlage geklärt!"
    }, {
        n: "IT-Security-Wächter",
        B: "#778",
        d: "#334",
        a: "#d33",
        q: "#d33",
        top: 2,
        pat: 2,
        sp: 1,
        w: "Zugriff gewährt!"
    }, {
        n: "Token-Krake",
        B: "#a4c",
        d: "#648",
        a: "#fd3",
        q: "#fd3",
        top: 1,
        pat: 1,
        sp: .5,
        hop: 1,
        w: "Budget genehmigt!"
    }, {
        n: "Datensumpf-Monster",
        B: "#7a5",
        d: "#543",
        a: "#4a2",
        q: "#754",
        top: 2,
        pat: 2,
        sp: .4,
        hp: 2,
        w: "Daten bereinigt!"
    }, {
        n: "Skill-Lücken-Gespenst",
        B: "#dde",
        d: "#99b",
        a: "#99b",
        q: "#86c",
        top: 1,
        pat: 1,
        sp: .7,
        fly: 1,
        w: "Schulung gebucht!"
    }, {
        n: "Schon-immer-so-Geist",
        B: "#d83",
        d: "#852",
        a: "#fff",
        q: "#36c",
        top: 2,
        pat: 0,
        sp: .9,
        hop: 1,
        hp: 4,
        s: 2,
        w: "Wir probieren’s mal anders!"
    }, {
        n: "Der langsame IT-Dienstleister",
        B: "#9ab",
        d: "#567",
        a: "#f90",
        q: "#ff6",
        top: 3,
        pat: 2,
        sp: .15,
        hp: 3,
        w: "Ticket geschlossen! Nach nur 6 Wochen!",
        tn: "Ihr Ticket wird in 5–10 Werktagen bearbeitet."
    }];
    const MOCK = [
        "Bitte stellen Sie ein Ticket!", 
        "Das muss der Betriebsrat sehen!", 
        "Das ist kein Quick Win!", 
        "Autsch! Das gibt Überstunden!"
    ];
    const HIT = [
        "Aua! Das war fundiert!", 
        "Valides Argument!", 
        "Nicht die Best Practices!"
    ];

    /* ===== Sprites ===== */
    const F = (c, x, y, w, h) => {
        cx.fillStyle = c;
        cx.fillRect(Math.round(x), Math.round(y), w, h)
    };
    const disc = (c, X, Y, R) => {
        for (let dy = -R; dy <= R; dy++)
            for (let dx = -R; dx <= R; dx++)
                if (dx * dx + dy * dy <= R * R) F(c, X + dx, Y + dy, 1, 1)
    };
    const spr = (rows, pal, x, y, s, f) => rows.forEach((r, j) => {
        const n = r.length;
        for (let c = 0; c < n; c++) {
            const p = pal[f ? r[n - 1 - c] : r[c]];
            if (p) F(p, x + c * s, y + j * s, s, s)
        }
    });
    const UPK = ["...yyyyyy...", "..yyyyyyyy..", ".yyyyyyyyyy.", ".oooooooooo.", "..ssssssss..", "..sesssses..", "..ssssssss..", "...ssmmss...", "..vvvvvvvv..", ".vvwvvvvwvv.", ".vvwvvvvwvv.", "ss.vvvvvv.ss", "...vvvvvv...", "...bbbbbb..."];
    const KA = UPK.concat(["...bb..bb...", "...bb..bb...", "..kkk..kkk.."]);
    const KB = UPK.concat(["....bbbb....", "....bbbb....", "...kkkkkk..."]);
    const KP = {
        y: "#fd3",
        o: "#c90",
        s: "#f0b080",
        e: "#000",
        m: "#c55",
        v: "#f60",
        w: "#eee",
        b: "#2a4a9a",
        k: "#222"
    };
    const TOP = [
        ["...a....", "...aB...", "..BBBBBB"],
        [".......a", ".......a", "..BBBBBB"],
        ["..a.a.a.", "..aaaaaa", "..BBBBBB"],
        ["..aaaa..", "..aBBa..", "..BBBBBB"]
    ];
    const MID = [".BBBBBBB", ".BBWWBBB", ".BBWKBBB", ".BBBBBBB", ".BKKKKKK", ".BWBWBWB", ".BBBBBBB"];
    const PAT = [
        ["BBBBqqqq", "BBBBqKKK", "BBBBqqqq"],
        ["BBBBBqqq", "BBBBqqKq", "BBBBBqqq"],
        ["BBBBqBqB", "BBBBqBqB", "BBBBqBqB"]
    ];
    const LEG = [".BBBBBBB", ".BB..BBB", ".dd..ddd"];
    const mir = r => r + [...r].reverse().join("");
    ET.forEach(e => {
        e.rows = [].concat(TOP[e.top], MID, PAT[e.pat], LEG).map(mir);
        e.pal = {
            B: e.B,
            d: e.d,
            a: e.a,
            q: e.q,
            W: "#fff",
            K: "#111"
        };
        e.s = e.s || 1;
        e.hp = e.hp || 1
    });

    /* ===== Zustand und Levelaufbau ===== */
    let lv = 0,
        W = 3000,
        GP, SEG, PL, SG, E, I, HZ, CF, CPS, k, got = 0,
        hearts = 3,
        cp = 40,
        paused = 1,
        closeCb = null,
        pops = [],
        parts = [],
        t = 0,
        jb = 0,
        lh = "",
        bt;
    const K = {
            l: 0,
            r: 0
        },
        segAt = x => SEG.find(s => x >= s[0] + 8 && x < s[1] - 8);

    function build(n) {
        lv = n;
        const th = TH[n],
            c = P[n].b.length,
            R = rng(n * 977 + 13);
        W = 1500 + c * 420;
        const IX = [];
        for (let j = 0; j < c; j++) IX.push(Math.round((520 + j * (W - 1040) / (c - 1)) / 20) * 20);
        GP = [];
        for (let x = 640; x < W - 560; x += 380 + (R() * 220 | 0)) {
            const g = Math.round(x / 20) * 20;
            if (!IX.some(i => Math.abs(i - g) < 110)) GP.push([g, g + 40])
        }
        SEG = [];
        let s0 = 0;
        GP.forEach(g => {
            SEG.push([s0, g[0]]);
            s0 = g[1]
        });
        SEG.push([s0, W]);
        PL = SEG.map(s => [s[0], GY, s[1] - s[0]]);
        for (let j = 0; 140 + j * 230 < W - 300; j++) PL.push([140 + j * 230, j % 2 ? 110 : 116, 40 + (j % 3) * 8]);
        I = IX.map((x, j) => {
            const hi = j % 2 == 1;
            if (hi) PL.push([x - 30, 116, 40], [x - 10, 84, 44]);
            return {
                x,
                y: hi ? 68 : 132,
                n: j,
                got: 0
            }
        });
        E = [];
        const add = (ty, x, hw) => {
            const s = segAt(x);
            if (!s) return;
            const T = ET[ty],
                w = 16 * T.s,
                x0 = Math.max(s[0] + 8, x - hw),
                x1 = Math.min(s[1] - 8, x + hw + w);
            if (x1 - x0 < w + 20) return;
            E.push({
                T,
                x: x0,
                x0,
                x1,
                dir: 1,
                y: GY - w,
                vy: 0,
                cd: 30 + (R() * 60 | 0),
                hp: T.hp,
                alive: 1,
                inv: 0,
                ph: R() * 6
            })
        };
        IX.forEach((x, j) => add(n == 5 ? (j == c - 1 ? 5 : Math.floor(R() * 5)) : n, x, n == 5 && j == c - 1 ? 80 : 60));
        const ex = 1 + (n >> 1);
        for (let j = -1; j < c; j++) {
            const a = j < 0 ? 300 : IX[j],
                b = j < c - 1 ? IX[j + 1] : W - 300;
            for (let q = 0; q < ex; q++) add(R() < .3 + .05 * n ? 6 : Math.floor(R() * 5), a + (b - a) * (q + 1) / (ex + 1), 50)
        }
        HZ = [];
        for (let x = 420; x < W - 350; x += 420 + (R() * 200 | 0)) {
            const g = Math.round(x / 20) * 20;
            if (segAt(g) && segAt(g + 14) && !IX.some(i => Math.abs(i - g) < 70)) HZ.push([g, th.hz])
        }
        const gr = f => {
            let x = Math.round(W * f / 20) * 20 + 10;
            while (!segAt(x)) x += 20;
            return x
        };
        CF = [.3, .55, .8].map(f => ({
            x: gr(f),
            y: 138,
            got: 0
        }));
        CPS = [40, gr(.33), gr(.66)];
        SG = [
            [10, "KMW · " + th.n.toUpperCase()]
        ];
        for (let x = 620, j = 0; x < W - 400; x += 820, j++) SG.push([x, th.s[j % th.s.length]]);
        SG.push([W - 170, "AUSGANG"]);
        got = 0;
        hearts = 3;
        cp = 40;
        pops = [];
        parts = [];
        lh = "";
        k = {
            x: 40,
            y: 100,
            vx: 0,
            vy: 0,
            on: 0,
            dir: 1,
            inv: 0
        };
    }

    function banner(s, ms) {
        bn.textContent = s;
        bn.style.display = "block";
        clearTimeout(bt);
        bt = setTimeout(() => bn.style.display = "none", ms || 2500)
    }
    const pop = (x, y, s) => pops.push({
        x,
        y,
        s,
        l: 80
    });

    function hurt() {
        if (k.inv > 0) return;
        k.inv = 90;
        k.vy = -3.5;
        hearts--;
        pop(k.x, k.y - 6, rnd(MOCK));
        if (hearts < 1) {
            hearts = 3;
            banner("Zu viele Arbeitskreise! Kaffee nachgefüllt.", 2500);
            respawn()
        }
    }

    function respawn() {
        k.x = cp;
        k.y = 100;
        k.vy = 0;
        k.vx = 0
    }
    const hzs = h => {
        const c = (t + h[0] * 7) % 200;
        return c < 110 ? 0 : c < 140 ? 1 : 2
    };

    /* ===== Update ===== */
    function upd() {
        const on = k.on;
        k.vx = (K.r - K.l) * 1.7;
        if (k.vx) k.dir = k.vx > 0 ? 1 : -1;
        if (jb > 0) {
            jb--;
            if (on) {
                k.vy = -5.4;
                jb = 0
            }
        }
        k.vy = Math.min(6, k.vy + .28);
        k.x = Math.max(0, Math.min(W - 10, k.x + k.vx));
        const pb = k.y + KH;
        k.y += k.vy;
        k.on = 0;
        if (k.vy >= 0)
            for (const p of PL)
                if (k.x + 10 > p[0] && k.x < p[0] + p[2] && pb <= p[1] + .5 && k.y + KH >= p[1]) {
                    k.y = p[1] - KH;
                    k.vy = 0;
                    k.on = 1
                }
        if (k.inv > 0) k.inv--;
        if (k.y > 200) {
            k.inv = 0;
            hurt();
            respawn()
        }
        for (const c of CPS)
            if (k.x > c && c > cp) {
                cp = c;
                pop(c, GY - 40, "Kontrollpunkt!")
            }
        for (const h of HZ)
            if (hzs(h) == 2 && k.x + 10 > h[0] && k.x < h[0] + 14 && k.y + KH > GY - 44) hurt();
        for (const e of E) {
            if (!e.alive) continue;
            const T = e.T,
                s = T.s,
                w = 16 * s;
            e.x += e.dir * T.sp;
            if (e.x < e.x0 || e.x + w > e.x1) e.dir *= -1;
            if (T.fly) e.y = 108 + Math.sin(t / 25 + e.ph) * 14;
            else {
                e.vy += .25;
                e.y += e.vy;
                if (e.y >= GY - w) {
                    e.y = GY - w;
                    e.vy = 0;
                    if (T.hop && --e.cd <= 0) {
                        e.vy = -4.4;
                        e.cd = 60
                    }
                }
            }
            if (T.tn && Math.abs(e.x - k.x) < 100 && (t + (e.ph * 37 | 0)) % 260 == 0) pop(e.x - 30, e.y - 8, T.tn);
            if (e.inv > 0) {
                e.inv--;
                continue
            }
            if (k.x + 10 > e.x + 2 && k.x < e.x + w - 2 && k.y + KH > e.y + 2 && k.y < e.y + w - 2) {
                if (k.vy > 0 && pb <= e.y + 6) {
                    e.hp--;
                    k.vy = -4.5;
                    e.inv = 25;
                    if (e.hp < 1) {
                        e.alive = 0;
                        pop(e.x, e.y - 4, T.w)
                    } else pop(e.x, e.y - 4, rnd(HIT))
                } else hurt();
            }
        }
        for (const i of I)
            if (!i.got && k.x + 10 > i.x && k.x < i.x + 12 && k.y + KH > i.y && k.y < i.y + 14) {
                i.got = 1;
                got++;
                for (let n = 0; n < 26; n++) {
                    const a = Math.random() * 6.28,
                        v = .6 + Math.random() * 1.8;
                    parts.push({
                        x: i.x + 6,
                        y: i.y + 7,
                        vx: Math.cos(a) * v,
                        vy: Math.sin(a) * v - 1,
                        l: 45,
                        c: n % 3 ? "#ffd84a" : "#fff"
                    })
                }
                showItem(i.n)
            }
        for (const c of CF)
            if (!c.got && k.x + 10 > c.x && k.x < c.x + 8 && k.y + KH > c.y) {
                c.got = 1;
                if (hearts < 3) {
                    hearts++;
                    pop(c.x, c.y - 6, "+1 Motivation")
                } else pop(c.x, c.y - 6, "Lecker!")
            }
        parts.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += .05;
            p.l--
        });
        parts = parts.filter(p => p.l > 0);
        if (k.x > W - 50) {
            if (got < I.length) {
                k.x = W - 52;
                banner("Tür verschlossen: Es fehlen noch " + (I.length - got) + " Details!", 2500)
            } else levelEnd()
        }
    }

    /* ===== Overlays ===== */
    function show(h, cbk) {
        ov.innerHTML = "<div class=card>" + h + "</div>";
        ov.style.display = "block";
        paused = 1;
        closeCb = cbk || null;
        K.l = K.r = 0
    }

    function hide() {
        ov.style.display = "none";
        paused = 0;
        closeCb = null
    }
    const lis = p => "<ul>" + p.b.map(b => "<li><b>" + b[0] + "</b>: " + b[1] + "</li>").join("") + "</ul>";

    function showItem(n) {
        const b = P[lv].b[n];
        show("<div class=eb>" + P[lv].t + " · Detail " + (n + 1) + " von " + I.length + "</div><h1>" + b[0] + "</h1><h2>" + b[1] + "</h2><p><button id=nx>Weiter (Enter)</button></p>", () => {
            hide();
            if (got == I.length) banner("Alle Details gesammelt! Ab zum Ausgang!", 4000)
        });
        $("#nx").onclick = closeCb;
    }

    function startLevel(n) {
        build(n);
        const p = P[n];
        show("<div class=eb>Level " + (n + 1) + " von 6 · " + p.t + "</div><h1>" + TH[n].n + "</h1><p>" + TH[n].m + "</p><p>Sammle die " + p.b.length + " Details dieses Punktes und erreiche den Ausgang.</p><p><button id=go>Los geht’s (Enter)</button></p>", () => hide());
        $("#go").onclick = hide;
    }

    function levelEnd() {
        const p = P[lv],
            last = lv == 5;
        show("<div class=eb>Level " + (lv + 1) + " geschafft</div><h1>" + p.t + "</h1><h2>" + p.s + "</h2>" + lis(p) + "<p><button id=nx>" + (last ? "Zum Finale" : "Weiter zu Level " + (lv + 2)) + " (Enter)</button></p>", () => last ? end() : startLevel(lv + 1));
        $("#nx").onclick = closeCb;
    }

    function end() {
        show("<div class=eb>Strategie komplett</div><h1>KAI hat die Ingelheimer Aue KI-fit gemacht</h1><ol>" + P.map(p => "<li><b>" + p.t + "</b>: " + p.s + "</li>").join("") + "</ol><p>Der Schon-immer-so-Geist ist besiegt. Der IT-Dienstleister hat sich zurückgemeldet (Ticket-Nr. 4711, Bearbeitung ab 2031). Der Betriebsrat wurde informiert.</p><p><button id=ag>Nochmal spielen</button></p>");
        $("#ag").onclick = title;
    }

    function title() {
        build(0);
        show("<div class=eb>Das Abenteuer KI-Strategie</div><h1>KAI unter Strom</h1><h2>Begleite KAI durch die sechs Level der KI-Strategie</h2><p>Von unseren Kraftwerken, über das MHKW und das Rechenzentrum hin zur Baustelle des Campus:</p><p>Jedes Level steht für einen Punkt der KI-Strategie, jedes Item liefert dir weitere Details. Besiege den Datenschutz-Drachen, das IT-Security-Wächter, die Token-Krake, das Datensumpf-Monster, das Skill-Lücken-Gespenst, den langsamen IT-Dienstleister und den War-schon-immer-so-Geist.</p><p>Springe deinen Gegnern auf den Kopf und meide Abgründe, Dampf, Flammen und Funken.</p><p><small>Laufe mit den Pfeiltasten, springe mit der Leertaste.</small></p><p><button id=go>Schicht beginnen (Enter)</button></p>", () => startLevel(0));
        $("#go").onclick = () => startLevel(0);
    }

    /* ===== Zeichnen ===== */
    function rep(sp, f, cam, fn) {
        const n0 = Math.floor((cam * f - 130) / sp);
        for (let n = n0; n < n0 + Math.ceil(480 / sp) + 2; n++) fn(Math.abs(n), n * sp - cam * f)
    }

    function mill(bx, y, r, n) {
        F("#eee", bx, y, 2, GY - y);
        cx.strokeStyle = "#fff";
        cx.lineWidth = 1;
        cx.beginPath();
        for (let i = 0; i < 3; i++) {
            const a = t / 40 + n + i * 2.09;
            cx.moveTo(bx + 1, y);
            cx.lineTo(bx + 1 + Math.cos(a) * r, y + Math.sin(a) * r)
        }
        cx.stroke()
    }

    function bg(cam) {
        const th = TH[lv],
            s = th.sky,
            pc = ["#e84a5f", "#ff9f1c", "#2ec4b6", "#8cb81f", "#3a86ff", "#9b5de5"];
        F(s[0], 0, 0, 320, 60);
        F(s[1], 0, 60, 320, 50);
        F(s[2], 0, 110, 320, 40);
        if (lv == 0) {
            F("#3f7fb5", 0, 128, 320, 22);
            for (let x = 0; x < 340; x += 18) F("#8cc4f0", x + ((t >> 4) % 18), 134 + (x / 18 % 3 | 0) * 4, 6, 1);
            const sh = ((t / 4) % 1400) - 100;
            F("#c33", sh, 119, 24, 6);
            F("#eee", sh + 14, 112, 7, 7);
            rep(210, .3, cam, (n, bx) => mill(bx, 56, 17, n));
            rep(190, .6, cam, (n, bx) => {
                const m = n % 3;
                if (m == 0) {
                    F("#dfe6ee", bx, 66, 54, 84);
                    F("#c8d2de", bx + 2, 62, 50, 4);
                    F("#4b5262", bx, 100, 54, 6);
                    F("#d52b2b", bx, 108, 54, 2)
                } else if (m == 1) {
                    F("#8a96a4", bx, 88, 96, 62);
                    F("#6c7888", bx, 84, 96, 4);
                    for (let c = 0; c < 5; c++) F("#bfe0ff", bx + 6 + c * 18, 96, 10, 12);
                    F("#aab", bx + 100, 28, 10, 122);
                    F("#d33", bx + 100, 28, 10, 5);
                    F("#d33", bx + 100, 44, 10, 5)
                } else {
                    F("#7a8694", bx, 96, 80, 54);
                    for (let c = 0; c < 10; c++) {
                        F("#556", bx + 4 + c * 7, 78, 3, 18);
                        F("#889", bx + 4 + c * 7, 76, 3, 2)
                    }
                }
            });
        }
        if (lv == 1) {
            F("#552a30", 0, 120, 320, 30);
            rep(200, .6, cam, (n, bx) => {
                F("#2a2030", bx, 70, 90, 80);
                for (let r = 0; r < 3; r++)
                    for (let c = 0; c < 5; c++) F((((t >> 4) + r + c + n) % 6) ? "#ffb040" : "#f60", bx + 6 + c * 16, 78 + r * 20, 8, 10);
                F("#3a2a30", bx + 98, 24, 12, 126);
                F("#a22", bx + 98, 24, 12, 4);
                for (let q = 0; q < 3; q++) F("rgba(40,30,40,.6)", bx + 94 + Math.sin(t / 25 + q) * 5, 12 - q * 8, 18, 9);
                F("#555", bx - 20, 50, 150, 4);
                const m = bx + Math.sin(t / 50 + n) * 45 + 45;
                F("#e8b020", m, 46, 14, 9);
                F("#222", m + 7, 55, 1, 30 + Math.sin(t / 20) * 4);
                F("#444", m + 2, 84 + Math.sin(t / 20) * 4, 10, 6);
                F("#5a4030", bx + 112, 126, 56, 24);
                F("#6a4a34", bx + 120, 118, 40, 8);
                F("#7a5a40", bx + 130, 112, 20, 6)
            });
        }
        if (lv == 2) rep(150, .6, cam, (n, bx) => {
            const h = 70 + (n % 3) * 18;
            F("#e8edf2", bx, 150 - h, 62, h);
            F("#7fb523", bx, 146 - h, 62, 4);
            for (let r = 0; r < h / 10 - 1; r++) F(pc[(r + n) % 6], bx + 4 + (r % 2) * 26, 154 - h + r * 10, 26, 6);
            F("#2bd0f0", bx - 10, 140, 82, 3);
            F("#2bd0f0", bx + 20, 128, 3, 12);
            if (n % 3 == 1) {
                cx.fillStyle = "#14263a";
                cx.font = "bold 7px Arial";
                cx.fillText("GREEN ROCKS", bx + 1, 142 - h)
            }
        });
        if (lv == 3) {
            for (let x = 0; x < 320; x += 4) {
                const h = 22 + Math.sin((x + cam * .3) * .03) * 10;
                F("#6fa84a", x, 150 - h, 4, h)
            }
            rep(170, .5, cam, (n, bx) => mill(bx, 38, 28, n));
            rep(420, .8, cam, (n, bx) => {
                F("#889", bx, 118, 26, 32);
                F("#fd3", bx + 10, 110, 6, 8);
                F("#556", bx + 4, 124, 18, 4)
            });
        }
        if (lv == 4) {
            rep(260, .6, cam, (n, bx) => {
                for (let r = 0; r < 4; r++) F("#9aa0a8", bx, 50 + r * 26, 120, 4);
                for (let c = 0; c < 4; c++) F("#8a9098", bx + c * 38, 50, 4, 100);
                F("#4b5262", bx + 10, 34, 74, 12);
                cx.fillStyle = "#fff";
                cx.font = "bold 8px Arial";
                cx.fillText("CAMPUS", bx + 22, 43)
            });
            rep(520, .7, cam, (n, bx) => {
                F("#e8b020", bx + 130, 10, 5, 140);
                F("#e8b020", bx + 60, 10, 110, 4);
                const h = 30 + Math.sin(t / 40 + n) * 8;
                F("#444", bx + 90, 14, 1, h);
                F("#e8b020", bx + 86, 14 + h, 9, 5)
            });
            rep(300, .9, cam, (n, bx) => {
                F("#3a86ff", bx + 20, 138, 34, 12);
                F("#e84a5f", bx + 60, 138, 34, 12);
                F("#2ec4b6", bx + 40, 126, 34, 12)
            });
        }
        
        // Batteriespeicher
        if (lv == 5) {
            rep(300, .4, cam, (n, bx) => {
                F("#556", bx, 46, 3, 104);
                F("#556", bx - 18, 54, 39, 2);
                F("#556", bx - 12, 70, 27, 2);
                cx.strokeStyle = "#223";
                cx.lineWidth = 1;
                cx.beginPath();
                cx.moveTo(bx - 17, 56);
                cx.quadraticCurveTo(bx + 150, 82, bx + 283, 56);
                cx.stroke()
            });
            rep(130, .6, cam, (n, bx) => {
                F("#dfe4ea", bx, 118, 104, 32);
                F("#9aa3ad", bx, 118, 104, 2);
                F("#d52b2b", bx, 142, 104, 3);
                for (let i = 0; i < 4; i++) {
                    F("#9aa3ad", bx + i * 26, 120, 1, 22);
                    F(((t >> 4) + n + i) % 7 ? "#3c6" : "#fd3", bx + 4 + i * 26, 126, 18, 3)
                }
                if (n % 2) {
                    F("#cfd6de", bx + 10, 94, 84, 24);
                    F("#9aa3ad", bx + 10, 94, 84, 2);
                    for (let i = 0; i < 3; i++) F((t >> 2) & 1 ? "#667" : "#889", bx + 18 + i * 26, 102, 12, 12)
                }
            });
            rep(520, .8, cam, (n, bx) => {
                F("#223", bx, 64, 20, 86);
                F("#445", bx + 2, 66, 16, 4);
                for (let i = 0; i < 5; i++) F(i < ((t >> 5) + n) % 6 ? "#3c6" : "#1a3a2a", bx + 3, 74 + i * 12, 14, 8)
            });
            rep(340, .9, cam, (n, bx) => {
                F("#778", bx, 126, 30, 24);
                F("#556", bx + 4, 122, 22, 4);
                for (let i = 0; i < 4; i++) F("#99a", bx + 3 + i * 7, 132, 3, 16);
                F("#ddd", bx + 4, 114, 3, 8);
                F("#ddd", bx + 23, 114, 3, 8)
            });
        }
    }

    function drawItem(x, y, n) {
        const b = Math.round(Math.sin(t / 12 + n) * 2),
            X = x + 6,
            Y = y + b + 7,
            pl = .18 + .12 * Math.sin(t / 9);
        F("rgba(255,240,150,.10)", X - 9, 0, 18, Y);
        F("rgba(255,240,150,.14)", X - 4, 0, 8, Y);
        disc("rgba(255,230,120," + pl + ")", X, Y, 13);
        disc("#a87d12", X, Y, 9);
        disc("#ffd84a", X, Y, 8);
        disc("#d52b2b", X, Y, 6);
        F("rgba(255,255,255,.6)", X - 5, Y - 5, 3, 2);
        cx.fillStyle = "#fff";
        cx.font = "bold 9px Arial";
        cx.fillText(n + 1, X - 2.5 * String(n + 1).length, Y + 3.5);
        for (let i = 0; i < 4; i++) {
            const a = t / 15 + i * 1.57;
            F("#fff", X + Math.cos(a) * 14, Y + Math.sin(a) * 11, 2, 2)
        }
    }

    function draw() {
        t++;
        const cam = Math.max(0, Math.min(W - 320, Math.round(k.x - 140))),
            th = TH[lv];
        bg(cam);
        for (let x = Math.floor(cam / 20) * 20; x < cam + 340; x += 20) {
            const sx = x - cam,
                al = (x / 20) & 1;
            if (SEG.some(s => x >= s[0] && x < s[1])) {
                F(th.g, sx, GY, 20, 30);
                F(th.t, sx, GY, 20, 3);
                if (lv == 0) F(al ? "#222" : "#fdd835", sx, GY + 3, 20, 2);
                if (lv == 5) F(al ? "#3c6" : "#222", sx, GY + 3, 20, 2);
                if (lv == 3) F("#6aab3a", sx + al * 10, GY - 2, 2, 3);
                F("rgba(0,0,0,.22)", sx + al * 8, 162, 6, 2)
            } else {
                F(th.l, sx, GY + 9 + Math.round(Math.sin(t / 10 + x)), 20, 30);
                F("rgba(255,255,255,.4)", sx, GY + 9, 20, 1)
            }
        }
        for (const p of PL) {
            if (p[1] >= GY) continue;
            const x = p[0] - cam;
            if (x > 330 || x < -60) continue;
            F(th.pl, x, p[1], p[2], 7);
            F("rgba(255,255,255,.3)", x, p[1], p[2], 2);
            F("rgba(0,0,0,.35)", x + 3, p[1] + 7, 3, GY - p[1] - 7);
            F("rgba(0,0,0,.35)", x + p[2] - 6, p[1] + 7, 3, GY - p[1] - 7)
        }
        for (const c of CPS) {
            const x = c - cam;
            if (x < -10 || x > 330) continue;
            F("#ddd", x, GY - 26, 2, 26);
            F(c <= cp ? "#d52b2b" : "#4b5262", x + 2, GY - 26, 12, 8)
        }
        cx.font = "bold 7px Arial";
        SG.forEach(s => {
            const x = s[0] - cam,
                w = s[1].length * 4.3 + 8;
            if (x > 330 || x < -w) return;
            F("#4b5262", x, 88, w, 13);
            F("#d52b2b", x, 101, w, 2);
            cx.fillStyle = "#fff";
            cx.fillText(s[1], x + 4, 98)
        });
        for (const h of HZ) {
            const x = h[0] - cam;
            if (x < -20 || x > 330) continue;
            const s = hzs(h),
                ty = h[1];
            F("#333", x, GY - 2, 14, 2);
            if (s == 1)
                for (let i = 0; i < 3; i++) F(ty == 0 ? "rgba(255,255,255,.7)" : ty == 1 ? "#fa3" : "#ff6", x + 2 + i * 4, GY - 5 - ((t >> 2) % 4), 2, 2 + i % 2);
            if (s == 2) {
                if (ty == 0) {
                    for (let y = 0; y < 44; y += 6) F("rgba(255,255,255,.75)", x + (y % 12 ? 1 : 3), GY - 8 - y, 10, 7)
                } else if (ty == 1) {
                    F("#f60", x + 1, GY - 40, 12, 38);
                    F("#fd3", x + 4, GY - 30, 6, 28);
                    F("#fff", x + 6, GY - 18, 2, 16)
                } else {
                    for (let y = 0; y < 44; y += 4) F(y % 8 ? "#ff6" : "#7df", x + (y % 8 ? 9 : 2), GY - 4 - y, 3, 4)
                }
            }
        }
        const dx = W - 45 - cam;
        if (dx < 340) {
            F("#445", dx, 98, 30, 52);
            F("#223", dx + 3, 102, 24, 48);
            F(got == I.length ? "#7fb523" : "#f33", dx + 10, 106, 10, 6)
        }
        for (const i of I)
            if (!i.got) {
                const x = i.x - cam;
                if (x > -30 && x < 350) drawItem(x, i.y, i.n)
            }
        for (const c of CF) {
            if (c.got) continue;
            const x = c.x - cam;
            if (x < -10 || x > 330) continue;
            F("#fff", x, c.y, 7, 8);
            F("#6b4a2a", x + 1, c.y + 1, 5, 2);
            F("#fff", x + 7, c.y + 2, 2, 4);
            F("rgba(255,255,255,.6)", x + 2, c.y - 4 - ((t >> 3) % 3), 1, 2)
        }
        for (const e of E) {
            if (!e.alive) continue;
            const T = e.T,
                x = e.x - cam;
            if (x > 330 || x < -40) continue;
            if (e.inv > 0 && (t >> 2) & 1) continue;
            spr(T.rows, T.pal, x, e.y, T.s);
            if (T.hp > 1)
                for (let h = 0; h < e.hp; h++) F("#d33", x + h * 5, e.y - 5, 4, 3)
        }
        if (!(k.inv > 0 && (t >> 2) & 1)) {
            const mv = k.vx && ((t >> 3) & 1);
            spr(!k.on ? KA : mv ? KB : KA, KP, k.x - 1 - cam, k.y, 1, k.dir < 0)
        }
        for (const p of parts) F(p.c, p.x - cam, p.y, 2, 2);
        cx.font = "bold 7px Arial";
        pops = pops.filter(o => --o.l > 0);
        for (const o of pops) {
            o.y -= .25;
            const x = o.x - cam;
            cx.fillStyle = "#000";
            cx.fillText(o.s, x + 1, o.y + 1);
            cx.fillStyle = "#fff";
            cx.fillText(o.s, x, o.y)
        }
        const h = "Level " + (lv + 1) + "/6 · " + P[lv].t + " · " + "♥".repeat(hearts) + "♡".repeat(3 - hearts) + " · Details " + got + "/" + I.length;
        if (h != lh) {
            lh = h;
            $("#hud").textContent = h
        }
    }

    /* ===== Eingabe und Loop ===== */
    addEventListener("keydown", e => {
        const c = e.code;
        if (c == "Enter" && closeCb) {
            closeCb();
            return
        }
        if (c == "ArrowLeft" || c == "KeyA") K.l = 1;
        if (c == "ArrowRight" || c == "KeyD") K.r = 1;
        if (c == "ArrowUp" || c == "KeyW" || c == "Space") {
            jb = 8;
            if (!paused) e.preventDefault()
        }
        if (c.startsWith("Arrow")) e.preventDefault()
    });
    addEventListener("keyup", e => {
        const c = e.code;
        if (c == "ArrowLeft" || c == "KeyA") K.l = 0;
        if (c == "ArrowRight" || c == "KeyD") K.r = 0
    });
    const hold = (id, f) => {
        const b = $(id);
        b.onpointerdown = e => {
            e.preventDefault();
            f(1)
        };
        ["pointerup", "pointerleave", "pointercancel"].forEach(v => b.addEventListener(v, () => f(0)))
    };
    hold("#bl", v => K.l = v);
    hold("#br", v => K.r = v);
    hold("#bj", v => {
        if (v) jb = 8
    });
    for (let n = 0; n < 6; n++) {
        const b = document.createElement("button");
        b.textContent = n + 1;
        b.title = "Level " + (n + 1);
        b.onclick = () => startLevel(n);
        $("#nav").appendChild(b)
    }
    let last = 0,
        acc = 0;

    function loop(ts) {
        acc += Math.min(50, ts - last);
        last = ts;
        while (acc >= 16.7) {
            if (!paused) upd();
            acc -= 16.7
        }
        draw();
        requestAnimationFrame(loop)
    }
    title();
    requestAnimationFrame(loop);
})();