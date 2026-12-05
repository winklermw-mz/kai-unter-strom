/* background.js – Vorgerenderte Hintergründe: Jede Parallax-Ebene eines Levels wird vor dem Levelstart einmalig auf ein
   Offscreen-Canvas gemalt. Im Spiel wird pro Frame nur noch ein Ausschnitt kopiert (drawImage) plus die wenigen
   animierten Elemente (Rauch, Rotoren, LEDs, Schiff, Wolken ...). Benötigt KMW.scenes (scenes.js).
   Muss VOR script.js geladen werden. */
(() => {
    window.KMW = window.KMW || {};
    KMW.createBackgrounds = ({ scale: S, viewWidth: VW, height: H, themes, createSeededRng }) => {
        const scenes = KMW.scenes || [];
        let baked = null,   // fertig gemalte Ebenen des aktuellen Levels
            pending = null; // laufender Malvorgang { key, promise }
        const snap = v => Math.round(v * S) / S;
        // Pixelgenaues Rechteck (gleiche Rasterung wie drawRect in script.js)
        const rectOn = ctx => (c, x, y, w, h) => {
            const x0 = snap(x), y0 = snap(y);
            ctx.fillStyle = c;
            ctx.fillRect(x0, y0, Math.max(0, snap(x + w) - x0), Math.max(0, snap(y + h) - y0))
        };
        const discOn = R => (c, x, y, r) => { r = Math.round(r); for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy)); R(c, x - hw, y + dy, hw * 2 + 1, 1) } };
        const newCanvas = (w, h) => {
            const c = document.createElement("canvas");
            c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
            const g = c.getContext("2d");
            g.setTransform(S, 0, 0, S, 0, 0);
            return [c, g]
        };
        // Malwerkzeug für scenes.js (logische Koordinaten wie im Spiel)
        const makePainter = (g, W) => {
            const R = rectOn(g), dyn = [], p = { g, R, W, H, dyn, D: discOn(R) };
            p.T = (s, x, y, c, size = 6) => { g.font = "bold " + size + "px Arial"; g.fillStyle = c; g.fillText(s, x, y) };
            p.sign = (s, x, y, bg, fg, size = 5) => {
                g.font = "bold " + size + "px Arial";
                const w = Math.ceil(g.measureText(s).width) + 6;
                R(bg, x, y, w, size + 4); R("rgba(255,255,255,.2)", x, y, w, 1); p.T(s, x + 3, y + size + 1, fg, size)
            };
            // wie drawParallaxLayer: Element index an Position index*spacing (Ebenen-Koordinaten = Bildschirm bei Kamera 0)
            p.each = (spacing, fn) => { for (let i = 0; i * spacing < W; i++) fn(i, i * spacing) };
            // multipliziert die Deckkraft aller bisher gemalten Pixel (Silhouetten ohne doppelte Überlagerung)
            p.fade = alpha => { g.save(); g.globalCompositeOperation = "destination-in"; g.fillStyle = "rgba(0,0,0," + alpha + ")"; g.fillRect(0, 0, W, H); g.restore() };
            // meldet ein animiertes Element (Art, x, y in Ebenen-Koordinaten, Optionen)
            p.add = (k, x, y, o) => dyn.push(Object.assign({ k, x, y, s: 0 }, o));
            return p
        };

        /* ===== Animierte Elemente (pro Frame leicht gezeichnet; a = { ctx, t, R, disc, cameraX }) ===== */
        const DYN = {
            // Rauch aus Schornsteinen (Level 1899)
            smoke: (a, d, x) => { for (let i = 0; i < 6; i++) { const age = (a.t / 2 + i * 22 + d.s * 13) % 132, s = 5 + age / 9; a.R("rgba(34,27,24," + (d.a - age / 260).toFixed(2) + ")", x + age * .35 + Math.sin(age / 12 + d.s) * 2 - s / 2, d.y - age * .45 - s / 2, s, s * .8) } },
            // weißer Dampf ferner Schornsteine
            puffs: (a, d, x) => { const c = a.ctx; for (let i = 0; i < 7; i++) { const age = (a.t * .5 + i * 12 + d.s * 9) % 84; c.fillStyle = "rgba(235,235,240," + .28 * (1 - age / 84) + ")"; c.beginPath(); c.arc(x + 4 + age * .18 + Math.sin(age / 9 + i) * 2, d.y - age * .55, 2 + age / 16, 0, 6.28); c.fill() } },
            plume: (a, d, x) => { for (let k = 0; k < 3; k++) a.R("rgba(40,30,40,.6)", x + Math.sin(a.t / 25 + k) * 5, d.y - k * 8, 18, 9) },
            blink: (a, d, x) => { if (((a.t >> 5) + d.s) & 1) { if (d.gl) a.R("rgba(255,60,60,.35)", x - 2, d.y - 2, 7, 5); a.R("#ff4040", x, d.y, d.w, d.h) } },
            flick: (a, d, x) => { if (((a.t >> (d.sh || 3)) + d.s) % d.p == 0) a.R(d.c, x, d.y, d.w, d.h) },
            tog: (a, d, x) => a.R(((a.t >> 3) + d.s) & 1 ? d.c1 : d.c2, x, d.y, d.w, d.h),
            led: (a, d, x) => { const v = (d.s * 37 + (a.t >> 3) * (d.s % 3 + 1)) % 29; a.R(v < 1 ? "#ffb020" : v < 4 ? "#16301f" : v < 6 ? "#3a9ad9" : "#3ddc84", x, d.y, d.w, d.h) },
            fan: (a, d, x) => { const ph = a.t >> 2 & 1; a.R(ph ? d.c1 : d.c2, x + d.w / 2 - 1, d.y, 2, d.h); a.R(ph ? d.c2 : d.c1, x, d.y + Math.round(d.h / 2) - 1, d.w, 2) },
            blades: (a, d, x) => { // Rotorblätter: spitz zulaufende Profile mit Schattenkante, Nabe mit Spinner
                const c = a.ctx, cx = x + 1;
                for (let i = 0; i < 3; i++) {
                    const an = a.t / 40 + d.s + i * 2.0944, ux = Math.cos(an), uy = Math.sin(an), nx = -uy, ny = ux;
                    c.fillStyle = "#f4f6f8"; c.beginPath();
                    c.moveTo(cx + nx * 1.5, d.y + ny * 1.5);
                    c.lineTo(cx + ux * d.r * .3 + nx * 1.9, d.y + uy * d.r * .3 + ny * 1.9);
                    c.lineTo(cx + ux * d.r, d.y + uy * d.r);
                    c.lineTo(cx + ux * d.r * .3 - nx * .7, d.y + uy * d.r * .3 - ny * .7);
                    c.lineTo(cx - nx * .9, d.y - ny * .9);
                    c.closePath(); c.fill();
                    c.strokeStyle = "rgba(110,122,138,.55)"; c.lineWidth = .5; c.beginPath(); c.moveTo(cx + ux * 1.5, d.y + uy * 1.5); c.lineTo(cx + ux * d.r * .96, d.y + uy * d.r * .96); c.stroke()
                }
                a.disc("#dfe4ea", cx, d.y, 2); a.disc("#ffffff", cx - 1, d.y - 1, 1)
            },
            fly: (a, d, x) => { // Schwungrad mit Pleuelstange
                const c = a.ctx, an = a.t / 14, r = d.r;
                c.strokeStyle = "#1e1a18"; c.lineWidth = 3; c.beginPath(); c.arc(x, d.y, r, 0, 6.2832); c.stroke();
                c.strokeStyle = "#4a403a"; c.lineWidth = 1; c.beginPath();
                for (let i = 0; i < 6; i++) { c.moveTo(x, d.y); c.lineTo(x + Math.cos(an + i * 1.047) * r, d.y + Math.sin(an + i * 1.047) * r) }
                c.stroke();
                const px = x + Math.cos(an) * r * .6, py = d.y + Math.sin(an) * r * .6, cx = x - r * 2 + Math.cos(an) * r * .6;
                c.strokeStyle = "#b8ab98"; c.beginPath(); c.moveTo(px, py); c.lineTo(cx, d.y); c.stroke();
                a.R("#8c8274", cx - 3, d.y - 3, 6, 6); a.R("#c9a040", x - 2, d.y - 2, 4, 4)
            },
            sloth: (a, d, x) => { // Faultier hängt am Ast, schwingt kaum merklich und blinzelt alle paar Sekunden
                const sw = Math.round(Math.sin(a.t / 140 + d.s) * 1.5), blink = (a.t + d.s * 47) % 300 < 8;
                a.R("#8a6b4a", x + 2, d.y, 2, 4); a.R("#8a6b4a", x + 12, d.y, 2, 4);
                a.R("#8a6b4a", x + 3 + sw, d.y + 3, 10, 8); a.R("#b89a74", x + 5 + sw, d.y + 5, 6, 5);
                a.R("#e8d9b8", x + 4 + sw, d.y + 10, 8, 6); a.R("#2e2118", x + 4 + sw, d.y + 11, 8, 2);
                a.R(blink ? "#2e2118" : "#fff", x + 5 + sw, d.y + 11, 2, 1); a.R(blink ? "#2e2118" : "#fff", x + 9 + sw, d.y + 11, 2, 1);
                a.R("#2a1a14", x + 7 + sw, d.y + 13, 2, 1)
            },
            flag: (a, d, x) => { // Fahne weht im Wind
                a.R("#555", x, d.y, 1, d.h);
                for (let i = 0; i < 9; i++) a.R(d.c, x + 1 + i * 2, d.y + 1 + Math.round(Math.sin(a.t / 7 + i * .7 + d.s) * 1.5), 2, 7)
            },
            crowd: (a, d, x) => { // Demonstrierende: unterschiedliche Größe, Frisur/Mütze, Jacke mit Schatten, rufender Mund, Schilder, Fäuste, Megafon
                const skin = ["#f0c8a0", "#bb8964", "#f5c8a4", "#8c5a3c", "#e0b088"], shirt = ["#d52b2b", "#2f9a4a", "#2a6aa8", "#e8b020", "#8a4fbf", "#e8e8e8", "#ff7a2a"], pants = ["#2f3a4a", "#3a3a44", "#4a3a2a", "#26405e"],
                    hair = ["#2a1a10", "#5a3a1e", "#c9a04a", "#1a1a1a", "#8a8a8a"], plates = ["#f4f1e6", "#ffd84a", "#9fd4ff", "#ffb4c0"], caps = ["#d52b2b", "#2a6aa8", "#2f9a4a"];
                for (let i = 0; i < (d.n || 4); i++) {
                    const k = i + d.s, px = x + i * 11 + (i % 2) * 3, bob = ((a.t >> 3) + k) & 1, y = d.y, tall = [0, 1, 0, 2, 1][k % 5],
                        sk = skin[k % 5], sh = shirt[k * 3 % 7], pt = pants[k % 4], hr = hair[k * 2 % 5], shout = ((a.t >> 4) + k) % 5 == 0, top = y - 12 - tall + bob;
                    a.R("rgba(0,0,0,.2)", px - 1, y, 8, 1);
                    a.R(pt, px + 1, y - 6, 2, 5); a.R(pt, px + 3, y - 6, 2, 5); a.R("#1a1a1a", px, y - 1, 3, 1); a.R("#1a1a1a", px + 3, y - 1, 3, 1);
                    a.R(sh, px, top, 6, 7 + tall); a.R("rgba(0,0,0,.22)", px + 4, top, 2, 7 + tall); a.R("rgba(255,255,255,.18)", px, top, 6, 1);
                    if (k % 6 == 2) { a.R("#ffd33d", px, top + 2, 6, 1); a.R("#ffd33d", px + 2, top, 1, 4) }
                    a.R(sk, px + 1, top - 4, 4, 4); a.R("rgba(0,0,0,.15)", px + 4, top - 4, 1, 4);
                    const style = k % 4;
                    if (style == 0) a.R(hr, px + 1, top - 5, 4, 2);
                    else if (style == 1) { a.R(caps[k % 3], px, top - 5, 6, 2); a.R("#fff", px + 2, top - 6, 2, 1) }
                    else if (style == 2) { a.R("#222", px + 1, top - 5, 4, 1); a.R("#222", px + 4, top - 4, 3, 1) }
                    else { a.R(hr, px + 1, top - 5, 4, 2); a.R(hr, px, top - 4, 1, 4) }
                    a.R("#1a1a1a", px + 2, top - 3, 1, 1); a.R("#1a1a1a", px + 4, top - 3, 1, 1); a.R(shout ? "#7a1c1c" : "#9a5a4a", px + 2, top - 1, 2, shout ? 2 : 1);
                    if (k % 2 == 0) { // Schild hoch: Stiel, Pappe mit Rand, Kritzelschrift, Symbol
                        const pl = plates[k % 4], ink = shirt[(k + 1) % 7];
                        a.R("#8a6a3a", px + 6, top - 15, 1, 16); a.R(pl, px + 1, top - 20, 12, 8); a.R(ink, px + 1, top - 20, 12, 1); a.R("rgba(0,0,0,.25)", px + 1, top - 13, 12, 1);
                        a.R("rgba(0,0,0,.45)", px + 3, top - 17, 7, 1); a.R("rgba(0,0,0,.45)", px + 3, top - 15, 5, 1); a.R(ink, px + 10, top - 17, 2, 2);
                        a.R(sh, px + 6, top - 3, 1, 5); a.R(sk, px + 6, top - 4, 1, 1)
                    } else { // Faust gereckt, anderer Arm hängt
                        a.R(sh, px - 1, top - 3 - bob * 2, 1, 6); a.R(sk, px - 1, top - 5 - bob * 2, 2, 2); a.R(sh, px + 6, top + 1, 1, 5);
                        if (k % 5 == 3) { a.R("#e84a5f", px - 5, top - 2, 5, 3); a.R("#d52b2b", px - 7, top - 3, 2, 5); a.R("#ffffff", px - 7, top - 3, 1, 5) }
                    }
                }
            },
            balloon: (a, d, x) => { // Luftballon-Strauß schaukelt
                const cols = ["#e84a5f", "#38bdf8", "#ffd84a", "#4ade80"];
                for (let k = 0; k < 3; k++) {
                    const by = d.y - 24 - k * 4 + Math.round(Math.sin(a.t / 30 + k + d.s) * 2), bx = x + (k - 1) * 7;
                    a.R("rgba(255,255,255,.55)", bx, by + 5, 1, d.y - by - 5); a.disc(cols[(k + d.s) % 4], bx, by, 5); a.R("rgba(255,255,255,.6)", bx - 2, by - 3, 2, 2)
                }
            },
            crane: (a, d, x) => { const cx = x + Math.sin(a.t / 50 + d.s) * 45, sw = Math.sin(a.t / 20) * 4; a.R("#e8b020", cx, 46, 14, 9); a.R("#222", cx + 7, 55, 1, 30 + sw); a.R("#444", cx + 2, 84 + sw, 10, 6) },
            cable: (a, d, x) => { // Kranhaken mit Last: Betonkübel, Stahlträger oder Ziegelpalette
                const l = 30 + Math.sin(a.t / 40 + d.s) * 8, y = 14 + l, c = a.ctx, v = d.s % 3;
                a.R("#444", x, 14, 1, l); a.R("#e8b020", x - 3, y, 7, 4); a.R("#222", x - 3, y + 2, 7, 1); a.R("#555", x, y + 4, 1, 3);
                c.strokeStyle = "#222"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + .5, y + 6); c.lineTo(x - 7, y + 12); c.moveTo(x + .5, y + 6); c.lineTo(x + 8, y + 12); c.stroke();
                if (v == 0) { a.R("#9aa0a8", x - 6, y + 12, 14, 7); a.R("#b8bdc4", x - 6, y + 12, 14, 1); a.R("#7a8088", x - 4, y + 19, 10, 4); a.R("#e8b020", x - 6, y + 12, 14, 1) }
                else if (v == 1) { a.R("#4a525e", x - 9, y + 12, 20, 2); a.R("#5a6270", x - 9, y + 14, 20, 2); a.R("#3a424e", x - 9, y + 16, 20, 2); a.R("#e8b020", x - 9, y + 12, 2, 6); a.R("#e8b020", x + 9, y + 12, 2, 6) }
                else { a.R("#b5502d", x - 8, y + 12, 18, 7); a.R("#8a3a1e", x - 8, y + 15, 18, 1); a.R("#c9653a", x - 8, y + 12, 18, 1); a.R("#8a5a3a", x - 9, y + 19, 20, 2); a.R("rgba(255,255,255,.22)", x - 8, y + 12, 18, 7) }
            },
            plasma: (a, d, x) => { // pulsierender Plasma-Torus mit Glühring, rotierenden Funken; Magnetspulen liegen darüber
                const c = a.ctx, cy = 115, pulse = Math.sin(a.t / 8 + d.s);
                a.disc("rgba(0, 240, 255, 0.14)", x, cy, 20 + pulse * 2); a.disc("rgba(0, 240, 255, 0.24)", x, cy, 15 + pulse * 1.5); a.disc("rgba(255, 42, 133, 0.35)", x, cy, 10);
                c.lineWidth = 3; c.strokeStyle = "rgba(255, 42, 133, 0.55)"; c.beginPath(); c.ellipse(x, cy, 15, 9, 0, 0, 6.2832); c.stroke();
                c.lineWidth = 1; c.strokeStyle = "#ff8fc0"; c.beginPath(); c.ellipse(x, cy, 15, 9, 0, 0, 6.2832); c.stroke();
                c.strokeStyle = "rgba(0, 240, 255, 0.7)"; c.beginPath(); c.ellipse(x, cy, 11, 6, 0, a.t / 20, a.t / 20 + 3.6); c.stroke();
                a.disc("rgba(255,255,255,.6)", x, cy, 6); a.disc("#ffffff", x, cy, 4);
                for (let k = 0; k < 6; k++) { const an = a.t / 18 + k * 1.047; a.R(k % 2 ? "#00f0ff" : "#ffffff", x + Math.cos(an) * 15, cy + Math.sin(an) * 9, 2, 2) }
                for (const o of [-26, -2, 22]) { a.R("#5c7cfa", x + o, 94, 4, 42); a.R("#9db4ff", x + o, 94, 1, 42); for (let yy = 97; yy < 134; yy += 4) a.R("#3b55c9", x + o, yy, 4, 1) }
            }
        };

        // Tiefenunschärfe: zeichnet eine fertig gemalte Ebene einmalig weichgezeichnet zurück (px = Radius in logischen Pixeln).
        // Ränder werden vorher fortgesetzt, damit links/rechts/unten kein heller Saum entsteht.
        const AUTO_BLUR = f => f <= 0 ? 0 : f <= .15 ? 1.8 : f <= .25 ? 1.2 : f <= .3 ? .8 : 0;
        const blurCanvas = (canvas, px) => {
            const w = canvas.width, h = canvas.height, pad = Math.ceil(px * S * 3), g = canvas.getContext("2d"),
                big = document.createElement("canvas"), bg = big.getContext("2d");
            big.width = w + pad * 2; big.height = h + pad;
            bg.drawImage(canvas, pad, 0);
            bg.drawImage(canvas, 0, 0, 1, h, 0, 0, pad, h);
            bg.drawImage(canvas, w - 1, 0, 1, h, w + pad, 0, pad, h);
            bg.drawImage(canvas, 0, h - 1, w, 1, pad, h, w, pad);
            g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
            if ("filter" in g) { g.filter = "blur(" + px * S + "px)"; g.drawImage(big, -pad, 0); g.filter = "none" }
            else { // Browser ohne Canvas-Filter (z. B. ältere Safari): verkleinern und wieder hochskalieren
                const k = Math.max(2, Math.round(px * S * 2)), small = document.createElement("canvas");
                small.width = Math.ceil(big.width / k); small.height = Math.ceil(big.height / k);
                const sg = small.getContext("2d"); sg.imageSmoothingEnabled = true; sg.drawImage(big, 0, 0, small.width, small.height);
                g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, small.width, small.height, -pad, 0, small.width * k, small.height * k)
            }
            g.restore()
        };

        /* ===== Vorrendern ===== */
        // Generator: malt Ebene für Ebene (yield = Fortschritt 0..1); am Ende steht das Ergebnis in `baked`
        function* bake(levelIndex, levelWidth) {
            const scene = scenes[levelIndex] || { layers: [] }, theme = themes[levelIndex], layers = [], total = scene.layers.length + 1;
            const [skyCanvas, skyCtx] = newCanvas(VW, H), grad = skyCtx.createLinearGradient(0, 0, 0, H);
            theme.skyColors.forEach((c, i) => grad.addColorStop(i / 2, c));
            skyCtx.fillStyle = grad; skyCtx.fillRect(0, 0, VW, H);
            const skyPainter = makePainter(skyCtx, VW);
            if (scene.sky) scene.sky(skyPainter);
            layers.push({ canvas: skyCanvas, f: 0, W: VW, dyn: skyPainter.dyn, anim: scene.skyAnim });
            yield 1 / total;
            for (let i = 0; i < scene.layers.length; i++) {
                const def = scene.layers[i], W = Math.ceil((levelWidth - VW) * def.f + VW) + 16, [canvas, ctx] = newCanvas(W, H), p = makePainter(ctx, W);
                def.paint(p);
                const blur = def.blur != null ? def.blur : AUTO_BLUR(def.f);
                if (blur > 0) blurCanvas(canvas, blur);
                layers.push({ canvas, f: def.f, W, dyn: p.dyn, anim: def.anim });
                yield (i + 2) / total
            }
            baked = { key: levelIndex + ":" + levelWidth, layers }
        }

        return {
            // Malt alle Ebenen des Levels asynchron (zwischen den Ebenen bekommt der Browser Luft) – Fortschritt über onProgress(0..1)
            prepare(levelIndex, levelWidth, onProgress) {
                const key = levelIndex + ":" + levelWidth;
                if (baked && baked.key == key) { if (onProgress) onProgress(1); return Promise.resolve() }
                if (pending && pending.key == key) return pending.promise;
                const job = bake(levelIndex, levelWidth), promise = new Promise(resolve => {
                    const step = () => {
                        const r = job.next();
                        if (r.done) { pending = null; if (onProgress) onProgress(1); resolve() }
                        else { if (onProgress) onProgress(r.value); setTimeout(step, 0) }
                    };
                    setTimeout(step, 30)
                });
                pending = { key, promise };
                return promise
            },
            // Zeichnet den Hintergrund: pro Ebene ein Ausschnitt des Vorrenderings, danach deren animierte Elemente
            draw(ctx, cameraX, t, levelIndex, levelWidth) {
                const key = levelIndex + ":" + levelWidth;
                if (!baked || baked.key != key) {
                    if (pending && pending.key == key) return; // wird gerade gemalt (Overlay verdeckt das Bild)
                    for (const _ of bake(levelIndex, levelWidth)); // Notfall: synchron nachmalen
                }
                const R = rectOn(ctx), a = { ctx, t, R, cameraX, disc: discOn(R) }, vw = Math.round(VW * S);
                for (const L of baked.layers) {
                    ctx.drawImage(L.canvas, Math.round(cameraX * L.f * S), 0, vw, L.canvas.height, 0, 0, VW, H);
                    for (const d of L.dyn) { const x = d.x - cameraX * L.f; if (x > -70 && x < VW + 70) DYN[d.k](a, d, x) }
                    if (L.anim) L.anim(a)
                }
            }
        }
    }
})();