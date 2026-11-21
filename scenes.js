/* scenes.js – Hintergründe je Level (Index = LEVEL_THEMES). Entspricht der bisherigen Kulisse aus script.js, jetzt in
   statische Ebenen (werden von background.js vorgerendert) und animierte Elemente (p.add) aufgeteilt.
   Neu sind nur wenige feine Details (Mainzer/Wiesbadener Wahrzeichen als ferne Silhouetten, kleine Gags).
   Muss VOR background.js geladen werden. Stellt KMW.scenes bereit. */
(() => {
    window.KMW = window.KMW || {};
    const B = 150; // Bodenkante = Höhe der Kulisse

    /* ===== Wahrzeichen (flat = einfarbige Silhouette für die ferne Skyline) ===== */
    const spire = (p, cx, top, w, h, c) => { for (let i = 0; i < h; i += 2) p.R(c, cx - w * i / h / 2, top + i, Math.max(1, w * i / h), 2) };
    // Mainzer Dom
    const dom = (p, x, b, c, d, r, flat) => {
        const R = p.R, k = v => flat || v;
        R(k(c), x + 12, b - 30, 48, 30); R(k(d), x + 12, b - 32, 48, 3);
        if (!flat) for (let i = 0; i < 5; i++) R("#2e1b16", x + 17 + i * 9, b - 24, 3, 10);
        R(k(c), x + 27, b - 62, 18, 62); R(k(d), x + 27, b - 62, 18, 2); if (!flat) R("#2e1b16", x + 33, b - 52, 6, 14);
        R(k(c), x, b - 46, 13, 46); R(k(c), x + 59, b - 46, 13, 46);
        spire(p, x + 36, b - 82, 24, 20, k(r)); spire(p, x + 6, b - 60, 14, 14, k(r)); spire(p, x + 65, b - 60, 14, 14, k(r))
    };
    // Wiesbadener Kurhaus
    const kurhaus = (p, x, b, flat) => {
        const R = p.R, k = v => flat || v;
        R(k("#e9dfc4"), x, b - 22, 92, 22); R(k("#d3c6a2"), x, b - 24, 92, 3); R(k("#f3ebd5"), x + 24, b - 30, 44, 30);
        spire(p, x + 46, b - 42, 48, 12, k("#e9dfc4"));
        if (!flat) for (let i = 0; i < 7; i++) R("#fbf6e6", x + 26 + i * 6.3, b - 27, 3, 25);
        for (const o of [6, 78]) { R(k("#e9dfc4"), x + o, b - 30, 10, 8); spire(p, x + o + 5, b - 40, 12, 10, k("#5f8a74")) }
    };
    // Wiesbadener Marktkirche (fünf Turmspitzen)
    const markt = (p, x, b, flat) => {
        const R = p.R, c = flat || "#9a4b3a", r = flat || "#3f6f66";
        R(c, x + 4, b - 26, 38, 26); R(c, x + 18, b - 50, 10, 26); spire(p, x + 23, b - 88, 12, 38, r);
        for (const [o, h] of [[4, 40], [36, 40], [10, 34], [30, 34]]) { R(c, x + o, b - h, 6, h - 24); spire(p, x + o + 3, b - h - 18, 8, 18, r) }
    };
    // Russisch-Orthodoxe Kirche auf dem Neroberg
    const russ = (p, x, b) => {
        const R = p.R;
        R("#e4dcc6", x, b - 14, 28, 14);
        for (const [o, h] of [[4, 20], [14, 28], [24, 20]]) { R("#e4dcc6", x + o - 3, b - h, 6, h - 14); p.D("#d9ad2e", x + o, b - h - 3, 3); R("#d9ad2e", x + o, b - h - 9, 1, 4) }
    };
    // kleine Narrenkappe (Fastnachts-Gag)
    const cap = (p, x, y) => { p.R("#e84a5f", x - 3, y - 2, 6, 2); p.R("#e84a5f", x - 2, y - 4, 4, 2); p.R("#e84a5f", x - 1, y - 6, 2, 2); p.R("#ffd33d", x, y - 8, 1, 2) };

    /* ===== Gemeinsame Ebenen ===== */
    // Ferne Stadt-Skyline mit Dunstschleier; marks = [Periode, Versatz, Breite (je 18 px), Zeichenfunktion] für Wahrzeichen
    const farSkyline = (p, marks) => {
        const start = i => marks.find(m => i >= m[1] && (i - m[1]) % m[0] == 0),
            occupied = i => marks.some(m => { for (let k = 0; k < m[2]; k++) if (i - k >= m[1] && (i - k - m[1]) % m[0] == 0) return true; return false }),
            dims = i => [14 + i * 37 % 29, 12 + i * 11 % 6];
        p.each(18, (i, x) => {
            const m = start(i);
            if (m) { m[3](x); return }
            if (occupied(i)) return;
            const [h, w] = dims(i);
            p.R("rgb(18,26,40)", x, B - h, w, h);
            if (i % 3 == 0) p.R("rgb(18,26,40)", x + w / 2 - 1, 144 - h, 2, 6)
        });
        p.fade(.42);
        p.each(18, (i, x) => {
            if (occupied(i)) return;
            const [h] = dims(i);
            for (let wy = 0; wy < h - 4; wy += 5) if ((i * 7 + wy) % 3 == 0) p.R("rgba(255,220,140,.4)", x + 2 + wy * 3 % 7, 153 - h + wy, 2, 2)
        });
        const haze = p.g.createLinearGradient(0, 105, 0, 150);
        haze.addColorStop(0, "rgba(200,210,225,0)"); haze.addColorStop(1, "rgba(200,210,225,.16)");
        p.g.fillStyle = haze; p.g.fillRect(0, 105, p.W, 45)
    };
    const FLAT = "rgb(18,26,40)";
    // Ferne Schornsteine mit Dampf und Warnlicht (Level 2 und 3)
    const farChimneys = p => p.each(340, (i, x) => {
        p.R("#7b6a5c", x, 58, 8, 92); p.R("#c33", x, 58, 8, 4); p.R("#c33", x, 70, 8, 4);
        p.add("blink", x + 3, 55, { w: 2, h: 2 }); p.add("puffs", x, 56, { s: i })
    });
    // Weiche, ziehende Wolken
    const clouds = fill => a => {
        for (let c = 0; c < 5; c++) {
            const cx = ((c * 97 + a.t * (.03 + c % 2 * .02) - a.cameraX * .08) % 420 + 420) % 420 - 50, cy = 12 + c * 23 % 36;
            a.ctx.fillStyle = fill;
            for (const q of [[0, 0, 22, 5], [-12, 2, 14, 4], [12, 2, 16, 4]]) { a.ctx.beginPath(); a.ctx.ellipse(cx + q[0], cy + q[1], q[2], q[3], 0, 0, 6.28); a.ctx.fill() }
        }
    };
    const CLOUD_LIGHT = "rgba(255,255,255,.14)", CLOUD_SOFT = "rgba(220,225,235,.08)";
    const turbine = (p, x, hub, r, i) => { p.R("#eee", x, hub, 2, B - hub); p.add("blades", x, hub, { r, s: i }) };

    /* ===== Level 0: Die Vergangenheit (1899) ===== */
    const past = {
        sky: p => { p.D("#ecdcae", 250, 34, 11); p.R("rgba(120,98,74,.45)", 0, 24, 320, 16) },
        layers: [
            { f: .25, paint: p => p.each(160, (index, x) => { // Stadtsilhouette mit Giebeldächern, Kirchturm – und dem Mainzer Dom
                if (index % 5 == 2) { dom(p, x, B, "#8a7762", "#6e5d4d", "#55453a"); return }
                const variant = index % 4, top = 106 + variant * 4;
                p.R("#8a7762", x, top, 56, 150 - top);
                for (let s = 0; s < 9; s++) p.R("#55453a", x - 2 + s * 3, top - 2 * (s + 1), 60 - s * 6, 2);
                p.R(index % 2 ? "#d9a844" : "#4a3c30", x + 10, top + 8, 6, 8); p.R("#4a3c30", x + 36, top + 8, 6, 8);
                if (variant == 3) { p.R("#6e5d4d", x + 62, 62, 14, 88); for (let s = 0; s < 10; s++) p.R("#55453a", x + 62 + s * .7, 59 - s * 3, 14 - s * 1.4, 3) }
            }) },
            { f: .45, paint: p => p.each(260, (index, x) => { // Backstein-Schornsteine mit Rauch
                const top = 24 + (index % 3) * 14;
                p.R("#7a3d2e", x, top, 12, 150 - top); p.R("#5d2e22", x - 1, top - 2, 14, 4);
                for (let y = top + 14; y < 140; y += 22) p.R("#5d2e22", x, y, 12, 2);
                p.add("smoke", x + 6, top - 2, { s: index, a: .62 })
            }) },
            { f: .6, paint: p => p.each(380, (index, x) => { // Maschinenhaus mit Schwungrad
                const R = p.R;
                R("#8c4b3a", x, 78, 150, 72); R("#4a3a34", x - 4, 72, 158, 6); R("#6e3a2d", x, 80, 150, 2);
                for (let y = 86; y < 150; y += 6) R("rgba(0,0,0,.07)", x, y, 150, 1); // Ziegelfugen
                p.T("ANNO 1899", x + 58, 77, "#c9b78a", 5);
                for (let w = 0; w < 3; w++) {
                    const wx = x + 10 + w * 26;
                    R("#2a1e18", wx, 94, 14, 28); R("#2a1e18", wx + 2, 92, 10, 2); R("#d99a30", wx + 2, 96, 10, 24); R("#2a1e18", wx + 7, 96, 1, 24);
                    p.add("flick", wx + 2, 96, { w: 10, h: 24, c: "#f2c04e", p: 11, s: w + index })
                }
                R("#1c1512", x + 92, 88, 50, 62); R("#1c1512", x + 96, 84, 42, 4);
                p.add("fly", x + 122, 124, { r: 18 });
                p.T("ELEKTRICITÄTSWERK", x + 8, 88, "#e6d3a3", 6);
                R("#5a4a40", x + 140, 40, 8, 38); p.add("smoke", x + 144, 40, { s: index + 3, a: .5 })
            }) },
            { f: 0, paint: p => p.R("rgba(110,90,60,.14)", 0, 0, 320, 150) }, // Smogschleier
            { f: .85, paint: p => p.each(300, (index, x) => { // Vordergrund: Kohlehalde, Kohlenwagen, Gaslaterne
                const R = p.R, v = index % 3;
                if (v == 0) {
                    for (let r = 0; r < 10; r++) R("#1a1512", x + r * 3.5, 147 - r * 3, 80 - r * 7, 3);
                    for (let g = 0; g < 4; g++) R("#5a5048", x + 14 + g * 12, 140 - g * 4, 2, 1)
                } else if (v == 1) {
                    R("#3a322c", x - 10, 147, 110, 2); R("#4a3a30", x, 132, 50, 14); R("#2a2018", x, 132, 50, 2);
                    for (let l = 0; l < 6; l++) R("#14100d", x + 2 + l * 8, 127 - (l % 2) * 2, 8, 6);
                    R("#222", x + 6, 143, 7, 7); R("#222", x + 36, 143, 7, 7);
                    R("#6a5a48", x + 14, 124, 2, 8); R("#8a8a8a", x + 12, 122, 6, 3) // Schaufel im Kohlenwagen
                } else {
                    R("#2a2420", x + 10, 104, 2, 46); R("#2a2420", x + 7, 98, 8, 7); R("#ffd77a", x + 9, 100, 4, 4);
                    R("rgba(255,210,120,.10)", x - 4, 90, 30, 26); R("rgba(255,210,120,.12)", x + 2, 95, 18, 16);
                    p.add("flick", x + 9, 100, { w: 4, h: 4, c: "#ffe9a8", p: 13, s: index })
                }
            }), anim: a => { for (let e = 0; e < 12; e++) a.R(e % 3 ? "#ff8a30" : "#2a211b", (e * 53 + a.t * .3) % 320, 150 - (a.t * .4 + e * 37) % 120, 1, 1) } } // Funken und Ruß
        ]
    };

    /* ===== Level 1: Konventionelle Kraftwerke (Rhein, Schiff, Windräder, Anlagen) ===== */
    const konv = {
        skyAnim: clouds(CLOUD_LIGHT),
        layers: [
            { f: .12, paint: p => farSkyline(p, [[40, 8, 4, x => dom(p, x, B, 0, 0, 0, FLAT)], [40, 22, 6, x => kurhaus(p, x, B, FLAT)], [40, 31, 3, x => markt(p, x, B, FLAT)]]) },
            { f: .3, paint: farChimneys, blur: 0 },
            { f: 0, paint: p => p.R("#3f7fb5", 0, 128, 320, 22), anim: a => { // Rhein: Glitzern und Schiff „MS HANDKÄS“
                for (let x = 0; x < 340; x += 18) a.R("#8cc4f0", x + ((a.t >> 4) % 18), 134 + (x / 18 % 3 | 0) * 4, 6, 1);
                const sx = ((a.t / 4) % 1400) - 100;
                a.R("#c33", sx, 119, 24, 6); a.R("#eee", sx + 14, 112, 7, 7);
                a.ctx.font = "bold 4px Arial"; a.ctx.fillStyle = "#fff"; a.ctx.fillText("HANDKÄS", sx + 2, 124)
            } },
            { f: .3, paint: p => p.each(210, (i, x) => turbine(p, x, 56, 17, i)) },
            { f: .6, paint: p => p.each(190, (index, x) => { // Kühltank, Maschinenhalle mit Schornstein, Rohrleitungen
                const R = p.R, v = index % 3;
                if (v == 0) { R("#dfe6ee", x, 66, 54, 84); R("#c8d2de", x + 2, 62, 50, 4); R("#4b5262", x, 100, 54, 6); R("#d52b2b", x, 108, 54, 2) }
                else if (v == 1) {
                    R("#8a96a4", x, 88, 96, 62); R("#6c7888", x, 84, 96, 4);
                    for (let w = 0; w < 5; w++) R("#bfe0ff", x + 6 + w * 18, 96, 10, 12);
                    R("#aab", x + 100, 28, 10, 122); R("#d33", x + 100, 28, 10, 5); R("#d33", x + 100, 44, 10, 5);
                    if (index % 6 == 1) cap(p, x + 105, 29) // Narrenkappe auf dem Schornstein
                } else {
                    R("#7a8694", x, 96, 80, 54);
                    for (let k = 0; k < 10; k++) { R("#556", x + 4 + k * 7, 78, 3, 18); R("#889", x + 4 + k * 7, 76, 3, 2) }
                }
            }) }
        ]
    };

    /* ===== Level 2: Müllheizkraftwerk (Kran, Rauch, Müllberge) ===== */
    const muell = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, paint: p => farSkyline(p, [[36, 10, 4, x => dom(p, x, B, 0, 0, 0, FLAT)]]) },
            { f: .3, paint: farChimneys, blur: 0, anim: a => { // einige Möwen
                for (let g = 0; g < 3; g++) { const x = (a.t * (.5 + g % 2 * .2) + g * 130) % 380 - 30, y = 40 + g * 13 + Math.sin(a.t / 25 + g) * 3, fl = (a.t >> 3) + g & 1; a.R("rgba(235,230,225,.8)", x, y, 3, 1); a.R("rgba(235,230,225,.8)", x - 2, y - fl, 2, 1); a.R("rgba(235,230,225,.8)", x + 3, y - fl, 2, 1) }
            } },
            { f: 0, paint: p => p.R("#552a30", 0, 120, 320, 30) },
            { f: .6, paint: p => p.each(200, (index, x) => {
                const R = p.R;
                R("#2a2030", x, 70, 90, 80);
                for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) { R("#ffb040", x + 6 + col * 16, 78 + row * 20, 8, 10); p.add("flick", x + 6 + col * 16, 78 + row * 20, { w: 8, h: 10, c: "#f60", p: 6, sh: 4, s: row + col + index }) }
                R("#3a2a30", x + 98, 24, 12, 126); R("#a22", x + 98, 24, 12, 4);
                p.add("plume", x + 94, 12, {});
                R("#555", x - 20, 50, 150, 4); p.add("crane", x + 45, 46, { s: index });
                R("#5a4030", x + 112, 126, 56, 24); R("#6a4a34", x + 120, 118, 40, 8); R("#7a5a40", x + 130, 112, 20, 6);
                if (index % 2) cap(p, x + 141, 112) // Fastnachts-Relikt auf dem Müllberg
            }) }
        ]
    };

    /* ===== Level 3: Rechenzentrum Green Rocks (nüchterne Serverhalle) ===== */
    const rz = {
        layers: [
            { f: 0, paint: p => { p.R("#0d1218", 0, 0, 320, 24); p.R("#141b23", 0, 24, 320, 96); p.R("#1a232d", 0, 120, 320, 30) } },
            { f: .3, paint: p => p.each(70, (i, x) => { p.R("rgba(190,220,255,.05)", x - 6, 16, 52, 60); p.R("#cfe4f8", x, 14, 40, 2) }) },
            { f: .4, paint: p => p.each(104, (index, x) => { // hintere Rack-Reihe
                for (let rack = 0; rack < 4; rack++) {
                    const rx = x + rack * 26;
                    p.R("#10161d", rx, 84, 24, 66); p.R("#19222c", rx, 84, 24, 2);
                    for (let u = 0; u < 5; u++) p.add("led", rx + 3, 91 + u * 12, { s: index * 11 + rack * 5 + u, w: 2, h: 1 })
                }
                if (index % 7 == 3) cap(p, x + 12, 84) // Helau im Serverraum
            }) },
            { f: .6, paint: p => { // Kabeltrassen unter der Decke
                p.R("#2a323b", 0, 30, p.W, 5); p.R("#1f5f82", 0, 36, p.W, 2); p.R("#7a3a3a", 0, 38, p.W, 1);
                p.each(12, (i, x) => p.R("#3a444f", x, 30, 1, 5))
            } },
            { f: .6, paint: p => { // vordere Rack-Reihen und Kühleinheiten
                p.each(150, (index, x) => {
                    const R = p.R;
                    if (index % 3 == 2) {
                        R("#6c7885", x, 80, 46, 70); R("#8a96a3", x, 80, 46, 3); R("#4d5864", x + 4, 88, 38, 54); R("#12181f", x + 8, 94, 30, 30);
                        p.add("fan", x + 10, 96, { w: 26, h: 26, c1: "#46515d", c2: "#3a444f" });
                        R("#2a8fb8", x + 40, 38, 4, 42); R("#2a8fb8", x + 40, 76, 8, 3); R("#3ddc84", x + 8, 130, 3, 3); R("#0d1218", x + 14, 130, 22, 6)
                    } else {
                        for (let rack = 0; rack < 5; rack++) {
                            const rx = x + rack * 28;
                            R("#2b3540", rx, 64, 26, 86); R("#3e4a57", rx, 64, 26, 2); R("#171e26", rx + 2, 67, 22, 80);
                            for (let u = 0; u < 6; u++) {
                                const uy = 69 + u * 13;
                                R("#252f3a", rx + 3, uy, 20, 10); R("#10161d", rx + 7, uy + 3, 10, 1); R("#10161d", rx + 7, uy + 6, 10, 1);
                                p.add("led", rx + 4, uy + 2, { s: index * 17 + rack * 7 + u, w: 2, h: 2 }); p.add("led", rx + 4, uy + 6, { s: index * 13 + rack * 5 + u + 3, w: 2, h: 2 })
                            }
                        }
                        if (index % 3 == 1) { R("#0d1218", x + 6, 46, 62, 11); R("#7fb523", x + 6, 46, 2, 11); p.T("GREEN ROCKS", x + 12, 54, "#cfd8e0", 7) }
                    }
                });
                p.R("rgba(60,150,220,.07)", 0, 136, p.W, 14) // Bodenlicht im Kaltgang
            } },
            { f: .5, paint: p => p.each(96, (index, x) => { // Kabelbögen mit Status-LEDs
                p.g.strokeStyle = index % 2 ? "#27313a" : "#1f5f82"; p.g.lineWidth = 1.5;
                p.g.beginPath(); p.g.moveTo(x, 40); p.g.quadraticCurveTo(x + 48, 54 + index % 3 * 4, x + 96, 40); p.g.stroke();
                p.add("tog", x + 46, 47 + index % 3 * 2, { s: index, w: 2, h: 1, c1: "#3ddc84", c2: "#16301f" })
            }) }
        ]
    };

    /* ===== Level 4: Windpark (Hügelkette, Windräder, Trafohäuschen) ===== */
    const wind = {
        skyAnim: clouds(CLOUD_LIGHT),
        layers: [
            { f: .3, blur: .6, paint: p => {
                for (let x = 0; x < p.W; x += 4) {
                    const h = 22 + Math.sin(x * .03) * 10;
                    p.R("#6fa84a", x, 150 - h, 4, h);
                    for (let y = 5; y < h; y += 6) p.R("#629842", x + 1, 150 - h + y, 2, 1) // feine Rebzeilen am Hang
                }
                p.each(760, (i, x) => { const cx = x + 300, h = 22 + Math.sin(cx * .03) * 10; russ(p, cx, B - h + 3) }) // Neroberg-Kirche am Horizont
            } },
            { f: .5, paint: p => p.each(170, (i, x) => turbine(p, x, 38, 28, i)) },
            { f: .8, paint: p => p.each(420, (i, x) => { p.R("#889", x, 118, 26, 32); p.R("#fd3", x + 10, 110, 6, 8); p.R("#556", x + 4, 124, 18, 4) }), anim: a => { // Vögel
                for (let b = 0; b < 4; b++) { const x = (a.t * .4 + b * 110) % 380 - 30, y = 34 + b * 12 + Math.sin(a.t / 25 + b) * 3, fl = (a.t >> 3) + b & 1; a.R("rgba(30,40,40,.75)", x, y, 2, 1); a.R("rgba(30,40,40,.75)", x - 2, y - fl, 2, 1); a.R("rgba(30,40,40,.75)", x + 2, y - fl, 2, 1) }
            } }
        ]
    };

    /* ===== Level 5: Baustelle Campus (Rohbau, Kran, Baucontainer) ===== */
    const campus = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, paint: p => farSkyline(p, [[38, 6, 4, x => dom(p, x, B, 0, 0, 0, FLAT)]]) },
            { f: .6, paint: p => p.each(260, (i, x) => {
                for (let r = 0; r < 4; r++) p.R("#9aa0a8", x, 50 + r * 26, 120, 4);
                for (let c = 0; c < 4; c++) p.R("#8a9098", x + c * 38, 50, 4, 100);
                p.R("#4b5262", x + 10, 34, 74, 12); p.T("CAMPUS", x + 22, 43, "#fff", 8)
            }) },
            { f: .7, paint: p => p.each(520, (i, x) => { p.R("#e8b020", x + 130, 10, 5, 140); p.R("#e8b020", x + 60, 10, 110, 4); p.add("cable", x + 90, 14, { s: i }) }) },
            { f: .9, paint: p => p.each(300, (i, x) => {
                p.R("#3a86ff", x + 20, 138, 34, 12); p.R("#e84a5f", x + 60, 138, 34, 12); p.R("#2ec4b6", x + 40, 126, 34, 12);
                if (i % 4 == 0) p.sign("VORAUSS. 2027", x + 22, 114, "#2a3846", "#fff");
                if (i % 4 == 2) { p.R("#c9bfa8", x + 104, 118, 4, 32); p.R("#e0d6bd", x + 102, 116, 8, 3); for (let s = 0; s < 22; s += 6) { p.R("#e8b020", x + 94 + s, 146, 3, 2); p.R("#222", x + 97 + s, 146, 3, 2) } } // Römerfund
            }) }
        ]
    };

    /* ===== Level 6: Batteriespeicher (Gittermasten, Container, Zaun, Trafo, Flutlicht) ===== */
    const akku = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, paint: p => farSkyline(p, [[40, 6, 4, x => dom(p, x, B, 0, 0, 0, FLAT)], [40, 24, 6, x => kurhaus(p, x, B, FLAT)]]) },
            { f: 0, paint: p => p.R("rgba(150,165,180,.12)", 0, 100, 320, 50) },
            { f: .4, paint: p => p.each(300, (i, x) => { // Gittermasten mit Leiterseilen
                const R = p.R;
                R("#20262d", x, 46, 3, 104); R("#20262d", x - 18, 54, 39, 2); R("#20262d", x - 12, 70, 27, 2);
                for (let b = 0; b < 6; b++) R("#2c333b", x - 2 + (b % 2) * 3, 80 + b * 12, 3, 2);
                p.g.strokeStyle = "#1a1f25"; p.g.lineWidth = 1; p.g.beginPath(); p.g.moveTo(x - 17, 56); p.g.quadraticCurveTo(x + 150, 82, x + 283, 56); p.g.stroke()
            }) },
            { f: .5, paint: p => p.each(420, (i, x) => { // Flutlichtmasten
                for (let b = 0; b < 5; b++) p.R("rgba(255,240,180,.035)", x - 8 - b * 3, 40 + b * 12, 19 + b * 6, 12);
                p.R("#3a424a", x, 40, 3, 110); p.R("#262c33", x - 8, 34, 19, 5);
                for (let l = 0; l < 3; l++) p.R("#f0e6b4", x - 6 + l * 6, 38, 4, 2)
            }) },
            { f: .6, paint: p => p.each(130, (index, x) => { // Batteriecontainer mit Klimageräten
                const R = p.R;
                R("#7a848e", x, 118, 104, 32); R("#a0a9b2", x, 118, 104, 2); R("#4b535b", x, 147, 104, 3);
                for (let r = 0; r < 25; r++) R("#6a747d", x + 2 + r * 4, 121, 1, 24);
                R("#3f464e", x + 51, 119, 2, 28); R("#2a3038", x + 44, 130, 3, 5); R("#2a3038", x + 57, 130, 3, 5); R("#c0651a", x, 143, 104, 2);
                R("#2a3038", x + 8, 124, 12, 8);
                if (index % 3 == 0) p.T("87%", x + 9, 130.5, "#3ddc84", 4.5); // Ladezustand
                else { R("#3ddc84", x + 10, 126, 2, 2); p.add("flick", x + 10, 126, { w: 2, h: 2, c: "#e0a020", p: 5, sh: 5, s: index }); R("#16301f", x + 14, 126, 2, 2) }
                R("#b8921a", x + 84, 124, 12, 9); R("#222", x + 86, 127, 8, 1); R("#222", x + 86, 129, 8, 1);
                if (index % 2) {
                    R("#8c969f", x + 10, 96, 84, 22); R("#aab3bb", x + 10, 96, 84, 2);
                    for (let f = 0; f < 3; f++) { R("#262c33", x + 18 + f * 26, 101, 14, 13); p.add("fan", x + 19 + f * 26, 102, { w: 12, h: 11, c1: "#58626c", c2: "#444c55" }) }
                    R("#3a424a", x + 96, 100, 3, 18)
                }
            }) },
            { f: .8, paint: p => p.each(24, (i, x) => { // Maschendrahtzaun
                p.R("#2e343b", x, 126, 2, 24); p.R("#2e343b", x, 126, 24, 1); p.R("#2e343b", x, 148, 24, 1);
                for (let m = 0; m < 7; m++) p.R("rgba(170,180,190,.16)", x + 3 + m * 3, 127, 1, 21)
            }) },
            { f: .9, paint: p => p.each(340, (i, x) => { // Leistungstransformator
                const R = p.R;
                R("#48505a", x, 126, 36, 24); R("#5a646e", x + 3, 118, 30, 8); R("#39414a", x, 126, 36, 2);
                for (let f = 0; f < 8; f++) R("#343b43", x + 3 + f * 4, 130, 2, 18);
                for (let b = 0; b < 3; b++) { R("#9a9078", x + 5 + b * 12, 104, 4, 14); R("#b3a98f", x + 4 + b * 12, 108, 6, 2); R("#b3a98f", x + 4 + b * 12, 113, 6, 2); R("#2a3038", x + 5 + b * 12, 102, 4, 2) }
            }) },
            { f: .4, paint: p => p.each(300, (i, x) => p.add("blink", x, 43, { gl: 1, w: 3, h: 2, s: i })) } // Warnlicht der Masten
        ]
    };

    /* ===== Level 7: Fusionskraftwerk (2050) ===== */
    const fusion = {
        sky: p => { p.D("rgba(0, 240, 255, 0.12)", 265, 32, 18); p.D("#b8f2ff", 265, 32, 10) },
        skyAnim: a => { for (let s = 0; s < 28; s++) if (((a.t >> 4) + s) % 9 !== 0) a.R(s % 3 ? "#a8dadc" : "#ffffff", (s * 73 + Math.floor(a.cameraX * .05)) % 320, (s * 29) % 75, 1, 1) },
        layers: [
            { f: .25, paint: p => p.each(140, (index, x) => { // Megastadt-Skyline, mit Neon-Dom
                const v = index % 3, h = 55 + v * 18, top = 150 - h;
                p.R("#14223d", x, top, 36, h); p.R("#1d3258", x + 2, top + 2, 10, h - 2); p.R("#00f0ff", x + 17, top - 14, 2, 14); p.R("#ff2a85", x + 16, top - 16, 4, 2);
                for (let wy = top + 8; wy < 142; wy += 8) p.R((wy + index) % 16 === 0 ? "#00f0ff" : "#3a6ea5", x + 6, wy, 24, 2);
                if (index % 6 == 4) { p.R("#0b1326", x + 4, top + 16, 28, 9); p.T("HELAU", x + 6, top + 23, "#ff2a85", 6) }
                if (v === 2) { p.D("rgba(0, 240, 255, 0.25)", x + 68, 128, 22); p.R("#1b3156", x + 46, 128, 44, 22); p.R("#00f0ff", x + 46, 128, 44, 2) }
                else if (index % 4 == 1) dom(p, x + 50, B, "#16294a", "#00f0ff", "#00b8d4")
            }) },
            { f: .5, paint: p => p.each(320, (index, x) => { // Fusionsreaktoren
                const R = p.R;
                R("#1e2d4a", x, 86, 130, 64); R("#2c4268", x - 4, 82, 138, 4); R("#263859", x + 104, 44, 18, 106);
                R("#00f0ff", x + 104, 52, 18, 2); R("#00f0ff", x + 104, 68, 18, 2); R("#0b1326", x + 16, 94, 72, 42);
                p.add("plasma", x + 52, 115, { s: index });
                p.T("KMW FUSION", x + 28, 90, "#00f0ff", 6)
            }), anim: a => { // fliegende Autos
                for (let c = 0; c < 7; c++) {
                    const right = c % 2 === 0, sp = 1.1 + (c % 3) * .45, ly = 36 + (c * 15) % 68 + Math.round(Math.sin(a.t / 16 + c) * 2), rx = ((a.t * sp + c * 95) % 460) - 70, cx = right ? rx : 320 - rx,
                        col = c % 3 === 0 ? "#e6edf3" : c % 3 === 1 ? "#ff2a85" : "#ffd33d";
                    a.R("rgba(0, 240, 255, 0.35)", right ? cx - 14 : cx + 14, ly + 2, 14, 2); a.R("rgba(0, 240, 255, 0.15)", right ? cx - 24 : cx + 28, ly + 2, 10, 1);
                    a.R(col, cx, ly + 1, 14, 4); a.R("#00f0ff", cx + 3, ly - 1, 8, 2); a.R(right ? "#ffffff" : "#ff2a85", right ? cx + 13 : cx, ly + 2, 2, 2);
                    a.R("#00f0ff", cx + 2, ly + 5, 3, 1); a.R("#00f0ff", cx + 9, ly + 5, 3, 1)
                }
            } },
            { f: .85, paint: p => p.each(280, (i, x) => { p.R("#1c2b45", x, 126, 6, 24); p.R("#00f0ff", x + 1, 128, 4, 4); p.R("rgba(0, 240, 255, 0.3)", x + 6, 130, 60, 1) }), anim: a => { // pulsierendes Plasma-Glühen
                const gx = 160 - a.cameraX * .04, gl = a.ctx.createRadialGradient(gx, 70, 4, gx, 70, 70 * (1 + Math.sin(a.t / 30) * .08));
                gl.addColorStop(0, "rgba(0,240,255,.28)"); gl.addColorStop(.5, "rgba(255,42,133,.10)"); gl.addColorStop(1, "rgba(0,0,0,0)");
                a.ctx.fillStyle = gl; a.ctx.fillRect(0, 0, 320, 150)
            } }
        ]
    };

    KMW.scenes = [past, konv, muell, rz, wind, campus, akku, fusion];
})();