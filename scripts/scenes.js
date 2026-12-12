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
    // Windrad: konischer Stahlturm mit Schattenkante, Gondel, Flugwarnfeuer und Sockel (die Rotorblätter werden live gezeichnet)
    const turbine = (p, x, hub, r, i) => {
        const cx = x + 1, widen = 3 + r / 14;
        for (let y = hub; y < B; y += 2) { const w = 2 + (y - hub) / (B - hub) * widen; p.R("#eef1f4", cx - w / 2, y, w, 2); p.R("rgba(110,122,138,.4)", cx + w / 2 - 1, y, 1, 2) }
        p.R("#c9d0d8", cx - widen / 2 - 1, B - 3, widen + 2, 3); p.R("#aab2bc", cx - 1, B - 9, 2, 6);
        p.R("#f4f6f8", cx - 2, hub - 2, 8, 5); p.R("#c9d0d8", cx - 2, hub + 2, 8, 1); p.R("#9aa4b0", cx + 3, hub - 2, 3, 5);
        p.add("blink", x + 3, hub - 4, { w: 2, h: 2, gl: 1, s: i });
        p.add("blades", x, hub, { r, s: i })
    };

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
                } else if (v == 1) { // Kohlenwagen (Lore): Schienen mit Schwellen, Bohlenkasten mit Eisenbändern, Kohlehaufen, Speichenräder, Puffer
                    R("rgba(0,0,0,.25)", x - 4, 149, 66, 1);
                    R("#2a241f", x - 14, 148, 126, 2); for (let t = 0; t < 12; t++) R("#4a3626", x - 12 + t * 10, 146, 6, 3);
                    R("#8a8078", x - 14, 145, 126, 1); R("#3a322c", x - 14, 146, 126, 1);
                    R("#2a2a2a", x - 6, 134, 6, 3); R("#4a4a4a", x - 8, 133, 3, 5); R("#2a2a2a", x + 50, 134, 6, 3); R("#4a4a4a", x + 55, 133, 3, 5);
                    R("#241d18", x + 2, 140, 46, 4); R("#3a2e26", x + 2, 140, 46, 1);
                    for (let r = 0; r < 16; r++) R(r % 4 == 3 ? "#2e2018" : (r % 8 < 4 ? "#6a4e38" : "#5e4430"), x + 3 - r * .32, 139 - r, 44 + r * .64, 1);
                    R("rgba(0,0,0,.25)", x + 40, 124, 8, 16); R("rgba(255,255,255,.08)", x + 3, 124, 10, 16);
                    for (const bx of [8, 24, 40]) { R("#1c1815", x + bx, 124, 3, 16); R("#8a8078", x + bx + 1, 127, 1, 1); R("#8a8078", x + bx + 1, 134, 1, 1) }
                    R("#2a2018", x - 3, 123, 56, 2); R("#4a3a2c", x - 3, 123, 56, 1);
                    for (let c = 0; c < 52; c += 2) { const h = 5 + Math.round(Math.sin(c / 52 * Math.PI) * 6) + (c % 6 == 2 ? 1 : 0); R(c % 4 ? "#15110e" : "#1e1814", x - 1 + c, 123 - h, 2, h + 1) }
                    for (let l = 0; l < 7; l++) R("#5a5048", x + 3 + l * 7, 117 - Math.round(Math.sin((3 + l * 7) / 52 * Math.PI) * 5), 2, 1);
                    R("#c9b78a", x + 16, 130, 14, 6); R("#3a2e22", x + 17, 131, 12, 4); p.T("Nr. 7", x + 18, 135, "#e6d3a3", 4);
                    for (const wx of [x + 10, x + 40]) {
                        p.D("#1c1815", wx, 143, 6); p.D("#4a4440", wx, 143, 5); p.D("#1c1815", wx, 143, 4);
                        R("#6a6058", wx - 4, 143, 8, 1); R("#6a6058", wx, 139, 1, 8); R("#6a6058", wx - 3, 140, 1, 1); R("#6a6058", wx + 3, 140, 1, 1); R("#6a6058", wx - 3, 146, 1, 1); R("#6a6058", wx + 3, 146, 1, 1);
                        R("#8a8078", wx - 1, 142, 3, 3); R("#c9c0b4", wx, 142, 1, 1)
                    }
                    R("#6a5a48", x + 30, 112, 1, 12); R("#8a8a8a", x + 28, 122, 5, 3); R("#b0b0b0", x + 28, 122, 5, 1)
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
                if (v == 0) { // Kesselhaus: helle Fassade mit Lisenen, Fensterband, Dachlüftern, Rolltor, Rohrbrücke und Dampf
                    R("#d8dfe8", x, 62, 56, 88); R("#e9eef5", x, 62, 18, 88); R("#b3bdca", x + 42, 62, 14, 88);
                    for (let k = 1; k < 8; k++) R("rgba(80,90,110,.22)", x + k * 7, 66, 1, 84);
                    R("#98a3b2", x - 2, 58, 60, 5); R("#7a8696", x - 2, 58, 60, 1); R("#6c7888", x + 6, 52, 9, 6); R("#6c7888", x + 30, 50, 12, 8); R("#aab4c2", x + 6, 52, 9, 1); R("#aab4c2", x + 30, 50, 12, 1);
                    for (let w = 0; w < 4; w++) { R("#3b4a5e", x + 4 + w * 12, 74, 10, 14); R("#9fcbe8", x + 5 + w * 12, 75, 8, 12); R("#d8f0ff", x + 5 + w * 12, 75, 8, 2); R("#3b4a5e", x + 8 + w * 12, 75, 1, 12) }
                    R("#d52b2b", x, 100, 56, 3); R("#ffffff", x, 103, 56, 1);
                    R("#5a6676", x + 18, 120, 20, 30); for (let g = 0; g < 10; g++) R(g % 2 ? "#4a5666" : "#667284", x + 18, 120 + g * 3, 20, 2); R("#fdd835", x + 18, 118, 20, 2);
                    R("#7d8896", x + 56, 92, 16, 3); R("#9aa4b2", x + 56, 92, 16, 1); R("#5a6676", x + 66, 95, 2, 55); R("#7d8896", x + 56, 98, 16, 2);
                    p.add("puffs", x + 12, 51, { s: index })
                } else if (v == 1) { // Maschinenhalle: Sheddach, Fensterband, Hallentor, Schornstein mit Warnringen und Flugwarnfeuer
                    R("#a2adba", x, 88, 96, 62); R("#b4bfcb", x, 88, 96, 5); R("#7d8998", x, 144, 96, 6);
                    for (let k = 0; k < 4; k++) for (let r = 0; r < 10; r++) R(r % 3 == 2 ? "#8a97a6" : "#76828f", x + k * 24, 87 - r, 24 - r * 1.2, 1);
                    for (let w = 0; w < 5; w++) { R("#2f3e52", x + 5 + w * 18, 94, 13, 20); R("#bfe0ff", x + 6 + w * 18, 95, 11, 18); R("#e6f5ff", x + 6 + w * 18, 95, 11, 2); R("#2f3e52", x + 11 + w * 18, 95, 1, 18); R("#2f3e52", x + 6 + w * 18, 103, 11, 1) }
                    R("#4a5565", x + 36, 122, 24, 28); R("#3a4555", x + 36, 122, 24, 2); R("#fdd835", x + 36, 120, 24, 2); for (let g = 0; g < 8; g++) R("#566275", x + 37, 125 + g * 3, 22, 1);
                    R("#b9c0cc", x + 100, 28, 10, 122); R("#dde2ea", x + 100, 28, 3, 122); R("#8f98a6", x + 107, 28, 3, 122);
                    for (const by of [28, 44, 60]) { R("#d33", x + 100, by, 10, 5); R("#ffffff", x + 100, by + 5, 10, 1) }
                    R("#6a7280", x + 99, 26, 12, 3); p.add("blink", x + 104, 22, { w: 2, h: 2, gl: 1, s: index }); p.add("puffs", x + 102, 26, { s: index + 2 });
                    if (index % 6 == 1) cap(p, x + 105, 29)
                } else { // Umspannwerk: Transformatoren mit Kühlrippen und Porzellan-Durchführungen, Gittermast mit Leitungen
                    R("#8d97a4", x, 140, 80, 10); R("#a3acb8", x, 140, 80, 1);
                    for (const tx of [x + 4, x + 38]) {
                        R("#5f6f80", tx, 104, 30, 36); R("#76879a", tx, 104, 30, 3); R("#4a5868", tx + 24, 104, 6, 36);
                        for (let f = 0; f < 6; f++) R("#4f5f70", tx + 3 + f * 4, 108, 2, 28);
                        R("#2f3a47", tx + 2, 138, 26, 3);
                        for (let b = 0; b < 3; b++) { const bx = tx + 5 + b * 9; R("#a0643a", bx, 92, 4, 12); R("#c07c4a", bx, 92, 1, 12); R("#7a4a2a", bx, 96, 4, 1); R("#7a4a2a", bx, 100, 4, 1); R("#555", bx + 1, 89, 2, 3) }
                    }
                    R("#5b6573", x + 72, 46, 2, 94); R("#5b6573", x + 82, 46, 2, 94);
                    for (let y = 66; y < 136; y += 14) for (let k = 0; k < 10; k++) { R("#5b6573", x + 74 + k, y + k, 1, 1); R("#5b6573", x + 82 - k, y + k, 1, 1) }
                    R("#5b6573", x + 60, 52, 34, 2); R("#5b6573", x + 64, 62, 26, 2); for (const ix of [62, 78, 92]) R("#cfd8e0", x + ix, 54, 1, 4);
                    p.g.strokeStyle = "#3a424e"; p.g.lineWidth = 1; p.g.beginPath(); p.g.moveTo(x + 62, 58); p.g.quadraticCurveTo(x + 40, 74, x + 10, 90); p.g.moveTo(x + 62, 58); p.g.quadraticCurveTo(x + 56, 78, x + 44, 90); p.g.stroke();
                    R("#fdd835", x + 26, 118, 6, 5); R("#222", x + 28, 119, 1, 3); p.add("blink", x + 77, 42, { w: 2, h: 2, gl: 1, s: index })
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
            { f: .8, paint: p => p.each(420, (i, x) => { // Trafostation: Betonhaus mit Ziegeldach, Lamellentür, Warnschild und Zaun
                const R = p.R;
                R("rgba(0,0,0,.2)", x - 2, 149, 40, 1);
                R("#c9ced3", x, 118, 30, 32); R("#aab1b8", x + 24, 118, 6, 32); R("#dfe3e7", x, 118, 4, 32);
                R("#8a5a44", x - 2, 114, 34, 5); R("#a8705a", x - 2, 114, 34, 2); R("#6a4232", x - 2, 113, 34, 1);
                for (let t = 0; t < 8; t++) R("#7a4a38", x - 2 + t * 4.4, 116, 1, 3);
                R("#4a6b8a", x + 8, 124, 12, 26); R("#3b5870", x + 8, 124, 12, 1); for (let g = 0; g < 8; g++) R("#35516b", x + 9, 127 + g * 3, 10, 1); R("#e8e8e8", x + 17, 138, 1, 3);
                R("#fdd835", x + 11, 120, 6, 4); R("#222", x + 14, 120, 1, 3);
                R("#556", x + 2, 126, 4, 8); for (let g = 0; g < 4; g++) R("#444", x + 2, 127 + g * 2, 4, 1);
                R("#8a9199", x - 1, 148, 32, 2);
                R("#6c7888", x + 36, 138, 2, 12); R("#6c7888", x + 58, 138, 2, 12); R("#8c97a5", x + 36, 140, 24, 1); R("#8c97a5", x + 36, 145, 24, 1);
                for (let g = 0; g < 4; g++) R("#6fa84a", x - 4 + g * 22, 148, 4, 2)
            }), anim: a => {
                for (let b = 0; b < 4; b++) { const x = (a.t * .4 + b * 110) % 380 - 30, y = 34 + b * 12 + Math.sin(a.t / 25 + b) * 3, fl = (a.t >> 3) + b & 1; a.R("rgba(30,40,40,.75)", x, y, 2, 1); a.R("rgba(30,40,40,.75)", x - 2, y - fl, 2, 1); a.R("rgba(30,40,40,.75)", x + 2, y - fl, 2, 1) }
            } }
        ]
    };

    /* ===== Level 5: Baustelle Campus (Rohbau, Kran, Baucontainer) ===== */
    const campus = {
        skyAnim: clouds(CLOUD_SOFT),
        layers: [
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[76, 12, 8, x => dom(p, x, B, 0, 0, 0, FLAT)]]) },
            { f: .6, paint: p => p.each(260, (i, x) => { // Rohbau: Betonstützen und -decken, Bewehrungseisen, Schalung, Gerüst mit Schutznetz, Bauaufzug
                const R = p.R;
                for (let c = 0; c < 4; c++) { R("#a0a6ae", x + c * 38, 50, 5, 100); R("#b8bdc4", x + c * 38, 50, 2, 100); R("#8a9098", x + c * 38 + 3, 50, 2, 100) }
                for (let r = 0; r < 4; r++) { R("#aab0b8", x - 2, 50 + r * 26, 124, 5); R("#c4c9cf", x - 2, 50 + r * 26, 124, 1); R("#80868e", x - 2, 54 + r * 26, 124, 1) }
                for (let b = 0; b < 12; b++) R("#8a5a3a", x + 2 + b * 10, 40 + b % 3, 1, 10);
                R("#b88a54", x + 40, 76, 38, 4); for (let k = 0; k < 8; k++) R("#8a6a3c", x + 41 + k * 5, 76, 1, 4);
                R("#4b5262", x + 10, 26, 74, 12); R("#e8b020", x + 10, 26, 74, 1); p.T("CAMPUS", x + 22, 35, "#fff", 8);
                for (const gx of [x + 2, x + 46, x + 86]) R("#6a7683", gx, 52, 2, 98);
                for (let r = 0; r < 3; r++) {
                    const gy = 54 + r * 26;
                    R("rgba(70,150,100,.26)", x + 2, gy, 86, 24); for (let k = 0; k < 86; k += 4) R("rgba(40,110,70,.3)", x + 2 + k, gy, 1, 24);
                    R("#b88a54", x, gy + 22, 90, 2); R("#8a6a3c", x, gy + 24, 90, 1); R("#6a7683", x, gy, 90, 1); R("#6a7683", x, gy + 11, 90, 1);
                    for (let k = 0; k < 20; k++) { R("#6a7683", x + 4 + k * 2, gy + 1 + k, 1, 1); R("#6a7683", x + 48 + k * 2, gy + 20 - k, 1, 1) }
                }
                R("#e8b020", x + 106, 50, 3, 100); R("#e8b020", x + 114, 50, 3, 100); for (let y = 54; y < 148; y += 8) R("#e8b020", x + 106, y, 11, 1);
                R("#8a9098", x + 105, 122, 13, 16); R("#bfe0ff", x + 107, 124, 9, 6); R("#3b4a5e", x + 105, 122, 13, 1);
                if (i % 3 == 1) for (let w = 0; w < 3; w++) { R("#e8b020", x + 94 - w * 9, 44, 5, 5); R("#222", x + 94 - w * 9, 48, 5, 1) }
            }) },
            { f: .7, paint: p => p.each(520, (i, x) => { // Turmdrehkran: Gittermast, Fachwerk-Ausleger, Gegenausleger mit Betongewichten, Kabine, Laufkatze
                const R = p.R, mx = x + 130;
                R("#7a8088", mx - 8, 142, 26, 8); R("#9aa0a8", mx - 8, 142, 26, 1); R("#5a6068", mx - 8, 148, 26, 2);
                R("#e8b020", mx, 14, 2, 128); R("#e8b020", mx + 8, 14, 2, 128); R("#c99510", mx + 1, 14, 1, 128);
                for (let y = 18; y < 140; y += 8) { R("#e8b020", mx, y, 10, 1); for (let k = 0; k < 8; k++) { R("#e8b020", mx + 1 + k, y + k, 1, 1); R("#c99510", mx + 9 - k, y + k, 1, 1) } }
                R("#555d68", mx - 2, 12, 14, 3); R("#e8b020", mx + 11, 3, 10, 9); R("#8ec8e8", mx + 13, 5, 6, 4); R("#3b4a5e", mx + 11, 3, 10, 1);
                R("#e8b020", x + 60, 7, 112, 1); R("#e8b020", x + 60, 13, 112, 2);
                for (let k = 0; k < 108; k += 6) for (let d = 0; d < 6; d++) R("#c99510", x + 60 + k + d, (k / 6 % 2 ? 7 + d : 12 - d), 1, 1);
                R("#8a9098", x + 56, 8, 12, 10); R("#a0a6ae", x + 56, 8, 12, 1); for (let g = 0; g < 3; g++) R("#6a7076", x + 58 + g * 4, 9, 1, 8);
                R("#e8b020", mx + 3, 2, 4, 5); R("#e8b020", mx + 4, 0, 2, 3);
                p.g.strokeStyle = "#444"; p.g.lineWidth = .8; p.g.beginPath(); p.g.moveTo(mx + 5, 2); p.g.lineTo(x + 170, 8); p.g.moveTo(mx + 5, 2); p.g.lineTo(x + 66, 8); p.g.stroke();
                R("#444", x + 86, 15, 8, 3); R("#6a7076", x + 87, 15, 6, 1);
                p.add("blink", mx + 4, 0, { w: 2, h: 2, gl: 1, s: i });
                p.add("cable", x + 90, 14, { s: i })
            }) },
            { f: .9, paint: p => p.each(300, (i, x) => { // Vordergrund: Container, Ziegelpaletten, Warnbaken, Betonrohre, Bauschilder
                const R = p.R,
                    box = (bx, by, c, dk, lt, id) => { R(c, bx, by, 34, 12); for (let k = 2; k < 34; k += 3) R(dk, bx + k, by + 1, 1, 10); R(lt, bx, by, 34, 1); R("#2a2a2a", bx, by, 2, 12); R("#2a2a2a", bx + 32, by, 2, 12); R("#9a9a9a", bx + 26, by + 3, 1, 6); R("#9a9a9a", bx + 28, by + 3, 1, 6); p.T(id, bx + 5, by + 9, "rgba(255,255,255,.75)", 4) };
                R("rgba(0,0,0,.22)", x + 16, 149, 84, 1);
                box(x + 20, 138, "#3a86ff", "#2a64c0", "#7ab0ff", "KMW 1"); box(x + 60, 138, "#e84a5f", "#b83040", "#ff8090", "HOCH"); box(x + 40, 126, "#2ec4b6", "#1f9a8e", "#7ae6da", "TIEF");
                const v = i % 4;
                if (v == 0) { p.sign("VORAUSS. 2029", x + 22, 112, "#2a3846", "#fff"); R("#6a5a48", x + 24, 118, 2, 8); R("#6a5a48", x + 48, 118, 2, 8) }
                if (v == 1) { // Ziegelpaletten, folienumwickelt
                    for (let k = 0; k < 2; k++) { const bx = x + 102 + k * 26; R("#8a5a3a", bx, 146, 22, 3); R("#6a4428", bx, 148, 22, 1); R("#b5502d", bx + 1, 134, 20, 12); R("#c9653a", bx + 1, 134, 20, 2); for (let r = 0; r < 4; r++) R("#8a3a1e", bx + 1, 137 + r * 3, 20, 1); R("rgba(255,255,255,.22)", bx + 1, 134, 20, 12) }
                    R("#c9a85a", x + 152, 142, 8, 8); R("#a8884a", x + 152, 142, 8, 2); R("#f4f1e6", x + 154, 145, 4, 2)
                }
                if (v == 2) { // Warnbake mit Blinkleuchte und Leitkegel
                    R("#555", x + 96, 134, 2, 16); R("#555", x + 120, 134, 2, 16); R("#f4f1e6", x + 94, 134, 30, 6); for (let k = 0; k < 5; k++) R("#d52b2b", x + 94 + k * 6, 134, 3, 6); R("rgba(0,0,0,.22)", x + 94, 139, 30, 1);
                    R("#222", x + 94, 128, 6, 6); p.add("tog", x + 95, 129, { c1: "#ffb020", c2: "#6a4a10", w: 4, h: 4, s: i });
                    for (let r = 0; r < 8; r++) R(r < 2 ? "#f4f1e6" : "#ff7a1a", x + 134 + r * .4, 142 + r, 7 - r * .8, 1); R("#222", x + 133, 150, 9, 1);
                    for (let s = 0; s < 22; s += 6) { R("#e8b020", x + 150 + s, 146, 3, 2); R("#222", x + 153 + s, 146, 3, 2) }
                }
                if (v == 3) { // Betonrohre und Sandhaufen
                    for (const [px, py] of [[104, 144], [114, 144], [124, 144], [109, 135], [119, 135], [114, 126]]) { p.D("#9aa0a8", x + px, py + 5, 5); p.D("#3a3a44", x + px, py + 5, 3); p.D("#b8bdc4", x + px - 1, py + 3, 1) }
                    for (let c = 0; c < 36; c += 2) R(c % 4 ? "#d8c08a" : "#c9ad74", x + 140 + c, 150 - Math.round(Math.sin(c / 36 * Math.PI) * 11), 2, Math.round(Math.sin(c / 36 * Math.PI) * 11))
                }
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
            { f: .5, paint: p => p.each(320, (index, x) => { // Reaktorhalle mit Containment-Kuppel, Fensterband zum Plasma, Kontrollturm, Rohrleitungen
                const R = p.R, cx = x + 52;
                p.D("rgba(0,240,255,.10)", cx, 88, 36);
                p.D("#1b2a48", cx, 88, 31); p.D("#26385c", cx - 2, 86, 28);
                for (let y = 62; y <= 82; y += 5) { const hw = Math.floor(Math.sqrt(30 * 30 - (y - 88) * (y - 88))); R("rgba(0,240,255,.35)", cx - hw, y, hw * 2, 1) }
                for (const mx of [-18, -9, 0, 9, 18]) R("rgba(0,240,255,.22)", cx + mx, 62 + Math.abs(mx) * .4, 1, 22 - Math.abs(mx) * .4);
                R("#9fb8d8", cx, 50, 1, 9); p.add("blink", cx - 1, 47, { w: 2, h: 2, gl: 1, s: index });
                R("#1e2d4a", x, 86, 130, 64); R("#2c4268", x - 4, 82, 138, 4); R("#3a5a88", x - 4, 82, 138, 1); R("#00f0ff", x - 4, 86, 138, 1);
                R("#273a5c", x, 86, 130, 3);
                R("#263859", x + 104, 44, 18, 106); R("#34507c", x + 104, 44, 4, 106); R("#16233c", x + 118, 44, 4, 106); R("#00f0ff", x + 104, 44, 1, 106); R("#00f0ff", x + 121, 44, 1, 106);
                R("#2c4268", x + 101, 40, 24, 5); R("#00f0ff", x + 101, 40, 24, 1); R("#9fb8d8", x + 113, 28, 1, 12); p.add("blink", x + 112, 25, { w: 2, h: 2, gl: 1, s: index + 3 });
                for (let wy = 50; wy < 144; wy += 7) for (let wx = 0; wx < 3; wx++) R((wy / 7 + wx + index) % 5 == 0 ? "#ff2a85" : (wy / 7 + wx) % 3 == 0 ? "#00f0ff" : "#3a6ea5", x + 107 + wx * 4, wy, 2, 3);
                R("#00f0ff", x + 104, 52, 18, 2); R("#00f0ff", x + 104, 68, 18, 2);
                R("#0b1326", x + 14, 92, 76, 46); R("#00f0ff", x + 14, 92, 76, 1); R("#00f0ff", x + 14, 137, 76, 1); R("#16233c", x + 14, 92, 1, 46); R("#16233c", x + 89, 92, 1, 46);
                p.add("plasma", x + 52, 115, { s: index });
                p.T("KMW FUSION", x + 30, 90, "#00f0ff", 6);
                R("#3a5a88", x + 130, 118, 24, 5); R("#5a7aa8", x + 130, 118, 24, 1); R("rgba(0,240,255,.5)", x + 130, 121, 24, 1); R("#3a5a88", x + 148, 118, 5, 32);
                for (let c = 0; c < 6; c++) R("rgba(0,240,255,.45)", x + 4 + c * 22, 146, 10, 1);
                R("#2c4268", x + 40, 140, 26, 10); R("#00f0ff", x + 40, 140, 26, 1); R("#0b1326", x + 46, 143, 14, 7)
            }), anim: a => {
                for (let c = 0; c < 7; c++) {
                    const right = c % 2 === 0, sp = 1.1 + (c % 3) * .45, ly = 36 + (c * 15) % 68 + Math.round(Math.sin(a.t / 16 + c) * 2), rx = ((a.t * sp + c * 95) % 460) - 70, cx = right ? rx : 320 - rx,
                        col = c % 3 === 0 ? "#e6edf3" : c % 3 === 1 ? "#ff2a85" : "#ffd33d";
                    a.R("rgba(0, 240, 255, 0.35)", right ? cx - 14 : cx + 14, ly + 2, 14, 2); a.R("rgba(0, 240, 255, 0.15)", right ? cx - 24 : cx + 28, ly + 2, 10, 1);
                    a.R(col, cx, ly + 1, 14, 4); a.R("#00f0ff", cx + 3, ly - 1, 8, 2); a.R(right ? "#ffffff" : "#ff2a85", right ? cx + 13 : cx, ly + 2, 2, 2);
                    a.R("#00f0ff", cx + 2, ly + 5, 3, 1); a.R("#00f0ff", cx + 9, ly + 5, 3, 1)
                }
            } },
            { f: .85, paint: p => p.each(280, (i, x) => { // Vordergrund: Energiemast mit Leuchtringen, Hologramm-Tafel und Leitungen
                const R = p.R;
                p.D("rgba(255,42,133,.12)", x + 3, 112, 8);
                R("#1c2b45", x, 112, 6, 38); R("#2c4268", x, 112, 2, 38); R("#0e1830", x + 4, 112, 2, 38);
                for (let y = 116; y < 146; y += 7) { R("#00f0ff", x, y, 6, 1); R("rgba(0,240,255,.25)", x - 1, y + 1, 8, 1) }
                R("#ff2a85", x + 1, 109, 4, 3); R("#ffffff", x + 2, 109, 2, 1);
                R("#142038", x - 3, 146, 12, 4); R("#00f0ff", x - 3, 146, 12, 1);
                R("rgba(0,240,255,.18)", x + 9, 108, 28, 17); R("#00f0ff", x + 9, 108, 28, 1); R("#00f0ff", x + 9, 124, 28, 1); R("#00f0ff", x + 9, 108, 1, 17); R("#00f0ff", x + 36, 108, 1, 17);
                for (let k = 0; k < 4; k++) R(k % 2 ? "rgba(255,42,133,.8)" : "rgba(0,240,255,.8)", x + 12, 111 + k * 3, 10 + (k * 7 + i * 3) % 12, 1);
                R("rgba(0, 240, 255, 0.3)", x + 6, 130, 60, 1);
                p.add("tog", x + 20, 129, { c1: "#ffffff", c2: "#00f0ff", w: 2, h: 2, s: i })
            }), anim: a => {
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

    /* ===== Bonuslevel: Fastnachtsumzug (Altstadt mit Girlanden, Zuschauer, Motivwagen, Garde und Fanfarenzug, Schwellköpp, Konfetti) ===== */
    const FN_COLORS = ["#d52b2b", "#ffffff", "#2a5fc0", "#ffd84a"];
    // Konfettiregen: count Schnipsel, speed = Fallgeschwindigkeit, size = Kantenlänge
    const confettiFall = (count, speed, size) => a => {
        const cols = ["#d52b2b", "#ffd84a", "#2a5fc0", "#2f9a4a", "#ffffff", "#e8708a"];
        for (let k = 0; k < count; k++) {
            const x = ((k * 53 + Math.sin(a.t / 30 + k) * 9 + a.t * .08 * speed - a.cameraX * .15 * size) % 330 + 330) % 330 - 5,
                y = (k * 41 + a.t * speed * .45) % 156 - 3;
            a.R(cols[k % 6], x, y, size, (a.t >> 3) + k & 1 ? size : size - 1)
        }
    };
    // Schwellkopp (große Figur, y = Bodenkante): Pappmaché-Riesenkopf mit Knubbelnase, Grinsen, Schellenkappe auf kleinem Gewand
    const schwellkopp = (p, x, y, k) => {
        const R = p.R, cc = [["#d52b2b", "#2a5fc0"], ["#2f9a4a", "#ffd84a"], ["#8a4fbf", "#ff7a2a"]][k % 3], sk = ["#f3b99a", "#e0a688", "#f6c8a8"][k % 3], dk = ["#c98a6e", "#b88468", "#cf9a7c"][k % 3], cy = y - 27;
        R("rgba(0,0,0,.2)", x - 14, y - 1, 28, 2);
        R("#1c3f86", x - 5, y - 8, 4, 6); R("#d52b2b", x + 1, y - 8, 4, 6);
        R("#ffd84a", x - 9, y - 3, 9, 3); R("#ffd84a", x - 10, y - 5, 2, 3); R("#ffd84a", x, y - 3, 9, 3); R("#ffd84a", x + 8, y - 5, 2, 3);
        R("#d52b2b", x - 8, y - 18, 5, 11); R("#ffffff", x - 3, y - 18, 6, 11); R("#2a5fc0", x + 3, y - 18, 5, 11); R("#1a1a1a", x - 8, y - 11, 16, 2); R("#ffd84a", x - 2, y - 11, 4, 2);
        R("#2a5fc0", x - 11, y - 18, 3, 8); R("#2a5fc0", x + 8, y - 18, 3, 8); R(sk, x - 11, y - 10, 3, 3); R(sk, x + 8, y - 10, 3, 3);
        R("#7a4a22", x - 14, cy - 3, 3, 8); R("#7a4a22", x + 11, cy - 3, 3, 8);
        p.D(dk, x + 1, cy + 1, 13); p.D(sk, x - 1, cy - 1, 12); p.D("rgba(255,255,255,.22)", x - 5, cy - 6, 4);
        p.D("#ff9aa0", x - 8, cy + 3, 3); p.D("#ff9aa0", x + 7, cy + 3, 3);
        p.D("#ffffff", x - 5, cy - 3, 3); p.D("#ffffff", x + 4, cy - 3, 3); p.D("#1a1a1a", x - 4, cy - 2, 1); p.D("#1a1a1a", x + 3, cy - 2, 1);
        R("#1a1a1a", x - 8, cy - 7, 4, 1); R("#1a1a1a", x - 5, cy - 8, 3, 1); R("#1a1a1a", x + 4, cy - 7, 4, 1); R("#1a1a1a", x + 2, cy - 8, 3, 1);
        p.D("#e8708a", x, cy + 2, 4); p.D("#f59ab0", x - 1, cy + 1, 1);
        R("#1a1a1a", x - 7, cy + 7, 14, 3); R("#ffffff", x - 6, cy + 7, 12, 1); R("#8e1b1b", x - 6, cy + 8, 12, 1); R("#ffffff", x - 6, cy + 9, 12, 1);
        R(cc[0], x - 9, cy - 16, 9, 4); R(cc[1], x, cy - 16, 9, 4); R(cc[0], x - 5, cy - 19, 5, 3); R(cc[1], x, cy - 19, 5, 3);
        R(cc[0], x - 12, cy - 13, 12, 5); R(cc[1], x, cy - 13, 12, 5); R("#ffffff", x - 12, cy - 9, 24, 2);
        R(cc[0], x - 17, cy - 12, 6, 3); R(cc[0], x - 19, cy - 9, 3, 5); p.D("#ffd84a", x - 18, cy - 3, 2);
        R(cc[1], x + 11, cy - 12, 6, 3); R(cc[1], x + 16, cy - 9, 3, 5); p.D("#ffd84a", x + 18, cy - 3, 2)
    };
    // Zuschauer im Kostüm (y = Fußlinie); k wählt Kopfbedeckung und Farben
    const fan = (p, x, y, k) => {
        const R = p.R, coat = ["#d52b2b", "#2a5fc0", "#2f9a4a", "#ffd84a", "#8a4fbf", "#ff7a2a"][k % 6], sk = ["#f3b99a", "#e0a688", "#8c5a3c", "#f6c8a8"][k % 4];
        R("#2f3a4a", x + 1, y - 5, 2, 5); R("#2f3a4a", x + 4, y - 5, 2, 5);
        R(coat, x, y - 14, 8, 10); R("rgba(0,0,0,.2)", x + 6, y - 14, 2, 10); R("rgba(255,255,255,.2)", x, y - 14, 8, 1);
        if (k % 3 == 0) { R(coat, x - 2, y - 20, 2, 7); R(sk, x - 2, y - 22, 2, 2) } else { R(coat, x - 1, y - 12, 1, 6) }
        R(sk, x + 1, y - 20, 6, 6); R("#1a1a1a", x + 2, y - 18, 1, 1); R("#1a1a1a", x + 5, y - 18, 1, 1); R("#8e1b1b", x + 3, y - 16, 2, 1);
        const h = k % 6;
        if (h == 0) { R("#d52b2b", x + 1, y - 23, 3, 3); R("#2a5fc0", x + 4, y - 23, 3, 3); R("#ffd84a", x, y - 24, 2, 2); R("#ffd84a", x + 7, y - 24, 2, 2) }
        else if (h == 1) { p.D("#ff7a2a", x + 4, y - 22, 5); R(sk, x + 1, y - 20, 6, 6); R("#1a1a1a", x + 2, y - 18, 1, 1); R("#1a1a1a", x + 5, y - 18, 1, 1); R("#e8708a", x + 3, y - 17, 2, 2) }
        else if (h == 2) { R("#1a1a1a", x, y - 24, 8, 3); R("#1a1a1a", x + 2, y - 26, 4, 2); R("#ffffff", x + 3, y - 25, 2, 1); R("#1a1a1a", x + 1, y - 19, 3, 1) }
        else if (h == 3) { R("#7a4a22", x, y - 22, 8, 3); R("#7a4a22", x, y - 25, 2, 3); R("#7a4a22", x + 6, y - 25, 2, 3); R("#c9a070", x + 3, y - 18, 2, 2) }
        else if (h == 4) { R("#5a3a22", x - 2, y - 23, 12, 1); R("#5a3a22", x + 1, y - 26, 6, 3) }
        else { R("#ffd84a", x + 1, y - 24, 6, 3); R("#ffd84a", x + 1, y - 26, 1, 2); R("#ffd84a", x + 3, y - 27, 2, 3); R("#ffd84a", x + 6, y - 26, 1, 2) }
    };
    const fastnacht = {
        skyAnim: a => {
            clouds(CLOUD_LIGHT)(a);
            for (let k = 0; k < 5; k++) { const bx = 30 + k * 62 + Math.sin(a.t / 60 + k) * 6, by = 150 - ((a.t * .16 + k * 37) % 170); a.R("rgba(255,255,255,.6)", bx, by + 4, 1, 10); a.disc(FN_COLORS[k % 4] == "#ffffff" ? "#e8708a" : FN_COLORS[k % 4], bx, by, 4); a.R("rgba(255,255,255,.7)", bx - 2, by - 2, 2, 2) }
        },
        layers: [
            { f: .12, blur: 1.5, paint: p => farSkyline(p, [[80, 16, 8, x => dom(p, x, B, 0, 0, 0, FLAT)], [80, 62, 6, x => markt(p, x, B, FLAT)]]) },
            { f: .3, paint: p => p.each(130, (i, x) => { // Altstadt-Fassaden mit Fachwerk, Blumenkästen, Girlanden und Fahnen
                const R = p.R, wall = ["#e8c88a", "#d9856a", "#a8c8a0", "#c9a0c8", "#e0b050"][i % 5], ht = 54 + (i * 13 % 3) * 12, top = B - ht - 10;
                R(wall, x, top, 110, ht + 10); R("rgba(255,255,255,.14)", x, top, 12, ht + 10); R("rgba(0,0,0,.14)", x + 96, top, 14, ht + 10);
                for (let r = 0; r < 18; r++) { const w = 120 - r * 6.4; R(r % 3 == 2 ? "#6a3a2a" : "#8a4a34", x + 55 - w / 2, top - r, w, 1) }
                R("#5a2a1a", x + 51, top - 19, 8, 2);
                R("#5a3a22", x, top + 26, 110, 2); R("#5a3a22", x + 22, top, 2, ht + 10); R("#5a3a22", x + 86, top, 2, ht + 10);
                for (let k = 0; k < 18; k++) { R("#5a3a22", x + 2 + k, top + 2 + k * 1.3, 1, 1); R("#5a3a22", x + 108 - k, top + 2 + k * 1.3, 1, 1) }
                for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) { const wx = x + 6 + c * 34, wy = top + 32 + r * 22; if (wy + 18 > B - 6) continue;
                    R("#3a2a1a", wx, wy, 16, 18); R(r == 0 && c == 1 ? "#ffe9a8" : "#bfe0ff", wx + 1, wy + 1, 14, 16); R("#3a2a1a", wx + 7, wy + 1, 2, 16); R("#3a2a1a", wx + 1, wy + 8, 14, 1);
                    R("#2f9a4a", wx - 1, wy + 18, 18, 3); for (let f = 0; f < 4; f++) R(["#d52b2b", "#ffd84a", "#fff", "#e8708a"][(f + c) % 4], wx + f * 4 + 1, wy + 17, 2, 2) }
                p.g.strokeStyle = "#3a2a1a"; p.g.lineWidth = .8; p.g.beginPath(); p.g.moveTo(x + 8, top + 8); p.g.quadraticCurveTo(x + 62, top + 24, x + 126, top + 8); p.g.stroke();
                for (let k = 0; k < 10; k++) { const t = k / 9, bx = x + 8 + t * 118, by = top + 8 + Math.sin(t * Math.PI) * 8 - 1; R(FN_COLORS[k % 4], bx, by, 5, 2); R(FN_COLORS[k % 4], bx + 1, by + 2, 3, 2); R(FN_COLORS[k % 4], bx + 2, by + 4, 1, 1) }
                p.add("flag", x + 55, top - 40, { c: i % 2 ? "#d52b2b" : "#2a5fc0", h: 26, s: i })
            }) },
            { f: .25, paint: p => {}, anim: a => { // Umzug weit hinten: Motivwagen, Garde und Fanfarenzug ziehen langsam an der Straße vorbei (scrollt nur zu einem Viertel mit der Kamera)
                const L = 1500, at = (off, w) => { const x = (((a.t * .12 + off - a.cameraX * .25) % L) + L) % L - 330; return x > -w - 10 && x < 340 ? x : null }, c = a.ctx;
                const march = (x, kind, k) => { // Gardist oder Trompeter im Gleichschritt
                    const s = (a.t >> 3) + k & 1, y = 146;
                    a.R("rgba(0,0,0,.18)", x - 1, y, 9, 1);
                    a.R(kind ? "#ffffff" : "#e8e8e8", x + 1, y - 6, 3, 6 - s); a.R(kind ? "#ffffff" : "#e8e8e8", x + 4, y - 6, 3, 5 + s); a.R("#1a1a1a", x, y - 1 - s, 4, 1); a.R("#1a1a1a", x + 4, y - 1 + s, 4, 1);
                    a.R(kind ? "#2a5fc0" : "#d52b2b", x, y - 15, 8, 9); a.R("#ffd84a", x + 3, y - 14, 1, 7); a.R("rgba(0,0,0,.2)", x + 6, y - 15, 2, 9);
                    a.R("#f3b99a", x + 1, y - 20, 6, 5); a.R("#1a1a1a", x + 2, y - 18, 1, 1); a.R("#1a1a1a", x + 5, y - 18, 1, 1);
                    if (kind) { a.R("#2a5fc0", x, y - 24, 8, 4); a.R("#ffd84a", x, y - 21, 8, 1); a.R("#ffd84a", x + 7, y - 14, 6, 2); a.R("#ffd84a", x + 12, y - 16, 3, 5); a.R("#c9a02a", x + 12, y - 12, 3, 1) }
                    else { a.R("#1a1a1a", x + 1, y - 26, 6, 6); a.R("#ffd84a", x + 1, y - 22, 6, 1); a.R("#d52b2b", x + 3, y - 30, 2, 4); a.R("#8a6a3a", x + 8, y - 22, 1, 16); a.R("#222", x + 7, y - 12, 3, 2) }
                };
                let x = at(0, 150);
                if (x != null) { // Wagen 1: Weck, Worscht un Woi
                    a.R("#3a424e", x, 132, 150, 4); a.R("#2a2f38", x, 136, 150, 8);
                    for (let k = 0; k < 150; k += 8) { a.R(k % 16 ? "#ffffff" : "#d52b2b", x + k, 136, 8, 8) }
                    for (const wx of [18, 112]) { a.disc("#1a1a1a", x + wx, 146, 5); a.disc("#555", x + wx, 146, 2) }
                    a.R("#6a1020", x + 14, 106, 22, 14); a.R("#8e1b1b", x + 14, 106, 22, 3); for (let k = 0; k < 8; k++) a.R("#c9d6e8", x + 14 + k * 3, 98 + k, 2, 1);
                    a.R("rgba(220,235,255,.7)", x + 12, 96, 26, 1); a.R("rgba(220,235,255,.5)", x + 14, 97, 22, 9); a.R("#8e1b1b", x + 14, 104, 22, 8); a.R("rgba(220,235,255,.8)", x + 24, 120, 2, 10); a.R("rgba(220,235,255,.8)", x + 18, 130, 14, 2);
                    a.R("#a8583a", x + 54, 112, 54, 14); a.R("#c9714a", x + 54, 112, 54, 3); for (let k = 0; k < 8; k++) a.R("#6a3420", x + 58 + k * 6, 114, 2, 12); a.R("#ffd84a", x + 54, 125, 54, 2); a.R("#a8583a", x + 108, 116, 4, 6);
                    a.R("#e8c07a", x + 112, 106, 30, 20); a.R("#f4d8a0", x + 112, 106, 30, 4); a.R("#c9954a", x + 112, 122, 30, 4); for (let k = 0; k < 4; k++) a.R("#c9954a", x + 118 + k * 6, 110, 1, 10);
                    a.R("#2a5fc0", x + 20, 82, 110, 12); a.R("#ffd84a", x + 20, 82, 110, 1); c.font = "bold 7px Arial"; c.fillStyle = "#ffffff"; c.fillText("WECK, WORSCHT UN WOI", x + 22, 91)
                }
                x = at(200, 40); if (x != null) for (let k = 0; k < 4; k++) march(x + k * 11, 0, k);
                x = at(360, 150);
                if (x != null) { // Wagen 2: Fusionskraftwerk mit Narrenkappe, Plasma-Torus und Konfetti-Dampf
                    a.R("#3a424e", x, 132, 150, 4); a.R("#0b1326", x, 134, 150, 10); for (let k = 0; k < 150; k += 6) a.R(k % 12 ? "#00f0ff" : "#ff2a85", x + k, 134, 3, 1); a.R("#00f0ff", x, 143, 150, 1);
                    for (const wx of [20, 124]) { a.disc("#1a1a1a", x + wx, 146, 5); a.disc("#555", x + wx, 146, 2) }
                    a.disc("#1b2a48", x + 55, 106, 30); a.disc("#26385c", x + 53, 104, 27);
                    for (let y = 80; y <= 100; y += 5) { const hw = Math.floor(Math.sqrt(900 - (y - 106) * (y - 106))); a.R("rgba(0,240,255,.35)", x + 55 - hw, y, hw * 2, 1) }
                    a.R("#1e2d4a", x + 8, 106, 134, 28); a.R("#2c4268", x + 4, 102, 142, 4); a.R("#00f0ff", x + 4, 106, 142, 1);
                    a.R("#0b1326", x + 22, 110, 66, 22); a.R("#00f0ff", x + 22, 110, 66, 1); a.R("#00f0ff", x + 22, 131, 66, 1);
                    const pulse = Math.sin(a.t / 8) * 1.5, bob = Math.round(Math.sin(a.t / 10));
                    a.disc("rgba(0,240,255,.2)", x + 55, 121, 12 + pulse);
                    c.lineWidth = 3; c.strokeStyle = "rgba(255,42,133,.6)"; c.beginPath(); c.ellipse(x + 55, 121, 22, 8, 0, 0, 6.2832); c.stroke();
                    c.lineWidth = 1; c.strokeStyle = "#ff8fc0"; c.beginPath(); c.ellipse(x + 55, 121, 22, 8, 0, 0, 6.2832); c.stroke();
                    a.disc("#ffffff", x + 55, 121, 3);
                    for (let k = 0; k < 4; k++) { const an = a.t / 14 + k * 1.571; a.R(k % 2 ? "#00f0ff" : "#ffffff", x + 55 + Math.cos(an) * 22, 121 + Math.sin(an) * 8, 2, 2) }
                    for (const cx of [27, 83]) { a.R("#5c7cfa", x + cx, 110, 3, 22); a.R("#9db4ff", x + cx, 110, 1, 22) }
                    a.R("#d52b2b", x + 41, 78, 14, 8); a.R("#2a5fc0", x + 55, 78, 14, 8); a.R("#ffffff", x + 41, 85, 28, 2); a.R("#ffd84a", x + 41, 86, 28, 1);
                    a.R("#d52b2b", x + 33, 74 + bob, 9, 5); a.R("#d52b2b", x + 28, 72 + bob, 6, 4); a.disc("#ffd84a", x + 26, 72 + bob, 2);
                    a.R("#2a5fc0", x + 68, 74 - bob, 9, 5); a.R("#2a5fc0", x + 76, 72 - bob, 6, 4); a.disc("#ffd84a", x + 84, 72 - bob, 2);
                    a.R("#ffd84a", x + 53, 66, 4, 12); a.R("#ffffff", x + 53, 70, 4, 2); a.disc("#ffd84a", x + 55, 64 + bob, 2);
                    a.R("#2c4268", x + 100, 84, 14, 22); a.R("#00f0ff", x + 100, 84, 14, 1); a.R("#16233c", x + 108, 84, 6, 22);
                    for (let k = 0; k < 9; k++) a.R(FN_COLORS[k % 4], x + 104 + Math.sin(a.t / 12 + k) * 5, 80 - ((a.t >> 1) + k * 6) % 46, 2, 2);
                    a.R("#0b1326", x + 96, 112, 48, 18); a.R("#00f0ff", x + 96, 112, 48, 1); a.R("#00f0ff", x + 96, 129, 48, 1);
                    c.font = "bold 6px Arial"; c.fillStyle = "#00f0ff"; c.fillText("KMW FUSION", x + 99, 122); c.fillStyle = "#ffd84a"; c.fillText("HELAU!", x + 108, 128)
                }
                x = at(560, 60); if (x != null) for (let k = 0; k < 5; k++) march(x + k * 11, 1, k);
                x = at(720, 150);
                if (x != null) { // Wagen 3: Dom mit Fastnachtsfahnen und Konfettikanone
                    a.R("#3a424e", x, 132, 150, 4); a.R("#2a2f38", x, 134, 150, 10); for (let k = 0; k < 150; k += 8) a.R(k % 16 ? "#ffffff" : "#2a5fc0", x + k, 134, 8, 10);
                    for (const wx of [18, 126]) { a.disc("#1a1a1a", x + wx, 146, 5); a.disc("#555", x + wx, 146, 2) }
                    a.R("#a85a48", x + 6, 118, 138, 14); a.R("#c9715a", x + 6, 118, 138, 2);
                    for (const tx of [14, 100]) { a.R("#a85a48", x + tx, 70, 22, 50); a.R("#c9715a", x + tx, 70, 5, 50); a.R("#7a3a2e", x + tx + 17, 70, 5, 50); a.R("#3a2a1a", x + tx + 7, 82, 8, 14); a.R("#3a2a1a", x + tx + 7, 100, 8, 12); for (let r = 0; r < 14; r++) a.R("#6a8a7a", x + tx - 2 + r * .15, 70 - r, 26 - r * .3, 1); a.R("#ffd84a", x + tx + 10, 52, 2, 6) }
                    a.R("#a85a48", x + 42, 88, 54, 30); a.R("#c9715a", x + 42, 88, 54, 3); for (let k = 0; k < 4; k++) { a.R("#3a2a1a", x + 50 + k * 12, 96, 7, 14); a.R("#ffe9a8", x + 51 + k * 12, 97, 5, 12) }
                    for (let r = 0; r < 18; r++) a.R("#6a8a7a", x + 42 + r * .8, 88 - r, 54 - r * 1.6, 1);
                    a.R("#7a4a22", x + 70, 40, 2, 12); a.R("#d52b2b", x + 72, 40, 14, 4); a.R("#ffffff", x + 72, 44, 14, 3);
                    const fl = (a.t >> 3) % 4; a.R("#2a2f38", x + 130, 112, 18, 8); a.R("#555e68", x + 134, 106 - fl, 12, 6); a.R("#ffd84a", x + 146, 104 - fl, 4, 3);
                    for (let k = 0; k < 7; k++) a.R(FN_COLORS[(k + (a.t >> 2)) % 4], x + 140 + k * 3 + (a.t >> 1) % 4, 92 - k * 5 - fl * 2, 2, 2)
                }
                x = at(920, 60); if (x != null) for (let k = 0; k < 5; k++) march(x + k * 11, 0, k + 2)
                a.R("rgba(200,222,242,.2)", 0, 66, 320, 84)
            } },
            { f: .5, paint: p => { // Zuschauer hinter Absperrgittern
                p.g.save(); p.g.globalAlpha = .4; // Zuschauer halbtransparent und spärlich: Gegner/Plattformen/Items bleiben lesbar, kein harter Schleier
                p.each(48, (i, x) => fan(p, x + i * 7 % 6, B - 6, i * 5 + i % 4));
                p.g.restore();
                p.each(24, (i, x) => { p.R("#8a929c", x, B - 14, 2, 14); p.R("#aab0b8", x, B - 12, 24, 1); p.R("#aab0b8", x, B - 7, 24, 1); for (let k = 3; k < 24; k += 4) p.R("#8a929c", x + k, B - 12, 1, 6) })
            } },
            { f: .85, paint: p => p.each(620, (i, x) => { // Vordergrund: Schwellkopp, Bütt, Weck-Worscht-un-Woi-Stand
                const R = p.R, v = i % 3;
                for (let k = 0; k < 5; k++) R(FN_COLORS[(k + i) % 4], x + 4 + (k * 17 + i * 11) % 40, 148 - k % 2, 3, 2);
                if (v == 0) schwellkopp(p, x + 34, B, i);
                else if (v == 1) { // Bütt: Rednerfass mit Reifen, Mikrofon, Girlande und Ordensband
                    R("rgba(0,0,0,.2)", x - 2, 148, 40, 2);
                    for (let r = 0; r < 26; r++) { const w = 30 - Math.abs(r - 13) * .2; R(r % 6 < 5 ? "#8a5a2a" : "#6a4420", x + 15 - w / 2 + 2, 124 + r, w, 1) }
                    R("#c9a040", x + 1, 130, 32, 2); R("#c9a040", x + 1, 142, 32, 2); R("#d52b2b", x, 122, 34, 3); R("#ffffff", x, 125, 34, 1);
                    for (let k = 0; k < 6; k++) R("#6a4420", x + 6 + k * 5, 126, 1, 22);
                    R("#444", x + 17, 106, 1, 16); R("#222", x + 15, 103, 5, 4); R("#888", x + 16, 104, 3, 1);
                    R("#f3b99a", x + 11, 112, 12, 12); R("#d52b2b", x + 10, 106, 7, 6); R("#2a5fc0", x + 17, 106, 7, 6); R("#ffd84a", x + 9, 105, 3, 3); R("#ffd84a", x + 22, 105, 3, 3);
                    R("#1a1a1a", x + 13, 116, 2, 2); R("#1a1a1a", x + 19, 116, 2, 2); R("#8e1b1b", x + 15, 120, 4, 2); R("#e8708a", x + 16, 117, 3, 3);
                    p.sign("BÜTT", x + 6, 134, "#2a1a10", "#ffd84a", 6)
                } else { // Stand: Weck, Worscht un Woi
                    R("rgba(0,0,0,.2)", x - 2, 148, 52, 2);
                    R("#7a4a2a", x, 124, 48, 26); R("#9a6a3a", x - 2, 122, 52, 3); R("#5a3a22", x, 136, 48, 1);
                    R("#5a3a22", x, 96, 3, 28); R("#5a3a22", x + 45, 96, 3, 28);
                    for (let k = 0; k < 8; k++) { R(k % 2 ? "#ffffff" : "#d52b2b", x - 3 + k * 7, 92, 7, 8); R(k % 2 ? "#ffffff" : "#d52b2b", x - 3 + k * 7, 100, 7, 1) }
                    R("#3a3a44", x + 6, 112, 20, 6); for (let k = 0; k < 4; k++) R(k % 2 ? "#a8583a" : "#c9714a", x + 8 + k * 4, 110, 3, 3);
                    for (let k = 0; k < 3; k++) { R("#c9d6e8", x + 32 + k * 5, 110, 3, 6); R("#6a1020", x + 32 + k * 5, 113, 3, 3) }
                    R("#e8c07a", x + 6, 118, 8, 4); R("#f4d8a0", x + 6, 118, 8, 1);
                    p.sign("WECK, WORSCHT UN WOI", x - 4, 78, "#2a1a10", "#ffd84a", 5);
                    p.add("puffs", x + 12, 108, { s: i })
                }
            }), anim: confettiFall(10, 1.0, 1) }
        ]
    };

    KMW.scenes = [past, konv, muell, rz, wind, campus, akku, fusion, zoo, protest, weihnacht, fastnacht];
})();