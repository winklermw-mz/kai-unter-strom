/* scenes.js – Hintergründe je Level (Index = LEVEL_THEMES). Entspricht der bisherigen Kulisse aus script.js, jetzt in
   statische Ebenen (werden von background.js vorgerendert) und animierte Elemente (p.add) aufgeteilt.
   Die hintersten Ebenen sind feiner gerastert und farblich stärker abgestuft, behalten aber ihre Weichzeichnung.
   Muss VOR background.js geladen werden. Stellt KMW.scenes bereit. */
(() => {
    window.KMW = window.KMW || {};
    const B = 150; // Bodenkante = Höhe der Kulisse

    /* ===== Wahrzeichen (flat = abgestufte Silhouette für die ferne Skyline) ===== */
    const spire = (p, cx, top, w, h, c) => {
        for (let i = 0; i < h; i += 1) {
            const ratio = i / h;
            p.R(c, cx - w * ratio / 2, top + i, Math.max(0.5, w * ratio), 1);
        }
    };
    // Mainzer Dom
    const dom = (p, x, b, c, d, r, flat) => {
        const R = p.R,
            k = v => flat ? v[0] : v,
            wall = Array.isArray(c) ? c[0] : c,
            wallHi = Array.isArray(c) ? c[1] : c,
            wallLo = Array.isArray(c) ? c[2] : c;
        R(wall, x + 12, b - 30, 48, 30);
        R(wallHi, x + 12, b - 30, 14, 30);
        R(wallLo, x + 48, b - 30, 12, 30);
        R(k(d), x + 12, b - 32, 48, 3);
        if (!flat) for (let i = 0; i < 5; i++) R("#2e1b16", x + 17 + i * 9, b - 24, 3, 10);
        R(wall, x + 27, b - 62, 18, 62);
        R(wallHi, x + 27, b - 62, 5, 62);
        R(wallLo, x + 41, b - 62, 4, 62);
        R(k(d), x + 27, b - 62, 18, 2);
        if (!flat) R("#2e1b16", x + 33, b - 52, 6, 14);
        R(wall, x, b - 46, 13, 46);
        R(wallLo, x + 9, b - 46, 4, 46);
        R(wall, x + 59, b - 46, 13, 46);
        R(wallLo, x + 68, b - 46, 4, 46);
        spire(p, x + 36, b - 82, 24, 20, k(r));
        spire(p, x + 6, b - 60, 14, 14, k(r));
        spire(p, x + 65, b - 60, 14, 14, k(r));
    };
    // Wiesbadener Kurhaus
    const kurhaus = (p, x, b, flat) => {
        const R = p.R,
            base = flat ? "#24334a" : "#e9dfc4",
            hi = flat ? "#2e405c" : "#f5efe0",
            lo = flat ? "#182334" : "#cfc19c",
            roof = flat ? "#1c283b" : "#5f8a74";
        R(base, x, b - 22, 92, 22);
        R(hi, x, b - 22, 28, 22);
        R(lo, x + 70, b - 22, 22, 22);
        R(lo, x, b - 24, 92, 3);
        R(hi, x + 24, b - 30, 44, 30);
        spire(p, x + 46, b - 42, 48, 12, base);
        if (!flat) for (let i = 0; i < 7; i++) R("#fbf6e6", x + 26 + i * 6.3, b - 27, 3, 25);
        for (const o of [6, 78]) {
            R(base, x + o, b - 30, 10, 8);
            spire(p, x + o + 5, b - 40, 12, 10, roof);
        }
    };
    // Wiesbadener Marktkirche (fünf Turmspitzen)
    const markt = (p, x, b, flat) => {
        const R = p.R,
            c = flat ? ["#223047", "#2c3e59", "#172132"] : ["#9a4b3a", "#b55d49", "#773729"],
            r = flat ? "#192436" : "#3f6f66";
        R(c[0], x + 4, b - 26, 38, 26);
        R(c[1], x + 4, b - 26, 10, 26);
        R(c[2], x + 33, b - 26, 9, 26);
        R(c[0], x + 18, b - 50, 10, 26);
        R(c[1], x + 18, b - 50, 3, 26);
        spire(p, x + 23, b - 88, 12, 38, r);
        for (const [o, h] of [[4, 40], [36, 40], [10, 34], [30, 34]]) {
            R(c[0], x + o, b - h, 6, h - 24);
            spire(p, x + o + 3, b - h - 18, 8, 18, r);
        }
    };
    // Russisch-Orthodoxe Kirche auf dem Neroberg
    const russ = (p, x, b) => {
        const R = p.R;
        R("#e4dcc6", x, b - 14, 28, 14);
        R("#f3ecda", x, b - 14, 8, 14);
        R("#c7beaa", x + 21, b - 14, 7, 14);
        for (const [o, h] of [[4, 20], [14, 28], [24, 20]]) {
            R("#e4dcc6", x + o - 3, b - h, 6, h - 14);
            p.D("#d9ad2e", x + o, b - h - 3, 3);
            R("#f3d266", x + o - 1, b - h - 4, 1.5, 2);
            R("#d9ad2e", x + o, b - h - 9, 1, 4);
        }
    };
    // kleine Narrenkappe (Fastnachts-Gag)
    const cap = (p, x, y) => { p.R("#e84a5f", x - 3, y - 2, 6, 2); p.R("#e84a5f", x - 2, y - 4, 4, 2); p.R("#e84a5f", x - 1, y - 6, 2, 2); p.R("#ffd33d", x, y - 8, 1, 2) };

    /* ===== Gemeinsame Ebenen ===== */
    // Ferne Stadt-Skyline mit feinerer Staffelung, mehr Farbnuancen und Dunstschleier
    const farSkyline = (p, marks) => {
        const step = 9,
            start = i => marks.find(m => i >= m[1] && (i - m[1]) % m[0] == 0),
            occupied = i => marks.some(m => {
                for (let k = 0; k < m[2]; k++) if (i - k >= m[1] && (i - k - m[1]) % m[0] == 0) return true;
                return false;
            }),
            dims = i => [13 + (i * 19) % 28, 7 + (i * 7) % 6];
        p.each(step, (i, x) => {
            const m = start(i);
            if (m) { m[3](x); return; }
            if (occupied(i)) return;
            const [h, w] = dims(i),
                tone = i % 3 === 0 ? "rgb(28,39,58)" : i % 3 === 1 ? "rgb(20,29,44)" : "rgb(14,21,33)";
            p.R(tone, x, B - h, w, h);
            p.R("rgba(180,205,235,.09)", x, B - h, w, 1);
            p.R("rgba(0,0,0,.18)", x + w - 1.5, B - h, 1.5, h);
            if (i % 4 == 0) p.R(tone, x + w / 2 - 0.5, B - h - 5, 1, 5);
        });
        p.fade(.48);
        p.each(step, (i, x) => {
            if (occupied(i)) return;
            const [h, w] = dims(i);
            for (let wy = 3; wy < h - 4; wy += 4) {
                for (let wx = 2; wx < w - 2; wx += 3) {
                    if ((i * 7 + wy * 3 + wx) % 5 == 0) {
                        p.R((i + wy) % 2 ? "rgba(255,224,148,.42)" : "rgba(155,205,245,.28)", x + wx, B - h + wy, 1.5, 1.5);
                    }
                }
            }
        });
        const haze = p.g.createLinearGradient(0, 95, 0, 150);
        haze.addColorStop(0, "rgba(195,210,228,0)");
        haze.addColorStop(0.6, "rgba(195,210,228,.10)");
        haze.addColorStop(1, "rgba(210,220,232,.22)");
        p.g.fillStyle = haze;
        p.g.fillRect(0, 95, p.W, 55);
    };
    const FLAT = ["rgb(20,29,44)", "rgb(28,39,58)", "rgb(14,21,33)"];
    // Ferne Schornsteine mit Dampf und Warnlicht (Level 2 und 3)
    const farChimneys = p => p.each(340, (i, x) => {
        p.R("#7b6a5c", x, 58, 8, 92); p.R("#928070", x, 58, 2.5, 92); p.R("#635448", x + 6, 58, 2, 92);
        p.R("#c33", x, 58, 8, 4); p.R("#c33", x, 70, 8, 4);
        p.add("blink", x + 3, 55, { w: 2, h: 2 }); p.add("puffs", x, 56, { s: i });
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
        sky: p => {
            // Sonne im Kohlenstaub-Dunst: Halo-Ringe, abgestufte Scheibe mit Rand, Sonnenflecken, Rauchschlieren davor
            for (const [r, a] of [[34, .05], [28, .07], [22, .10], [17, .14]]) p.D("rgba(236,200,140," + a + ")", 250, 34, r);
            p.D("#c9aa72", 250, 34, 12); p.D("#e3cd96", 250, 34, 11); p.D("#ecdcae", 249, 33, 9); p.D("#f6ecc6", 248, 32, 6); p.D("#fff7de", 247, 31, 3);
            p.R("rgba(255,255,255,.5)", 245, 29, 2, 1);
            p.R("rgba(150,118,80,.35)", 252, 36, 3, 2); p.R("rgba(150,118,80,.3)", 244, 38, 2, 1); p.R("rgba(150,118,80,.28)", 255, 31, 2, 2);
            p.R("rgba(120,98,74,.45)", 0, 24, 320, 16);
            p.R("rgba(96,76,58,.5)", 230, 31, 44, 2); p.R("rgba(96,76,58,.42)", 236, 36, 36, 1); p.R("rgba(96,76,58,.35)", 226, 28, 30, 1);
            p.D("rgba(70,56,44,.14)", 262, 40, 5); p.D("rgba(70,56,44,.12)", 240, 27, 4);
            p.R("rgba(90,70,52,.3)", 0, 40, 320, 6);
        },
        layers: [
            { f: .25, blur: 1.1, paint: p => { // Feiner gerasterte Stadtsilhouette mit Giebeldächern, Kirchturm und Mainzer Dom
                p.each(110, (index, x) => {
                    if (index % 5 == 2) {
                        dom(p, x, B, ["#8a7762", "#9e8972", "#6e5d4d"], "#6e5d4d", "#55453a");
                        return;
                    }
                    const variant = index % 4,
                        top = 104 + variant * 4,
                        walls = ["#9c866c", "#86725b", "#72604c"],
                        wall = walls[index % walls.length],
                        shade = "#5b4c3c";
                    p.R(wall, x, top, 52, B - top);
                    p.R(shade, x + 38, top, 14, B - top);
                    for (let s = 0; s < 16; s++) {
                        p.R(s % 2 ? "#55453a" : "#645245", x - 2 + s * 1.75, top - (s + 1), 56 - s * 3.5, 1);
                    }
                    p.R(index % 2 ? "#d9a844" : "#4a3c30", x + 9, top + 8, 5, 8);
                    p.R("#4a3c30", x + 22, top + 8, 5, 8);
                    p.R("#3b2f26", x + 42, top + 8, 5, 8);
                    if (variant == 3) {
                        p.R("#7a6856", x + 56, 62, 13, 88);
                        p.R("#5d4e40", x + 65, 62, 4, 88);
                        spire(p, x + 62.5, 32, 15, 30, "#55453a");
                    }
                });
                const haze = p.g.createLinearGradient(0, 96, 0, B);
                haze.addColorStop(0, "rgba(185,160,120,0)");
                haze.addColorStop(1, "rgba(185,160,120,.22)");
                p.g.fillStyle = haze;
                p.g.fillRect(0, 96, p.W, B - 96);
            } },
            { f: .45, paint: p => p.each(260, (index, x) => { // Backstein-Schornsteine mit Rauch
                const top = 24 + (index % 3) * 14;
                p.R("#7a3d2e", x, top, 12, 150 - top); p.R("#5d2e22", x - 1, top - 2, 14, 4);
                for (let y = top + 14; y < 140; y += 22) p.R("#5d2e22", x, y, 12, 2);
                p.add("smoke", x + 6, top - 2, { s: index, a: .62 })
            }) },
            { f: .6, paint: p => p.each(380, (index, x) => { // Maschinenhaus mit Schwungrad
                const R = p.R;
                R("#8c4b3a", x, 78, 150, 72); R("#4a3a34", x - 4, 72, 158, 6); R("#6e3a2d", x, 80, 150, 2);
                for (let y = 86; y < 150; y += 6) R("rgba(0,0,0,.07)", x, y, 150, 1);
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
            { f: 0, paint: p => p.R("rgba(110,90,60,.14)", 0, 0, 320, 150) },
            { f: .85, paint: p => p.each(300, (index, x) => { // Vordergrund: Kohlehalde, Kohlenwagen, Gaslaterne
                const R = p.R, v = index % 3;
                if (v == 0) {
                    for (let r = 0; r < 10; r++) R("#1a1512", x + r * 3.5, 147 - r * 3, 80 - r * 7, 3);
                    for (let g = 0; g < 4; g++) R("#5a5048", x + 14 + g * 12, 140 - g * 4, 2, 1)
                } else if (v == 1) {
                    R("#3a322c", x - 10, 147, 110, 2); R("#4a3a30", x, 132, 50, 14); R("#2a2018", x, 132, 50, 2);
                    for (let l = 0; l < 6; l++) R("#14100d", x + 2 + l * 8, 127 - (l % 2) * 2, 8, 6);
                    R("#222", x + 6, 143, 7, 7); R("#222", x + 36, 143, 7, 7);
                    R("#6a5a48", x + 14, 124, 2, 8); R("#8a8a8a", x + 12, 122, 6, 3)
                } else {
                    R("#2a2420", x + 10, 104, 2, 46); R("#2a2420", x + 7, 98, 8, 7); R("#ffd77a", x + 9, 100, 4, 4);
                    R("rgba(255,210,120,.10)", x - 4, 90, 30, 26); R("rgba(255,210,120,.12)", x + 2, 95, 18, 16);
                    p.add("flick", x + 9, 100, { w: 4, h: 4, c: "#ffe9a8", p: 13, s: index })
                }
            }), anim: a => { for (let e = 0; e < 12; e++) a.R(e % 3 ? "#ff8a30" : "#2a211b", (e * 53 + a.t * .3) % 320, 150 - (a.t * .4 + e * 37) % 120, 1, 1) } }
        ]
    };

    /* ===== Level 1: Konventionelle Kraftwerke (Rhein, Schiff, Windräder, Anlagen) ===== */
    const konv = {
        skyAnim: clouds(CLOUD_LIGHT),
        layers: [
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[80, 16, 8, x => dom(p, x, B, 0, 0, 0, FLAT)], [80, 44, 11, x => kurhaus(p, x, B, FLAT)], [80, 62, 6, x => markt(p, x, B, FLAT)]]) },
            { f: .3, paint: farChimneys, blur: 0 },
            { f: 0, paint: p => p.R("#3f7fb5", 0, 128, 320, 22), anim: a => {
                for (let x = 0; x < 340; x += 18) a.R("#8cc4f0", x + ((a.t >> 4) % 18), 134 + (x / 18 % 3 | 0) * 4, 6, 1);
                const sx = ((a.t / 4) % 1400) - 100;
                a.R("#c33", sx, 119, 24, 6); a.R("#eee", sx + 14, 112, 7, 7);
                a.ctx.font = "bold 4px Arial"; a.ctx.fillStyle = "#fff"; a.ctx.fillText("95 JAHRE", sx + 2, 124)
            } },
            { f: .3, paint: p => p.each(210, (i, x) => turbine(p, x, 56, 17, i)) },
            { f: .6, paint: p => p.each(190, (index, x) => {
                const R = p.R, v = index % 3;
                if (v == 0) { R("#dfe6ee", x, 66, 54, 84); R("#c8d2de", x + 2, 62, 50, 4); R("#4b5262", x, 100, 54, 6); R("#d52b2b", x, 108, 54, 2) }
                else if (v == 1) {
                    R("#8a96a4", x, 88, 96, 62); R("#6c7888", x, 84, 96, 4);
                    for (let w = 0; w < 5; w++) R("#bfe0ff", x + 6 + w * 18, 96, 10, 12);
                    R("#aab", x + 100, 28, 10, 122); R("#d33", x + 100, 28, 10, 5); R("#d33", x + 100, 44, 10, 5);
                    if (index % 6 == 1) cap(p, x + 105, 29)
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
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[72, 20, 8, x => dom(p, x, B, 0, 0, 0, FLAT)]]) },
            { f: .3, paint: farChimneys, blur: 0, anim: a => {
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
                if (index % 2) cap(p, x + 141, 112)
            }) }
        ]
    };

    /* ===== Level 3: Rechenzentrum Green Rocks (nüchterne Serverhalle) ===== */
    const rz = {
        layers: [
            { f: 0, paint: p => { p.R("#0d1218", 0, 0, 320, 24); p.R("#141b23", 0, 24, 320, 96); p.R("#1a232d", 0, 120, 320, 30) } },
            { f: .3, blur: 1.0, paint: p => p.each(54, (i, x) => {
                p.R("rgba(190,220,255,.04)", x - 8, 16, 48, 64);
                p.R("rgba(210,235,255,.07)", x - 2, 15, 36, 40);
                p.R("#cfe4f8", x, 14, 32, 1.5);
            }) },
            { f: .4, paint: p => p.each(104, (index, x) => {
                for (let rack = 0; rack < 4; rack++) {
                    const rx = x + rack * 26;
                    p.R("#10161d", rx, 84, 24, 66); p.R("#19222c", rx, 84, 24, 2);
                    for (let u = 0; u < 5; u++) p.add("led", rx + 3, 91 + u * 12, { s: index * 11 + rack * 5 + u, w: 2, h: 1 })
                }
                if (index % 7 == 3) cap(p, x + 12, 84)
            }) },
            { f: .6, paint: p => {
                p.R("#2a323b", 0, 30, p.W, 5); p.R("#1f5f82", 0, 36, p.W, 2); p.R("#7a3a3a", 0, 38, p.W, 1);
                p.each(12, (i, x) => p.R("#3a444f", x, 30, 1, 5))
            } },
            { f: .6, paint: p => {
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
                p.R("rgba(60,150,220,.07)", 0, 136, p.W, 14)
            } },
            { f: .5, paint: p => p.each(96, (index, x) => {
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
            { f: .3, blur: 1.3, paint: p => {
                // Entferntere, blassere Hügelkette dahinter für mehr Tiefenstaffelung
                for (let x = 0; x < p.W; x += 2) {
                    const hFar = 32 + Math.sin(x * .018 + 1.4) * 11;
                    p.R("#83b58c", x, B - hFar, 2, hFar);
                }
                // Haupt-Weinberghügel in 2-px-Schritten mit Höhen- und Schattenabstufung
                for (let x = 0; x < p.W; x += 2) {
                    const h = 22 + Math.sin(x * .03) * 10;
                    p.R("#6fa84a", x, B - h, 2, h);
                    p.R("#84bd5c", x, B - h, 2, 2);
                    p.R("#598d3a", x, B - Math.max(4, h * 0.35), 2, Math.max(4, h * 0.35));
                    for (let y = 5; y < h; y += 5) {
                        p.R(y % 10 ? "#629842" : "#568838", x + 0.5, B - h + y, 1.5, 1);
                    }
                }
                p.each(760, (i, x) => {
                    const cx = x + 300,
                        h = 22 + Math.sin(cx * .03) * 10;
                    russ(p, cx, B - h + 3);
                });
                const haze = p.g.createLinearGradient(0, 108, 0, B);
                haze.addColorStop(0, "rgba(220,242,255,0)");
                haze.addColorStop(1, "rgba(220,242,255,.16)");
                p.g.fillStyle = haze;
                p.g.fillRect(0, 108, p.W, B - 108);
            } },
            { f: .5, paint: p => p.each(170, (i, x) => turbine(p, x, 38, 28, i)) },
            { f: .8, paint: p => p.each(420, (i, x) => { p.R("#889", x, 118, 26, 32); p.R("#fd3", x + 10, 110, 6, 8); p.R("#556", x + 4, 124, 18, 4) }), anim: a => {
                for (let b = 0; b < 4; b++) { const x = (a.t * .4 + b * 110) % 380 - 30, y = 34 + b * 12 + Math.sin(a.t / 25 + b) * 3, fl = (a.t >> 3) + b & 1; a.R("rgba(30,40,40,.75)", x, y, 2, 1); a.R("rgba(30,40,40,.75)", x - 2, y - fl, 2, 1); a.R("rgba(30,40,40,.75)", x + 2, y - fl, 2, 1) }
            } }
        ]
    };

    /* ===== Level 5: Baustelle Campus (Rohbau, Kran, Baucontainer) ===== */
    const campus = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[76, 12, 8, x => dom(p, x, B, 0, 0, 0, FLAT)]]) },
            { f: .6, paint: p => p.each(260, (i, x) => {
                for (let r = 0; r < 4; r++) p.R("#9aa0a8", x, 50 + r * 26, 120, 4);
                for (let c = 0; c < 4; c++) p.R("#8a9098", x + c * 38, 50, 4, 100);
                p.R("#4b5262", x + 10, 34, 74, 12); p.T("CAMPUS", x + 22, 43, "#fff", 8)
            }) },
            { f: .7, paint: p => p.each(520, (i, x) => { p.R("#e8b020", x + 130, 10, 5, 140); p.R("#e8b020", x + 60, 10, 110, 4); p.add("cable", x + 90, 14, { s: i }) }) },
            { f: .9, paint: p => p.each(300, (i, x) => {
                p.R("#3a86ff", x + 20, 138, 34, 12); p.R("#e84a5f", x + 60, 138, 34, 12); p.R("#2ec4b6", x + 40, 126, 34, 12);
                if (i % 4 == 0) p.sign("VORAUSS. 2029", x + 22, 114, "#2a3846", "#fff");
                if (i % 4 == 2) { p.R("#c9bfa8", x + 104, 118, 4, 32); p.R("#e0d6bd", x + 102, 116, 8, 3); for (let s = 0; s < 22; s += 6) { p.R("#e8b020", x + 94 + s, 146, 3, 2); p.R("#222", x + 97 + s, 146, 3, 2) } }
            }) }
        ]
    };

    /* ===== Level 6: Batteriespeicher (Gittermasten, Container, Zaun, Trafo, Flutlicht) ===== */
    const akku = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[80, 12, 8, x => dom(p, x, B, 0, 0, 0, FLAT)], [80, 48, 11, x => kurhaus(p, x, B, FLAT)]]) },
            { f: 0, paint: p => p.R("rgba(150,165,180,.12)", 0, 100, 320, 50) },
            { f: .4, paint: p => p.each(300, (i, x) => {
                const R = p.R;
                R("#20262d", x, 46, 3, 104); R("#20262d", x - 18, 54, 39, 2); R("#20262d", x - 12, 70, 27, 2);
                for (let b = 0; b < 6; b++) R("#2c333b", x - 2 + (b % 2) * 3, 80 + b * 12, 3, 2);
                p.g.strokeStyle = "#1a1f25"; p.g.lineWidth = 1; p.g.beginPath(); p.g.moveTo(x - 17, 56); p.g.quadraticCurveTo(x + 150, 82, x + 283, 56); p.g.stroke()
            }) },
            { f: .5, paint: p => p.each(420, (i, x) => {
                for (let b = 0; b < 5; b++) p.R("rgba(255,240,180,.035)", x - 8 - b * 3, 40 + b * 12, 19 + b * 6, 12);
                p.R("#3a424a", x, 40, 3, 110); p.R("#262c33", x - 8, 34, 19, 5);
                for (let l = 0; l < 3; l++) p.R("#f0e6b4", x - 6 + l * 6, 38, 4, 2)
            }) },
            { f: .6, paint: p => p.each(130, (index, x) => {
                const R = p.R;
                R("#7a848e", x, 118, 104, 32); R("#a0a9b2", x, 118, 104, 2); R("#4b535b", x, 147, 104, 3);
                for (let r = 0; r < 25; r++) R("#6a747d", x + 2 + r * 4, 121, 1, 24);
                R("#3f464e", x + 51, 119, 2, 28); R("#2a3038", x + 44, 130, 3, 5); R("#2a3038", x + 57, 130, 3, 5); R("#c0651a", x, 143, 104, 2);
                R("#2a3038", x + 8, 124, 12, 8);
                if (index % 3 == 0) p.T("87%", x + 9, 130.5, "#3ddc84", 4.5);
                else { R("#3ddc84", x + 10, 126, 2, 2); p.add("flick", x + 10, 126, { w: 2, h: 2, c: "#e0a020", p: 5, sh: 5, s: index }); R("#16301f", x + 14, 126, 2, 2) }
                R("#b8921a", x + 84, 124, 12, 9); R("#222", x + 86, 127, 8, 1); R("#222", x + 86, 129, 8, 1);
                if (index % 2) {
                    R("#8c969f", x + 10, 96, 84, 22); R("#aab3bb", x + 10, 96, 84, 2);
                    for (let f = 0; f < 3; f++) { R("#262c33", x + 18 + f * 26, 101, 14, 13); p.add("fan", x + 19 + f * 26, 102, { w: 12, h: 11, c1: "#58626c", c2: "#444c55" }) }
                    R("#3a424a", x + 96, 100, 3, 18)
                }
            }) },
            { f: .8, paint: p => p.each(24, (i, x) => {
                p.R("#2e343b", x, 126, 2, 24); p.R("#2e343b", x, 126, 24, 1); p.R("#2e343b", x, 148, 24, 1);
                for (let m = 0; m < 7; m++) p.R("rgba(170,180,190,.16)", x + 3 + m * 3, 127, 1, 21)
            }) },
            { f: .9, paint: p => p.each(340, (i, x) => {
                const R = p.R;
                R("#48505a", x, 126, 36, 24); R("#5a646e", x + 3, 118, 30, 8); R("#39414a", x, 126, 36, 2);
                for (let f = 0; f < 8; f++) R("#343b43", x + 3 + f * 4, 130, 2, 18);
                for (let b = 0; b < 3; b++) { R("#9a9078", x + 5 + b * 12, 104, 4, 14); R("#b3a98f", x + 4 + b * 12, 108, 6, 2); R("#b3a98f", x + 4 + b * 12, 113, 6, 2); R("#2a3038", x + 5 + b * 12, 102, 4, 2) }
            }) },
            { f: .4, paint: p => p.each(300, (i, x) => p.add("blink", x, 43, { gl: 1, w: 3, h: 2, s: i })) }
        ]
    };

    /* ===== Level 7: Fusionskraftwerk (2050) ===== */
    const fusion = {
        sky: p => {
            for (const [r, a] of [[30, .05], [24, .08], [19, .12]]) p.D("rgba(0, 240, 255," + a + ")", 265, 32, r);
            p.D("rgba(140, 245, 255, 0.25)", 265, 32, 14);
            p.D("#6fdcf0", 265, 32, 11); p.D("#b8f2ff", 265, 32, 10); p.D("#e2fbff", 264, 31, 7); p.D("#ffffff", 263, 30, 3);
            p.R("rgba(0,170,210,.35)", 258, 35, 6, 1); p.R("rgba(0,170,210,.3)", 268, 28, 5, 1); p.R("rgba(0,170,210,.3)", 262, 38, 8, 1);
            for (const [dx, dy, w, h] of [[-19, 0, 6, 1], [14, 0, 6, 1], [0, -19, 1, 6], [0, 14, 1, 6]]) p.R("rgba(180,250,255,.5)", 265 + dx, 32 + dy, w, h)
        },
        skyAnim: a => { for (let s = 0; s < 28; s++) if (((a.t >> 4) + s) % 9 !== 0) a.R(s % 3 ? "#a8dadc" : "#ffffff", (s * 73 + Math.floor(a.cameraX * .05)) % 320, (s * 29) % 75, 1, 1) },
        layers: [
            { f: .25, blur: 1.1, paint: p => { // Feiner abgestufte Megastadt-Skyline mit Neon-Dom
                p.each(96, (index, x) => {
                    const v = index % 4,
                        h = 48 + v * 15,
                        top = B - h,
                        bodies = ["#1b2e4f", "#14223d", "#0e192e"],
                        body = bodies[index % bodies.length];
                    p.R(body, x, top, 30, h);
                    p.R("#243d66", x + 1.5, top + 1.5, 8, h - 1.5);
                    p.R("#0a1222", x + 23, top, 7, h);
                    p.R("#00f0ff", x + 14.5, top - 13, 1.5, 13);
                    p.R("#ff2a85", x + 13.5, top - 15, 3.5, 2);
                    for (let wy = top + 7; wy < 143; wy += 5) {
                        const winCol = (wy + index) % 15 === 0 ? "#00f0ff" : (wy + index) % 10 === 0 ? "#ff2a85" : "#3a6ea5";
                        p.R(winCol, x + 5, wy, 19, 1.5);
                    }
                    if (index % 7 == 4) {
                        p.R("#0b1326", x + 3, top + 15, 24, 8);
                        p.T("HELAU", x + 5, top + 21.5, "#ff2a85", 5.5);
                    }
                    if (v === 2) {
                        p.D("rgba(0, 240, 255, 0.25)", x + 52, 128, 22);
                        p.R("#1b3156", x + 32, 128, 40, 22);
                        p.R("#274475", x + 32, 128, 12, 22);
                        p.R("#00f0ff", x + 32, 128, 40, 1.5);
                    } else if (index % 5 == 1) {
                        dom(p, x + 34, B, ["#16294a", "#213c6b", "#0e1b33"], "#00f0ff", "#00b8d4");
                    }
                });
                const haze = p.g.createLinearGradient(0, 96, 0, B);
                haze.addColorStop(0, "rgba(0,180,230,0)");
                haze.addColorStop(1, "rgba(0,180,230,.14)");
                p.g.fillStyle = haze;
                p.g.fillRect(0, 96, p.W, B - 96);
            } },
            { f: .5, paint: p => p.each(320, (index, x) => {
                const R = p.R;
                R("#1e2d4a", x, 86, 130, 64); R("#2c4268", x - 4, 82, 138, 4); R("#263859", x + 104, 44, 18, 106);
                R("#00f0ff", x + 104, 52, 18, 2); R("#00f0ff", x + 104, 68, 18, 2); R("#0b1326", x + 16, 94, 72, 42);
                p.add("plasma", x + 52, 115, { s: index });
                p.T("KMW FUSION", x + 28, 90, "#00f0ff", 6)
            }), anim: a => {
                for (let c = 0; c < 7; c++) {
                    const right = c % 2 === 0, sp = 1.1 + (c % 3) * .45, ly = 36 + (c * 15) % 68 + Math.round(Math.sin(a.t / 16 + c) * 2), rx = ((a.t * sp + c * 95) % 460) - 70, cx = right ? rx : 320 - rx,
                        col = c % 3 === 0 ? "#e6edf3" : c % 3 === 1 ? "#ff2a85" : "#ffd33d";
                    a.R("rgba(0, 240, 255, 0.35)", right ? cx - 14 : cx + 14, ly + 2, 14, 2); a.R("rgba(0, 240, 255, 0.15)", right ? cx - 24 : cx + 28, ly + 2, 10, 1);
                    a.R(col, cx, ly + 1, 14, 4); a.R("#00f0ff", cx + 3, ly - 1, 8, 2); a.R(right ? "#ffffff" : "#ff2a85", right ? cx + 13 : cx, ly + 2, 2, 2);
                    a.R("#00f0ff", cx + 2, ly + 5, 3, 1); a.R("#00f0ff", cx + 9, ly + 5, 3, 1)
                }
            } },
            { f: .85, paint: p => p.each(280, (i, x) => { p.R("#1c2b45", x, 126, 6, 24); p.R("#00f0ff", x + 1, 128, 4, 4); p.R("rgba(0, 240, 255, 0.3)", x + 6, 130, 60, 1) }), anim: a => {
                const gx = 160 - a.cameraX * .04, gl = a.ctx.createRadialGradient(gx, 70, 4, gx, 70, 70 * (1 + Math.sin(a.t / 30) * .08));
                gl.addColorStop(0, "rgba(0,240,255,.28)"); gl.addColorStop(.5, "rgba(255,42,133,.10)"); gl.addColorStop(1, "rgba(0,0,0,0)");
                a.ctx.fillStyle = gl; a.ctx.fillRect(0, 0, 320, 150)
            } }
        ]
    };


    /* ===== Bonuslevel: Das Faultierhaus (Zoo-Tropenhalle mit Glasdach, Lianen, Gehege) ===== */
    const shafts = a => { // weiche Lichtstrahlen durchs Glasdach
        const c = a.ctx;
        for (let k = 0; k < 4; k++) {
            const x = 20 + k * 85 + Math.sin(a.t / 200 + k) * 6 - a.cameraX * .02;
            c.fillStyle = "rgba(255,250,200," + (.05 + .025 * Math.sin(a.t / 90 + k)).toFixed(3) + ")";
            c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x + 66, 150); c.lineTo(x + 24, 150); c.fill()
        }
    };
    const fern = (p, x, y, n, c) => {
        p.g.strokeStyle = c; p.g.lineWidth = 2; p.g.beginPath();
        for (let k = -n; k <= n; k++) { p.g.moveTo(x, y); p.g.quadraticCurveTo(x + k * 6, y - 22, x + k * 11, y - 12 + Math.abs(k) * 4) }
        p.g.stroke()
    };
    const zoo = {
        sky: p => { // Glasdach-Gerüst
            p.g.strokeStyle = "rgba(25,55,40,.55)"; p.g.lineWidth = 2; p.g.beginPath();
            for (let x = 0; x <= 320; x += 40) { p.g.moveTo(x, 0); p.g.lineTo(x, 66); p.g.moveTo(x, 0); p.g.lineTo(x + 20, 33); p.g.lineTo(x + 40, 0) }
            p.g.moveTo(0, 33); p.g.lineTo(320, 33); p.g.moveTo(0, 66); p.g.lineTo(320, 66); p.g.stroke();
            p.R("rgba(25,55,40,.65)", 0, 0, 320, 3);
            p.R("rgba(255,255,255,.10)", 0, 3, 320, 28)
        },
        layers: [
            { f: .12, blur: 1.5, paint: p => { // ferner Urwald
                for (let x = -10; x < p.W + 10; x += 10) p.D("#2f6b45", x, B - 46 - Math.sin(x * .05) * 12 - Math.sin(x * .13 + 2) * 6 + 14, 14);
                for (let x = -8; x < p.W + 10; x += 9) p.D("#3f8a52", x, B - 30 - Math.sin(x * .07 + 1) * 10 + 12, 12);
                p.R("#3f8a52", 0, 116, p.W, 34);
                const haze = p.g.createLinearGradient(0, 80, 0, B);
                haze.addColorStop(0, "rgba(220,240,200,0)"); haze.addColorStop(1, "rgba(220,240,200,.22)");
                p.g.fillStyle = haze; p.g.fillRect(0, 80, p.W, B - 80)
            } },
            { f: .3, paint: p => p.each(190, (i, x) => { // Stämme mit Ästen, Lianen und hängenden Faultieren
                const R = p.R, by = 58 + (i % 3) * 9;
                R("#4b3626", x, 0, 12, 150); R("#5f4631", x, 0, 4, 150); R("#3a291c", x + 9, 0, 3, 150);
                R("#4b3626", x - 34, by, 82, 5); R("#5f4631", x - 34, by, 82, 1);
                for (let k = 0; k < 5; k++) p.D(k % 2 ? "#2f7a42" : "#3f9a52", x - 30 + k * 18, by - 3 + (k % 2) * 4, 6);
                p.g.strokeStyle = "#2f6b3a"; p.g.lineWidth = 1.2; p.g.beginPath();
                p.g.moveTo(x + 6, 0); p.g.quadraticCurveTo(x + 24, 40 + (i % 4) * 6, x + 10, 78); p.g.moveTo(x - 20, by + 4); p.g.quadraticCurveTo(x - 26, by + 24, x - 18, by + 40); p.g.stroke();
                if (i % 2 == 0) p.add("sloth", x - 4, by + 5, { s: i })
            }) },
            { f: .5, paint: p => p.each(310, (i, x) => { // Glasfront des Geheges
                const R = p.R;
                for (let k = 0; k < 7; k++) p.D(k % 2 ? "#2f7a42" : "#3f9a52", x + 14 + k * 30, 100 + (k % 3) * 4, 15);
                R("#5f4631", x + 96, 76, 56, 3); p.add("sloth", x + 114, 77, { s: i + 3 });
                R("rgba(190,230,215,.22)", x, 54, 210, 64);
                for (let k = 0; k <= 5; k++) R("#2c3a32", x + k * 42, 54, 3, 64);
                R("#2c3a32", x, 54, 210, 3); R("#2c3a32", x, 116, 210, 3);
                for (let k = 0; k < 5; k++) { R("rgba(255,255,255,.14)", x + 8 + k * 42, 60, 6, 50); R("rgba(255,255,255,.08)", x + 16 + k * 42, 60, 3, 50) }
                R("#c9b88f", x, 118, 210, 32); R("#a99a72", x, 118, 210, 3); R("#b8a87c", x, 134, 210, 1);
                R("#6a4a2a", x + 60, 32, 92, 17); R("#8a6038", x + 60, 32, 92, 2); R("#4a3220", x + 60, 47, 92, 2); p.T("FAULTIERHAUS", x + 67, 45, "#f5ecd4", 8);
                p.sign("FAULTIER · ENERGIE: KEINE", x + 14, 126, "#2a4a38", "#f5ecd4", 4);
                if (i % 2 == 0) p.sign("FÜTTERUNG: 6:30 UND 12:00", x + 112, 130, "#2a3846", "#fff", 4)
            }) },
            { f: .8, paint: p => p.each(250, (i, x) => { // Vordergrund: Farne, Absperrseil, Bank
                const R = p.R, v = i % 3;
                if (v == 0) { fern(p, x + 20, 150, 3, "#3f9a52"); fern(p, x + 44, 150, 2, "#2f7a42") }
                else if (v == 1) {
                    R("#6a4a2a", x, 124, 3, 26); R("#6a4a2a", x + 70, 124, 3, 26); R("#8a6038", x - 1, 122, 5, 3); R("#8a6038", x + 69, 122, 5, 3);
                    p.g.strokeStyle = "#c9a84a"; p.g.lineWidth = 1.2; p.g.beginPath(); p.g.moveTo(x + 2, 126); p.g.quadraticCurveTo(x + 36, 140, x + 72, 126); p.g.stroke()
                } else {
                    R("#6a4a2a", x, 136, 32, 3); R("#6a4a2a", x + 3, 139, 3, 11); R("#6a4a2a", x + 26, 139, 3, 11); R("#8a6038", x, 126, 32, 3); R("#8a6038", x + 2, 126, 3, 10); R("#8a6038", x + 27, 126, 3, 10);
                    R("#9a7446", x + 44, 138, 18, 12); R("#7a5632", x + 44, 138, 18, 2); p.T("EUKALYPTUS", x + 45.5, 146, "#f5ecd4", 3.5)
                }
            }), anim: shafts }
        ]
    };


    /* ===== Geheimlevel: Demo auf der Aue (Baustellentor, Transparente, Menschenmenge, Luftballons) ===== */
    const protest = {
        skyAnim: clouds("rgba(255,255,255,.55)"),
        layers: [
            { f: .12, blur: 1.5, paint: p => { // ferner Auenwald mit Mainzer Dom im Dunst
                for (let x = -10; x < p.W + 10; x += 10) p.D("#8fb89a", x, B - 40 - Math.sin(x * .04) * 8 - Math.sin(x * .11 + 1) * 5 + 14, 13);
                for (let x = -6; x < p.W + 10; x += 9) p.D("#79a888", x, B - 28 - Math.sin(x * .06 + 2) * 7 + 12, 11);
                p.R("#79a888", 0, 122, p.W, 28);
                p.each(420, (i, x) => dom(p, x + 60, B - 8, ["#b4c6d6", "#c4d4e2", "#a1b4c6"], "#9db0c2", "#8fa5b9", false));
                const haze = p.g.createLinearGradient(0, 90, 0, B);
                haze.addColorStop(0, "rgba(244,238,208,0)"); haze.addColorStop(1, "rgba(244,238,208,.30)");
                p.g.fillStyle = haze; p.g.fillRect(0, 90, p.W, B - 90)
            } },
            { f: .3, paint: p => p.each(380, (i, x) => { // Baustelle Green Rocks hinter dem Zaun: Rohbau und Kran
                const R = p.R;
                R("#b9bec6", x, 66, 140, 84); R("#a2a8b2", x, 66, 140, 4); R("#d3d8de", x, 70, 140, 2); R("#9aa0aa", x + 126, 70, 14, 80);
                for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) R((r * 3 + c + i) % 7 ? "#8f98a6" : "#c9a040", x + 6 + c * 15, 80 + r * 16, 10, 9);
                p.sign("GREEN ROCKS", x + 22, 52, "#2a6a4a", "#fff", 6);
                R("#e8b020", x + 170, 24, 4, 126); R("#e8b020", x + 118, 24, 100, 3); R("#555", x + 214, 22, 12, 8);
                R("#444", x + 140, 27, 1, 36); R("#e8b020", x + 137, 62, 7, 4);
                for (let k = 0; k < 5; k++) R("#cc3333", x + 172, 40 + k * 22, 2, 2)
            }) },
            { f: .5, paint: p => p.each(300, (i, x) => { // Bauzaun mit Transparenten, Fahnen und Menschenmenge
                const R = p.R, banners = [["RECHEN MIT UNS!", "#2f9a4a"], ["WIR HABEN FRAGEN", "#d52b2b"], ["DIALOG STATT DRUCK", "#2a6aa8"]], b = banners[i % 3];
                R("#9aa3ad", x, 98, 250, 2); R("#9aa3ad", x, 122, 250, 2);
                for (let k = 0; k <= 12; k++) R("#7e8791", x + k * 20, 94, 2, 56);
                for (let k = 0; k < 12; k++) R("rgba(70,80,92,.45)", x + k * 20 + 3, 101, 16, 1), R("rgba(70,80,92,.45)", x + k * 20 + 3, 110, 16, 1);
                R("#f4f1e6", x + 18, 80, 124, 22); R(b[1], x + 18, 80, 124, 2); R("rgba(0,0,0,.14)", x + 18, 98, 124, 4);
                p.T(b[0], x + 26, 95, b[1], 8);
                p.add("flag", x + 174, 82, { c: "#2f9a4a", h: 26, s: i }); p.add("flag", x + 206, 88, { c: "#f4f1e6", h: 26, s: i + 2 });
                p.add("crowd", x + 40, 150, { s: i, n: 5 })
            }) },
            { f: .8, paint: p => p.each(250, (i, x) => { // Vordergrund: Pappschilder, Bierbank, Luftballons
                const R = p.R, v = i % 3;
                if (v == 0) {
                    R("#8a6a3a", x + 30, 112, 2, 38); R("#f4f1e6", x + 4, 94, 54, 20); R("#2f9a4a", x + 4, 94, 54, 2); R("rgba(0,0,0,.15)", x + 4, 111, 54, 3);
                    p.T("KÜHL BLEIBEN!", x + 8, 107, "#2f9a4a", 6)
                } else if (v == 1) {
                    R("#8a6a3a", x, 134, 40, 3); R("#6a4a2a", x + 3, 137, 3, 13); R("#6a4a2a", x + 34, 137, 3, 13); R("#9a7446", x, 124, 40, 3);
                    R("#d8d8d8", x + 10, 122, 6, 12); R("#c33", x + 10, 122, 6, 2); R("#9a7446", x + 26, 118, 8, 6)
                } else {
                    R("#6a4a2a", x + 10, 132, 22, 18); R("#8a6038", x + 10, 132, 22, 2); R("#555", x + 16, 120, 10, 12); R("#e84a5f", x + 14, 118, 14, 4);
                    p.sign("MEGAFON: LAUT", x + 4, 108, "#2a3846", "#fff", 4); p.add("balloon", x + 60, 136, { s: i })
                }
            }) }
        ]
    };

    /* ===== Geheimlevel: Weihnachtsmarkt East Side (Winternacht, Schnee, Holzbuden, Lichterketten, Tannenbaum) ===== */
    // Schneefall: count Flocken, speed = Fallgeschwindigkeit, size = Flockengröße (px), alpha = Deckkraft
    const snowfall = (count, speed, size, alpha) => a => {
        for (let k = 0; k < count; k++) {
            const x = ((k * 61 + Math.sin(a.t / 55 + k) * 7 + a.t * .05 * speed - a.cameraX * .1 * size) % 330 + 330) % 330 - 5,
                y = (k * 37 + a.t * speed * .35) % 156 - 3;
            a.R("rgba(255,255,255," + alpha + ")", x, y, size, size)
        }
    };
    // Schneebedeckte Tanne aus drei Etagen; lights = Anzahl blinkender Kugeln
    const fir = (p, cx, top, scale, i, lights) => {
        const w = 24 * scale, h = 22 * scale;
        p.R("#4a2a18", cx - 2, top + h * 2.4, 4, 150 - top - h * 2.4);
        for (let k = 0; k < 3; k++) {
            const ty = top + k * h * .8, tw = w * (1 + k * .55), c = ["#14452c", "#185a38", "#1d6a40"][k];
            spire(p, cx, ty, tw, h * 1.1, c);
            spire(p, cx, ty, tw * .55, h * .5, "#e8f0f8");
            p.R("#e8f0f8", cx - tw * .32, ty + h * 1.06, tw * .64, 1.5)
        }
        for (let k = 0; k < lights; k++) p.add("tog", cx - w * .6 + (k * 37 % (w * 1.2)), top + h * .7 + (k * 23 % (h * 1.5)), { c1: ["#ff4040", "#ffd84a", "#4aa8ff"][k % 3], c2: "#fff2c0", w: 2, h: 2, s: i + k })
    };
    // Besucher mit Wintermantel (statisch, passend zur Kulisse)
    const visitor = (p, x, coat, hat) => {
        p.R("#2a2a36", x + 1, 146, 4, 4); p.R(coat, x, 136, 6, 10); p.R("#f0c8a0", x + 1, 132, 4, 4); p.R(hat, x, 130, 6, 3); p.R("#fff", x - 1, 140, 1, 4)
    };
    const weihnacht = {
        sky: p => {
            for (let s = 0; s < 46; s++) p.R(s % 4 ? "#cfd9ff" : "#ffffff", (s * 71) % 320, (s * 29) % 82, 1, 1);
            for (const [x, y] of [[40, 18], [120, 34], [200, 12], [300, 44], [70, 56], [165, 52]]) { p.R("#ffffff", x, y, 1, 1); p.R("rgba(255,255,255,.5)", x - 2, y, 5, 1); p.R("rgba(255,255,255,.5)", x, y - 2, 1, 5) }
            // Mond: Halo-Ringe, Schattenrand, Lichtseite, Meere, Krater mit Rand, Wolkenschleier
            for (const [r, a] of [[30, .04], [24, .06], [19, .09], [15, .14]]) p.D("rgba(220,228,255," + a + ")", 262, 26, r);
            p.D("#cfc9a2", 262, 26, 10); p.D("#f6f1d0", 261, 25, 9); p.D("#fffbe6", 259, 23, 5);
            p.D("#e2dbb2", 264, 24, 3); p.D("#e2dbb2", 262, 30, 4); p.D("#e2dbb2", 257, 28, 2); p.R("#e2dbb2", 263, 26, 5, 2);
            for (const [cx, cy, cr] of [[258, 22, 2], [266, 29, 2], [261, 32, 1], [268, 23, 1], [255, 27, 1]]) { p.D("#c9c29a", cx, cy, cr); if (cr > 1) p.D("#ece6c2", cx, cy, cr - 1) }
            p.R("#fffbe6", 256, 20, 2, 1); p.R("#fffbe6", 269, 26, 1, 2);
            p.R("rgba(120,140,200,.28)", 248, 27, 30, 2); p.R("rgba(120,140,200,.18)", 252, 30, 24, 1)
        },
        skyAnim: snowfall(34, .5, 1, .6),
        layers: [
            { f: .12, blur: 1.5, paint: p => { // ferne Stadt mit Kirchturm im Winterdunst
                for (let x = -10; x < p.W + 10; x += 22) {
                    const h = 26 + (x * 7 % 23 + 23) % 23;
                    p.R("#18224d", x, B - h - 22, 20, h + 22); p.R("#e8f0f8", x, B - h - 22, 20, 2);
                    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if ((x + r * 5 + c * 3) % 7 < 3) p.R("#f5c46a", x + 3 + c * 6, B - h - 16 + r * 9, 3, 4)
                }
                p.each(300, (i, x) => { p.R("#18224d", x + 62, B - 74, 14, 52); spire(p, x + 69, B - 108, 14, 34, "#18224d"); p.R("#f5c46a", x + 66, B - 66, 6, 8) });
                const haze = p.g.createLinearGradient(0, 80, 0, B);
                haze.addColorStop(0, "rgba(120,150,210,0)"); haze.addColorStop(1, "rgba(160,185,235,.28)");
                p.g.fillStyle = haze; p.g.fillRect(0, 80, p.W, B - 80)
            } },
            { f: .3, paint: p => p.each(380, (i, x) => { // große Weihnachtsbäume und Lichterbögen
                if (i % 2 == 0) {
                    fir(p, x + 60, 46, 1.5, i, 9);
                    p.R("#ffd84a", x + 57, 38, 6, 6); p.R("#ffd84a", x + 55, 40, 10, 2); p.add("tog", x + 59, 40, { c1: "#fff2c0", c2: "#ffd84a", w: 2, h: 2, s: i })
                } else {
                    p.R("#5a3a22", x + 20, 80, 4, 70); p.R("#5a3a22", x + 130, 80, 4, 70);
                    for (let k = 0; k <= 22; k++) { const lx = x + 22 + k * 5, ly = 82 + Math.sin(k / 22 * 3.14) * 14; p.R("#2a1a10", lx, ly, 5, 1); p.add("tog", lx + 1, ly + 1, { c1: "#ffd84a", c2: "#ff8a3a", w: 2, h: 2, s: i + k }) }
                    p.sign("FROHE FESTTAGE", x + 46, 62, "#7a1f2a", "#ffd84a", 6)
                }
            }) },
            { f: .5, paint: p => p.each(240, (i, x) => { // Holzbuden mit gestreiftem Dach, Lichterkette, Glühwein-Dampf
                const R = p.R, names = ["GLÜHWEIN", "STOLLEN", "LEBKUCHEN", "MANDELN", "KARTOFFELPUFFER", "KRIPPENFIGUREN"];
                R("#3a2418", x, 92, 74, 58); R("#ffb44a", x + 7, 100, 60, 26); R("rgba(255,225,150,.5)", x + 7, 100, 60, 8);
                R("#7a4a2a", x, 126, 74, 24); R("#9a6a3a", x - 2, 124, 78, 3); R("rgba(0,0,0,.2)", x, 140, 74, 10);
                for (let k = 0; k < 6; k++) { R(["#8a3a1c", "#d8b070", "#c33", "#f4f1e6", "#6a3a22", "#e8c84a"][(k + i) % 6], x + 6 + k * 11, 117, 7, 7); R("rgba(255,255,255,.35)", x + 6 + k * 11, 117, 7, 1) }
                R("#5a3a22", x, 86, 4, 64); R("#5a3a22", x + 70, 86, 4, 64);
                for (let k = 0; k < 10; k++) R(k % 2 ? "#f4f1e6" : "#d52b2b", x - 4 + k * 8.2, 80, 8.4, 8);
                R("#f2f6fb", x - 5, 76, 84, 5); for (let k = 0; k < 6; k++) R("#f2f6fb", x - 2 + k * 14, 73, 9, 4); R("rgba(0,0,0,.22)", x - 4, 88, 82, 2);
                p.sign(names[i % 6], x + 74 / 2 - 22, 66, "#2a1a10", "#ffd84a", 5);
                for (let k = 0; k < 9; k++) p.add("tog", x - 2 + k * 9, 91, { c1: "#ffd84a", c2: "#ff6a4a", w: 2, h: 2, s: i + k });
                visitor(p, x + 8, ["#c33", "#2a6aa8", "#2f9a4a", "#8a4fbf"][i % 4], "#f4f1e6"); visitor(p, x + 54, ["#e8a020", "#c33", "#2a6aa8", "#555"][i % 4], "#c33");
                if (i % 2 == 0) p.add("puffs", x + 34, 104, { s: i })
            }) },
            { f: .8, paint: p => p.each(250, (i, x) => { // Vordergrund: Tannen, Schneemann, Geschenke, Laterne
                const R = p.R, v = i % 3;
                if (v == 0) fir(p, x + 28, 98, .7, i, 5);
                else if (v == 1) { // Schneemann mit Zylinder, Stechpalme, Kohlegesicht, Schal, Knöpfen und Zweigarmen
                    R("rgba(0,0,0,.2)", x + 6, 148, 28, 2); R("#f2f6fb", x + 8, 147, 24, 3);
                    const ball = (cx, cy, r) => { p.D("#b4c4de", cx + 1, cy + 1, r); p.D("#e4ecf7", cx, cy, r); p.D("#f8fbff", cx - 1, cy - 1, r - 2); p.D("#ffffff", cx - 3, cy - 3, Math.max(1, r - 6)) };
                    ball(x + 20, 140, 9); ball(x + 20, 127, 7); ball(x + 20, 117, 5);
                    R("#5a3a22", x + 5, 123, 11, 1); R("#5a3a22", x + 8, 120, 1, 4); R("#5a3a22", x + 6, 119, 2, 1); R("#5a3a22", x + 5, 121, 2, 1); R("#5a3a22", x + 5, 125, 2, 1);
                    R("#5a3a22", x + 25, 126, 9, 1); R("#5a3a22", x + 32, 123, 1, 4); R("#5a3a22", x + 33, 122, 2, 1); R("#5a3a22", x + 33, 127, 2, 1);
                    R("#1c1c24", x + 17, 115, 2, 2); R("#1c1c24", x + 22, 115, 2, 2); R("#ffffff", x + 17, 115, 1, 1); R("#ffffff", x + 22, 115, 1, 1);
                    R("#ff8a1f", x + 20, 117, 5, 2); R("#d9650a", x + 24, 117, 2, 1); R("#ffb04a", x + 20, 117, 3, 1);
                    R("#1c1c24", x + 17, 120, 1, 1); R("#1c1c24", x + 18, 121, 1, 1); R("#1c1c24", x + 19, 121, 1, 1); R("#1c1c24", x + 20, 121, 1, 1); R("#1c1c24", x + 21, 120, 1, 1);
                    R("rgba(255,140,150,.45)", x + 16, 118, 2, 1); R("rgba(255,140,150,.45)", x + 22, 118, 2, 1);
                    R("#1a1a22", x + 14, 111, 13, 2); R("#1a1a22", x + 17, 101, 7, 10); R("#3a3a4a", x + 17, 101, 1, 10); R("#d52b2b", x + 17, 107, 7, 2);
                    R("#2f9a4a", x + 21, 105, 3, 1); R("#2f9a4a", x + 22, 104, 2, 1); R("#d52b2b", x + 23, 105, 1, 1);
                    R("#d52b2b", x + 14, 122, 13, 3); for (let k = 0; k < 4; k++) R("#ffffff", x + 15 + k * 3, 122, 1, 3);
                    R("#d52b2b", x + 23, 125, 3, 8); R("#ffffff", x + 23, 127, 3, 1); R("#ffffff", x + 23, 130, 3, 1); R("#ffffff", x + 23, 133, 1, 1); R("#ffffff", x + 25, 133, 1, 1);
                    for (const by of [127, 131, 138]) R("#1c1c24", x + 19, by, 2, 2);
                    p.add("flick", x + 13, 123, { c: "#ffffff", w: 1, h: 1, p: 6, sh: 3, s: i }); p.add("flick", x + 27, 136, { c: "#ffffff", w: 2, h: 2, p: 7, sh: 3, s: i + 2 })
                } else { // Geschenke mit Schleifen und Schneehaube, Laterne mit Glasfenster und Schnee auf dem Dach
                    R("rgba(0,0,0,.2)", x - 2, 148, 34, 2);
                    R("#a82020", x, 136, 18, 14); R("#cc3333", x, 136, 15, 14); R("#e04848", x, 136, 15, 2); R("#8e1b1b", x + 15, 136, 3, 14);
                    R("#ffd84a", x + 7, 136, 2, 14); R("#ffd84a", x, 142, 18, 2); R("#c9a02a", x + 15, 142, 3, 2);
                    R("#1f4f94", x + 16, 128, 14, 22); R("#2a6aa8", x + 16, 128, 11, 22); R("#4a8ad0", x + 16, 128, 11, 2); R("#17407a", x + 27, 128, 3, 22);
                    R("#ffffff", x + 21, 128, 2, 22); R("#ffffff", x + 16, 137, 14, 2); R("#f4f1e6", x + 24, 130, 4, 3); R("#d52b2b", x + 25, 131, 2, 1);
                    R("#ffffff", x + 19, 125, 4, 3); R("#ffffff", x + 23, 125, 4, 3); R("#ccd6e6", x + 22, 126, 2, 2); R("#f2f6fb", x + 16, 127, 14, 2);
                    R("#1f6a34", x + 4, 124, 10, 12); R("#3fb860", x + 4, 124, 8, 12); R("#ffd84a", x + 8, 124, 2, 12);
                    R("#ffd84a", x + 5, 121, 4, 3); R("#ffd84a", x + 9, 121, 4, 3); R("#c9a02a", x + 8, 122, 2, 2); R("#f2f6fb", x + 4, 123, 10, 2);
                    R("#f2f6fb", x, 135, 5, 1); R("#f2f6fb", x + 13, 135, 5, 1);
                    for (const [r, a] of [[34, .04], [26, .06], [18, .09], [11, .13]]) p.D("rgba(255,216,120," + a + ")", x + 45, 99, r);
                    R("#2a2a32", x + 44, 100, 2, 50); R("#2a2a32", x + 42, 146, 6, 4); R("#2a2a32", x + 43, 128, 4, 2);
                    R("#2a2a32", x + 40, 93, 10, 2); R("#2a2a32", x + 41, 91, 8, 2); R("#f2f6fb", x + 40, 90, 10, 2); R("#f2f6fb", x + 42, 89, 6, 1);
                    R("#3a3a44", x + 41, 95, 1, 9); R("#3a3a44", x + 48, 95, 1, 9); R("#ffe9a8", x + 42, 95, 6, 9); R("#fff7d8", x + 44, 97, 2, 5); R("#2a2a32", x + 41, 104, 8, 2);
                    p.add("flick", x + 42, 95, { c: "#fff7d8", w: 6, h: 9, p: 5, sh: 4, s: i })
                }
            }), anim: snowfall(22, 1.2, 2, .85) }
        ]
    };

    KMW.scenes = [past, konv, muell, rz, wind, campus, akku, fusion, zoo, protest, weihnacht];
})();