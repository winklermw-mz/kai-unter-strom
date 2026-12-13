(() => {
    // DOM-Referenzen und Hilfsfunktionen für Zufallswerte (inkl. deterministischem Seed-RNG)
    const querySelector = selector => document.querySelector(selector),
        canvas = querySelector("#c"),
        context = canvas.getContext("2d"),
        overlayElement = querySelector("#ov"),
        bannerElement = querySelector("#bn");
    const getRandomElement = array => array[Math.random() * array.length | 0],
        createSeededRng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

    /* ===== Ausgelagerte Module (data.js, audio.js) ===== */
    const KMW = window.KMW;
    if (!KMW || !KMW.data) {
        document.body.textContent = "Fehler: data.js muss vor script.js geladen werden (siehe index.html).";
        throw new Error("data.js fehlt");
    }
    const {
        PILLARS,
        SECRET_ROOM_NAMES,
        DIFFICULTIES,
        LEVEL_THEMES,
        LEVEL_COUNT,
        BONUS_LEVEL,
        ENEMY_TYPES,
        DAMAGE_QUOTES,
        ENEMY_HIT_QUOTES,
        PLAYER_SPRITE,
        makePlayerPalette,
        PLAYER_FRAME_IDLE,
        PLAYER_WALK_FRAMES,
        PLAYER_FRAME_JUMP,
        PLAYER_PALETTE,
        BOSSES,
        BOSS_SPRITES,
        NPCS,
        AMBIENT,
        POWER_INFO
    } = KMW.data;
    // Bonuslevel „Faultierhaus“: steht am Ende der Listen, ist nicht in der Levelübersicht und wird über das Ticket im Geheimraum von Level 2 freigeschaltet
    const secretKeys = {}, secretSeen = {}; // Schlüssel (Ticket/Transparent) und besuchte Geheimlevel, je Level-Index bzw. Theme-Schlüssel
    let fastnachtShown = 0, konamiIndex = 0, idleFrames = 0, idleHinted = 0,
        events = { t: 0, strikes: [], fallers: [], chants: [], blackout: 0, lowGrav: 0, nap: 0, heat: 0, sway: 0 };
    const isSecretLevel = levelIndex => !!LEVEL_THEMES[levelIndex].bonus,
        PROTEST_LEVEL = LEVEL_THEMES.findIndex(levelTheme => levelTheme.key == "protest"),
        FLUGBLATT = ENEMY_TYPES.findIndex(enemyType => enemyType.name == "Flugblatt"),
        CHRISTMAS_LEVEL = LEVEL_THEMES.findIndex(levelTheme => levelTheme.key == "weihnachtsmarkt"),
        WICHTEL = ENEMY_TYPES.findIndex(enemyType => enemyType.name == "Weihnachtswichtel"),
        // Weihnachtsmarkt (Geheimlevel): Vom 24.12. bis 31.12. startet das Spiel automatisch dort, sonst ist es nur über den Cheat-Code (Levelwahl) erreichbar
        isChristmasSeason = (date = new Date()) => date.getMonth() == 11 && date.getDate() >= 24 && date.getDate() <= 31,
        FASTNACHT_LEVEL = LEVEL_THEMES.findIndex(levelTheme => levelTheme.key == "fastnacht"),
        SCHWELLKOPP = ENEMY_TYPES.findIndex(enemyType => enemyType.name == "Schwellkopp"),
        // Fastnachtsumzug (Bonuslevel): Am 11.11. sowie von Weiberfastnacht (Donnerstag vor Rosenmontag) bis Fastnachtsdienstag startet das Spiel automatisch dort, sonst ist es nur über den Cheat-Code erreichbar
        getEasterSunday = year => { // Ostersonntag (gregorianisch, Algorithmus nach Meeus/Jones/Butcher)
            const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
                h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
                month = Math.floor((h + l - 7 * m + 114) / 31), day = (h + l - 7 * m + 114) % 31 + 1;
            return new Date(year, month - 1, day)
        },
        isFastnachtDay = (date = new Date()) => {
            if (date.getMonth() == 10 && date.getDate() == 11) return true;
            const today = new Date(date.getFullYear(), date.getMonth(), date.getDate()), easter = getEasterSunday(date.getFullYear()),
                first = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 52),   // Weiberfastnacht: Donnerstag vor Rosenmontag (Ostern - 52 Tage)
                last = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 47);    // Fastnachtsdienstag (Ostern - 47 Tage)
            return today >= first && today <= last
        },
        getStartLevelIndex = () => CHRISTMAS_LEVEL >= 0 && isChristmasSeason() ? CHRISTMAS_LEVEL : FASTNACHT_LEVEL >= 0 && isFastnachtDay() ? FASTNACHT_LEVEL : 0,
        // Nach einem Geheimlevel geht es hinter dem Level weiter, in dem es freigeschaltet wurde; sonst führt ein gefundener Schlüssel dorthin
        getNextLevelIndex = levelIndex => {
            if (isSecretLevel(levelIndex)) return LEVEL_THEMES[levelIndex].unlockedIn + 1;
            const secret = LEVEL_THEMES.findIndex((levelTheme, index) => levelTheme.bonus && levelTheme.unlockedIn == levelIndex && secretKeys[index]);
            return secret >= 0 ? secret : levelIndex + 1
        },
        getLevelLabel = levelIndex => isSecretLevel(levelIndex) ? LEVEL_THEMES[levelIndex].hudLabel : "Level " + (levelIndex + 1) + "/" + LEVEL_COUNT;
    // Bewegliche Level-Ereignisse (Index = Level, 0-basiert): first = erstes Auftreten, every = Abstand in Frames
    // storm/surge = Blitzeinschläge (mit Vorwarnung), sacks/hail/crane = herabfallende Gegenstände, blackout = Stromausfall,
    // lowgrav = Gravitationswelle, nap = Mittagsschlaf (Gegner verlangsamt)
    const LEVEL_EVENTS = {
            1: { type: "storm", first: 700, every: 1100 },
            2: { type: "sacks", first: 600, every: 900 },
            3: { type: "blackout", first: 900, every: 1500 },
            4: { type: "hail", first: 700, every: 1000 },
            5: { type: "crane", first: 700, every: 950 },
            6: { type: "surge", first: 800, every: 1200 },
            7: { type: "lowgrav", first: 900, every: 1400 },
            8: { type: "nap", first: 800, every: 1500 },
            [PROTEST_LEVEL]: { types: ["chant", "heat"], first: 600, every: 800 },
            [CHRISTMAS_LEVEL]: { type: "hail", first: 800, every: 1100 },   // Eisregen: herabfallende Eiszapfen
            [FASTNACHT_LEVEL]: { type: "schunkeln", first: 900, every: 1500 }   // Schunkeln: Die Menge schwankt im Takt, Kai wird hin und her geschoben
        },
        KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "KeyK", "KeyM", "KeyW"],
        getSlowFactor = () => Math.min(powers.slow > 0 ? .5 : 1, events.nap > 0 ? .3 : 1);
    // Plattform-Level: In den späteren Leveln gibt es breite Abgründe, die nur über eine Plattform-Route überquert werden können (Anzahl je Level, 0 = keine).
    // Dazu kommen „Hochwege“ über dem Boden mit Items, Power-ups, Kaffee und Gegnern. Index = Level (0-basiert), Bonuslevel zuletzt.
    const ROUTE_COUNT = [0, 0, 2, 2, 2, 2, 3, 4, 2, 3, 2, 2],
        SKY_COUNT = [0, 0, 2, 2, 3, 3, 3, 4, 2, 3, 2, 2],
        // Sonderplattformen: 0 = sicher, 1 = Warnung (Glühen beginnt), 2 = heiß / unter Strom
        platformHeat = platform => { const t = (frameTick + platform[0] * 3) % 240; return t < 120 ? 0 : t < 170 ? 1 : 2 },
        PLATFORM_STYLES = {
            grate: { hang: "#2a2622", body: "#4a4038", top: "#9a6a44", dark: "#2a241e", hot: "#ff6a1a" },
            tray: { hang: "#556270", body: "#7b8794", top: "#cfd6dc", dark: "#4b5560", hot: "#ff6a1a" },
            plank: { hang: "#d8c8a0", body: "#8a6a3a", top: "#b8935a", dark: "#5a4326", hot: "#ff6a1a" },
            scaffold: { hang: "#444a52", body: "#d9a21a", top: "#f2c94c", dark: "#3a3a3a", hot: "#ff6a1a" },
            cell: { hang: "#555", body: "#1d2a22", top: "#3ddc84", dark: "#0c1410", hot: "#ffe14a" },
            hex: { hang: "rgba(0,240,255,.35)", body: "#27346a", top: "#00f0ff", dark: "#141c3a", hot: "#ff2a85" },
            placard: { hang: "#e8e2d0", body: "#cdb98a", top: "#efe3bc", dark: "#8a7a52", hot: "#ff6a1a" },
            branch: { hang: "#2f6b3a", body: "#6a4a2a", top: "#4f9a3a", dark: "#43301c", hot: "#ff6a1a" },
            market: { hang: "#2f7a4a", body: "#7a4a2a", top: "#d52b2b", dark: "#4a2a18", hot: "#ffd84a" },
            parade: { hang: "#d52b2b", body: "#2a4a9a", top: "#d52b2b", dark: "#1a2c5a", hot: "#ffd84a" }
        },
        // Zeichnet eine schwebende, thematisch gestaltete Plattform (kind: "p" normal, "hot" glühend/elektrisch, "bounce" Sprungplattform)
        drawStyledPlatform = (screenX, y, w, kind, platform) => {
            screenX = Math.round(screenX);
            const st = PLATFORM_STYLES[LEVEL_THEMES[currentLevelIndex].platStyle] || PLATFORM_STYLES.grate,
                style = LEVEL_THEMES[currentLevelIndex].platStyle, heat = kind == "hot" ? platformHeat(platform) : 0;
            if (style != "placard") {
                drawRect(st.hang, screenX + 3, 0, 1, y);
                drawRect(st.hang, screenX + w - 4, 0, 1, y)
            } else { // Pappschild, getragen von zwei Luftballons
                const colors = ["#e84a5f", "#38bdf8", "#ffd84a", "#4ade80"], base = (y + w) >> 1;
                for (let k = 0; k < 2; k++) {
                    const bx = screenX + (k ? w - 7 : 7), by = y - 17 - k * 4 + Math.round(Math.sin(frameTick / 26 + k + base) * 1.5);
                    drawRect("rgba(255,255,255,.6)", bx, by + 5, 1, y - by - 5);
                    drawCircle(colors[(base + k) % 4], bx, by, 5);
                    drawRect("rgba(255,255,255,.6)", bx - 2, by - 3, 2, 2)
                }
            }
            drawRect("rgba(0,0,0,.35)", screenX - 1, y, w + 2, 9);
            drawRect(heat == 2 ? st.hot : st.body, screenX, y, w, 7);
            drawRect(heat ? (heat == 2 || frameTick >> 2 & 1 ? st.hot : st.top) : st.top, screenX, y, w, 2);
            drawRect(st.dark, screenX, y + 5, w, 2);
            if (style == "grate") for (let i = 3; i < w - 3; i += 5) drawRect(st.dark, screenX + i, y + 3, 2, 2);
            else if (style == "tray") { drawRect("#3a9ad9", screenX + 2, y + 3, w - 4, 1); drawRect("#e8b020", screenX + 2, y + 4, w - 4, 1); drawRect((frameTick >> 4) + screenX & 1 ? "#3ddc84" : "#16301f", screenX + w / 2, y + 2, 2, 1) }
            else if (style == "plank") for (let i = 8; i < w - 2; i += 9) drawRect(st.dark, screenX + i, y + 2, 1, 5);
            else if (style == "scaffold") { for (let i = 0; i < w; i += 8) drawRect("#222", screenX + i, y + 3, Math.min(4, w - i), 3); drawRect(st.dark, screenX + 2, y + 7, 1, 4); drawRect(st.dark, screenX + w - 3, y + 7, 1, 4) }
            else if (style == "cell") { drawRect("#c0c8d0", screenX - 2, y + 1, 2, 3); drawRect("#c0c8d0", screenX + w, y + 1, 2, 3); drawRect("#3ddc84", screenX + w / 2 - 2, y + 3, 4, 2) }
            else if (style == "hex") { drawRect("rgba(0,240,255,.25)", screenX + 2, y + 7, w - 4, 2); for (let i = 4; i < w - 4; i += 12) drawRect("#ff2a85", screenX + i, y + 3, 2, 2) }
            else if (style == "placard") { for (let i = 4; i < w - 6; i += 7) drawRect(["#d52b2b", "#2f9a4a", "#2a6aa8"][(i / 7 | 0) % 3], screenX + i, y + 3, 5, 2); drawRect("#a89868", screenX + w / 2 - 1, y + 5, 2, 2) }
            else if (style == "branch") { for (let i = 2; i < w - 2; i += 7) drawRect("#6fb04a", screenX + i, y - 2, 2, 2); drawRect(st.dark, screenX + 6, y + 3, 3, 2) }
            else if (style == "parade") { // Wagendeck in Rot-Weiß-Blau mit Wimpeln und Schellen
                for (let i = 0; i < w; i += 6) drawRect(["#d52b2b", "#ffffff", "#2a5fc0"][i / 6 % 3 | 0], screenX + i, y, Math.min(6, w - i), 2);
                for (let i = 4; i < w - 3; i += 9) { drawRect(["#ffd84a", "#d52b2b", "#2a5fc0"][i / 9 % 3 | 0], screenX + i, y + 3, 3, 3); drawRect("#ffd84a", screenX + i + 1, y + 6, 1, 1) }
            }
            else if (style == "market") { // Budendach: rot-weiß gestreift mit Schneehaube und Lichterkette
                for (let i = 0; i < w; i += 6) drawRect(i / 6 % 2 ? "#f4f1e6" : "#d52b2b", screenX + i, y, Math.min(6, w - i), 2);
                for (let i = 4; i < w - 3; i += 8) drawRect((frameTick >> 4) + i & 1 ? "#ffd84a" : "#ff8a3a", screenX + i, y + 3, 2, 2);
                drawRect("#f2f6fb", screenX + 2, y - 2, Math.max(0, w - 4), 2)
            }
            if (kind == "hot") {
                if (heat == 2) {
                    drawRect("rgba(255,110,30,.3)", screenX - 1, y - 4, w + 2, 4);
                    for (let i = 3; i < w - 2; i += 6) drawRect(st.hot == "#ffe14a" ? "#fff" : "#ffd33d", screenX + i, y - 2 - ((frameTick >> 2) + i) % 4, 2, 2)
                } else if (heat == 1) drawRect(st.hot, screenX + w / 2 - 1, y - 6 - (frameTick >> 3 & 1), 2, 4);
                else drawRect(st.hot, screenX, y + 6, w, 1)
            } else if (kind == "bounce") {
                drawRect("#e84a5f", screenX, y - 1, w, 3);
                drawRect("#ff8fa0", screenX, y - 1, w, 1);
                for (let i = 4; i < w - 4; i += 6) drawRect("#b8c0c8", screenX + i, y + 3, 2, 4);
                if (style == "branch") for (let i = 5; i < w - 3; i += 9) drawRect("#fff", screenX + i, y, 2, 1)
            }
        };
    // Ton ist optional: Fehlt audio.js, läuft das Spiel stumm weiter
    const SILENT_AUDIO = { isEnabled: () => 0, play: () => {}, ambience: () => {}, setEnabled: () => 0 };
    const sfx = KMW.createAudio ? KMW.createAudio({ getPlayerX: () => player.x }) : SILENT_AUDIO;

    // Größe der Gegner-Sprites (Pixel x Skalierung); Hitboxen folgen dem Sprite
    const getEnemyWidth = enemyType => enemyType.rows[0].length * enemyType.scale,
        getEnemyHeight = enemyType => enemyType.rows.length * enemyType.scale;

    // Level 1-7 haben einen Mini-Boss, Level 8 den Endgegner (mehr Leben). Die Tür öffnet erst, wenn der Boss besiegt ist.
    const getBossMaxHp = levelIndex => levelIndex == PROTEST_LEVEL ? 9 : levelIndex == CHRISTMAS_LEVEL || levelIndex == FASTNACHT_LEVEL ? 6 : levelIndex == BONUS_LEVEL ? 5 : levelIndex == LEVEL_COUNT - 1 ? 12 : 4 + (levelIndex >> 1),
        getBossLabel = levelIndex => levelIndex == LEVEL_COUNT - 1 || levelIndex == PROTEST_LEVEL ? "Endgegner" : "Mini-Boss";

    let currentDifficultyKey = "mittel";
    const getDiff = () => DIFFICULTIES[currentDifficultyKey] || DIFFICULTIES.mittel;
    const awardPoints = basePoints => {
        const pts = Math.max(1, Math.round(basePoints * getDiff().scoreMult * (powers.x2 > 0 ? 2 : 1)));
        levelScore += pts;
        totalScore += pts;
        return pts;
    };

    // Basis-Koordinaten (interne virtuelle Auflösung: 320px Breite) und Spielerhöhe
    /* ===== Konstanten ===== */
    // Interne virtuelle Auflösung (logische Koordinaten); gerendert wird mit RENDER_SCALE (siehe Sprites)
    const VIEW_WIDTH = 320,
        VIEW_HEIGHT = 180,
        DATA_CENTER_LEVEL = 3,               // Level „Rechenzentrum Green Rocks“ (Bit-Regen im Hintergrund)
        BIT_RAIN_COLUMNS = 27,
        FERRY_LEVELS = [1, 4],               // Level mit Autofähren statt einfacher Metallplattformen
        GROUND_Y = 150,                      // Oberkante des Bodens
        SKY_HEIGHT = GROUND_Y,               // Himmel und Kulisse reichen bis zur Bodenkante
        PIT_DEPTH = VIEW_HEIGHT - GROUND_Y,  // Bildbereich unterhalb der Bodenkante (Boden bzw. Abgrund)
        LIQUID_OFFSET = 10,                  // Flüssigkeitsoberfläche liegt so weit unter der Bodenkante
        TILE_SIZE = 20,                      // Breite einer Bodenkachel; Abgründe und Objekte liegen im Raster
        OFFSCREEN_MARGIN = 20,               // Rand außerhalb des Bildschirms, der noch gezeichnet wird
        CAMERA_OFFSET_X = 140,               // Kai steht etwas links von der Bildmitte
        FALL_LIMIT_Y = 200,                  // Ab dieser Höhe gilt Kai als abgestürzt
        TICK_MS = 16.7,                      // Dauer eines Logik-Ticks (~60 Hz)
        PLAYER_HEIGHT = 17;                  // Hitbox-Höhe von Kai (der Sprite ist 20 Pixel hoch, siehe PLAYER_SPRITE)

    // Spielgefühl: Coyote-Time, Stomp-Bounce und Beschleunigung (zentral justierbar)
    const COYOTE_FRAMES = 6,                 // Ticks nach dem Verlassen einer Kante, in denen der Sprung noch möglich ist
        STOMP_BOUNCE = 4.5,                  // Rückstoß nach einem Stomp auf Gegner
        STOMP_BOUNCE_HELD = 6.4,             // Rückstoß bei gehaltener Sprungtaste
        BOSS_STOMP_BOUNCE = 6,               // Rückstoß nach einem Stomp auf Bosse
        BOSS_STOMP_BOUNCE_HELD = 7.2,        // ... bei gehaltener Sprungtaste
        ACCEL_GROUND = .28,                  // Anlaufen am Boden (pro Tick)
        ACCEL_GROUND_TURN = .55,             // Richtungswechsel am Boden
        FRICTION_GROUND = .4,                // Abbremsen am Boden ohne Eingabe
        ACCEL_AIR = .16,                     // Steuerung in der Luft
        ACCEL_AIR_TURN = .22,                // Richtungswechsel in der Luft
        FRICTION_AIR = .06,                  // Auslaufen in der Luft ohne Eingabe
        CAMERA_LOOK_AHEAD = 36,              // Kamera-Vorausschau in Laufrichtung bei normalem Lauftempo (px)
        CAMERA_LOOK_STANDING = .6,           // Anteil der Vorausschau, wenn Kai steht (Blick bleibt in Blickrichtung)
        CAMERA_LOOK_MAX = 56,                // Obergrenze (z. B. bei Turbo)
        CAMERA_LOOK_SMOOTH = .06;            // Glättung pro Tick (kleiner = träger)

    // Tod-Animation im Stil eines Röhrenfernsehers, der ausgeschaltet wird (Angaben in Ticks, ca. 1 Sekunde gesamt)
    const CRT_COLLAPSE = 12,                 // Bild schrumpft vertikal zu einer hellen Linie
        CRT_LINE = 7,                        // Linie zieht sich horizontal zu einem Punkt zusammen
        CRT_DOT = 6,                         // Punkt verglüht
        CRT_OFF = CRT_COLLAPSE + CRT_LINE + CRT_DOT,
        CRT_HOLD = 14,                       // kurze Schwarzphase, in der Kai zum Kontrollpunkt zurückgesetzt wird
        CRT_ON_LINE = 6,                     // Linie wächst aus der Mitte
        CRT_ON_OPEN = 14,                    // Bild klappt wieder auf
        CRT_TOTAL = CRT_OFF + CRT_HOLD + CRT_ON_LINE + CRT_ON_OPEN;

    /* ===== Sprites ===== */
    // Pixel-genaue Zeichenhelfer auf dem Canvas
    // Render-Auflösung 640x360 (2-fach); logische Koordinaten bleiben bei 320x180
    const RENDER_SCALE = 2;
    canvas.width = VIEW_WIDTH * RENDER_SCALE;
    canvas.height = VIEW_HEIGHT * RENDER_SCALE;
    // Zeichnet ein Rechteck exakt auf dem Geräte-Pixelraster (keine unscharfen Kanten)
    const drawRect = (color, x, y, width, height) => {
        const rx = Math.round(x * RENDER_SCALE) / RENDER_SCALE;
        const ry = Math.round(y * RENDER_SCALE) / RENDER_SCALE;
        const rw = Math.max(0, Math.round((x + width) * RENDER_SCALE) / RENDER_SCALE - rx);
        const rh = Math.max(0, Math.round((y + height) * RENDER_SCALE) / RENDER_SCALE - ry);
        context.fillStyle = color;
        context.fillRect(rx, ry, rw, rh);
    };
    const drawCircle = (color, centerX, centerY, radius) => {
        for (let deltaY = -radius; deltaY <= radius; deltaY++)
            for (let deltaX = -radius; deltaX <= radius; deltaX++)
                if (deltaX * deltaX + deltaY * deltaY <= radius * radius) drawRect(color, centerX + deltaX, centerY + deltaY, 1, 1)
    };
    // Rendert ein ASCII-Sprite anhand einer Farbpalette (optional horizontal gespiegelt)
    // Sprites werden einmal 3-fach überabgetastet gerendert (dunkle Kontur + Licht-/Schattenkanten) und dann gecacht
    const SPRITE_CACHE = new WeakMap();
    const getSpriteImage = (rows, palette, scale, flipHorizontal) => {
        let byKey = SPRITE_CACHE.get(rows);
        if (!byKey) SPRITE_CACHE.set(rows, byKey = new Map());
        const key = Object.values(palette).join() + "|" + scale + "|" + flipHorizontal;
        let image = byKey.get(key);
        if (image) return image;
        const cell = 3 * scale,
            width = Math.max(...rows.map(row => row.length)),
            colorAt = (rowIndex, colIndex) => {
                const row = rows[rowIndex];
                return row && colIndex >= 0 && colIndex < width ? palette[flipHorizontal ? row[row.length - 1 - colIndex] : row[colIndex]] : undefined
            };
        image = document.createElement("canvas");
        image.width = width * cell + 6;
        image.height = rows.length * cell + 6;
        const spriteContext = image.getContext("2d");
        for (let pass = 0; pass < 3; pass++)
            for (let rowIndex = 0; rowIndex < rows.length; rowIndex++)
                for (let colIndex = 0; colIndex < width; colIndex++) {
                    const color = colorAt(rowIndex, colIndex),
                        left = 3 + colIndex * cell,
                        top = 3 + rowIndex * cell;
                    if (!color) continue;
                    if (pass == 0) { spriteContext.fillStyle = "rgba(10,10,18,.7)"; spriteContext.fillRect(left - 2, top - 2, cell + 4, cell + 4) }
                    if (pass == 1) { spriteContext.fillStyle = color; spriteContext.fillRect(left, top, cell, cell) }
                    if (pass == 2) {
                        if (!colorAt(rowIndex - 1, colIndex)) { spriteContext.fillStyle = "rgba(255,255,255,.22)"; spriteContext.fillRect(left, top, cell, 2) }
                        if (!colorAt(rowIndex, colIndex - 1)) { spriteContext.fillStyle = "rgba(255,255,255,.12)"; spriteContext.fillRect(left, top, 2, cell) }
                        if (!colorAt(rowIndex + 1, colIndex)) { spriteContext.fillStyle = "rgba(0,0,0,.25)"; spriteContext.fillRect(left, top + cell - 2, cell, 2) }
                        if (!colorAt(rowIndex, colIndex + 1)) { spriteContext.fillStyle = "rgba(0,0,0,.18)"; spriteContext.fillRect(left + cell - 2, top, 2, cell) }
                    }
                }
        byKey.set(key, image);
        return image
    };
    /* ===== Pausenstationen: Essen statt immer Kaffee ===== */
    // power/dur: kurzer Zusatzeffekt zum +1 Herz; Reihenfolge je Level wechselt pro Station
    const FOODS = {
        coffee: { name: "Motivation", coffee: 1 },
        burger: { name: "Burger", power: "turbo", dur: 300, perk: "Burger-Turbo!" },
        pizza: { name: "Pizza", power: "magnet", dur: 420, perk: "Pizza-Magnet!" },
        eis: { name: "Eis", power: "glide", dur: 420, perk: "Eis-Schweben!" },
        apfel: { name: "Apfel", power: "x2", dur: 420, perk: "Doppelte Punkte!" },
        banane: { name: "Banane", power: "jump2", dur: 480, perk: "Bananen-Doppelsprung!" },
        wurst: { name: "Fleischwurst", power: "helm", dur: 1, perk: "Wurst-Schutzhelm!" },
        eukalyptus: { name: "Eukalyptus", power: "slow", dur: 300, perk: "Faultier-Ruhe!" },
        lebkuchen: { name: "Lebkuchen", power: "helm", dur: 1, perk: "Lebkuchen-Schutz!" },
        weckwoi: { name: "Weck, Worscht & Woi", power: "turbo", dur: 360, perk: "Fastnachts-Turbo!" }
    };
    const FOOD_POOLS = [["wurst", "coffee", "banane"], ["burger", "coffee", "eis"], ["pizza", "apfel", "coffee"], ["eis", "burger", "banane"], ["apfel", "banane", "coffee", "eis"], ["burger", "pizza", "coffee"],
        ["pizza", "eis", "apfel"], ["banane", "burger", "coffee"], ["eukalyptus", "banane", "apfel"], ["wurst", "apfel", "burger"], ["lebkuchen", "coffee", "wurst"], ["weckwoi", "wurst", "burger"]];
    const foodOf = cup => { const pool = FOOD_POOLS[currentLevelIndex] || ["coffee"], k = coffeeCups.indexOf(cup); return pool[(k < 0 ? 0 : k) % pool.length] };
    const drawFood = (kind, x, y) => {
        const R = drawRect;
        switch (kind) {
            case "burger": R("#d9a05a", x + 1, y, 7, 2); R("#e8c27a", x + 3, y, 1, 1); R("#4a9a3a", x, y + 2, 9, 1); R("#6b3a1a", x, y + 3, 9, 2); R("#ffd84a", x, y + 5, 9, 1); R("#d9a05a", x + 1, y + 6, 7, 2); break;
            case "pizza": R("#f0c060", x, y, 9, 2); R("#e8a030", x + 1, y + 2, 7, 2); R("#f0c060", x + 1, y + 2, 7, 1); R("#e8a030", x + 2, y + 4, 5, 2); R("#e8a030", x + 3, y + 6, 3, 2); R("#d52b2b", x + 2, y + 2, 2, 2); R("#d52b2b", x + 5, y + 4, 2, 1); break;
            case "eis": R("#ff8ac0", x + 1, y, 7, 3); R("#fff2c0", x + 2, y + 3, 5, 1); R("#6b3a1a", x + 2, y + 1, 1, 1); R("#6b3a1a", x + 5, y + 1, 1, 1); R("#d9a05a", x + 2, y + 4, 5, 1); R("#d9a05a", x + 3, y + 5, 3, 1); R("#c0843a", x + 4, y + 6, 1, 2); break;
            case "apfel": R("#8a8f98", x + 4, y, 2, 1); R("#6a6f78", x + 6, y - 1, 1, 1); R("#e8e8f0", x + 1, y + 1, 3, 1); R("#e8e8f0", x + 5, y + 1, 3, 1); R("#e8e8f0", x, y + 2, 9, 3); R("#e8e8f0", x + 1, y + 5, 7, 2); R("#e8e8f0", x + 2, y + 7, 2, 1); R("#e8e8f0", x + 5, y + 7, 2, 1); R("#0b0f14", x + 8, y + 3, 1, 2); break;
            case "banane": R("#ffd84a", x + 6, y, 2, 1); R("#ffd84a", x + 5, y + 1, 2, 2); R("#ffd84a", x + 3, y + 3, 3, 2); R("#ffd84a", x + 1, y + 5, 3, 2); R("#c9a020", x + 4, y + 2, 1, 2); R("#6b4a1a", x + 7, y - 1, 1, 1); R("#6b4a1a", x, y + 7, 2, 1); R("#fff0a0", x + 5, y + 2, 1, 1); break;
            case "wurst": R("#b5502a", x, y + 2, 9, 4); R("#d9703a", x + 1, y + 2, 7, 1); R("#8a3a1a", x, y + 5, 9, 1); R("#e8e0c0", x - 1, y + 3, 1, 2); R("#e8e0c0", x + 9, y + 3, 1, 2); R("#ffd84a", x + 1, y + 7, 7, 1); break;
            case "eukalyptus": R("#6a4a2a", x + 4, y + 3, 1, 5); R("#5aa88a", x + 4, y, 2, 2); R("#7ac0a0", x + 1, y + 1, 3, 2); R("#7ac0a0", x + 6, y + 2, 3, 2); R("#5aa88a", x + 1, y + 4, 3, 2); R("#7ac0a0", x + 5, y + 5, 3, 2); break;
            case "lebkuchen": R("#7a4a22", x, y + 1, 9, 7); R("#5a3012", x, y + 7, 9, 1); R("#fff", x + 1, y + 2, 7, 1); R("#fff", x + 2, y + 4, 1, 1); R("#fff", x + 6, y + 4, 1, 1); R("#d52b2b", x + 4, y + 5, 1, 1); R("#fff", x + 3, y + 6, 3, 1); break;
            case "weckwoi": R("#d9a05a", x, y + 4, 4, 4); R("#e8c27a", x + 1, y + 4, 2, 1); R("#b5502a", x + 4, y + 5, 5, 2); R("#a02a4a", x + 6, y, 3, 2); R("#ddd", x + 6, y + 2, 3, 1); R("#a02a4a", x + 5, y + 3, 4, 2); break
        }
    };
    const drawSprite = (rows, palette, x, y, scale, flipHorizontal) => {
        const image = getSpriteImage(rows, palette, scale, flipHorizontal);
        context.drawImage(image, Math.round((x - 1) * RENDER_SCALE) / RENDER_SCALE, Math.round((y - 1) * RENDER_SCALE) / RENDER_SCALE, image.width / 3, image.height / 3)
    };
    // Weicher Schatten unter Figuren (wird mit der Flughöhe schwächer und kleiner)
    const drawShadow = (centerX, feetY, width) => {
        const height = Math.max(0, GROUND_Y - feetY),
            fade = Math.max(0, 1 - height / 90);
        if (!fade) return;
        context.fillStyle = "rgba(0,0,0," + .3 * fade + ")";
        context.beginPath();
        context.ellipse(centerX, GROUND_Y, width / 2 * (.5 + fade / 2), 1.6, 0, 0, 6.28);
        context.fill()
    };

    // Vorgerenderte Hintergründe (background.js + scenes.js): Ebenen werden vor dem Levelstart einmal gemalt
    if (!KMW.createBackgrounds) {
        document.body.textContent = "Fehler: scenes.js und background.js müssen vor script.js geladen werden (siehe index.html).";
        throw new Error("background.js fehlt");
    }
    const backgrounds = KMW.createBackgrounds({ scale: RENDER_SCALE, viewWidth: VIEW_WIDTH, height: GROUND_Y, themes: LEVEL_THEMES, createSeededRng });

    /* ===== Zustand und Levelaufbau ===== */
    // Globale Spiel-, Fortschritts- und Animationsvariablen
    let currentLevelIndex = 0,
        levelWidth = 3000,
        gaps, groundSegments, platforms, signs, enemies, enemyProjectiles = [], collectibles, hazards, coffeeCups, checkpoints, secretRooms = [], foundSecretsCount = 0, player, collectedCount = 0,
        movingPlatforms = [], crumblers = [], springs = [], tokens = [], blocks = [],
        steamVents = [], conveyors = [], windZones = [], lasers = [], pendulums = [], fences = [], antigrav = [], pickups = [], npcs = [], boss = null, bossShots = [], deaths = [], ambient = [], pings = [],
        fx = { shake: 0, flash: 0, hitStop: 0, combo: 0, comboTimer: 0, lightning: 0 },
        powers = Object.fromEntries(Object.keys(POWER_INFO).map(key => [key, 0])), bot = { x: 0, y: 0 },
        hearts = 3,
        totalScore = 0,
        levelScore = 0,
        levelStats = { hits: 0, maxCombo: 0 }, cameraY = 0,
        levelTimeMs = 0,
        totalTimeMs = 0,
        activeCheckpointX = 40,
        isPaused = 1,
        overlayCloseCallback = null,
        floatingTexts = [],
        particles = [],
        finale = null,   // Abreise-Sequenz nach dem Endgegner (Zeitmaschine)
        frameTick = 0,
        jumpBufferFrames = 0,
        coyoteFrames = 0,
        cameraLook = 0,
        jumpHeld = 0,
        chefModeUsed = 0,
        lastHudText = "",
        bannerTimeoutId;
    const inputState = {
            left: 0,
            right: 0,
            down: 0,
            downTap: 0
        },
        // Liefert das Bodenstück an der X-Position (mit 8px Randpuffer zu Abgründen)
        getGroundSegmentAt = x => groundSegments.find(segment => x >= segment[0] + 8 && x < segment[1] - 8),
        // Formatiert Millisekunden lesbar als MM:SS.d (z. B. 01:24.6)
        formatDuration = ms => {
            const totalTenths = Math.floor(Math.max(0, ms) / 100),
                minutes = Math.floor(totalTenths / 600),
                seconds = Math.floor((totalTenths % 600) / 10),
                tenths = totalTenths % 10;
            return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0") + "." + tenths;
        };

    /* ===== Erweiterungen: Mini-Bosse, NPCs, Atmosphäre, Power-ups ===== */
    const burst = (x, y, colors, count, speed) => {
            for (let index = 0; index < count; index++) {
                const angle = Math.random() * 6.28,
                    velocity = (.3 + Math.random()) * (speed || 1.5);
                particles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity - .5, life: 20 + Math.random() * 20 | 0, color: colors[index % colors.length] })
            }
        },
        bumpCombo = () => {
            fx.combo++;
            fx.comboTimer = 150;
            fx.comboPop = 14;
            levelStats.maxCombo = Math.max(levelStats.maxCombo, fx.combo);
            if (fx.combo > 1) {
                sfx.play("combo" + Math.min(5, fx.combo), player.x);
                burst(player.x + 5, player.y + 4, COMBO_COLORS[Math.min(5, fx.combo) - 2], 6 + fx.combo * 3, 1.4 + fx.combo * .2);
                if (fx.combo >= 5) fx.shake = Math.max(fx.shake, 4);
                if (fx.combo >= 3) fx.hitStop = Math.max(fx.hitStop, 2)
            }
        },
        addDeath = enemy => {
            deaths.push({ type: enemy.type, x: enemy.x, y: enemy.y, dir: enemy.direction, t: 0 });
            burst(enemy.x + getEnemyWidth(enemy.type) / 2, enemy.y + getEnemyHeight(enemy.type) / 2, Object.values(enemy.type.palette), 14, 2)
        },
        getWindPush = () => {
            let total = currentLevelIndex == 4 && frameTick % 600 >= 480 ? ((frameTick / 600 | 0) % 2 ? -1 : 1) * .9 : 0;
            // Aktive Böen-Wächter in der Nähe von Kai drücken ihn ebenfalls zur Seite
            for (const enemy of enemies) {
                if (!enemy.isAlive || !enemy.type.gustEmitter) continue;
                const width = getEnemyWidth(enemy.type),
                    centerX = enemy.x + width / 2,
                    centerY = enemy.y + getEnemyHeight(enemy.type) / 2,
                    dx = (player.x + 5) - centerX,
                    dy = (player.y + PLAYER_HEIGHT / 2) - centerY;
                if (Math.abs(dx) < 88 && Math.abs(dy) < 42 && enemy.gustActive) {
                    total += (dx >= 0 ? 1 : -1) * .68;
                }
            }
            return total;
        },
        getSwayPush = () => events.sway > 0 ? Math.sin(frameTick / 26) * .55 * Math.min(1, (420 - events.sway) / 45, events.sway / 45) : 0,
        ventState = vent => { const c = (frameTick + vent.phase) % 260; return c < 70 ? 0 : c < 130 ? 1 : 2 },
        hazardCycle = (x, length, off, warn) => {
            const mult = getDiff().hazardSpeedMult,
                c = ((frameTick * mult) + x * 5) % length;
            return c < off ? 0 : c < warn ? 1 : 2
        },
        pendulumPosition = pendulum => { const angle = Math.sin(frameTick * pendulum.speed + pendulum.phase) * .75; return [pendulum.x + Math.sin(angle) * pendulum.len, 16 + Math.cos(angle) * pendulum.len] },
        playerTop = () => player.y + (player.slide > 0 ? 9 : 0),
        overlaps = (x, y, w, h) => player.x + 10 > x && player.x < x + w && player.y + PLAYER_HEIGHT > y && playerTop() < y + h;

    /* ===== Abschnitts-Bausteine (sections.js): Akte, Höhenbausteine, Level-Mechaniken, Set-Pieces ===== */
    // Liefert einen Gegner für Bausteine und Arena-Wellen. role: ground | special | fly | hop
    const enemyTypeForRole = (role, k) => {
        const L = currentLevelIndex;
        if (L >= LEVEL_COUNT) { // Geheimlevel: eigene Gegnerbesetzung
            if (role == "fly") return L == PROTEST_LEVEL ? FLUGBLATT : 4;
            if (role == "hop") return 2;
            const own = L == PROTEST_LEVEL ? 3 : L == CHRISTMAS_LEVEL ? WICHTEL : L == FASTNACHT_LEVEL ? SCHWELLKOPP : 0;
            return role == "special" ? [1, 0, 6][k % 3] : k % 2 && L == BONUS_LEVEL ? 1 : own
        }
        if (role == "fly") return L == 0 ? 11 : 7;
        if (role == "hop") return L == 7 ? 10 : 2;
        if (role == "special") return L == 0 ? (k % 2 ? 11 : 8) : L == 7 ? (k % 2 ? 7 : 8) : L == 1 || L == 2 ? 8 : L == 4 || L == 6 ? (k % 2 ? 8 : 11) : (k % 2 ? 11 : 8);
        return L == 0 ? k % 3 : L == 7 ? 9 : L == 6 ? 6 : L - 1
    };
    const makeEnemyAt = (typeIndex, minX, maxX, floor) => {
        const enemyType = ENEMY_TYPES[typeIndex], width = getEnemyWidth(enemyType), height = getEnemyHeight(enemyType);
        if (maxX - minX < width + 4) maxX = minX + width + 4;
        const enemy = {
            type: enemyType, x: minX + 2, minX, maxX, direction: 1,
            y: enemyType.canFly ? 98 : (floor || GROUND_Y) - height, vy: 0, hopCooldown: 40 + (Math.random() * 50 | 0),
            shootTimer: 90 + (Math.random() * 60 | 0), gustTimer: 90, gustActive: 0, hp: enemyType.maxHp, isAlive: 1, invulnerableTimer: 0, phase: Math.random() * 6
        };
        if (floor && floor < GROUND_Y && !enemyType.canFly) enemy.floor = floor;
        enemies.push(enemy);
        return enemy
    };
    const sections = KMW.createSections ? KMW.createSections({
        player: () => player, frame: () => frameTick, overlaps, damage: () => damagePlayer(), burst,
        sfx: (name, x) => sfx.play(name, x), text: (x, y, t) => spawnFloatingText(x, y, t), banner: (t, ms) => showBanner(t, ms),
        hazardMult: () => getDiff().hazardSpeedMult || 1, slow: () => getSlowFactor(),
        spawnEnemy: (role, k, minX, maxX, floor) => makeEnemyAt(enemyTypeForRole(role, k), minX, maxX, floor),
        bossAlive: () => !!(boss && boss.isAlive), bossActive: () => !!(boss && boss.active), bossName: () => (BOSSES[currentLevelIndex] || ["Boss"])[0],
        theme: () => LEVEL_THEMES[currentLevelIndex], points: n => awardPoints(n),
        state: () => ({ blocks, movingPlatforms, enemies, levelWidth }), killEnemy: e => { if (e.isAlive) { burst(e.x + 6, e.y + 6, ["#ffd84a", "#ff8a1f", "#fff"], 12, 1.8); killEnemy(e) } },
        input: () => inputState, combo: () => bumpCombo(), boss: () => boss, hurtBoss: label => hurtBoss(label), secret: () => { if (!levelStats.secretModule) { levelStats.secretModule = 1; awardPoints(250); showBanner("Geheimversteck gefunden! +250", 2200); sfx.play("powerup") } },
        clearShots: () => { bossShots = [] }, shake: n => { fx.shake = Math.max(fx.shake, n) },
        rect: (...a) => drawRect(...a), circle: (...a) => drawCircle(...a), get ctx() { return context }
    }) : null;
    const usesSections = levelIndex => !!sections && sections.hasKit(levelIndex);

    // Entzerrt Gegnerballungen: Höchstens CAP Gegner je Bildschirmbreite und Mindestabstand zwischen Bodengegnern.
    // Gegner aus handgebauten Abschnitten bleiben (sie sind Teil des Designs), gekürzt wird das Füllmaterial.
    function thinOutEnemies() {
        const cap = { einfach: 3, mittel: 4, schwer: 5 }[currentDifficultyKey] || 4, window = 320, minGap = 56,
            sorted = enemies.slice().sort((a, b) => a.x - b.x), kept = [];
        for (const e of sorted) if (e.fromModule) kept.push(e);
        for (const e of sorted) {
            if (e.fromModule || !e.isAlive) continue;
            const crowd = kept.filter(k => k.x > e.x - window && k.x <= e.x + window).length,
                tooClose = kept.some(k => !k.type.canFly && !e.type.canFly && Math.abs(k.x - e.x) < minGap && Math.abs(k.y - e.y) < 20);
            if (crowd < cap && !tooClose) kept.push(e)
        }
        enemies = enemies.filter(e => kept.includes(e))
    }

    // Fügt die Bausteine in das prozedural erzeugte Level ein: An sauberen Schnittstellen (kein Abgrund, keine schwebende Plattform,
    // kein Mechanik-Objekt in der Nähe) wird das Level aufgetrennt, alles Rechte um die Bausteinbreite verschoben und der Baustein eingesetzt.
    function spliceSections(levelIndex, bulletCount) {
        const rng = createSeededRng(levelIndex * 131 + 7),
            seq = sections.sequence(levelIndex, rng, bulletCount),
            baseWidth = levelWidth,
            span = (o, w) => [o.x, o.x + (w || 16)],
            moverSpan = m => m.axis == "x" ? [m.min, m.max + m.w] : [m.x, m.x + m.w],
            busy = [];
        gaps.forEach(g => busy.push([g[0] - 30, g[1] + 30]));
        platforms.forEach(p => { if (p[1] < GROUND_Y) busy.push([p[0] - 24, p[0] + p[2] + 24]) });
        crumblers.forEach(c => busy.push([c.x - 24, c.x + c.w + 24]));
        movingPlatforms.forEach(m => { const r = moverSpan(m); busy.push([r[0] - 24, r[1] + 24]) });
        springs.forEach(o => busy.push([o.x - 30, o.x + 46]));
        pendulums.forEach(o => busy.push([o.x - o.len * .75 - 20, o.x + o.len * .75 + 20]));
        steamVents.forEach(o => busy.push([o.x - 20, o.x + 40]));
        [...conveyors, ...windZones, ...antigrav, ...fences].forEach(o => busy.push([o.x - 20, o.x + (o.w || 30) + 20]));
        lasers.forEach(o => busy.push([o.x - 20, o.x + 30]));
        // Punktobjekte (Items, Schilder, Kaffee, Kontrollpunkte) dürfen nahe an einer Schnittstelle liegen – sie wandern einfach mit
        const isClean = x => !busy.some(r => x > r[0] && x < r[1]);
        // Schnittstellen suchen: gleichmäßig verteilt, Boss-Vorraum direkt vor der Arena
        const cuts = [], last = seq.length - 1;
        seq.forEach((id, i) => {
            const lo = Math.min(baseWidth - 440, (cuts.length ? cuts[cuts.length - 1].at : 360) + 160),
                target = i == last ? baseWidth - 440 : 420 + (baseWidth - 1000) * (i + .5) / last;
            for (let off = 0; off <= 900; off += TILE_SIZE) {
                const cands = i == last ? [target - off] : [target + off, target - off];
                const x = cands.map(c => Math.round(c / TILE_SIZE) * TILE_SIZE).find(c => c >= lo && c <= baseWidth - 440 && isClean(c));
                if (x !== undefined) { cuts.push({ id, at: x }); return }
            }
            // Kein sauberer Schnitt gefunden: am Ziel trennen und überspannende Strukturen entfernen
            const at = Math.max(lo, Math.min(baseWidth - 440, Math.round(target / TILE_SIZE) * TILE_SIZE)), hit = (a, b) => a < at + 24 && b > at - 24;
            gaps = gaps.filter(g => !hit(g[0] - 6, g[1] + 6));
            platforms = platforms.filter(p => p[1] >= GROUND_Y || !hit(p[0], p[0] + p[2]));
            crumblers = crumblers.filter(c => !hit(c.x, c.x + c.w));
            movingPlatforms = movingPlatforms.filter(m => { const r = moverSpan(m); return !hit(r[0], r[1]) });
            springs = springs.filter(o => !hit(o.x - 10, o.x + 26));
            pendulums = pendulums.filter(o => !hit(o.x - o.len, o.x + o.len));
            steamVents = steamVents.filter(o => !hit(o.x, o.x + 20));
            conveyors = conveyors.filter(o => !hit(o.x, o.x + o.w));
            windZones = windZones.filter(o => !hit(o.x, o.x + o.w));
            lasers = lasers.filter(o => !hit(o.x, o.x + 10));
            fences = fences.filter(o => !hit(o.x, o.x + o.w));
            cuts.push({ id, at })
        });
        // Verschieben (von rechts nach links, damit sich die Verschiebungen aufaddieren)
        platforms = platforms.filter(p => p[1] < GROUND_Y);
        for (let c = cuts.length - 1; c >= 0; c--) {
            const at = cuts[c].at, w = sections.width(cuts[c].id), sh = x => x >= at ? x + w : x;
            gaps.forEach(g => { g[0] = sh(g[0]); g[1] = sh(g[1]) });
            platforms.forEach(p => p[0] = sh(p[0]));
            signs.forEach(sg => sg[0] = sh(sg[0]));
            hazards.forEach(h => h[0] = sh(h[0]));
            checkpoints = checkpoints.map(sh);
            [tokens, collectibles, coffeeCups, crumblers, springs, steamVents, conveyors, windZones, lasers, pendulums, fences, antigrav, pickups, npcs].forEach(list => list.forEach(o => o.x = sh(o.x)));
            movingPlatforms.forEach(m => { if (m.axis == "x") { if (m.min >= at) { m.min += w; m.max += w; m.x += w } } else m.x = sh(m.x) });
            enemies.forEach(e => {
                const right = e.x >= at;
                if (right) { e.x += w; e.maxX += w; e.minX = e.minX >= at ? e.minX + w : at + w }
                else if (e.maxX > at) e.maxX = at - 4
            });
            if (boss) { boss.x += w; boss.minX += w; boss.maxX += w }
        }
        let shift = 0;
        const zoneList = cuts.flatMap(c => c.id.split("+").map(id => { const z = { id, x: c.at + shift }; shift += sections.width(id); return z }));
        levelWidth = baseWidth + shift;
        // Die Boss-Arena (letzte 440 px) bleibt frei von Hochweg-Plattformen und Gegnern darauf
        {
            const arenaX = levelWidth - 440;
            platforms = platforms.filter(pl => pl[1] >= GROUND_Y || pl[0] + pl[2] < arenaX);
            enemies = enemies.filter(e => !(e.floor && e.x > arenaX))
        }
        sections.setZones(zoneList, levelIndex);
        // Abgründe der Bausteine übernehmen, Boden neu aufbauen
        sections.zones().forEach(z => z.pits.forEach(p => gaps.push([p[0], p[1]])));
        gaps.sort((a, b) => a[0] - b[0]);
        groundSegments = [];
        let segStart = 0;
        gaps.forEach(g => { groundSegments.push([segStart, g[0]]); segStart = g[1] });
        groundSegments.push([segStart, levelWidth]);
        platforms = groundSegments.map(sg => [sg[0], GROUND_Y, sg[1] - sg[0]]).concat(platforms);
        // Allgemeine Kontrollpunkte und Kaffeebecher, die einem Baustein-Kontrollpunkt zu nahe kommen, entfallen
        sections.build({
            state: { blocks, platforms, crumblers, tokens, movingPlatforms, pendulums, conveyors, pickups, coffeeCups, signs },
            enemy: (role, k, minX, maxX, floor) => makeEnemyAt(enemyTypeForRole(role, k), minX, maxX, floor),
            checkpoint: x => checkpoints.push(x),
            npc: (x, idx) => { const list = NPCS[levelIndex] || []; if (list[idx]) npcs.push({ x, name: list[idx][0], tips: list[idx][1], colors: [["#e8643c", "#2e7d4f"], ["#8a4fbf", "#c24a6b"], ["#2fa8a0", "#e0a020"]][(idx + levelIndex) % 3], met: 0 }) },
            powerType: () => Object.keys(POWER_INFO)[(levelIndex * 2 + 1) % Object.keys(POWER_INFO).length]
        });
        const moduleCheckpoints = sections.checkpoints();
        checkpoints = [...new Set(checkpoints.filter(x => x == 40 || moduleCheckpoints.includes(x) || !moduleCheckpoints.some(m => Math.abs(m - x) < 260)))].sort((a, b) => a - b);
        const moduleCups = sections.cups();
        coffeeCups = coffeeCups.filter(c => moduleCups.includes(c) || !moduleCups.some(m => Math.abs(m.x - c.x) < 260)).sort((a, b) => a.x - b.x);
        // Allgemeine Schilder, die mit Baustein-Schildern kollidieren oder in einem Baustein stehen, entfallen
        const moduleSigns = sections.signs();
        signs = signs.filter(sg => moduleSigns.includes(sg) || !(sections.isReserved(sg[0], sg[0] + 100, 20) || moduleSigns.some(m => Math.abs(m[0] - sg[0]) < 130)));
        // Bodengegner, deren Patrouille in einen Bausteinbereich ragt, bleiben davor
        enemies.forEach(e => { if (e.fromModule) return; for (const z of sections.zones()) { if (e.x + 8 < z.x && e.maxX > z.x) e.maxX = z.x - 2; if (e.x >= z.x + z.w && e.minX < z.x + z.w) e.minX = z.x + z.w + 2; if (e.x >= z.x && e.x < z.x + z.w && !e.fromModule && !e.type.canFly && e.minX < z.x) e.isAlive = 0 } })
        // Sammelobjekte gleichmäßig über das fertige Level verteilen: Bodenobjekte wandern auf freie Plätze (auch in Bausteinen)
        {
            const items = collectibles.slice().sort((a, b) => a.x - b.x), fixed = items.filter((c, k) => k == 0 || k == items.length - 1),
                movable = items.filter(c => !fixed.includes(c)), first = items[0].x, lastItem = items[items.length - 1],
                free = (x, own = []) => groundSegments.some(sg => x - 14 > sg[0] && x + 14 < sg[1]) && sections.slotOK(x) && !hazards.some(h => Math.abs(h[0] - x) < 30) &&
                    !platforms.some(pl => !own.includes(pl) && pl[1] < GROUND_Y && pl[0] - 20 < x && pl[0] + pl[2] + 20 > x && pl[1] > 100) && !crumblers.some(c => !own.includes(c) && c.x - 20 < x && c.x + c.w + 20 > x) &&
                    !springs.some(sp => !own.includes(sp) && Math.abs(sp.x - x) < 40) && !movingPlatforms.some(m => !own.includes(m) && ( (m.axis == "x" ? m.min - 20 < x && m.max + m.w + 20 > x : Math.abs(m.x - x) < 40))),
                lastSlot = (() => { for (let x = levelWidth - 600; x > levelWidth - 1400; x -= 10) if (free(x)) return x; return lastItem.x })();
            lastItem.x = Math.max(lastItem.x, lastSlot);
            const last = lastItem.x, ideal = (last - first) / Math.max(1, items.length - 1);
            // Dynamische Programmierung: wähle aus allen freien Plätzen die Folge mit möglichst gleichmäßigen Abständen (Abweichung vom Idealabstand quadratisch bestraft)
            const slots = [];
            for (let x = first + 60; x < last - 60; x += 20) slots.push(x);
            movable.forEach(c => slots.push(c.x));
            slots.sort((p, q) => p - q);
            const toGround = c => { // kein Platz für den Hochweg: Stichpunkt wird zum Bodenobjekt, die Aufgänge entfallen
                platforms = platforms.filter(o => !c.parts[0].includes(o)); crumblers = crumblers.filter(o => !c.parts[1].includes(o)); movingPlatforms = movingPlatforms.filter(o => !c.parts[2].includes(o));
                springs = springs.filter(o => !c.parts[3].includes(o)); tokens = tokens.filter(o => !c.parts[4].includes(o));
                c.parts = null; c.y = 132
            };
            const m = movable.length, INF = 1e15, gapCost = g => g < 110 ? 1e9 + (110 - g) * 1e6 : (g - ideal) * (g - ideal);
            let okFor, cost, from, bestA, bestV;
            for (let attempt = 0; attempt < 8; attempt++) {
                okFor = movable.map(c => {
                    const own = c.parts ? c.parts.flat() : [];
                    const f = slots.map(x => free(x, own) && (!c.parts || ([-70, -40, 0, 30].every(o => free(x + o, own)) && !platforms.some(pl => pl[1] < GROUND_Y && !c.parts[0].includes(pl) && pl[0] - 30 < x + 30 && pl[0] + pl[2] + 30 > x - 90))));
                    return f.some(Boolean) ? f : slots.map(x => x == c.x)
                });
                cost = Array.from({ length: m }, () => new Array(slots.length).fill(INF)); from = Array.from({ length: m }, () => new Array(slots.length).fill(-1));
                for (let k = 0; k < m; k++) for (let a = 0; a < slots.length; a++) {
                    if (!okFor[k][a]) continue;
                    if (k == 0) { cost[0][a] = gapCost(slots[a] - first); continue }
                    for (let b = 0; b < a; b++) { if (cost[k - 1][b] >= INF) continue; const v = cost[k - 1][b] + gapCost(slots[a] - slots[b]); if (v < cost[k][a]) { cost[k][a] = v; from[k][a] = b } }
                }
                bestA = -1; bestV = INF;
                for (let a = 0; a < slots.length; a++) if (m && cost[m - 1][a] < INF) { const v = cost[m - 1][a] + gapCost(last - slots[a]); if (v < bestV) { bestV = v; bestA = a } }
                if (bestV < 1e9) break;
                // Abstandsregel nicht einhaltbar: den Hochweg mit dem knappsten Platzangebot zum Bodenobjekt machen und neu rechnen
                const cand = movable.map((c, k) => ({ c, n: okFor[k].filter(Boolean).length })).filter(o => o.c.parts).sort((a, b) => a.n - b.n)[0];
                if (!cand) break;
                toGround(cand.c)
            }
            if (bestA >= 0) for (let k = m - 1, a = bestA; k >= 0; k--) {
                const c = movable[k], x = slots[a], dx = x - c.x;
                if (c.parts) { c.parts[0].forEach(o => o[0] += dx); c.parts[1].forEach(o => o.x += dx); c.parts[2].forEach(o => o.x += dx); c.parts[3].forEach(o => o.x += dx); c.parts[4].forEach(o => o.x += dx) }
                c.x = x; a = from[k][a]
            }
            collectibles.sort((a, b) => a.x - b.x).forEach((c, k) => c.index = k)
        }
    }

    const spawnFirework = (x, y) => {
        const palette = ["#ffd84a", "#ff4d6d", "#38bdf8", "#4ade80", "#ffffff"];
        for (let wave = 0; wave < 3; wave++) {
            setTimeout(() => {
                const ox = x + (Math.random() - 0.5) * 28;
                const oy = y - 10 - wave * 10 + (Math.random() - 0.5) * 10;
                for (let i = 0; i < 22; i++) {
                    const angle = (Math.PI * 2 * i) / 22 + Math.random() * 0.25;
                    const speed = 0.8 + Math.random() * 2.1;
                    particles.push({
                        x: ox,
                        y: oy,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 0.8,
                        life: 28 + (Math.random() * 18 | 0),
                        color: palette[(i + wave) % palette.length]
                    });
                }
            }, wave * 160);
        }
    };

    // Erzeugt genau 1 Geheimraum pro Level auf einer erhöhten Plattform (nie auf dem Boden)
    function buildSecretRooms(levelIndex, seededRandom) {
        secretRooms = [];
        foundSecretsCount = 0;
        const roomName = SECRET_ROOM_NAMES[levelIndex] || "Geheimraum",
            powerPool = Object.keys(POWER_INFO);

        // Geeignete erhöhte Plattformen suchen (y < GROUND_Y), auf denen weder Detail noch Bröckelplattform sitzt
        let elevatedPlatforms = platforms.filter(p =>
            p[1] < GROUND_Y &&
            p[0] > 240 &&
            p[0] + p[2] < levelWidth - 460 &&
            !(sections && sections.isReserved(p[0], p[0] + p[2], 30)) &&
            !collectibles.some(c => Math.abs(c.x - (p[0] + p[2] / 2)) < 45)
        );

        // Falls nötig, eigene erhöhte Geheimraum-Plattform anlegen
        let targetPlatform;
        if (elevatedPlatforms.length > 0) {
            const pickIdx = Math.floor(elevatedPlatforms.length * .55 + (seededRandom() - .5) * Math.min(2, elevatedPlatforms.length * .4));
            targetPlatform = elevatedPlatforms[Math.max(0, Math.min(elevatedPlatforms.length - 1, pickIdx))];
        } else {
            const fallbackX = Math.round(levelWidth * .5 / TILE_SIZE) * TILE_SIZE;
            targetPlatform = [fallbackX, 110, 64];
            platforms.push(targetPlatform);
        }

        // Plattform bei Bedarf verbreitern, damit der Geheimraum bequem darauf Platz findet
        const minRoomPlatformW = 76;
        if (targetPlatform[2] < minRoomPlatformW) {
            targetPlatform[2] = minRoomPlatformW;
        }

        const platX = targetPlatform[0],
            platY = targetPlatform[1],
            platW = targetPlatform[2],
            roomH = 38,
            roomTop = Math.max(24, platY - roomH),
            actualRoomH = platY - roomTop,
            wallW = 8,
            wallX = platX + 4,
            roomStartX = wallX + wallW,
            roomW = Math.max(48, platW - wallW - 6),
            roomEndX = roomStartX + roomW;

        const roomTokens = [];
        for (let t = 0; t < 3; t++) {
            roomTokens.push({
                x: roomStartX + 12 + t * Math.max(12, Math.floor((roomW - 24) / 2)),
                y: platY - 10 - (t === 1 ? 5 : 0),
                collected: 0
            });
        }

        const powerType = powerPool[(levelIndex + (seededRandom() * 4 | 0)) % powerPool.length],
            roomPickup = {
                x: roomEndX - 12,
                y: platY - 14,
                type: powerType,
                collected: 0
            },
            roomCup = {
                x: roomStartX + Math.round(roomW * .48),
                y: platY - 8,
                collected: 0
            };

        secretRooms.push({
            index: 0,
            name: roomName,
            platformY: platY,
            wallX,
            wallW,
            wallTop: roomTop,
            wallH: actualRoomH,
            roomX: roomStartX,
            roomY: roomTop,
            roomW,
            roomH: actualRoomH,
            roomEndX,
            unlocked: 0,
            discovered: 0,
            tokens: roomTokens,
            relic: { x: roomStartX + 8, y: platY - 24, collected: 0 },
            pickup: roomPickup,
            cup: roomCup,
            // Verstecktes Ticket (nur in Level 2): schaltet das Bonuslevel „Faultierhaus“ frei
            key: LEVEL_THEMES.some(levelTheme => levelTheme.bonus && levelTheme.unlockedIn == levelIndex) ? { x: roomStartX + Math.round(roomW * .6), y: platY - 27, collected: 0, target: LEVEL_THEMES.findIndex(levelTheme => levelTheme.bonus && levelTheme.unlockedIn == levelIndex) } : null
        });
    }

    // Aktualisiert den Plattform-Geheimraum: Schloss durch Berührung öffnen und nach dem Öffnen Innen-Items einsammeln
    function updateSecretRooms() {
        for (const room of secretRooms) {
            // Schloss öffnet sich, sobald Kai auf der Plattform an die unsichtbare Geheimstelle herantritt
            if (!room.unlocked) {
                const touchingTrigger = player.x + 10 >= room.wallX - 2 &&
                    player.x <= room.wallX + room.wallW + 4 &&
                    player.y + PLAYER_HEIGHT >= room.platformY - 22 &&
                    player.y + PLAYER_HEIGHT <= room.platformY + 4;
                if (touchingTrigger) {
                    room.unlocked = 1;
                    room.discovered = 1;
                    foundSecretsCount++;
                    const bonus = awardPoints(150);
                    fx.shake = 4;
                    burst(room.wallX + room.wallW / 2, room.platformY - 16, ["#ffd84a", "#00f0ff", "#ffffff"], 18, 2.2);
                    spawnFloatingText(room.wallX - 18, room.wallTop - 8, room.name + "! +" + bonus);
                    showBanner("Geheimraum entdeckt: " + room.name + "!", 2400);
                }
                continue;
            }

            // Decke der geöffneten Geheimkammer begrenzt den Raum nach oben
            if (player.vy < 0 && player.x + 10 > room.roomX && player.x < room.roomEndX && player.y <= room.roomY + 4 && player.y >= room.roomY - 4) {
                player.y = room.roomY + 4;
                player.vy = 0;
            }

            // Token im Geheimraum einsammeln
            for (const token of room.tokens) {
                if (!token.collected && overlaps(token.x - 4, token.y - 4, 8, 8)) {
                    token.collected = 1;
                    const pts = awardPoints(25);
                    spawnFloatingText(token.x - 6, token.y - 6, "+" + pts);
                    burst(token.x, token.y, ["#ffd84a", "#fff"], 6, 1.2);
                }
            }

            // Relikt des Levels (zählt für die Medaille, wird beim Levelende gespeichert)
            if (room.relic && !room.relic.collected && overlaps(room.relic.x - 6, room.relic.y - 7, 12, 14)) {
                room.relic.collected = 1; levelStats.relic = 1;
                const pts = awardPoints(250);
                fx.shake = 3; fx.flash = 0; sfx.play("powerup");
                spawnFirework(room.relic.x, room.relic.y);
                spawnFloatingText(room.relic.x - 30, room.relic.y - 14, (RELICS[currentLevelIndex] || RELICS[0])[0] + "! +" + pts);
                showBanner("Relikt gefunden: " + (RELICS[currentLevelIndex] || RELICS[0])[0] + "!", 2800)
            }

            // Power-up im Geheimraum einsammeln
            if (!room.pickup.collected && overlaps(room.pickup.x - 6, room.pickup.y - 6, 12, 12)) {
                room.pickup.collected = 1;
                powers[room.pickup.type] = POWER_INFO[room.pickup.type][3];
                spawnFloatingText(room.pickup.x - 20, room.pickup.y - 8, POWER_INFO[room.pickup.type][2] + "!");
                burst(room.pickup.x, room.pickup.y, [POWER_INFO[room.pickup.type][1], "#fff"], 12, 1.8);
            }

            // Kaffeebecher im Geheimraum einsammeln
            if (!room.cup.collected && overlaps(room.cup.x - 2, room.cup.y - 2, 11, 10)) {
                room.cup.collected = 1;
                if (hearts < 3) {
                    hearts++;
                    spawnFloatingText(room.cup.x, room.cup.y - 6, "+1 Motivation");
                } else {
                    const pts = awardPoints(50);
                    spawnFloatingText(room.cup.x, room.cup.y - 6, "+" + pts + " Kaffee!");
                }
            }

            // Versteckter Fund (Ticket bzw. Transparent): schaltet ein Geheimlevel frei
            if (room.key && !room.key.collected && overlaps(room.key.x - 6, room.key.y - 5, 12, 10)) {
                room.key.collected = 1;
                secretKeys[room.key.target] = 1;
                const pts = awardPoints(200);
                fx.shake = 3;
                sfx.play("powerup");
                spawnFirework(room.key.x, room.key.y);
                spawnFloatingText(room.key.x - 30, room.key.y - 12, "Geheimer Fund! +" + pts);
                showBanner(LEVEL_THEMES[room.key.target].keyBanner, 3600);
            }
        }
    }

    // Erzeugt nach dem Besiegen eines Fusionsteilers zwei kleine, flinke Ableger
    function spawnSplitChildren(parentEnemy) {
        const childType = ENEMY_TYPES.find(t => t.isSplitChild);
        if (!childType) return;
        const segment = getGroundSegmentAt(parentEnemy.x + 8),
            segMin = segment ? segment[0] + 6 : Math.max(20, parentEnemy.x - 90),
            segMax = segment ? segment[1] - 6 : Math.min(levelWidth - 20, parentEnemy.x + 106),
            childWidth = getEnemyWidth(childType),
            childHeight = getEnemyHeight(childType);
        [-1, 1].forEach((dir, idx) => {
            const spawnX = Math.max(segMin, Math.min(segMax - childWidth, parentEnemy.x + dir * 10)),
                minX = Math.max(segMin, spawnX - 65),
                maxX = Math.min(segMax, spawnX + 65 + childWidth);
            enemies.push({
                type: childType,
                x: spawnX,
                minX,
                maxX: Math.max(minX + childWidth + 12, maxX),
                direction: dir,
                y: Math.min(GROUND_Y - childHeight, parentEnemy.y + 4),
                vy: -3.2 - idx * .6,
                hopCooldown: 22 + idx * 14,
                hp: childType.maxHp,
                isAlive: 1,
                invulnerableTimer: 12,
                phase: frameTick * .1 + idx * 2
            });
        });
        spawnFloatingText(parentEnemy.x - 8, parentEnemy.y - 10, "Teilung!");
    }

    // Tötet einen Gegner ohne Stomp (z. B. durch den KI-Assistenten)
    function killEnemy(enemy, silentPoints) {
        sfx.play("enemyDie", enemy.x);
        enemy.isAlive = 0;
        addDeath(enemy);
        if (enemy.type.splitsOnDeath) spawnSplitChildren(enemy);
        if (silentPoints) return;
        const points = awardPoints(enemy.type.points || 100);
        spawnFloatingText(enemy.x, enemy.y - 10, "+" + points + " Pkt.")
    }

    /* ===== Neue Bewegungen: Rutschen, Abrollen, Bodenstampfer ===== */
    // Über dem geduckten Kai ist kein Platz zum Aufstehen (niedrige Durchgänge)
    function blockedAbove() {
        return blocks.some(b => !b.open && player.x + 10 > b.x && player.x < b.x + b.w && b.y + b.h > player.y && b.y + b.h <= player.y + 10)
    }
    function updateMoves(wasOnGround, moveInput) {
        const tap = inputState.downTap > 0;
        if (inputState.downTap > 0) inputState.downTap--;
        if (wasOnGround && player.pound) player.pound = 0;
        // Rutschen: am Boden in Bewegung „runter“ drücken
        if (wasOnGround && tap && !player.slide && (Math.abs(player.vx) > .8 || moveInput)) {
            player.slide = 30; player.slideDir = moveInput || (player.vx > 0 ? 1 : -1); player.roll = 0; inputState.downTap = 0;
            sfx.play("slide", player.x); burst(player.x + 5, player.y + PLAYER_HEIGHT, ["#d8d0c0", "#9aa0a8"], 6, .9)
        }
        // Bodenstampfer: in der Luft „runter“
        else if (!wasOnGround && tap && !player.pound) {
            player.pound = 1; player.slide = 0; player.vy = 0; inputState.downTap = 0;
            sfx.play("poundStart", player.x)
        }
        if (player.slide > 0) {
            if (moveInput && moveInput != player.slideDir && player.slide < 22) player.slideDir = moveInput;
            const downhill = sections && sections.downhill(player.slideDir);
            if (downhill && inputState.down) player.slide = Math.max(player.slide, 8);
            player.slide--;
            if (player.slide <= 0 && blockedAbove()) player.slide = 1; // unter niedrigen Durchgängen geduckt bleiben
            if (player.slide <= 0) player.roll = 0;
            const speed = player.roll ? Math.max(1.7, Math.abs(player.vx)) : 1.3 + Math.min(1.7, player.slide / 30 * 1.9) + (downhill ? .9 : 0);
            player.vx = player.slideDir * speed;
            player.direction = player.slideDir;
            if (wasOnGround && frameTick % 3 == 0) burst(player.x + 5 - player.slideDir * 4, player.y + PLAYER_HEIGHT - 1, ["#d8d0c0", "#9aa0a8"], 1, .5)
        }
    }
    function afterLanding(wasOnGround, impactVy) {
        if (!player.onGround) return;
        if (player.pound) {
            player.pound = 0;
            fx.shake = 7; fx.hitStop = 3;
            sfx.play("pound", player.x);
            const cx = player.x + 5, feet = player.y + PLAYER_HEIGHT;
            burst(cx, feet, ["#ffffff", "#d8d0c0", "#ffd84a"], 18, 2.2);
            burst(cx - 12, feet, ["#d8d0c0", "#9aa0a8"], 8, 1.6); burst(cx + 12, feet, ["#d8d0c0", "#9aa0a8"], 8, 1.6); // Staubring
            for (const enemy of enemies)
                if (enemy.isAlive && !enemy.hanging && !enemy.type.canFly && Math.abs(enemy.x + 8 - cx) < 48 && Math.abs(enemy.y + 16 - feet) < 14) {
                    bumpCombo();
                    const points = awardPoints((enemy.type.points || 100) * Math.min(5, fx.combo));
                    killEnemy(enemy, 1); spawnFloatingText(enemy.x, enemy.y - 12, "Schockwelle! +" + points)
                }
            for (const crumbler of crumblers) if (crumbler.state < 2 && Math.abs(crumbler.y - feet) < 2 && crumbler.x < cx + 10 && crumbler.x + crumbler.w > cx - 10) { crumbler.state = 2; crumbler.timer = 0 }
            if (boss && boss.isAlive && boss.active && Math.abs(boss.x + boss.w / 2 - cx) < 60 && boss.y + boss.h >= feet - 4) { boss.stun = Math.max(boss.stun || 0, 110); spawnFloatingText(boss.x, boss.y - 12, "Benommen!") }
            if (sections) sections.pound(cx, feet);
            return
        }
        // Abrollen: harte Landung in voller Fahrt wird zur Rolle, die Geschwindigkeit bleibt erhalten
        if (!wasOnGround && impactVy > 4.4 && Math.abs(player.vx) > 1.2 && !player.slide) {
            player.slide = 16; player.roll = 1; player.slideDir = player.vx > 0 ? 1 : -1;
            sfx.play("roll", player.x)
        }
    }
    // Schaden am Boss (Stampfer, Kiste, zurückgerolltes Fass …): gleiche Wirkung wie ein Stomp
    function hurtBoss(label) {
        if (!boss || !boss.isAlive || boss.inv > 0) return 0;
        boss.hp--;
        sfx.play("bossHit");
        boss.inv = 45;
        bumpCombo();
        fx.hitStop = 5;
        fx.shake = 6;
        burst(boss.x + boss.w / 2, boss.y + 6, [BOSSES[currentLevelIndex][3], "#fff"], 12, 2);
        if (boss.hp < 1) {
            boss.isAlive = 0;
            sfx.play("bossDefeat");
            const points = awardPoints(500 * Math.min(5, Math.max(1, fx.combo)));
            fx.shake = 14;
            burst(boss.x + boss.w / 2, boss.y + boss.h / 2, [BOSSES[currentLevelIndex][2], BOSSES[currentLevelIndex][3], "#fff"], 40, 3);
            spawnFloatingText(boss.x, boss.y - 14, "+" + points + " Pkt.");
            showBanner(currentLevelIndex == LEVEL_COUNT - 1 ? "B.I.F.F. fährt herunter! Die Zeitmaschine ist bereit." : getBossLabel(currentLevelIndex) + " besiegt! Die Tür ist frei.", 2500)
        } else spawnFloatingText(boss.x, boss.y - 10, label || "Autsch!");
        return 1
    }

    // Aktualisiert Mini-Boss, Mechaniken, Power-ups, NPCs und Effekte (wird von updateGame aufgerufen)
    function updateExtras(previousBottom, wasOnGround, impactVy) {
        if (player.onGround && !wasOnGround && impactVy > 2.5) sfx.play("land");
        if (player.onGround && !wasOnGround && impactVy > 2.5) { // Landestaub wächst mit der Aufprallstärke; harte Landung gibt einen kurzen Kamera-Ruck
            burst(player.x + 5, player.y + PLAYER_HEIGHT, ["#bbb", "#888"], 5 + Math.min(9, impactVy * 1.4 | 0), .8 + Math.min(.8, impactVy * .08));
            if (impactVy > 5.2 && !player.pound) fx.shake = Math.max(fx.shake, 2)
        }
        if (saveData.look == "platin" && lookUnlocked(LOOKS[4]) && frameTick % 3 == 0 && (player.vx || !player.onGround)) burst(player.x + 5 - player.direction * 3, player.y + 10, ["#00f0ff", "#ffffff", "#9db4ff"], 1, .5);
        if (powers.turbo > 0 && frameTick % 4 == 0 && player.vx) burst(player.x + 5, player.y + 15, ["#ff8a1f", "#ffd33d"], 2, .6);
        for (const key in powers) if (powers[key] > 0 && key != "helm") {
            powers[key]--;
            if (powers[key] == 90 || powers[key] == 60 || powers[key] == 30) sfx.play("warn") // Auslaufwarnung: drei kurze Ticks
        }
        if (fx.comboTimer > 0 && --fx.comboTimer == 0) fx.combo = 0;
        // Geheimraum aktualisieren
        updateSecretRooms();
        // Level-Mechaniken
        for (const laser of lasers) if (hazardCycle(laser.x, 240, 120, 170) == 2 && overlaps(laser.x, 0, 4, GROUND_Y)) damagePlayer();
        for (const pendulum of pendulums) { const position = pendulumPosition(pendulum); if (overlaps(position[0] - 6, position[1] - 6, 12, 12)) damagePlayer() }
        for (const fence of fences) if (hazardCycle(fence.x, 200, 100, 130) == 2 && overlaps(fence.x, GROUND_Y - 22, fence.w, 22)) damagePlayer();
        if (currentLevelIndex == 4 && frameTick % 600 == 420) { spawnFloatingText(player.x - 10, player.y - 20, "Windböe!"); sfx.play("gust") }
        if (currentLevelIndex == 1 && frameTick % 700 == 5) { fx.lightning = 4; sfx.play("thunder") }
        updateEvents();
        // Easter Egg: Wer lange nichts tut, schläft ein
        if (inputState.left || inputState.right || jumpBufferFrames > 0 || !player.onGround) idleFrames = 0; else idleFrames++;
        if (idleFrames > 540 && idleFrames % 100 == 0) spawnFloatingText(player.x + 8, player.y - 6, "Zzz…");
        if (idleFrames == 1500 && !idleHinted) { idleHinted = 1; showBanner("KAI ist eingeschlafen. Willkommen im Faultierhaus!", 3000) }
        // Power-ups
        for (const pickup of pickups)
            if (!pickup.collected && overlaps(pickup.x - 6, pickup.y - 6, 12, 12)) {
                pickup.collected = 1;
                sfx.play("powerup");
                if (pickup.type == "duck") { // Easter Egg: Debug-Ente (Rechenzentrum)
                    spawnFloatingText(pickup.x - 30, pickup.y - 10, "Debug-Ente! +" + awardPoints(500));
                    showBanner("Debug-Ente gefunden! Sie hört geduldig zu – und findet den Fehler trotzdem nicht.", 3600);
                    burst(pickup.x, pickup.y, ["#ffd84a", "#ff9a1f", "#fff"], 16, 2)
                } else {
                    powers[pickup.type] = POWER_INFO[pickup.type][3];
                    spawnFloatingText(pickup.x - 20, pickup.y - 8, POWER_INFO[pickup.type][2] + "!");
                    burst(pickup.x, pickup.y, [POWER_INFO[pickup.type][1], "#fff"], 12, 1.8)
                }
            }
        if (powers.bot > 0) {
            bot.x += (player.x - 14 * player.direction - bot.x) * .08;
            bot.y += (player.y - 12 + Math.sin(frameTick / 10) * 3 - bot.y) * .1;
            if (frameTick % 70 == 0) {
                const target = enemies.filter(enemy => enemy.isAlive && !enemy.hanging && Math.abs(enemy.x - player.x) < 150).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
                if (target) {
                    pings.push({ x1: bot.x + 4, y1: bot.y + 4, x2: target.x + 8, y2: target.y + 8, life: 8 });
                    if (--target.hp < 1) killEnemy(target); else spawnFloatingText(target.x, target.y - 4, "Ping!")
                }
            }
        }
        // NPCs
        for (const npc of npcs) if (!npc.met && Math.abs(npc.x - player.x) < 60) {
            npc.met = 1;
            sfx.play("npc");
            awardPoints(50);
            spawnFloatingText(npc.x - 10, GROUND_Y - 40, "+50 Smalltalk")
        }
        // Mini-Boss
        if (boss && boss.isAlive) {
            if (!boss.active && player.x > boss.x - 330) {
                boss.active = 1;
                sfx.play("bossIntro");
                showBanner(getBossLabel(currentLevelIndex) + ": " + BOSSES[currentLevelIndex][0] + "!", 2500)
            }
            if (boss.active) {
                const diff = getDiff();
                const phase = boss.hp <= 1 ? 3 : boss.hp <= Math.ceil(boss.maxHp * .6) ? 2 : 1;
                if (currentLevelIndex == PROTEST_LEVEL && phase >= 2 && events.heat <= 0 && frameTick % 420 == 0) { // Klimawandel heizt ein
                    events.heat = 240;
                    sfx.play("gust");
                    spawnFloatingText(player.x - 20, player.y - 26, "Hitzewelle!")
                }
                if (sections) sections.bossTick(boss, phase);
                if (boss.stun > 0) {
                    boss.stun--;
                    boss.vy += .25; boss.y = Math.min(GROUND_Y - boss.h, boss.y + boss.vy); if (boss.y >= GROUND_Y - boss.h) boss.vy = 0;
                    if (frameTick % 8 == 0) burst(boss.x + boss.w / 2, boss.y - 4, ["#ffd84a", "#fff"], 1, .6)
                } else {
                boss.dir = player.x + 5 < boss.x + boss.w / 2 ? -1 : 1;
                boss.x = Math.max(boss.minX, Math.min(boss.maxX, boss.x + boss.dir * (.4 + .3 * phase) * diff.enemySpeedMult * getSlowFactor()));
                boss.vy += .25;
                boss.y += boss.vy;
                if (boss.y >= GROUND_Y - boss.h) {
                    boss.y = GROUND_Y - boss.h;
                    boss.vy = 0;
                    if (phase > 1 && --boss.jumpTimer <= 0) { boss.vy = -5; boss.jumpTimer = 110 - phase * 20 }
                }
                if (--boss.shotTimer <= 0) {
                    boss.shotTimer = Math.max(45, Math.round((130 - phase * 25) * diff.shootCooldownMult * (currentLevelIndex == LEVEL_COUNT - 1 ? .85 : 1)));
                    sfx.play("bossShot", boss.x);
                    for (const vy of phase == 3 ? [-2.4, -1.4, -.4] : [-1.4]) bossShots.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h * .3, vx: boss.dir * (1.2 + .3 * phase) * diff.projectileSpeedMult, vy })
                }
                }
                if (boss.inv > 0) boss.inv--;
                else if (overlaps(boss.x + 2, boss.y + 2, boss.w - 4, boss.h - 2)) {
                    if (player.vy > 0 && previousBottom <= boss.y + 10) {
                        const pounded = player.pound;
                        player.pound = 0;
                        boss.wasStunned = boss.stun > 0;
                        if (boss.armored && !pounded) { sfx.play("locked", boss.x); spawnFloatingText(boss.x, boss.y - 10, "Gepanzert! Stampfen!"); boss.inv = 20 }
                        else {
                            hurtBoss(pounded ? "Volltreffer!" : "Autsch!");
                            if (pounded && boss.isAlive && boss.wasStunned && boss.motif != "pound") { boss.inv = 0; hurtBoss("Doppelt!") } // Stampfer auf einen benommenen Boss zählt doppelt
                        }
                        player.vy = jumpHeld ? -BOSS_STOMP_BOUNCE_HELD : -BOSS_STOMP_BOUNCE;
                    } else if (player.slide > 0 && (boss.stun > 0 || boss.tired > 0)) { // Rutschtritt gegen benommene oder erschöpfte Bosse
                        hurtBoss("Rutschtritt!"); player.slide = 0; player.vx = -player.slideDir * 2; player.vy = -2.5
                    } else damagePlayer()
                }
            }
        }
        for (const shot of bossShots) {
            shot.x += shot.vx;
            shot.y += shot.vy;
            shot.vy += .06;
            if (overlaps(shot.x - 3, shot.y - 3, 6, 7)) { shot.dead = 1; damagePlayer() }
            if (shot.y > GROUND_Y) shot.dead = 1
        }
        bossShots = bossShots.filter(shot => !shot.dead && Math.abs(shot.x - player.x) < 400);
        deaths = deaths.filter(death => ++death.t < 30);
        pings = pings.filter(ping => --ping.life > 0)
    }

    // Generiert prozedural Bodenabschnitte, Plattformen, Sammelobjekte, Gegner, Gefahren und Checkpoints
    function buildLevel(levelIndex) {
        currentLevelIndex = levelIndex;
        const theme = LEVEL_THEMES[levelIndex],
            seededRandom = createSeededRng(levelIndex ? (levelIndex - 1) * 977 + 13 : 1899),
            isPastLevel = levelIndex == 0,
            isFinalLevel = levelIndex == LEVEL_COUNT - 1,
            difficulty = levelIndex == PROTEST_LEVEL ? 3 : levelIndex == CHRISTMAS_LEVEL || levelIndex == FASTNACHT_LEVEL ? 2 : levelIndex == BONUS_LEVEL ? 1 : Math.max(0, levelIndex - 1);
        let bulletCount = Math.floor(PILLARS[levelIndex].bullets * DIFFICULTIES[currentDifficultyKey].bulletMult);
        
        // Mit Abschnitts-Bausteinen ist das prozedurale Füllmaterial kürzer; die Bausteine kommen anschließend hinzu
        levelWidth = usesSections(levelIndex) ? Math.max(1800, 800 + bulletCount * 110) : 1500 + bulletCount * 420;
        enemyProjectiles = [];
        blocks = [];
        if (sections) sections.reset();

        // Rhythmus: Die Abstände zwischen den Items schwanken (0,8x bis 1,2x); erstes und letztes Item bleiben fest bei 520 px bzw. levelWidth - 520
        const collectibleXPositions = [],
            spacingWeights = Array.from({ length: Math.max(0, bulletCount - 1) }, () => .8 + seededRandom() * .4),
            spacingTotal = spacingWeights.reduce((sum, weight) => sum + weight, 0) || 1;
        let spacingSum = 0;
        for (let index = 0; index < bulletCount; index++) {
            collectibleXPositions.push(Math.round((520 + (levelWidth - 1040) * spacingSum / spacingTotal) / TILE_SIZE) * TILE_SIZE);
            spacingSum += spacingWeights[index] || 0
        }
        // Intensität je Item-Abschnitt: 0 = ruhig (weniger Gegner, keine Hindernisse), 1 = normal, 2 = fordernd (mehr Gegner).
        // Die ersten beiden Items und das letzte bleiben normal; im Schnitt ist der Zyklus ausgeglichen (so viel ruhig wie fordernd).
        const intensityCycle = [1, 2, 0, 1, 2, 1, 0, 2],
            itemIntensity = index => index <= 1 || index >= bulletCount - 1 ? 1 : intensityCycle[(index + levelIndex * 3) % intensityCycle.length],
            isCalmAt = x => collectibleXPositions.some((itemX, index) => itemX <= x && (index >= bulletCount - 1 || collectibleXPositions[index + 1] > x) && itemIntensity(index) == 0);

        gaps = [];
        movingPlatforms = [];
        crumblers = [];
        springs = [];
        tokens = [];
        let gapIndex = 0,
            wideGapCount = 0;
        const routeGaps = [], routeEnemySpots = [], basePlatforms = [];
        const ferryEvery = levelIndex < 2 ? 3 : 2;
        // Abgrund-Breiten wachsen mit dem Schwierigkeitsgrad des Levels (max. Sprungweite ca. 65 px bei normalem Tempo)
        const normalGapWidths = difficulty <= 0 ? [32, 40, 40, 48] : difficulty <= 2 ? [32, 40, 48, 48] : [32, 40, 48, 56],
            ferryGapWidths = [112, 120, 136], liftGapWidths = [84, 90, 100];
        const routeTarget = ROUTE_COUNT[levelIndex] || 0, routeIntervals = bulletCount - 1;
        for (let k = 0; k < routeTarget && routeIntervals > 0; k++) {
            const slot = Math.min(routeIntervals - 1, Math.floor((k + .5) * routeIntervals / routeTarget)),
                a = collectibleXPositions[slot], b = collectibleXPositions[slot + 1], width = 170 + (k % 3) * 30,
                start = Math.round(((a + b) / 2 - width / 2) / TILE_SIZE) * TILE_SIZE;
            if (start >= a + 150 && start + width <= b - 150 && !routeGaps.some(gap => gap[0] < start + width + 130 && gap[1] > start - 130)) routeGaps.push([start, start + width])
        }
        for (let x = 640; x < levelWidth - 560; x += 380 + (seededRandom() * 220 | 0)) {
            const gapStart = Math.round(x / TILE_SIZE) * TILE_SIZE,
                isWide = gapIndex % ferryEvery == ferryEvery - 1,
                isVertical = isWide && levelIndex >= 2 && wideGapCount % 2 == 1,
                gapWidth = !isWide ? normalGapWidths[seededRandom() * normalGapWidths.length | 0] : isVertical ? liftGapWidths[seededRandom() * liftGapWidths.length | 0] : ferryGapWidths[seededRandom() * ferryGapWidths.length | 0];
            if (!collectibleXPositions.some(itemX => itemX > gapStart - 110 && itemX < gapStart + gapWidth + 70) && !routeGaps.some(gap => gap[0] < gapStart + gapWidth + 130 && gap[1] > gapStart - 130)) {
                gaps.push([gapStart, gapStart + gapWidth]);
                if (isWide) {
                    wideGapCount++;
                    if (isVertical) {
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
        routeGaps.forEach(gap => gaps.push(gap));
        gaps.sort((g1, g2) => g1[0] - g2[0]);
        const wideGaps = gaps.filter(gap => gap[1] - gap[0] > 60);

        groundSegments = [];
        let segmentStart = 0;
        gaps.forEach(gap => {
            groundSegments.push([segmentStart, gap[0]]);
            segmentStart = gap[1]
        });
        groundSegments.push([segmentStart, levelWidth]);

        platforms = groundSegments.map(segment => [segment[0], GROUND_Y, segment[1] - segment[0]]);
        const basePlatformHeights = [116, 110, 114, 110, 116, 112];
        for (let index = 0; 140 + index * 230 < levelWidth - 300; index++) {
            // Rhythmus: leicht versetzte Abstände und gelegentlich eine Pause ohne Plattform
            const platformX = 140 + index * 230 + ((index * 3 + levelIndex * 2) % 5 - 2) * 14;
            if ((index * 3 + levelIndex) % 5 == 4) continue;
            if (!wideGaps.some(gap => platformX < gap[1] + 10 && platformX + 56 > gap[0] - 10)) { platforms.push([platformX, basePlatformHeights[index % 6], 40 + (index % 3) * 8]); basePlatforms.push(platforms[platforms.length - 1]) }
        }

        // Plattform-Routen über breiten Abgründen: Kai muss hier auf den Plattformen laufen. Abstände bleiben sprungbar (Lücke 20-28 px, Höhenwechsel max. ~18 px)
        const routeHeights = [126, 114, 102, 114, 124, 110],
            routeSpecials = theme.platSpecial || [];
        routeGaps.forEach((gap, gapNo) => {
            let x = gap[0] - 6, i = 0;
            for (;;) {
                let w = 40 + ((i + gapNo) % 3) * 8;
                const isLast = x + w >= gap[1] + 6;
                if (isLast) w = Math.max(32, gap[1] + 12 - x);
                const y = routeHeights[(i + (gapNo % 2) * 4) % routeHeights.length],
                    special = !isLast && i > 0 && i % 3 == 1 && routeSpecials.length ? routeSpecials[(gapNo + i) % routeSpecials.length] : "p";
                let platform = [x, y, w, special == "hot" ? "hot" : "p"];
                if (special == "crumble") crumblers.push({ x, y, w, state: 0, timer: 0, styled: 1 });
                else platforms.push(platform);
                tokens.push({ x: x + w / 2, y: y - 14, collected: 0 });
                if (levelIndex >= 4 && special == "p" && !isLast && i > 0 && w >= 56 && gapNo % 2 == 0) routeEnemySpots.push(platform);
                if (isLast) break;
                x += w + 20 + ((i * 7 + gapNo) % 3) * 4;
                i++
            }
        });

        const highPatterns = [[0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [0, 1, 1, 0, 0, 1]],
            highPattern = highPatterns[levelIndex % highPatterns.length];
        collectibles = collectibleXPositions.map((x, index) => {
            const isHigh = index > 0 && index < bulletCount - 1 && highPattern[index % highPattern.length] == 1;
            const mark = [platforms.length, crumblers.length, movingPlatforms.length, springs.length, tokens.length];
            if (isHigh) {
                // Fünf Aufgänge zum hohen Stichpunkt, wechselnd je Level und Position (statt immer derselben Zweierstufe)
                const top = (px, w) => difficulty >= 2 ? crumblers.push({ x: px, y: 84, w, state: 0, timer: 0 }) : platforms.push([px, 84, w]);
                switch ((index * 3 + levelIndex) % 5) {
                    case 0: platforms.push([x - 30, 116, 40]); top(x - 10, 44); break;                                   // Zweierstufe
                    case 1: platforms.push([x + 18, 116, 44]); top(x - 26, 48); break;                                   // gespiegelt: erst rechts hoch, dann zurück
                    case 2: platforms.push([x - 70, 126, 28], [x - 38, 106, 28]); top(x - 6, 34); break;                 // dreistufige Treppe
                    case 3: movingPlatforms.push({ x: x - 56, y: 138, w: 34, axis: "y", min: 80, max: 138, speed: .55, dir: -1, dx: 0, dy: 0 }); top(x - 14, 34); break; // Hebebühne
                    default: springs.push({ x: x - 48, cooldown: 0, anim: 0 }); top(x - 12, 40); tokens.push({ x: x - 40, y: 60, collected: 0 }, { x: x - 26, y: 52, collected: 0 }) // Sprungfeder
                }
            }
            return {
                x,
                y: isHigh ? 68 : 132,
                index,
                collected: 0,
                parts: isHigh ? [platforms.slice(mark[0]), crumblers.slice(mark[1]), movingPlatforms.slice(mark[2]), springs.slice(mark[3]), tokens.slice(mark[4])] : null
            }
        });

        if (levelIndex == 3) { // Easter Egg: Treppe zur Debug-Ente (die Ente selbst wird weiter unten platziert)
            [[330, 120], [376, 98], [422, 76], [468, 54]].forEach(step => { platforms.push([step[0], step[1], 28, "p"]); tokens.push({ x: step[0] + 14, y: step[1] - 14, collected: 0 }) });
            platforms = platforms.filter(platform => !(basePlatforms.includes(platform) && platform[0] < 510 && platform[0] + platform[2] > 316))
        }
        enemies = [];
        const spawnEnemy = (enemyTypeIndex, centerX, patrolHalfWidth) => {
            const segment = getGroundSegmentAt(centerX);
            if (!segment) return;
            const enemyType = ENEMY_TYPES[enemyTypeIndex],
                width = getEnemyWidth(enemyType),
                height = getEnemyHeight(enemyType),
                minX = Math.max(segment[0] + 8, centerX - patrolHalfWidth),
                maxX = Math.min(segment[1] - 8, centerX + patrolHalfWidth + width);
            if (maxX - minX < width + 20) return;
            enemies.push({
                type: enemyType,
                x: minX,
                minX,
                maxX,
                direction: 1,
                y: enemyType.canFly ? 98 + (seededRandom() * 14 | 0) : GROUND_Y - height,
                vy: 0,
                hopCooldown: 30 + (seededRandom() * 60 | 0),
                shootTimer: 75 + (seededRandom() * 70 | 0),
                gustTimer: 80 + (seededRandom() * 80 | 0),
                gustActive: 0,
                hp: enemyType.maxHp,
                isAlive: 1,
                invulnerableTimer: 0,
                phase: seededRandom() * 6
            })
        };

        // Gegner, die auf einer Plattform patrouillieren (floor = Höhe der Plattform)
        const spawnPlatformEnemy = (enemyTypeIndex, platform) => {
            const enemyType = ENEMY_TYPES[enemyTypeIndex], width = getEnemyWidth(enemyType), height = getEnemyHeight(enemyType);
            if (enemyType.canFly || platform[2] < width + 24) return;
            enemies.push({
                type: enemyType, x: platform[0] + 4, minX: platform[0] + 2, maxX: platform[0] + platform[2] - 2, direction: 1,
                y: platform[1] - height, floor: platform[1], vy: 0, hopCooldown: 40 + (seededRandom() * 60 | 0), shootTimer: 99, gustTimer: 99, gustActive: 0,
                hp: enemyType.maxHp, isAlive: 1, invulnerableTimer: 0, phase: seededRandom() * 6
            })
        };

        const getLevelSpecialEnemyIndex = (idx, rngVal) => {
            if (levelIndex === 0) return rngVal < .65 ? 8 : 11;
            if (isFinalLevel) {
                if (idx % 3 === 0) return 9;
                return rngVal < .55 ? 7 : 8;
            }
            if (levelIndex === PROTEST_LEVEL) return rngVal < .6 ? FLUGBLATT : 8;
            if (levelIndex === CHRISTMAS_LEVEL) return rngVal < .6 ? WICHTEL : (idx % 2 ? 8 : 11);
            if (levelIndex === FASTNACHT_LEVEL) return rngVal < .6 ? SCHWELLKOPP : (idx % 2 ? 8 : 11);
            if (rngVal < .45) return 7;
            if (levelIndex === 1 || levelIndex === 2) return 8;
            if (levelIndex === 4 || levelIndex === 6) return 11;
            return idx % 2 === 0 ? 8 : 11;
        };

        collectibleXPositions.forEach((x, index) => {
            let enemyTypeIndex;
            if (isPastLevel) {
                enemyTypeIndex = Math.floor(seededRandom() * 3);
            } else if (isFinalLevel) {
                enemyTypeIndex = (index === bulletCount - 1) ? 5 : (index % 2 === 0 ? 9 : 7);
            } else {
                enemyTypeIndex = levelIndex === PROTEST_LEVEL ? [3, 0, 1, 2, 6][index % 5] : levelIndex === FASTNACHT_LEVEL ? [SCHWELLKOPP, 0, 1, SCHWELLKOPP, 3, 2][index % 6] : levelIndex === CHRISTMAS_LEVEL ? [WICHTEL, 0, 1, WICHTEL, 2, 6][index % 6] : levelIndex === BONUS_LEVEL ? [0, 1, 2, 3, 4, 6][index % 6] : (levelIndex === 6) ? 6 : levelIndex - 1;
            }
            const intensity = itemIntensity(index);
            if (intensity > 0) spawnEnemy(enemyTypeIndex, x, isFinalLevel && index === bulletCount - 1 ? 80 : 60);

            if (!isPastLevel && index === 1) {
                spawnEnemy(7, x + 45, 55);
            } else if (intensity == 2 || (intensity == 1 && seededRandom() < .55)) {
                spawnEnemy(getLevelSpecialEnemyIndex(index, seededRandom()), x + (index % 2 ? -45 : 45), 55);
            }
        });

        const extraEnemiesPerGap = 1 + (difficulty >> 1);
        for (let index = -1; index < bulletCount; index++) {
            const rangeStart = index < 0 ? 300 : collectibleXPositions[index],
                rangeEnd = index < bulletCount - 1 ? collectibleXPositions[index + 1] : levelWidth - 300;
            const extraCount = Math.max(0, extraEnemiesPerGap + (index < 0 ? 1 : itemIntensity(index)) - 1);
            for (let subIndex = 0; subIndex < extraCount; subIndex++) {
                const posX = rangeStart + (rangeEnd - rangeStart) * (subIndex + 1) / (extraCount + 1);
                const roll = seededRandom();
                let chosenType;
                if (roll < .38) {
                    chosenType = getLevelSpecialEnemyIndex(index + subIndex + 2, seededRandom());
                } else {
                    chosenType = seededRandom() < .3 + .05 * difficulty ? 6 : Math.floor(seededRandom() * 5);
                }
                spawnEnemy(chosenType, posX, 55);
            }
        }

        if (levelIndex === BONUS_LEVEL) {
            const sloth = ENEMY_TYPES.find(enemyType => enemyType.name == "Faultier"), slothW = getEnemyWidth(sloth), slothH = getEnemyHeight(sloth);
            for (const platform of platforms) {
                if (platform[1] >= GROUND_Y || platform[1] < 60 || platform[2] < 30 || platform[0] < 260 || platform[0] > levelWidth - 300 || seededRandom() > .6) continue;
                const hangX = platform[0] + (platform[2] - slothW) / 2, segment = getGroundSegmentAt(hangX + slothW / 2);
                if (!segment || !getGroundSegmentAt(hangX) || !getGroundSegmentAt(hangX + slothW)) continue;
                enemies.push({
                    type: sloth, x: hangX, minX: Math.max(segment[0] + 8, hangX - 50), maxX: Math.min(segment[1] - 8, hangX + slothW + 50),
                    direction: 1, y: platform[1] + 6, vy: 0, hopCooldown: 60, shootTimer: 99, gustTimer: 99, gustActive: 0,
                    hp: sloth.maxHp, isAlive: 1, invulnerableTimer: 0, phase: seededRandom() * 6, hanging: 1
                })
            }
        }

        hazards = [];
        for (let x = 420; x < levelWidth - 350; x += 420 + (seededRandom() * 200 | 0)) {
            const hazardX = Math.round(x / TILE_SIZE) * TILE_SIZE;
            if (getGroundSegmentAt(hazardX) && getGroundSegmentAt(hazardX + 14) && !collectibleXPositions.some(itemX => Math.abs(itemX - hazardX) < 70) && !isCalmAt(hazardX)) hazards.push([hazardX, theme.hazardType])
        }

        const findSafeGroundX = fraction => {
            let x = Math.round(levelWidth * fraction / TILE_SIZE) * TILE_SIZE + 10;
            while (!getGroundSegmentAt(x)) x += TILE_SIZE;
            return x
        };

        // Kontrollpunkte und Kaffee skalieren mit der Levellänge. Orte sind frei von Gegnern, Hindernissen, Items und Abgrundkanten.
        // Kontrollpunkt höchstens alle ca. 1.300 px; der letzte liegt kurz vor der Boss-Arena (Boss wird bei levelWidth - 660 aktiv) bzw. vor dem Ausgang.
        const takenSpots = [],
            isSafeSpot = (x, margin) => {
                const segment = getGroundSegmentAt(x);
                return !!segment && x - margin >= segment[0] && x + margin + 16 <= segment[1] &&
                    !hazards.some(hazard => Math.abs(hazard[0] - x) < 60) && !collectibleXPositions.some(itemX => Math.abs(itemX - x) < 60) &&
                    !enemies.some(enemy => enemy.minX < x + margin + 24 && enemy.maxX + 24 > x - margin)
            },
            findSpot = (target, minX, maxX, margin) => {
                const base = Math.round(target / TILE_SIZE) * TILE_SIZE + 10;
                for (let offset = 0; offset <= 440; offset += TILE_SIZE / 2)
                    for (const direction of [1, -1]) {
                        const x = base + direction * offset;
                        if (x >= minX && x <= maxX && !takenSpots.some(spot => Math.abs(spot - x) < 70) && isSafeSpot(x, margin)) { takenSpots.push(x); return x }
                    }
                const fallbackX = findSafeGroundX(Math.min(.98, target / levelWidth));
                takenSpots.push(fallbackX);
                return fallbackX
            },
            hasBossArena = levelIndex < BOSSES.length,
            finalCheckpointTarget = levelWidth - (hasBossArena ? 700 : 560),
            checkpointSegments = Math.max(2, Math.ceil((finalCheckpointTarget - 40) / 1300)),
            checkpointList = [];
        for (let k = 1; k <= checkpointSegments; k++) {
            const target = 40 + (finalCheckpointTarget - 40) * k / checkpointSegments;
            checkpointList.push(k == checkpointSegments
                ? findSpot(target, finalCheckpointTarget - 120, finalCheckpointTarget + 10, 48)
                : findSpot(target, (checkpointList[k - 2] || 40) + 300, finalCheckpointTarget - 300, 48))
        }
        checkpoints = [40, ...checkpointList.sort((a, b) => a - b)];
        // Kaffee: 3 Becher, ab ca. 4.550 px Levellänge 4; einer kurz vor der Boss-Arena, die übrigen vor fordernden Abschnitten (Intensität 2)
        const cupCount = Math.min(5, Math.max(3, Math.round(levelWidth / 1300))),
            hardItems = collectibleXPositions.map((itemX, index) => index).filter(index => index > 1 && index < bulletCount - 1 && itemIntensity(index) == 2),
            freeCups = cupCount - (hasBossArena ? 1 : 0),
            cupTargets = [];
        for (let k = 0; k < freeCups; k++)
            cupTargets.push(hardItems.length >= freeCups ? collectibleXPositions[hardItems[Math.floor((k + .5) * hardItems.length / freeCups)]] - 210 : levelWidth * (.25 + .5 * k / Math.max(1, freeCups - 1)));
        if (hasBossArena) cupTargets.push(finalCheckpointTarget - 180);
        coffeeCups = cupTargets.map(target => ({
            x: findSpot(target, 260, levelWidth - 440, 16),
            y: 138,
            collected: 0
        })).sort((a, b) => a.x - b.x);
        signs = [
            [10, theme.startSign || "KMW · " + theme.name.toUpperCase()]
        ];
        for (let x = 620, index = 0; x < levelWidth - 400; x += 820, index++) signs.push([x, theme.signs[index % theme.signs.length]]);
        signs.push([levelWidth - 170, levelIndex == LEVEL_COUNT - 1 ? "ZEITMASCHINE" : "AUSGANG"]);

        const hasGroundBetween = (fromX, toX) => groundSegments.some(segment => fromX >= segment[0] + 8 && toX <= segment[1] - 8),
            hasHazardBetween = (fromX, toX) => hazards.some(hazard => hazard[0] > fromX - 20 && hazard[0] < toX + 20),
            hasSignBetween = (fromX, toX) => signs.some(sign => sign[0] < toX + 10 && sign[0] + 100 > fromX - 10),
            hasCupBetween = (fromX, toX) => coffeeCups.some(cup => cup.x > fromX - 10 && cup.x < toX + 10),
            findFreeX = (centerX, minX, maxX, isFree) => [0, -80, 80, -160, 160].map(offset => centerX + offset).find(x => x >= minX && x <= maxX && isFree(x));
        // Hochwege: Plattform-Routen über dem Boden mit Items, Power-up, Kaffee und Gegnern (nur spätere Level)
        const skyUsed = [], skyPickups = [], skyCount = SKY_COUNT[levelIndex] || 0,
            skyPowers = Object.keys(POWER_INFO),
            platformEnemyType = k => levelIndex === PROTEST_LEVEL ? [3, 0, 1, 2][k % 4] : levelIndex === FASTNACHT_LEVEL ? [SCHWELLKOPP, 0, SCHWELLKOPP, 1][k % 4] : levelIndex === CHRISTMAS_LEVEL ? [WICHTEL, 0, WICHTEL, 1][k % 4] : levelIndex === BONUS_LEVEL ? [0, 1, 2, 3][k % 4] : levelIndex === LEVEL_COUNT - 1 ? 9 : levelIndex === 6 ? 6 : ENEMY_TYPES[levelIndex - 1].canFly ? 8 : levelIndex - 1,
            skyEnemyPlatforms = [];
        let cupMoved = 0;
        // Freiraum für einen Hochweg: durchgehender Boden darunter, keine Aufzüge/Federn/bröckelnden Plattformen/Items in der Nähe (Schilder, Hindernisse und Kaffee am Boden stören nicht)
        const isFreeSky = (fromX, toX) => fromX > 300 && toX < levelWidth - 440 && hasGroundBetween(fromX, toX) && !skyUsed.some(range => range[0] < toX + 20 && range[1] > fromX - 20) &&
            !movingPlatforms.some(mover => (mover.axis == "x" ? mover.min : mover.x) < toX + 20 && (mover.axis == "x" ? mover.max + mover.w : mover.x + mover.w) > fromX - 20) &&
            !crumblers.some(crumbler => crumbler.x < toX + 14 && crumbler.x + crumbler.w > fromX - 14) && !springs.some(spring => spring.x < toX + 30 && spring.x + 16 > fromX - 30) &&
            !collectibleXPositions.some(itemX => itemX > fromX - 40 && itemX < toX + 40);
        for (let k = 0; k < skyCount; k++) {
            // segs: [x-Versatz, Höhe, Breite]; enemy/pickup/cup: Plattform-Index für Gegner, Power-up, Kaffee; bounce: Index der Sprungplattform (-1 = keine)
            const routes = [
                { segs: [[0, 118, 40], [64, 104, 48], [136, 90, 64], [224, 104, 48], [296, 118, 40]], enemy: 2, pickup: 1, cup: 3, bounce: theme.platBounce ? 1 : -1 },
                { segs: [[0, 116, 40], [64, 104, 48], [136, 98, 64], [216, 116, 40]], enemy: 2, pickup: 1, cup: 3, bounce: theme.platBounce ? 1 : -1 },
                { segs: [[0, 114, 40], [64, 100, 64], [152, 114, 40]], enemy: 1, pickup: 0, cup: 2, bounce: -1 }
            ];
            let done = 0;
            for (const route of routes) {
                const lastSeg = route.segs[route.segs.length - 1], span = lastSeg[0] + lastSeg[2];
                for (let offset = 0; offset <= 700 && !done; offset += 40)
                    for (const direction of [1, -1]) {
                        const x = Math.round(levelWidth * (k + 1) / (skyCount + 1) / TILE_SIZE) * TILE_SIZE + direction * offset;
                        if (!isFreeSky(x, x + span) || platforms.some(p => p[1] < GROUND_Y && !basePlatforms.includes(p) && p[0] < x + span + 20 && p[0] + p[2] > x - 20)) continue;
                        skyUsed.push([x, x + span]);
                        platforms = platforms.filter(p => !(basePlatforms.includes(p) && p[0] < x + span + 10 && p[0] + p[2] > x - 10));
                        enemies = enemies.filter(e => !e.hanging || platforms.some(p => p[1] + 6 == e.y && p[0] <= e.x + 10 && p[0] + p[2] >= e.x + 10));
                        done = 1;
                        const bounce = route.bounce >= 0, parts = route.segs.map((seg, i) => [x + seg[0], seg[1], seg[2], i == route.bounce ? "bounce" : "p"]);
                        parts.forEach((platform, i) => { platforms.push(platform); if (platform[3] == "p") tokens.push({ x: platform[0] + platform[2] / 2, y: platform[1] - 14, collected: 0 }) });
                        const enemyPlatform = parts[route.enemy], pickupPlatform = parts[route.pickup], cupPlatform = parts[route.cup];
                        skyEnemyPlatforms.push([enemyPlatform, k]);
                        if (bounce) {
                            const bonus = [x + 112, 50, 56, "p"];
                            platforms.push(bonus);
                            for (let t = 0; t < 3; t++) tokens.push({ x: bonus[0] + 12 + t * 16, y: 36, collected: 0 });
                            skyPickups.push({ x: bonus[0] + 28, y: 50 - 15, type: skyPowers[(k * 3 + levelIndex + 2) % skyPowers.length], collected: 0 })
                        } else skyPickups.push({ x: pickupPlatform[0] + pickupPlatform[2] / 2, y: pickupPlatform[1] - 15, type: skyPowers[(k * 3 + levelIndex + 2) % skyPowers.length], collected: 0 });
                        if (!cupMoved && levelIndex >= 3 && (k == 1 || skyCount == 1)) {
                            cupMoved = 1;
                            coffeeCups[1].x = Math.round(cupPlatform[0] + cupPlatform[2] / 2 - 4);
                            coffeeCups[1].y = cupPlatform[1] - 12
                        }
                        break
                    }
                if (done) break
            }
        }
        skyEnemyPlatforms.forEach(entry => spawnPlatformEnemy(platformEnemyType(entry[1]), entry[0]));
        routeEnemySpots.forEach((platform, k) => spawnPlatformEnemy(platformEnemyType(k + 1), platform));

        for (let index = 0; index < bulletCount - 1; index++) {
            const centerX = Math.round((collectibleXPositions[index] + collectibleXPositions[index + 1]) / 40) * 20,
                minX = collectibleXPositions[index] + 90,
                maxX = collectibleXPositions[index + 1] - 190,
                structure = (index * 2 + levelIndex + (seededRandom() * 3 | 0)) % 5;
            let placedX;
            if (structure == 0 && (placedX = findFreeX(centerX, minX, maxX, x => !skyUsed.some(r => r[0] < x + 140 && r[1] > x - 70) && hasGroundBetween(x - 10, x + 130) && !hasHazardBetween(x - 10, x + 46) && !hasSignBetween(x - 10, x + 130) && !hasCupBetween(x - 10, x + 130))) !== undefined) {
                movingPlatforms.push({ x: placedX, y: 138, w: 36, axis: "y", min: 92, max: 138, speed: .6, dir: -1, dx: 0, dy: 0 });
                platforms.push([placedX + 44, 78, 72]);
                for (let tokenIndex = 0; tokenIndex < 4; tokenIndex++) tokens.push({ x: placedX + 54 + tokenIndex * 16, y: 64, collected: 0 })
            } else if (structure == 1 && (placedX = findFreeX(centerX, minX, maxX, x => !skyUsed.some(r => r[0] < x + 140 && r[1] > x - 70) && hasGroundBetween(x - 10, x + 20) && !hasHazardBetween(x - 10, x + 20) && !hasCupBetween(x - 10, x + 20))) !== undefined) {
                springs.push({ x: placedX, cooldown: 0, anim: 0 });
                platforms.push([placedX + 40, 72, 66]);
                for (let tokenIndex = 0; tokenIndex < 4; tokenIndex++) tokens.push({ x: placedX + 48 + tokenIndex * 14, y: 58, collected: 0 })
            } else if (structure == 2 && (placedX = findFreeX(centerX, minX + 60, maxX, x => !skyUsed.some(r => r[0] < x + 140 && r[1] > x - 70) && !routeGaps.some(gap => gap[0] < x + 140 && gap[1] > x - 70) && !hasSignBetween(x - 60, x + 120))) !== undefined) {
                [[-50, 116], [-4, 100], [42, 84], [88, 100]].forEach(step => {
                    crumblers.push({ x: placedX + step[0], y: step[1], w: 30, state: 0, timer: 0 });
                    tokens.push({ x: placedX + step[0] + 15, y: step[1] - 14, collected: 0 })
                })
            } else if (structure == 3 && (placedX = findFreeX(centerX, minX, maxX, x => !skyUsed.some(r => r[0] < x + 150 && r[1] > x - 70) && hasGroundBetween(x - 10, x + 130) && !hasHazardBetween(x - 10, x + 130) && !hasSignBetween(x - 10, x + 130) && !hasCupBetween(x - 10, x + 130))) !== undefined) {
                // Aussichtsstufen: drei feste Sockel steigen an, oben ein Münzbogen
                [[0, 124, 30], [38, 102, 30], [76, 80, 50]].forEach(step => { platforms.push([placedX + step[0], step[1], step[2]]); tokens.push({ x: placedX + step[0] + 15, y: step[1] - 14, collected: 0 }) });
                for (let k = 0; k < 3; k++) tokens.push({ x: placedX + 140 + k * 14, y: 70 + Math.abs(k - 1) * 8, collected: 0 })
            } else if (structure == 4 && (placedX = findFreeX(centerX, minX, maxX, x => !skyUsed.some(r => r[0] < x + 220 && r[1] > x - 70) && hasGroundBetween(x - 10, x + 200) && !hasHazardBetween(x - 10, x + 200) && !hasSignBetween(x - 10, x + 200) && !hasCupBetween(x - 10, x + 200))) !== undefined) {
                // Pendelfähre: zwei hohe Sockel, dazwischen eine waagrecht pendelnde Plattform
                platforms.push([placedX, 110, 34], [placedX + 166, 96, 34]);
                movingPlatforms.push({ x: placedX + 44, y: 96, w: 32, axis: "x", min: placedX + 40, max: placedX + 130, speed: .7, dir: 1, dx: 0, dy: 0 });
                for (let k = 0; k < 4; k++) tokens.push({ x: placedX + 60 + k * 22, y: 76, collected: 0 })
            }
        }

        steamVents = []; conveyors = []; windZones = []; lasers = []; pendulums = []; fences = []; antigrav = []; pickups = skyPickups; npcs = []; bossShots = []; deaths = []; pings = [];
        if (levelIndex == 3) pickups.push({ x: 482, y: 46, type: "duck", collected: 0 });
        boss = null;
        const used = [],
            isFree = (fromX, toX, loose) => fromX > 260 && toX < levelWidth - 440 && hasGroundBetween(fromX, toX) && !hasHazardBetween(fromX, toX) && (loose || !hasSignBetween(fromX, toX)) && !hasCupBetween(fromX, toX) &&
                !used.some(range => range[0] < toX + 20 && range[1] > fromX - 20) &&
                !movingPlatforms.some(mover => (mover.axis == "x" ? mover.min : mover.x) < toX + 20 && (mover.axis == "x" ? mover.max + mover.w : mover.x + mover.w) > fromX - 20) &&
                !crumblers.some(crumbler => crumbler.x < toX + 20 && crumbler.x + crumbler.w > fromX - 20) && !springs.some(spring => spring.x < toX + 20 && spring.x + 16 > fromX - 20) &&
                !collectibleXPositions.some(itemX => itemX > fromX - (loose ? 20 : 50) && itemX < toX + (loose ? 20 : 50)) && !checkpoints.some(checkpointX => checkpointX > fromX - 20 && checkpointX < toX + 20),
            place = (count, width, callback, startFraction, loose) => {
                for (let index = 0; index < count; index++) {
                    const target = Math.round((levelWidth * (startFraction || 0) + levelWidth * (1 - (startFraction || 0)) * (index + 1) / (count + 1)) / TILE_SIZE) * TILE_SIZE;
                    for (let offset = 0; offset <= 600; offset += 40)
                        for (const direction of [1, -1]) {
                            const x = target + direction * offset;
                            if (isFree(x, x + width, loose)) { used.push([x, x + width]); callback(x, index); offset = 1e9; break }
                        }
                }
            },
            mover = (x, y, w, axis, min, max, speed, style) => movingPlatforms.push({ x, y, w, axis, min, max, speed, dir: 1, dx: 0, dy: 0, style });
        skyUsed.forEach(range => used.push(range));
        place([0, 1, 2, 0, 1, 2, 1, 1, 2, 1, 1, 1][levelIndex], 190, x => {
            for (let k = 0; k < 3; k++) {
                steamVents.push({ x: x + 20 + k * 70, phase: k * 70 });
                platforms.push([x + 10 + k * 70, 64, 40]);
                tokens.push({ x: x + 30 + k * 70, y: 50, collected: 0 })
            }
        }, .2, 1);
        if (levelIndex == 0) place(2, 130, x => mover(x, 138, 30, "x", x, x + 100, .7, "cart"));
        if (levelIndex == 1) place(3, 120, (x, index) => conveyors.push({ x, w: 120, dir: index % 2 ? -1 : 1 }));
        if (levelIndex == 2) place(2, 40, x => { mover(x, 110, 34, "y", 84, 130, .7, "grab"); tokens.push({ x: x + 17, y: 70, collected: 0 }) });
        if (theme.moverStyle) place(3, 40, x => { mover(x, 110, 34, "y", 84, 130, .45, theme.moverStyle); tokens.push({ x: x + 17, y: 70, collected: 0 }) });
        if (levelIndex == 3) { place(3, 24, x => lasers.push({ x: x + 10 })); place(2, 100, (x, index) => windZones.push({ x, w: 100, dir: index % 2 ? -1 : 1 })) }
        if (levelIndex == 5) place(3, 190, (x, index) => pendulums.push({ x: x + 95, len: 120, speed: .03 + .005 * index, phase: index * 2 }));
        if (levelIndex == 6) place(3, 36, x => fences.push({ x, w: 34 }));
        if (levelIndex == 7) { if (!usesSections(levelIndex)) place(3, 110, x => antigrav.push({ x, w: 100 })); place(2, 200, x => { mover(x, 100, 36, "x", x, x + 160, .9, "car"); tokens.push({ x: x + 18, y: 84, collected: 0 }) }) }
        const powerTypes = Object.keys(POWER_INFO);
        place(levelIndex >= 2 ? 2 : 3, 16, (x, index) => pickups.push({ x: x + 8, y: 128, type: powerTypes[(index * 3 + levelIndex) % powerTypes.length], collected: 0 }), .05);
        place(usesSections(levelIndex) ? 1 : 2, 24, (x, index) => npcs.push({ x, name: NPCS[levelIndex][index][0], tips: NPCS[levelIndex][index][1], colors: [["#e8643c", "#2e7d4f"], ["#8a4fbf", "#c24a6b"], ["#2fa8a0", "#e0a020"]][(index + levelIndex) % 3], met: 0 }), .02);
        if (levelIndex < BOSSES.length) boss = { x: levelWidth - 330, y: GROUND_Y - BOSS_SPRITES[levelIndex].frames[0].length, w: BOSS_SPRITES[levelIndex].frames[0][0].length - 4, h: BOSS_SPRITES[levelIndex].frames[0].length, hp: getBossMaxHp(levelIndex), maxHp: getBossMaxHp(levelIndex), dir: -1, vy: 0, minX: levelWidth - 420, maxX: levelWidth - 120, shotTimer: 100, jumpTimer: 80, inv: 0, active: 0, isAlive: 1 };
        ambient = Array.from({ length: 40 }, () => ({ x: Math.random() * 320, y: Math.random() * 150, v: .5 + Math.random() }));
        powers = Object.fromEntries(Object.keys(POWER_INFO).map(key => [key, 0]));
        events = { t: 0, strikes: [], fallers: [], chants: [], blackout: 0, lowGrav: 0, nap: 0, heat: 0, sway: 0 };
        idleFrames = 0;
        idleHinted = 0;
        fx = { shake: 0, flash: 0, hitStop: 0, combo: 0, comboTimer: 0, lightning: 0 };
        bot = { x: 40, y: 100 };

        if (usesSections(levelIndex)) spliceSections(levelIndex, bulletCount);
        thinOutEnemies();
        buildSecretRooms(levelIndex, seededRandom);

        collectedCount = 0;
        hearts = getDiff().startHearts;
        levelScore = 0;
        levelTimeMs = 0;
        levelStats = { hits: 0, maxCombo: 0 };
        cameraY = 0;
        activeCheckpointX = 40;
        cameraLook = 0;
        floatingTexts = [];
        particles = []; finale = null;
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

    // ===== Bewegliche Level-Ereignisse =====
    const isInSecretRoom = () => secretRooms.some(room => room.unlocked && player.x + 10 > room.roomX && player.x < room.roomEndX && player.y + PLAYER_HEIGHT > room.roomY && player.y < room.platformY + 1),
        eventFloorAt = x => platforms.reduce((floor, platform) => platform[1] < floor && x >= platform[0] && x <= platform[0] + platform[2] ? platform[1] : floor, GROUND_Y),
        startEvent = type => {
            const px = player.x + 5, rnd = (from, to) => from + Math.random() * (to - from), clampX = x => Math.max(16, Math.min(levelWidth - 16, x));
            if (type == "storm" || type == "surge") {
                [-70, rnd(-20, 30), 80].forEach((offset, index) => events.strikes.push({ x: clampX(px + offset + rnd(-10, 10)), t: -index * 18, warn: type == "storm" ? 60 : 48, color: type == "storm" ? "#e8f4ff" : "#ffe14a" }));
                spawnFloatingText(player.x - 20, player.y - 26, type == "storm" ? "Gewitter!" : "Überspannung!")
            } else if (type == "sacks" || type == "crane") {
                const count = type == "sacks" ? 3 : 2;
                for (let index = 0; index < count; index++) {
                    const x = clampX(px + 40 + index * (type == "sacks" ? 55 : 70) + rnd(-12, 12));
                    events.fallers.push({ kind: type == "sacks" ? "sack" : "crate", x, y: -12, vy: 0, w: type == "sacks" ? 12 : 14, h: type == "sacks" ? 9 : 12, delay: 50 + index * (type == "sacks" ? 28 : 40), floor: eventFloorAt(x) })
                }
                spawnFloatingText(player.x - 20, player.y - 26, type == "sacks" ? "Achtung, Müllsäcke!" : "Kranlast!")
            } else if (type == "hail") {
                for (let index = 0; index < 9; index++) {
                    const x = clampX(px + rnd(-90, 150));
                    events.fallers.push({ kind: "hail", x, y: -6, vy: 1.6, w: 4, h: 4, delay: 30 + index * 10, floor: eventFloorAt(x) })
                }
                spawnFloatingText(player.x - 10, player.y - 26, "Hagel!")
            } else if (type == "blackout") {
                events.blackout = 330;
                sfx.play("thunder");
                spawnFloatingText(player.x - 20, player.y - 26, "Stromausfall!")
            } else if (type == "lowgrav") {
                events.lowGrav = 420;
                sfx.play("spring");
                spawnFloatingText(player.x - 30, player.y - 26, "Gravitationswelle!")
            } else if (type == "chant") { // Sprechchor: Parolen fliegen von rechts heran (bodennah zum Überspringen, eine in Sprunghöhe)
                const words = currentLevelIndex == FASTNACHT_LEVEL ? ["HELAU!", "HELAU!", "NARRHALLA!", "KONFETTI!", "SCHUNKELN!", "TÄTÄRÄ!"] : ["NEIN!", "STOPP!", "HALT!", "DIALOG!", "FRAGEN!", "HEISS!"];
                [GROUND_Y - 12, GROUND_Y - 12, GROUND_Y - 46].forEach((y, index) => {
                    const word = words[Math.random() * words.length | 0];
                    events.chants.push({ x: player.x + 300 + index * 85, y, word, w: word.length * 5 + 8, h: 11 })
                });
                sfx.play("npc");
                spawnFloatingText(player.x - 20, player.y - 26, currentLevelIndex == FASTNACHT_LEVEL ? "Helau-Salve!" : "Sprechchor!")
            } else if (type == "schunkeln") { // Schunkeln: Alle haken sich unter, Kai wird im Takt hin und her geschoben und die Welt schwankt mit
                events.sway = 420;
                sfx.play("npc");
                burst(player.x + 5, player.y - 6, ["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a"], 24, 2);
                spawnFloatingText(player.x - 24, player.y - 26, "Alle schunkeln!")
            } else if (type == "heat") {
                events.heat = 300;
                sfx.play("gust");
                spawnFloatingText(player.x - 20, player.y - 26, "Hitzewelle!")
            } else if (type == "nap") {
                events.nap = 330;
                sfx.play("npc");
                spawnFloatingText(player.x - 28, player.y - 26, "Mittagsschlaf!")
            }
        };

    function updateEvents() {
        const cfg = LEVEL_EVENTS[currentLevelIndex];
        if (events.heat > 0) events.heat--;
        if (events.sway > 0) { events.sway--; if (events.sway % 60 == 30) burst(player.x + 5 + (Math.random() - .5) * 120, player.y - 24, ["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a"], 8, 1.2) }
        if (!cfg || (boss && boss.active && boss.isAlive)) return;
        events.t++;
        const phase = events.t - cfg.first, slow = getSlowFactor(), safe = isInSecretRoom();
        if (phase >= 0 && phase % cfg.every == 0 && !(sections && sections.calm(player.x))) startEvent(cfg.types ? cfg.types[phase / cfg.every % cfg.types.length | 0] : cfg.type);
        for (const chant of events.chants) {
            chant.x -= 1.7 * slow;
            if (!safe && overlaps(chant.x - chant.w / 2, chant.y - chant.h, chant.w, chant.h)) { damagePlayer(); chant.dead = 1 }
            if (chant.x < player.x - 320) chant.dead = 1
        }
        events.chants = events.chants.filter(chant => !chant.dead);
        for (const strike of events.strikes) {
            strike.t++;
            if (strike.t == strike.warn) { fx.lightning = 4; sfx.play("thunder") }
            if (strike.t >= strike.warn && strike.t < strike.warn + 10 && !safe && player.x + 10 > strike.x - 4 && player.x < strike.x + 4) damagePlayer()
        }
        events.strikes = events.strikes.filter(strike => strike.t < strike.warn + 14);
        for (const faller of events.fallers) {
            if (faller.delay > 0) { faller.delay--; continue }
            faller.vy = Math.min(4.2, faller.vy + .1 * slow);
            const previousY = faller.y;
            faller.y += faller.vy * slow;
            if (!safe && overlaps(faller.x - faller.w / 2, faller.y - faller.h, faller.w, faller.h)) { damagePlayer(); faller.dead = 1 }
            if (faller.y >= faller.floor && previousY <= faller.floor + 4) {
                faller.dead = 1;
                burst(faller.x, faller.floor - 2, faller.kind == "hail" ? ["#fff", "#bfe4ff"] : faller.kind == "sack" ? ["#6b4e2e", "#9a7446"] : ["#e8a020", "#444"], faller.kind == "hail" ? 3 : 8, .9);
                if (faller.kind != "hail") sfx.play("land")
            }
        }
        events.fallers = events.fallers.filter(faller => !faller.dead);
        if (events.blackout > 0) events.blackout--;
        if (events.lowGrav > 0) events.lowGrav--;
        if (events.nap > 0) events.nap--
    }


    function drawEvents(cameraX) {
        const sx = x => Math.round(x - cameraX);
        if (powers.slow > 0) drawRect("rgba(138,79,191,.10)", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        for (const strike of events.strikes) {
            if (strike.t < 0) continue;
            const x = sx(strike.x);
            if (x < -20 || x > VIEW_WIDTH + 20) continue;
            if (strike.t < strike.warn) { // Vorwarnung: flackernde Markierung und gestrichelte Linie
                const blink = frameTick >> 2 & 1, ramp = strike.t / strike.warn;
                drawRect("rgba(255,240,150," + (.35 + ramp * .4) + ")", x - 4, GROUND_Y - 2, 8, 2);
                if (blink) for (let y = 0; y < GROUND_Y; y += 8) drawRect("rgba(255,255,255," + (.1 + ramp * .25) + ")", x, y, 1, 4)
            } else if (strike.t < strike.warn + 10) { // Blitz
                drawRect(strike.color == "#ffe14a" ? "rgba(255,225,74,.35)" : "rgba(180,220,255,.35)", x - 5, 0, 10, GROUND_Y);
                for (let y = 0; y < GROUND_Y; y += 10) drawRect(strike.color, x - 1 + ((y / 10 * 7 + strike.x) % 5) - 2, y, 3, 10);
                drawRect("#fff", x - 4, GROUND_Y - 3, 8, 3)
            }
        }
        for (const faller of events.fallers) {
            const x = sx(faller.x);
            if (x < -20 || x > VIEW_WIDTH + 20) continue;
            if (faller.delay > 0) { // Vorwarnung: roter Schatten dort, wo es einschlägt
                const y = faller.floor;
                drawRect("rgba(255,70,70," + (.3 + (frameTick >> 2 & 1) * .25) + ")", x - faller.w / 2, y - 1, faller.w, 2);
                continue
            }
            if (faller.kind == "hail") { drawRect("#fff", x - 2, faller.y - 4, 4, 4); drawRect("#bfe4ff", x - 1, faller.y - 3, 2, 2) }
            else if (faller.kind == "sack") { drawRect("#6b4e2e", x - 6, faller.y - 9, 12, 9); drawRect("#9a7446", x - 6, faller.y - 9, 12, 2); drawRect("#3b2a18", x - 2, faller.y - 11, 4, 3) }
            else { drawRect("#e8a020", x - 7, faller.y - 12, 14, 12); drawRect("#222", x - 7, faller.y - 7, 14, 2); drawRect("#7a5010", x - 7, faller.y - 12, 14, 1) }
        }
        for (const chant of events.chants) { // Sprechblasen
            const x = sx(chant.x);
            if (x < -30 || x > VIEW_WIDTH + 30) continue;
            drawRect("#000", x - chant.w / 2 - 1, chant.y - chant.h - 1, chant.w + 2, chant.h + 2);
            drawRect("#fff", x - chant.w / 2, chant.y - chant.h, chant.w, chant.h);
            drawRect("#fff", x - 2, chant.y, 4, 2);
            drawRect("#000", x - 3, chant.y, 1, 2); drawRect("#000", x + 2, chant.y, 1, 2);
            context.font = "bold 6px Arial";
            context.fillStyle = "#d52b2b";
            context.fillText(chant.word, x - chant.w / 2 + 4, chant.y - 3)
        }
        if (events.heat > 0) { // Hitzewelle: orangefarbener Schleier und flimmernde Luft
            const fade = Math.min(1, events.heat / 30, (300 - events.heat) / 30 + .3);
            drawRect("rgba(255,110,30," + (.12 * fade).toFixed(3) + ")", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            for (let k = 0; k < 6; k++) drawRect("rgba(255,255,255,.07)", (frameTick * 1.5 + k * 61) % (VIEW_WIDTH + 40) - 20, 20 + k * 22 + Math.round(Math.sin(frameTick / 9 + k) * 3), 40, 1)
        }
        context.font = "bold 7px Arial";
        context.fillStyle = "#fff";
        if (events.heat > 0) context.fillText("Hitzewelle", 130, 24);
        if (events.lowGrav > 0) {
            drawRect("rgba(150,100,255,.07)", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            context.fillText("Gravitationswelle", 118, 24)
        }
        if (events.nap > 0) {
            for (const enemy of enemies) if (enemy.isAlive && !enemy.hanging) {
                const x = sx(enemy.x);
                if (x > -20 && x < VIEW_WIDTH) { context.fillStyle = "rgba(190,220,255,.9)"; context.fillText(frameTick >> 4 & 1 ? "z" : "Z", x + 14, enemy.y - 2 - ((frameTick >> 3) % 3)) }
            }
            context.fillStyle = "#fff";
            context.fillText("Mittagsschlaf", 126, 24)
        }
        if (events.sway > 0) { // Schunkeln: Taktanzeige mit Richtungspfeil, tanzende Konfetti-Bänder und warmer Schleier
            const beat = Math.sin(frameTick / 26), strength = Math.min(1, (420 - events.sway) / 45, events.sway / 45), dir = beat >= 0 ? 1 : -1, mag = Math.abs(beat);
            drawRect("rgba(255,216,80," + (.06 * strength).toFixed(3) + ")", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            for (let k = 0; k < 8; k++) drawRect(["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff"][k % 4], (k * 43 + frameTick * .6) % (VIEW_WIDTH + 20) - 10, 4 + Math.round(Math.sin(frameTick / 14 + k) * 3), 10, 1);
            context.font = "bold 7px Arial";
            context.fillStyle = "#ffffff";
            context.fillText("Schunkeln", 134, 24);
            for (let k = 0; k < 4; k++) drawRect(mag > .25 ? "#ffd84a" : "rgba(255,216,74,.35)", 160 + dir * (34 + k * 2), 30 + k, 2, 7 - k * 2)
        }
        if (events.blackout > 0) { // Stromausfall: nur ein kleiner Lichtkreis um Kai
            const fade = Math.min(1, events.blackout / 25, (330 - events.blackout) / 20),
                cx = sx(player.x) + 5, cy = player.y + 8,
                gradient = context.createRadialGradient(cx, cy, 16, cx, cy, 78);
            gradient.addColorStop(0, "rgba(4,8,14,0)");
            gradient.addColorStop(1, "rgba(4,8,14," + (.9 * fade).toFixed(2) + ")");
            context.fillStyle = gradient;
            context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            if ((frameTick >> 5 & 1) && fade > .5) drawRect("#e84a5f", 8, 8, 4, 2);
            context.fillStyle = "#fff";
            context.fillText("Stromausfall", 126, 24)
        }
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
        if (powers.helm) {
            powers.helm = 0;
            player.invulnerableTimer = 60;
            sfx.play("helm");
            spawnFloatingText(player.x - 8, player.y - 8, "Helm hält!");
            burst(player.x + 5, player.y + 6, ["#ffd33d", "#fff"], 12, 2);
            return
        }
        fx.flash = 12;
        sfx.play("hit");
        fx.shake = 8;
        fx.combo = 0;
        levelStats.hits++;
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

    // Startet die Ausblend-Animation; Kai wird erst bei schwarzem Bild zum Kontrollpunkt gesetzt (relocatePlayer)
    function respawnPlayer() {
        if (!fx.crt) fx.crt = { t: 0, relocated: 0 }
    }

    function relocatePlayer() {
        hearts = 3; // Respawn: Kai startet immer mit 3 Herzen (auch nach Sturz mit Restherzen)
        player.x = activeCheckpointX;
        player.y = 100;
        player.vy = 0;
        player.vx = 0;
        player.riding = null;
        player.carryX = 0;
        player.slide = 0; player.pound = 0; player.roll = 0;
        if (sections) sections.onRespawn(activeCheckpointX);
        jumpBufferFrames = 0;
        coyoteFrames = 0;
        cameraLook = 0
    }

    const getHazardState = hazard => {
        const mult = getDiff().hazardSpeedMult,
            cycle = ((frameTick * mult) + hazard[0] * 7) % 200;
        return cycle < 110 ? 0 : cycle < 140 ? 1 : 2
    };

    /* ===== Update ===== */
    // Musikebene nach Abschnittsart: Boss > Arena/Set-Piece > Rätsel > Kletterpassage > Rast > Lauf
    function updateMusicState() {
        let state = "explore";
        if (boss && boss.isAlive && boss.active) state = "boss";
        else if (sections) {
            const z = sections.zones().find(q => player.x >= q.x && player.x < q.x + q.w), act = z && z.act;
            state = act == "setpiece" ? "arena" : act == "puzzle" ? "puzzle" : act == "height" ? "height" : act == "rest" ? "rest" : "explore"
        }
        sfx.music(state)
    }

    function updateGame() {
        if (fx.crt) {
            // Die Todes-Animation zählt nicht zur Spielzeit; das Spiel ist währenddessen eingefroren
            levelTimeMs -= TICK_MS;
            totalTimeMs -= TICK_MS;
            fx.crt.t++;
            if (!fx.crt.relocated && fx.crt.t >= CRT_OFF) { fx.crt.relocated = 1; relocatePlayer() }
            if (fx.crt.t >= CRT_TOTAL) fx.crt = null;
            return
        }
        if (fx.hitStop > 0) { fx.hitStop--; return }
        if (finale) { updateFinale(); return }
        if (frameTick % 15 == 0) updateMusicState();
        const diff = getDiff();
        const wasOnGround = player.onGround, lastStand = player.stand;
        if (wasOnGround) player.usedDouble = 0;
        coyoteFrames = wasOnGround ? COYOTE_FRAMES : Math.max(0, coyoteFrames - 1);
        const previousBottom = player.y + PLAYER_HEIGHT;
        for (const movingPlatform of movingPlatforms) {
            const previousX = movingPlatform.x,
                previousY = movingPlatform.y;
            if (movingPlatform.step) movingPlatform.step(movingPlatform);
            else if (movingPlatform.axis == "x") {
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
        const lastRide = player.riding;
        if (player.riding) {
            player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.riding.dx));
            player.y += player.riding.dy;
            player.riding = null
        }
        for (const crumbler of crumblers) {
            if (crumbler.state == 1 && --crumbler.timer <= 0) {
                crumbler.state = 2;
                crumbler.timer = 200;
                sfx.play("crumble", crumbler.x);
                for (let index = 0; index < 8; index++) particles.push({ x: crumbler.x + crumbler.w * index / 8, y: crumbler.y + 3, vx: (index % 3 - 1) * .5, vy: .5 + (index % 2), life: 30, color: "#9aa0a8" })
            } else if (crumbler.state == 2 && --crumbler.timer <= 0) crumbler.state = 0
        }
        for (const spring of springs) if (spring.cooldown > 0) spring.cooldown--; else if (spring.anim > 0) spring.anim--;
        const moveInput = inputState.right - inputState.left,
            targetVx = moveInput * 1.7 * (powers.turbo > 0 ? 1.5 : 1) * (events.heat > 0 ? .8 : 1),
            isTurning = moveInput != 0 && player.vx * moveInput < 0,
            accelRate = moveInput == 0
                ? (wasOnGround ? FRICTION_GROUND : FRICTION_AIR)
                : wasOnGround ? (isTurning ? ACCEL_GROUND_TURN : ACCEL_GROUND) : (isTurning ? ACCEL_AIR_TURN : ACCEL_AIR);
        player.vx += Math.max(-accelRate, Math.min(accelRate, targetVx - player.vx));
        if (moveInput == 0 && Math.abs(player.vx) < .05) player.vx = 0;
        if (moveInput) player.direction = moveInput > 0 ? 1 : -1;
        updateMoves(wasOnGround, moveInput);
        // Kamera-Vorausschau: schaut in Blickrichtung, beim Laufen weiter; weich geglättet, damit Richtungswechsel nicht ruckeln
        const lookTarget = player.direction * Math.min(CAMERA_LOOK_MAX, CAMERA_LOOK_AHEAD * Math.max(CAMERA_LOOK_STANDING, Math.abs(player.vx) / 1.7));
        cameraLook += (lookTarget - cameraLook) * CAMERA_LOOK_SMOOTH;

        if (jumpBufferFrames > 0) {
            jumpBufferFrames--;
            if ((wasOnGround || (coyoteFrames > 0 && player.vy >= 0)) && !(player.slide > 0 && blockedAbove())) {
                player.vy = -5.4;
                if (player.slide > 0) { player.slide = 0; player.roll = 0; player.vx = player.slideDir * Math.max(Math.abs(player.vx), 2.2) } // Weitsprung aus der Rutsche
                // Absprung von einer Lore/einem Hoverboard/Kranhaken: Kai behält dessen Fahrt (sonst bleibt er in der Luft zurück)
                player.carryX = lastRide && lastRide.carry && wasOnGround ? lastRide.dx : 0;
                coyoteFrames = 0;
                sfx.play("jump");
                jumpBufferFrames = 0;
                burst(player.x + 5, player.y + PLAYER_HEIGHT, ["#d8d0c0", "#9aa0a8"], 5, .7);
            } else if (powers.jump2 > 0 && !player.usedDouble) {
                player.vy = -5;
                player.usedDouble = 1;
                sfx.play("doubleJump");
                jumpBufferFrames = 0;
                burst(player.x + 5, player.y + 16, ["#3a9ad9", "#fff"], 8, 1)
            }
        }

        const inAntigrav = antigrav.some(zone => player.x + 5 > zone.x && player.x + 5 < zone.x + zone.w);
        player.vy = Math.min(inAntigrav ? 2 : events.lowGrav > 0 ? 3.2 : 6, player.vy + (inAntigrav ? .13 : events.lowGrav > 0 ? .15 : .28));
        if (powers.glide > 0 && player.vy > 1.2 && !player.pound) player.vy = 1.2; // Papierflieger: langsames Gleiten
        if (player.pound) { player.vy = 7; player.vx = 0 }
        for (const vent of steamVents)
            if (ventState(vent) == 2 && player.x + 10 > vent.x && player.x < vent.x + 18 && player.y + PLAYER_HEIGHT > 68) { player.vy = Math.max(-2.6, player.vy - .55); player.usedDouble = 0 }
        let push = (getWindPush() + getSwayPush()) * (wasOnGround ? .5 : 1);
        for (const conveyor of conveyors) if (wasOnGround && player.x + 5 > conveyor.x && player.x + 5 < conveyor.x + conveyor.w && (!conveyor.y || (lastStand && lastStand[1] == conveyor.y))) push += conveyor.dir * (conveyor.power || .9);
        for (const zone of windZones) if (player.x + 5 > zone.x && player.x + 5 < zone.x + zone.w) push += zone.dir * (wasOnGround ? .5 : 1);
        const previousX = player.x, previousTop = player.y;
        player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.vx + push + (player.carryX || 0)));
        // Feste Blöcke (Treppen, Schachtwände, Tore) blockieren seitlich
        for (const block of blocks) {
            if (block.open || player.y + PLAYER_HEIGHT <= block.y + .5 || playerTop() >= block.y + block.h - .5 || player.x + 10 <= block.x || player.x >= block.x + block.w) continue;
            if (previousX + 10 <= block.x + 1) player.x = block.x - 10;
            else if (previousX >= block.x + block.w - 1) player.x = block.x + block.w;
            else if (player.x + 5 < block.x + block.w / 2) player.x = block.x - 10;
            else player.x = block.x + block.w;
            player.vx = 0; player.carryX = 0
        }

        const impactVy = player.vy;
        player.y += player.vy;
        player.onGround = 0;
        player.stand = null;
        for (const spring of springs)
            if (spring.cooldown <= 0 && player.vy >= 0 && player.x + 10 > spring.x && player.x < spring.x + 16 && player.y + PLAYER_HEIGHT >= GROUND_Y - 6 && player.y + PLAYER_HEIGHT < GROUND_Y + 8) {
                player.vy = -7.4;
                spring.cooldown = 15;
                spring.anim = 12;
                spawnFloatingText(spring.x - 4, GROUND_Y - 14, "Boing!");
                sfx.play("spring", spring.x)
            }
        if (player.vy >= 0) {
            for (const platform of platforms)
                if (player.x + 10 > platform[0] && player.x < platform[0] + platform[2] && previousBottom <= platform[1] + .5 && player.y + PLAYER_HEIGHT >= platform[1]) {
                    player.y = platform[1] - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1;
                    player.stand = platform
                }
            for (const block of blocks)
                if (!block.open && player.x + 10 > block.x && player.x < block.x + block.w && previousBottom <= block.y + .5 && player.y + PLAYER_HEIGHT >= block.y) {
                    player.y = block.y - PLAYER_HEIGHT;
                    player.vy = 0;
                    player.onGround = 1;
                    player.stand = [block.x, block.y, block.w]
                }
            for (const movingPlatform of movingPlatforms)
                if (!movingPlatform.off && player.x + 10 > movingPlatform.x && player.x < movingPlatform.x + movingPlatform.w && previousBottom <= movingPlatform.y - movingPlatform.dy + .5 && player.y + PLAYER_HEIGHT >= movingPlatform.y) {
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
                        sfx.play("crumble", crumbler.x);
                        crumbler.timer = 40
                    }
                }
        }

        if (player.vy < 0)
            for (const block of blocks)
                if (!block.open && player.x + 10 > block.x && player.x < block.x + block.w && previousTop >= block.y + block.h - .5 && player.y < block.y + block.h) { player.y = block.y + block.h; player.vy = 0; if (block.onBump) block.onBump(block) }
        if (player.onGround) player.carryX = 0;
        if (sections) sections.update();
        afterLanding(wasOnGround, impactVy);

        if (player.stand && player.stand[3] == "bounce") {
            player.vy = -7.2;
            player.onGround = 0;
            player.usedDouble = 0;
            spawnFloatingText(player.x - 4, player.stand[1] - 14, "Boing!");
            sfx.play("spring", player.x)
        } else if (player.stand && player.stand[3] == "hot" && platformHeat(player.stand) == 2) damagePlayer();

        updateExtras(previousBottom, wasOnGround, impactVy);
        if (player.invulnerableTimer > 0) player.invulnerableTimer--;

        if (player.y > FALL_LIMIT_Y) {
            sfx.play("fall");
            player.invulnerableTimer = 0;
            damagePlayer();
            respawnPlayer()
        }

        for (const checkpointX of checkpoints)
            if (player.x > checkpointX && checkpointX > activeCheckpointX) {
                activeCheckpointX = checkpointX;
                spawnFloatingText(checkpointX, GROUND_Y - 40, "Kontrollpunkt!");
                burst(checkpointX + 6, GROUND_Y - 22, ["#ffd84a", "#ff5555", "#ffffff"], 10, 1.4);
                sfx.play("checkpoint")
            }

        for (const hazard of hazards)
            if (getHazardState(hazard) == 2 && player.x + 10 > hazard[0] && player.x < hazard[0] + 14 && player.y + PLAYER_HEIGHT > GROUND_Y - 44) damagePlayer();

        for (let idx = 0; idx < enemies.length; idx++) {
            const enemy = enemies[idx];
            if (!enemy.isAlive) continue;
            const enemyType = enemy.type,
                scale = enemyType.scale,
                rowsCount = enemyType.rows.length,
                colsCount = enemyType.rows[0].length,
                width = colsCount * scale,
                height = rowsCount * scale,
                centerX = enemy.x + width / 2,
                centerY = enemy.y + height / 2,
                playerCenterX = player.x + 5,
                playerCenterY = player.y + PLAYER_HEIGHT / 2,
                distToKai = Math.hypot(playerCenterX - centerX, playerCenterY - centerY);

            if (enemy.hanging) {
                const withinX = Math.abs(playerCenterX - centerX) < Math.max(16, width / 2 + 6);
                const isUnder = player.y + PLAYER_HEIGHT > enemy.y + height && player.y < enemy.y + height + 54;
                const isOver = player.y + PLAYER_HEIGHT <= enemy.y + height + 2 && player.y + PLAYER_HEIGHT >= enemy.y - 24;
                if (withinX && (isUnder || isOver)) {
                    enemy.hanging = 0;
                    enemy.vy = 0;
                    enemy.direction = playerCenterX >= centerX ? 1 : -1;
                    spawnFloatingText(enemy.x - 6, enemy.y - 8, "Plumps!");
                    sfx.play("stomp", enemy.x)
                } else continue
            }
            if (enemyType.aimDrone && distToKai < 210) {
                enemy.direction = playerCenterX >= centerX ? 1 : -1;
                enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX - width, enemy.x + enemy.direction * enemyType.speed * .65 * diff.enemySpeedMult * getSlowFactor()));
                enemy.y = 88 + Math.sin(frameTick / 20 + enemy.phase) * 14 + (playerCenterY - 96) * .12;
                if (--enemy.shootTimer <= 0) {
                    enemy.shootTimer = Math.max(45, Math.round(115 * diff.shootCooldownMult));
                    const dx = playerCenterX - centerX,
                        dy = playerCenterY - centerY,
                        len = Math.hypot(dx, dy) || 1,
                        spd = 1.65 * diff.projectileSpeedMult;
                    enemyProjectiles.push({
                        x: centerX,
                        y: centerY,
                        vx: dx / len * spd,
                        vy: dy / len * spd,
                        life: 150,
                        color: enemyType.palette.r || "#ff4d4d"
                    });
                    burst(centerX, centerY, ["#ffd33d", "#ff4d4d"], 4, .8);
                    sfx.play("droneShot", centerX);
                }
            } else {
                enemy.x += enemy.direction * enemyType.speed * diff.enemySpeedMult * getSlowFactor();
                if (enemy.x < enemy.minX || enemy.x + width > enemy.maxX) {
                    enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX - width, enemy.x));
                    enemy.direction *= -1;
                }
                if (enemyType.canFly) {
                    enemy.y = 104 + Math.sin(frameTick / 25 + enemy.phase) * 14;
                } else {
                    enemy.vy += .25;
                    enemy.y += enemy.vy;
                    const floorY = enemy.floor || GROUND_Y;
                    if (enemy.y >= floorY - height) {
                        enemy.y = floorY - height;
                        enemy.vy = 0;
                        if (enemyType.canHop && --enemy.hopCooldown <= 0) {
                            enemy.vy = enemyType.isSplitChild ? -3.6 : -4.4;
                            enemy.hopCooldown = enemyType.isSplitChild ? 38 : 60;
                        }
                    }
                }
            }

            if (enemyType.gustEmitter) {
                enemy.gustTimer--;
                if (enemy.gustTimer <= 0) {
                    enemy.gustActive = !enemy.gustActive;
                    enemy.gustTimer = enemy.gustActive ? 55 : 95;
                    if (enemy.gustActive && distToKai < 95) {
                        spawnFloatingText(enemy.x - 6, enemy.y - 8, "Böe!");
                    }
                }
            }

            if (enemyType.tauntMessage && Math.abs(enemy.x - player.x) < 100 && (frameTick + (enemy.phase * 37 | 0)) % 260 == 0) spawnFloatingText(enemy.x - 30, enemy.y - 8, enemyType.tauntMessage);
            if (enemy.invulnerableTimer > 0) {
                enemy.invulnerableTimer--;
                continue
            }
            if (player.x + 10 > enemy.x + 2 && player.x < enemy.x + width - 2 && player.y + PLAYER_HEIGHT > enemy.y + 2 && playerTop() < enemy.y + height - 2) {
                if (player.slide > 0 && !enemyType.canFly && !enemyType.frontShield) { // Rutschtritt
                    bumpCombo();
                    const gainedPoints = awardPoints((enemyType.points || 100) * Math.min(5, fx.combo));
                    killEnemy(enemy, 1); spawnFloatingText(enemy.x, enemy.y - 12, "Rutschtritt! +" + gainedPoints);
                    fx.shake = 2; continue
                }
                if (player.vy > 0 && previousBottom <= enemy.y + 7) {
                    const isFrontHit = enemyType.frontShield && (
                        (enemy.direction > 0 && playerCenterX >= centerX - 1) ||
                        (enemy.direction < 0 && playerCenterX <= centerX + 1)
                    );
                    if (isFrontHit) {
                        player.vy = -4.6;
                        enemy.invulnerableTimer = 18;
                        fx.shake = 3;
                        burst(centerX + enemy.direction * (width / 2), enemy.y + 4, ["#da3633", "#ffd33d", "#f0f6fc"], 7, 1.3);
                        spawnFloatingText(enemy.x - 10, enemy.y - 8, "Schild! Von hinten!");
                        sfx.play("shield", enemy.x);
                        continue;
                    }

                    enemy.hp--;
                    sfx.play("stomp", enemy.x);
                    bumpCombo();
                    fx.hitStop = 3;
                    fx.shake = 3;
                    player.vy = jumpHeld ? -STOMP_BOUNCE_HELD : -STOMP_BOUNCE;
                    enemy.invulnerableTimer = 25;
                    if (enemy.hp < 1) {
                        enemy.isAlive = 0;
                        addDeath(enemy);
                        if (enemyType.splitsOnDeath) spawnSplitChildren(enemy);
                        const gainedPoints = awardPoints((enemyType.points || 100) * Math.min(5, fx.combo));
                        spawnFloatingText(enemy.x, enemy.y - 12, "+" + gainedPoints + " Pkt.");
                        spawnFloatingText(enemy.x, enemy.y - 4, enemyType.defeatMessage);
                        sfx.play("enemyDie", enemy.x);
                    } else spawnFloatingText(enemy.x, enemy.y - 4, getRandomElement(ENEMY_HIT_QUOTES))
                } else damagePlayer();
            }
        }

        for (const proj of enemyProjectiles) {
            proj.x += proj.vx * getSlowFactor();
            proj.y += proj.vy * getSlowFactor();
            proj.life--;
            if (overlaps(proj.x - 2, proj.y - 2, 5, 5)) {
                proj.life = 0;
                damagePlayer();
            }
            if (proj.y >= GROUND_Y || proj.y < 0 || proj.life <= 0) {
                burst(proj.x, Math.min(GROUND_Y - 1, proj.y), [proj.color, "#ffd33d"], 4, .9);
                proj.life = 0;
            }
        }
        enemyProjectiles = enemyProjectiles.filter(proj => proj.life > 0 && Math.abs(proj.x - player.x) < 420);

        for (const item of collectibles)
            if (!item.collected && player.x + 10 > item.x && player.x < item.x + 12 && player.y + PLAYER_HEIGHT > item.y && player.y < item.y + 14) {
                item.collected = 1;
                collectedCount++;
                sfx.play("collect");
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

        if (powers.magnet > 0) for (const token of tokens) if (!token.collected) { // Daten-Magnet zieht Münzen heran
            const dx = player.x + 5 - token.x, dy = player.y + 8 - token.y;
            if (Math.hypot(dx, dy) < 80) { token.x += dx * .14; token.y += dy * .14 }
        }
        for (const token of tokens)
            if (!token.collected && player.x + 10 > token.x - 4 && player.x < token.x + 4 && player.y + PLAYER_HEIGHT > token.y - 4 && player.y < token.y + 4) {
                token.collected = 1;
                const pts = awardPoints(25);
                sfx.play("token");
                spawnFloatingText(token.x - 6, token.y - 6, "+" + pts);
                for (let index = 0; index < 6; index++) particles.push({ x: token.x, y: token.y, vx: Math.cos(index * 1.05) * 1.2, vy: Math.sin(index * 1.05) * 1.2 - .5, life: 20, color: "#ffd84a" })
            }

        for (const cup of coffeeCups)
            if (!cup.collected && player.x + 10 > cup.x && player.x < cup.x + 8 && player.y + PLAYER_HEIGHT > cup.y) {
                cup.collected = 1;
                const food = FOODS[foodOf(cup)];
                sfx.play(food.coffee ? "coffee" : "powerup");
                if (food.power) powers[food.power] = Math.max(powers[food.power], Math.min(POWER_INFO[food.power][3], food.dur || 400));
                if (hearts < 3) {
                    hearts++;
                    spawnFloatingText(cup.x - 10, cup.y - 6, "+1 " + food.name)
                } else spawnFloatingText(cup.x - 10, cup.y - 6, food.name + "!");
                if (food.power) spawnFloatingText(cup.x - 10, cup.y - 16, food.perk)
            }

        particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += .05;
            particle.life--
        });
        particles = particles.filter(particle => particle.life > 0);

        // Finale: Ist der Endgegner besiegt und alles gesammelt, startet Kais Abreise in der Zeitmaschine von selbst
        if (!finale && currentLevelIndex == LEVEL_COUNT - 1 && boss && !boss.isAlive && collectedCount >= collectibles.length && player.x > levelWidth - 450) startFinale();
        if (!finale && player.x > levelWidth - 50) {
            if (collectedCount < collectibles.length || (boss && boss.isAlive)) {
                player.x = levelWidth - 52;
                sfx.play("locked");
                showBanner(collectedCount < collectibles.length ? (currentLevelIndex == LEVEL_COUNT - 1 ? "Zeitmaschine gesperrt" : "Tür verschlossen") + ": Es fehlen noch " + (collectibles.length - collectedCount) + " Items!" : "Tür verschlossen: Erst den " + getBossLabel(currentLevelIndex) + " besiegen!", 2500)
            } else showLevelCompleteOverlay()
        }
    }

    /* ===== Overlays ===== */
    function showOverlay(htmlContent, onClose) {
        overlayElement.innerHTML = "<div class=card>" + htmlContent + "</div>";
        overlayElement.style.display = "block";
        isPaused = 1;
        overlayCloseCallback = onClose || null;
        inputState.left = inputState.right = 0;
        jumpHeld = 0
    }

    function hideOverlay() {
        overlayElement.style.display = "none";
        isPaused = 0;
        overlayCloseCallback = null
    }

    function startLevel(levelIndex) {
        if (isSecretLevel(levelIndex)) { secretKeys[levelIndex] = 0; secretSeen[LEVEL_THEMES[levelIndex].key] = 1 }
        buildLevel(levelIndex);
        sfx.ambience(levelIndex);
        const pillar = PILLARS[levelIndex], head = "<div class=eb>" + (isSecretLevel(levelIndex) ? LEVEL_THEMES[levelIndex].bonusLabel : "Level " + (levelIndex + 1) + " von " + LEVEL_COUNT) + " · " + pillar.title + " · Stufe: " + getDiff().label + "</div><h1>" + LEVEL_THEMES[levelIndex].name + "</h1>";
        showOverlay(head + "<p>Hintergründe werden gemalt …</p><div class=loadbar><i id=ldb></i></div>");
        backgrounds.prepare(levelIndex, levelWidth, fraction => { const bar = querySelector("#ldb"); if (bar) bar.style.width = Math.round(fraction * 100) + "%" }).then(() => {
            if (currentLevelIndex !== levelIndex) return;
            const begin = () => {
                hideOverlay();
                const now = new Date();
                if (now.getMonth() == 10 && now.getDate() == 11 && !fastnachtShown) { // Easter Egg: Fastnachtsbeginn
                    fastnachtShown = 1;
                    showBanner("Helau! Heute ist 11.11. – KAI hat Konfetti dabei!", 3500);
                    for (let index = 0; index < 60; index++) particles.push({ x: player.x + 5 + Math.random() * 20 - 10, y: player.y - 8, vx: Math.random() * 3 - 1.5, vy: -Math.random() * 2.5, life: 50 + Math.random() * 40 | 0, color: ["#d52b2b", "#ffd84a", "#38bdf8", "#4ade80", "#fff"][index % 5] })
                }
            };
            showOverlay(head + "<p>" + LEVEL_THEMES[levelIndex].introMessage + "</p>" + archivHtml(levelIndex, 0) + "<div class=lvl-summary>" + pillar.summary.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") + "</div><p><button id=go>Los geht’s (Enter)</button></p>", begin);
            querySelector("#go").onclick = begin
        })
    }

    /* ===== Wiederspielwert: Relikte, Bestzeiten, Medaillen, freischaltbare Helm-Looks ===== */
    const SAVE_KEY = "kmw-medaillen",
        RELICS = [["Messing-Manometer", "#c9a040"], ["Goldene Turbinenschaufel", "#ffd84a"], ["Gläserner Aschekristall", "#ff7a2a"], ["Silberne Festplatte", "#c8d4e0"], ["Rotorblatt-Pokal", "#7ad0ff"], ["Goldener Polierhelm", "#ffd84a"],
            ["Diamant-Zelle", "#3ddc84"], ["Plasma-Kristall", "#ff2a85"], ["Eukalyptus-Zweig in Gold", "#6fd36f"], ["Goldenes Megafon", "#ffb000"], ["Gold-Lebkuchenherz", "#d56a3a"], ["Goldene Narrenkappe", "#d52b2b"]],
        MEDALS = [["Bronze", "🥉", "#c98a4a"], ["Silber", "🥈", "#c8d4e0"], ["Gold", "🥇", "#ffd84a"]],
        // Helm-Looks: [Id, Name, Helmfarbe, Anzug, nötige Medaillenpunkte (Bronze 1, Silber 2, Gold 3, je Level beste Stufe; max. 36)]
        LOOKS = [["std", "Standard", "#fd3", "#1f5aa6", 0], ["gold", "Goldhelm", "#ffc21a", "#1f5aa6", 6], ["neon", "Neon-Pink", "#ff4fa8", "#2a2f6a", 12],
            ["narr", "Narrenkappe", "#d52b2b", "#2a5fc0", 20], ["platin", "Platin + Funkenspur", "#e8f1ff", "#3a3f4a", 30]];
    let saveData = { best: {}, medal: {}, relic: {}, look: "std" };
    try { saveData = Object.assign(saveData, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")) } catch (e) { /* ohne Speicher: nur für diese Sitzung */ }
    const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData)) } catch (e) { } };
    const medalPoints = () => { let sum = 0; for (let l = 0; l < LEVEL_THEMES.length; l++) { let best = -1; for (const k in DIFFICULTIES) best = Math.max(best, saveData.medal[l + "-" + k] == null ? -1 : saveData.medal[l + "-" + k]); sum += best + 1 } return sum };
    const lookUnlocked = l => medalPoints() >= l[4];
    const applyLook = () => { const l = LOOKS.find(q => q[0] == saveData.look && lookUnlocked(q)) || LOOKS[0]; Object.assign(PLAYER_PALETTE, makePlayerPalette(l[2], l[3])); return l };

    const COMBO_COLORS = [["#ffd84a", "#fff"], ["#ff9a2a", "#ffd84a"], ["#ff4a7a", "#ffd84a"], ["#c04aff", "#00f0ff", "#fff"]],
        RATING_KEY = "kmw-sterne";

    // Levelwertung: drei Abzeichen, jedes bringt einen Stern (mindestens einer fürs Durchspielen)
    function rateLevel() {
        const all = tokens.concat(...secretRooms.map(room => room.tokens || [])),
            coins = all.filter(t => t.collected).length,
            coinShare = all.length ? coins / all.length : 1,
            secret = secretRooms.some(room => room.discovered) || !!levelStats.secretModule,
            badges = [
                { label: "Sammler", detail: coins + "/" + all.length + " Münzen", ok: coinShare >= .8 },
                { label: "Unversehrt", detail: levelStats.hits + " Treffer", ok: levelStats.hits <= (getDiff().startHearts > 3 ? 1 : 0) + (currentDifficultyKey == "schwer" ? 1 : 0) },
                { label: secret ? "Entdecker" : "Kombo-Profi", detail: (secret ? "Geheimraum · " : "") + "Kombo x" + Math.min(5, levelStats.maxCombo), ok: secret || levelStats.maxCombo >= 4 }
            ],
            stars = Math.max(1, badges.filter(b => b.ok).length);
        let best = stars, isRecord = 0;
        try {
            const saved = JSON.parse(localStorage.getItem(RATING_KEY) || "{}"), key = currentLevelIndex + "-" + currentDifficultyKey;
            if (!saved[key] || stars > saved[key]) { if (saved[key]) isRecord = 1; saved[key] = stars; localStorage.setItem(RATING_KEY, JSON.stringify(saved)) }
            best = Math.max(stars, saved[key] || 0)
        } catch (e) { /* Speicher nicht verfügbar: Wertung nur anzeigen */ }
        // Medaille: Sterne (0-2 Zusatzpunkte) + Relikt + Zeit unter Richtzeit; ab 2 Punkten Silber, ab 3 Gold
        const parMs = Math.ceil(levelWidth / 1.7 * TICK_MS * 2.4 / 5000) * 5000,
            relic = !!levelStats.relic, underPar = levelTimeMs <= parMs,
            points = (stars - 1) + (relic ? 1 : 0) + (underPar ? 1 : 0),
            medal = points >= 3 ? 2 : points >= 2 ? 1 : 0,
            key = currentLevelIndex + "-" + currentDifficultyKey,
            before = medalPoints(), prevBest = saveData.best[key];
        let newBest = 0, newMedal = 0;
        if (prevBest == null || levelTimeMs < prevBest) { saveData.best[key] = Math.round(levelTimeMs); newBest = prevBest != null }
        if (saveData.medal[key] == null || medal > saveData.medal[key]) { newMedal = saveData.medal[key] != null; saveData.medal[key] = medal }
        if (relic) saveData.relic[currentLevelIndex] = 1;
        persist();
        const unlocked = LOOKS.filter(l => l[4] > before && l[4] <= medalPoints());
        return { stars, best, isRecord, badges, medal, relic, underPar, parMs, newBest, newMedal, unlocked, bestMs: saveData.best[key], relicName: (RELICS[currentLevelIndex] || RELICS[0])[0], hasRelicBefore: !!saveData.relic[currentLevelIndex] }
    }

    // Ergebnisblock am Levelende: links Medaille und Sterne, rechts die fünf Kriterien als ausgerichtete Tabelle, darunter Bestzeit und Hinweise
    // B.I.F.F.-Avatar: Hologramm mit Geisterbild, Scanlines und gelegentlichen Glitches
    function drawHologram(rows, palette, x, y, scale, flip, t, active) {
        const h = rows.length, w = rows[0].length, glitch = active && t % 97 < 5, gx = glitch ? (t % 2 ? 3 : -3) : 0;
        context.save();
        context.globalAlpha = .22; drawSprite(rows, palette, x + (flip ? -2 : 2), y - 1, scale, flip);
        context.globalAlpha = (t >> 2) % 23 == 0 ? .6 : .93;
        drawSprite(rows, palette, x + gx, y, scale, flip);
        context.globalAlpha = 1;
        context.beginPath(); context.rect(x - 2, y, w + 4, h); context.clip();
        for (let row = (t >> 1) % 3; row < h; row += 3) drawRect("rgba(0,229,255,.12)", x - 2, y + row, w + 4, 1);
        const sweep = (t * .8) % (h + 20) - 10; drawRect("rgba(127,255,255,.35)", x - 2, y + sweep, w + 4, 1);
        if (glitch) drawRect("rgba(255,46,147,.45)", x - 2, y + (t * 7) % h, w + 4, 3);
        context.restore()
    }

    // Hintergrundgeschichte: B.I.F.F. (Energiemanagement 2050) löscht die Betriebsarchive – KAI stellt sie Level für Level wieder her
    function archivHtml(levelIndex, restored) {
        const a = LEVEL_THEMES[levelIndex].archiv;
        if (!a) return "";
        const text = restored ? "Archiv „" + a + "“ wiederhergestellt ✔" : levelIndex == LEVEL_COUNT - 1 ? "Zugriff auf „" + a + "“ verweigert. Systemmeldung: Verbrauch 0 kWh · Effizienz 100 %" : "Archiv „" + a + "“ wird bereinigt … Effizienz 100 %";
        return "<div style='display:inline-block;margin:6px 0 4px;padding:3px 10px;border-radius:4px;background:rgba(0,0,0,.35);border:1px solid rgba(127,208,255,.45);color:" + (restored ? "#3ddc84" : "#7fd0ff") + ";font:12px monospace;text-align:left'>📟 B.I.F.F.: " + text + "</div>"
    }

    function buildResultHtml(r) {
        const m = MEDALS[r.medal],
            star = k => "<span style='font-size:22px;color:" + (k < r.stars ? "#ffd84a" : "#4a505a") + ";text-shadow:0 0 " + (k < r.stars ? 6 : 0) + "px #ffb000'>★</span>",
            rows = r.badges.map(b => [b.ok, b.label, b.detail]).concat([[r.relic, "Relikt", r.relic ? r.relicName : "im Geheimraum"], [r.underPar, "Zeit", formatDuration(levelTimeMs) + " (Richtzeit " + formatDuration(r.parMs) + ")"]]),
            row = x => "<span style='color:" + (x[0] ? "#3ddc84" : "#7d8794") + ";text-align:center'>" + (x[0] ? "✔" : "✘") + "</span><strong style='color:" + (x[0] ? "#e8f5ee" : "#aab2bd") + ";text-align:left'>" + x[1] + "</strong><span style='color:#9aa4b0;text-align:left'>" + x[2] + "</span>";
        return "<div style='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 26px;margin:12px auto 8px;padding:12px 16px;max-width:560px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(0,0,0,.28)'>" +
                "<div style='text-align:center;min-width:110px'>" +
                    "<div style='font-size:46px;line-height:1;text-shadow:0 0 14px " + m[2] + "'>" + m[1] + "</div>" +
                    "<div style='margin-top:4px;color:" + m[2] + ";font-weight:bold;font-size:13px;letter-spacing:.5px'>" + m[0].toUpperCase() + (r.newMedal ? " · NEU" : "") + "</div>" +
                    "<div style='margin-top:2px'>" + [0, 1, 2].map(star).join("") + "</div>" +
                "</div>" +
                "<div style='display:grid;grid-template-columns:auto auto auto;gap:5px 10px;align-items:baseline;font-size:12px;line-height:1.35'>" + rows.map(row).join("") + "</div>" +
            "</div>" +
            archivHtml(currentLevelIndex, 1) +
            "<div style='font-size:12px;color:#9aa4b0;margin:0 0 4px'>⏱ Bestzeit " + formatDuration(r.bestMs) + (r.newBest ? " <span style='color:#ffd84a'>· neuer Rekord!</span>" : "") +
                (r.isRecord ? " &nbsp;·&nbsp; <span style='color:#ffd84a'>neue Bestwertung ★" + r.stars + "</span>" : "") + "</div>" +
            (r.unlocked.length ? "<div style='display:inline-block;margin:4px 0;padding:3px 10px;border-radius:12px;background:rgba(255,216,74,.16);border:1px solid rgba(255,216,74,.5);color:#ffd84a;font-size:12px'>🎁 Neuer Look: <strong>" + r.unlocked.map(l => l[1]).join(", ") + "</strong> · Auswahl im Titelbildschirm</div>" : "")
    }

    function showLevelCompleteOverlay() {
        sfx.ambience(-1);
        sfx.play("levelComplete");
        const rating = rateLevel(),
            pillar = PILLARS[currentLevelIndex],
            isLastLevel = currentLevelIndex == LEVEL_COUNT - 1,
            nextLevelIndex = getNextLevelIndex(currentLevelIndex);
        showOverlay(
            "<div class=eb>" + (isSecretLevel(currentLevelIndex) ? LEVEL_THEMES[currentLevelIndex].hudLabel : "Level " + (currentLevelIndex + 1)) + " geschafft · Stufe: " + getDiff().label + "</div>" +
            "<h1>" + pillar.title + "</h1>" +
            buildResultHtml(rating) +
            "<p class=score-box>" +
                "<strong>Aktuelles Level:</strong> +" + levelScore + " Punkte in " + formatDuration(levelTimeMs) + "<br>" +
                "<strong>Gesamt:</strong> " + totalScore + " Punkte in " + formatDuration(totalTimeMs) +
            "</p>" +
            "<p><button id=nx>" + (isLastLevel ? "Weiter zum Abspann" : isSecretLevel(nextLevelIndex) ? LEVEL_THEMES[nextLevelIndex].enterLabel : "Weiter zu Level " + (nextLevelIndex + 1)) + " (Enter)</button></p>",
            () => isLastLevel ? playCine("outro", showGameCompleteOverlay) : startLevel(nextLevelIndex)
        );
        querySelector("#nx").onclick = overlayCloseCallback;
    }

    function buildEnemyCreditsHtml() {
        const credits = ENEMY_TYPES.filter(enemyType => !enemyType.isSplitChild && (!enemyType.bonus || secretSeen[enemyType.bonus])).map(enemyType => {
            let extraTag = "";
            if (enemyType.aimDrone) extraTag = " · schießt";
            else if (enemyType.frontShield) extraTag = " · Schild vorn";
            else if (enemyType.splitsOnDeath) extraTag = " · teilt sich";
            else if (enemyType.gustEmitter) extraTag = " · Böen";
            return "<div class=cr-actor>" +
                "<img src='" + createEnemyPreviewDataUrl(enemyType) + "' alt='" + enemyType.name + "'>" +
                "<div class=cr-name>" + enemyType.name + "</div>" +
                "<div class=cr-quote>„" + enemyType.defeatMessage + "“</div>" +
                "<div class=cr-meta>" + enemyType.points + " Punkte" + (enemyType.maxHp > 1 ? " · " + enemyType.maxHp + " ♡" : "") + extraTag + "</div>" +
            "</div>";
        });
        return { html: credits.join(""), count: credits.length };
    }

    // Bosse im Abspann: erst die Mini-Bosse, dann der Endgegner (stehen gemeinsam mit den normalen Gegnern in einem zweispaltigen Raster)
    function buildBossCreditsHtml() {
        const bossCredit = levelIndex => {
            const sprite = BOSS_SPRITES[levelIndex], info = BOSSES[levelIndex];
            return "<div class=cr-actor>" +
                "<img src='" + createSpritePreviewDataUrl(sprite.frames[0], sprite.palette, 3) + "' alt='" + info[0] + "'>" +
                "<div class=cr-name>" + info[0] + "</div>" +
                "<div class=cr-meta>" + getBossLabel(levelIndex) + " · " + LEVEL_THEMES[levelIndex].name + " · " + getBossMaxHp(levelIndex) + " ♡</div>" +
            "</div>";
        };
        const indices = BOSSES.map((info, levelIndex) => levelIndex).filter(levelIndex => !LEVEL_THEMES[levelIndex].bonus || secretSeen[LEVEL_THEMES[levelIndex].key]),
            finalIndices = indices.filter(levelIndex => getBossLabel(levelIndex) == "Endgegner"),
            miniIndices = indices.filter(levelIndex => getBossLabel(levelIndex) != "Endgegner");
        return {
            html: miniIndices.map(bossCredit).join("") + finalIndices.map(bossCredit).join(""),
            count: miniIndices.length + finalIndices.length
        };
    }

    function showGameCompleteOverlay() {
        sfx.ambience(-1);
        sfx.play("gameComplete");
        const enemyCredits = buildEnemyCreditsHtml(),
            bossCredits = buildBossCreditsHtml(),
            rollSeconds = Math.round(16 + Math.ceil((enemyCredits.count + bossCredits.count) / 2) * 4.8),
            openedAt = performance.now();
        showOverlay(
            "<div class=credits-stage>" +
                "<canvas class=tt-canvas></canvas><div class=tt-shade></div>" +
                "<div class='credits-bar top'></div>" +
                "<div class='credits-bar bottom'></div>" +
                "<div class=credits-body></div>" +
                "<div class=credits-skip>Enter: überspringen</div>" +
            "</div>",
            () => { if (performance.now() - openedAt > 700) showCreditsFinalScreen() }
        );
        const body = overlayElement.querySelector(".credits-body");
        body.innerHTML =
            "<div class=credits-roll style='--cr-duration:" + rollSeconds + "s'>" +
                "<div class=cr-spacer-top></div>" +
                "<div class=cr-kicker>KMW präsentiert</div>" +
                "<h1><span class=kai>KAI</span> unter Strom ⚡</h1>" +
                "<div class=cr-kicker>Ein Rundgang durch Geschichte und Zukunft</div>" +
                "<div class=cr-section>In den Rollen der Widersacher</div>" +
                "<div class=cr-grid>" + enemyCredits.html + bossCredits.html + "</div>" +
                "<div class=cr-section>Und in der Hauptrolle</div>" +
                "<div class=cr-actor><img src='" + createPlayerPreviewDataUrl(8) + "' alt='KAI' class=cr-hero>" +
                    "<div class=cr-name>KAI</div>" +
                    "<div class=cr-meta>Springt, sammelt, rettet die Energiewende</div></div>" +
                "<p class=cr-note>Bei den Dreharbeiten wurden keine Kraftwerk beschädigt.<br>Allen besiegten Gegnern geht es den Umständen entsprechend.</p>" +
                "<div class=cr-spacer-bottom></div>" +
            "</div>";
        body.querySelector(".credits-roll").addEventListener("animationend", showCreditsFinalScreen);
        backgrounds.prepare(currentLevelIndex, levelWidth).then(() => startBackdrop(overlayElement.querySelector(".tt-canvas"), currentLevelIndex, levelWidth, .22, false))
    }

    /* ===== Highscore (pro Schwierigkeitsgrad, im Browser gespeichert) ===== */
    const HIGHSCORE_KEY = "kmw-kai-highscores-v1";

    function loadHighscores() {
        try {
            const data = JSON.parse(localStorage.getItem(HIGHSCORE_KEY));
            return data && typeof data == "object" ? data : {}
        } catch (error) { return {} }
    }

    function getHighscore() {
        const entry = loadHighscores()[currentDifficultyKey];
        return entry && Number.isFinite(entry.score) ? entry : null
    }

    function getHighscoreHtml(best) {
        return best
            ? "<p class=tt-hint>🏆 <small>Bestwert auf Stufe „" + getDiff().label + "“: <strong>" + best.score + " Punkte</strong> in " + formatDuration(best.timeMs || 0) + "</small></p>"
            : "<p class=tt-hint>🏆 <small>Noch kein Bestwert auf Stufe „" + getDiff().label + "“.</small></p>"
    }

    // Speichert den Endstand, wenn er den Bestwert der gewählten Stufe schlägt (bei gleichem Score zählt die schnellere Zeit)
    function saveHighscore() {
        const previous = getHighscore(),
            isNew = totalScore > 0 && (!previous || totalScore > previous.score || (totalScore == previous.score && totalTimeMs < (previous.timeMs || Infinity)));
        if (isNew) {
            try {
                const all = loadHighscores();
                all[currentDifficultyKey] = { score: totalScore, timeMs: Math.round(totalTimeMs) };
                localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(all))
            } catch (error) { /* Speicher gesperrt (z. B. privater Modus): das Spiel läuft trotzdem weiter */ }
        }
        return { isNew, best: isNew ? { score: totalScore, timeMs: Math.round(totalTimeMs) } : previous }
    }

    function showCreditsFinalScreen() {
        const body = overlayElement.querySelector(".credits-body");
        if (!body || body.querySelector(".credits-final")) return;
        const skipHint = overlayElement.querySelector(".credits-skip");
        if (skipHint) skipHint.remove();
        const result = chefModeUsed ? null : saveHighscore(),
            highscoreHtml = !result
                ? "<p class=tt-hint><small>Chef-Modus aktiv: Der Score kommt nicht in die Bestenliste.</small></p>"
                : result.isNew
                    ? "<p class=tt-hint>🏆 <strong>Neuer Bestwert</strong> auf Stufe „" + getDiff().label + "“!</p>"
                    : getHighscoreHtml(result.best);
        body.innerHTML =
            "<div class=credits-final><div class='tt-panel tt-final'>" +
                "<div class=eb>Rundgang abgeschlossen · Stufe: " + getDiff().label + "</div>" +
                "<h1>KAI hat seinen Rundgang durch die Geschichte der KMW und ihrer Anlagen abgeschlossen</h1>" +
                "<p class=score-box>🏆 <strong>Finaler Score: " + totalScore + " Punkte</strong> &nbsp;|&nbsp; ⏱ <strong>Gesamtzeit: " + formatDuration(totalTimeMs) + "</strong></p>" +
                highscoreHtml +
                "<p><button id=ag>Nochmal spielen (Enter)</button></p>" +
            "</div></div>";
        overlayCloseCallback = showTitleScreen;
        querySelector("#ag").onclick = showTitleScreen
    }

    // Rendert ein Raster-Sprite in ganzzahliger Vergrößerung als Data-URL (Vorschau in Titelbildschirm und Abspann)
    function createSpritePreviewDataUrl(rows, palette, zoom) {
        const previewCanvas = document.createElement("canvas");
        previewCanvas.width = Math.max(...rows.map(row => row.length)) * zoom;
        previewCanvas.height = rows.length * zoom;
        const previewCtx = previewCanvas.getContext("2d");
        rows.forEach((row, rowIndex) => {
            for (let colIndex = 0; colIndex < row.length; colIndex++) {
                const color = palette[row[colIndex]];
                if (color) {
                    previewCtx.fillStyle = color;
                    previewCtx.fillRect(colIndex * zoom, rowIndex * zoom, zoom, zoom);
                }
            }
        });
        return previewCanvas.toDataURL();
    }

    function createEnemyPreviewDataUrl(enemyType) {
        const size = Math.max(enemyType.rows[0].length, enemyType.rows.length);
        return createSpritePreviewDataUrl(enemyType.rows, enemyType.palette, Math.max(1, Math.floor(80 / size)));
    }

    function createPlayerPreviewDataUrl(zoom) {
        return createSpritePreviewDataUrl(PLAYER_FRAME_IDLE, PLAYER_PALETTE, zoom || 1);
    }

    // Animierte Spielkulisse hinter Titelbildschirm und Abspann: dieselben Parallax-Ebenen wie im Spiel, langsam durchgescrollt
    let backdropFrame = 0, backdropLevel = -1;
    function startBackdrop(canvas, levelIndex, width, speed, withKai) {
        if (!canvas) return;
        if (levelIndex != backdropLevel) { backdropLevel = levelIndex; backdropFrame = 0 }
        const ctx = canvas.getContext("2d"), theme = LEVEL_THEMES[levelIndex],
            still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches,
            kaiHeight = PLAYER_FRAME_IDLE.length;
        canvas.width = VIEW_WIDTH * RENDER_SCALE;
        canvas.height = VIEW_HEIGHT * RENDER_SCALE;
        const tick = () => {
            if (!canvas.isConnected || overlayElement.style.display == "none") return; // Overlay wurde geschlossen oder ersetzt
            if (!still) backdropFrame++;
            const cameraX = (backdropFrame * speed) % Math.max(1, width - VIEW_WIDTH);
            ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
            ctx.fillStyle = "#0b0e12";
            ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            backgrounds.draw(ctx, cameraX, backdropFrame, levelIndex, width);
            ctx.fillStyle = theme.groundColor;
            ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
            ctx.fillStyle = theme.groundTopColor;
            ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 3);
            ctx.fillStyle = "rgba(0,0,0,.25)";
            for (let x = -(cameraX % 20); x < VIEW_WIDTH; x += 20) ctx.fillRect(Math.round(x), GROUND_Y + 3, 1, VIEW_HEIGHT - GROUND_Y - 3);
            if (withKai) { // KAI steht im Leerlauf am Rand und wippt leicht
                const bob = backdropFrame >> 5 & 1, top = GROUND_Y - kaiHeight + 1 - bob;
                PLAYER_FRAME_IDLE.forEach((row, rowIndex) => {
                    for (let col = 0; col < row.length; col++) {
                        const color = PLAYER_PALETTE[row[col]];
                        if (color) { ctx.fillStyle = color; ctx.fillRect(14 + col, top + rowIndex, 1, 1) }
                    }
                })
            }
            requestAnimationFrame(tick)
        };
        tick()
    }

    function showTitleScreen(instant) {
        sfx.ambience(-1);
        totalScore = 0;
        totalTimeMs = 0;
        chefModeUsed = 0;
        for (const key in secretKeys) delete secretKeys[key];
        for (const key in secretSeen) delete secretSeen[key];
        buildLevel(0);
        backgrounds.prepare(0, levelWidth);
        applyLook();
        const kaiSrc = createPlayerPreviewDataUrl(),
            pts = medalPoints(), relicCount = Object.keys(saveData.relic).length,
            lookHtml = "<div style='margin:6px 0 2px;font-size:11px;color:#c8d4e0'>🏅 Medaillenpunkte " + pts + "/" + LEVEL_THEMES.length * 3 + " · ◆ Relikte " + relicCount + "/" + LEVEL_THEMES.length + "</div>" +
                "<div class=look-picker style='display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin-bottom:4px'>" + LOOKS.map(l => {
                    const ok = lookUnlocked(l), sel = ok && (saveData.look == l[0] || (saveData.look == null && l[0] == "std"));
                    return "<div role=button tabindex=0 class=look-btn data-look='" + l[0] + "' title='" + (ok ? l[1] : l[1] + " – ab " + l[4] + " Medaillenpunkten") + "' style='cursor:" + (ok ? "pointer" : "not-allowed") + ";font-size:10px;padding:2px 6px;border-radius:9px;border:1px solid " + (sel ? "#ffd84a" : "#556") + ";background:" + (sel ? "rgba(255,216,74,.2)" : "rgba(0,0,0,.35)") + ";color:" + (ok ? "#fff" : "#778") + "'>" +
                        "<span style='display:inline-block;width:8px;height:8px;border-radius:50%;background:" + (ok ? l[2] : "#445") + ";margin-right:4px'></span>" + (ok ? l[1] : "🔒 " + l[4] + " Pkt.") + "</div>"
                }).join("") + "</div>";
        const difficultyPickerHtml =
            "<div class=diff-picker>" +
            Object.entries(DIFFICULTIES).map(([key, cfg]) => {
                const selected = key === currentDifficultyKey;
                return "<div role=button tabindex=0 class=diff-kai data-diff='" + key + "' aria-pressed='" + (selected ? "true" : "false") + "'>" +
                    "<img src='" + kaiSrc + "' alt='" + cfg.label + " KAI'>" +
                    "<span>" + cfg.label + "</span>" +
                "</div>";
            }).join("") +
            "</div>";

        showOverlay(
            "<div class='credits-stage title-stage" + (instant === true ? " still" : "") + "'>" +
                "<canvas class=tt-canvas></canvas><div class=tt-shade></div>" +
                "<div class='credits-bar top'></div>" +
                "<div class='credits-bar bottom'></div>" +
                "<div class=title-body><div class=title-inner>" +
                    "<div class=tt-kicker style='--i:0'>Das Abenteuer KMW</div>" +
                    "<h1 style='--i:1'><span class=kai>KAI</span> unter Strom ⚡</h1>" +
                    "<h2 class=tt-lead style='--i:2'>Begleite KAI auf seinem (mehr oder weniger) offiziellen Betriebsrundgang durch die Anlagen und Baustellen der KMW!</h2>" +
                    "<div class='tt-panel' style='--i:3'>" +
                        "<div class='tt-col tt-col-text'>" +
                            "<p class=tt-text>Von den verrußten Anfängen der Stromerzeugung anno 1899 über unsere konventionellen Kraftwerke, das MHKW und das Rechenzentrum bis hin zur Dauerbaustelle Campus und einer glänzenden Zukunftsvision im Jahr 2050: Jedes Level serviert dir ein weiteres Puzzleteil der KMW – ganz ohne langweilige PowerPoint-Präsentation.</p>" +
                            "<p class=tt-rules>Zeig den Gegnern, wer hier das Hausrecht hat, und springe sie von oben an – nur beim Sicherheitsinspektor empfiehlt sich der taktische Angriff von hinten (wegen der Vorschriften!). Halte dich fern von tiefen Abgründen, heißem Dampf, offenen Flammen, Schweißfunken und übereifrigen Drohnen. Nutze Fähren und Aufzüge, beweise Mut auf bröckelnden Plattformen sowie Sprungfedern und staube Token für fette Bonuspunkte ab. Augen auf: Gut versteckt befindet sich in jedem Level ein geheimer Raum! Am Ende wartet jeweils ein Mini-Boss auf dein persönliches Feedback. Power-ups retten dir den Tag, aufsteigende Dampfsäulen dienen als Express-Lift nach oben, und wer ohne Pause Gegner plattmacht, kassiert satte Kombo-Punkte.</p>" +
                            "<p class=tt-hint>🕹 <small>Steuere KAI mit den Pfeiltasten durch den Dienstplan und hebe mit der Leertaste elegant ab.</small></p>" +
                        "</div>" +
                        "<div class='tt-col tt-col-pick'>" +
                            "<p class=tt-pick><strong>Wähle deinen KAI (und entscheide, wie viel Nervennahrung du gleich brauchst):</strong></p>" +
                            difficultyPickerHtml + lookHtml +
                            getHighscoreHtml(getHighscore()) +
                            (CHRISTMAS_LEVEL >= 0 && isChristmasSeason() ? "<p class=tt-hint>🎄 <small>Frohe Festtage! Die Schicht beginnt auf dem Weihnachtsmarkt East Side.</small></p>" : "") +
                            (FASTNACHT_LEVEL >= 0 && isFastnachtDay() && !(CHRISTMAS_LEVEL >= 0 && isChristmasSeason()) ? "<p class=tt-hint>🎭 <small>Helau! Die Schicht beginnt heute beim Fastnachtsumzug.</small></p>" : "") +
                            "<p class=tt-start><button id=go>Schicht beginnen (Enter)</button></p>" +
                            "<p class=tt-hint style='margin-top:4px'><small><a id=ip role=button tabindex=0 style='cursor:pointer;text-decoration:underline'>🎬 Vorspann ansehen</a></small></p>" +
                        "</div>" +
                    "</div>" +
                "</div></div>" +
            "</div>",
            () => beginRun()
        );
        startBackdrop(overlayElement.querySelector(".tt-canvas"), 0, levelWidth, .3, true);
        overlayElement.querySelectorAll(".diff-kai").forEach(el => {
            const selectDiff = () => {
                currentDifficultyKey = el.getAttribute("data-diff");
                showTitleScreen(true);
            };
            el.onclick = selectDiff;
            el.onkeydown = e => {
                if (e.code === "Enter" || e.code === "Space") {
                    e.preventDefault();
                    e.stopPropagation();
                    selectDiff();
                }
            };
        });
        overlayElement.querySelectorAll(".look-btn").forEach(el => {
            const pick = () => { const l = LOOKS.find(q => q[0] == el.getAttribute("data-look")); if (!l || !lookUnlocked(l)) { sfx.play("locked"); return } saveData.look = l[0]; persist(); showTitleScreen(true) };
            el.onclick = pick;
            el.onkeydown = e => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); e.stopPropagation(); pick() } }
        });
        querySelector("#go").onclick = beginRun;
        querySelector("#ip").onclick = () => playCine("intro", () => showTitleScreen(true));
    }

    /* ===== Zeichnen ===== */
    function drawSecretRooms(cameraX) {
        const sx = x => Math.round(x - cameraX),
            theme = LEVEL_THEMES[currentLevelIndex];

        for (const room of secretRooms) {
            if (!room.unlocked) continue;

            const wallScreenX = sx(room.wallX),
                roomScreenX = sx(room.roomX),
                roomEndScreenX = sx(room.roomEndX);

            if (roomEndScreenX < -30 || wallScreenX > 350) continue;

            drawRect("rgba(10, 14, 22, 0.72)", roomScreenX, room.roomY, room.roomW, room.roomH);
            drawRect("rgba(255, 216, 74, 0.22)", roomScreenX, room.roomY, room.roomW, 2);
            drawRect(theme.platformColor, roomScreenX, room.roomY, room.roomW, 4);
            drawRect("#2a313c", roomEndScreenX - 3, room.roomY, 3, room.roomH);
            drawRect("rgba(255, 216, 74, 0.14)", wallScreenX, room.wallTop, room.wallW, room.wallH);
            drawRect("#ffd84a", wallScreenX, room.platformY - 2, room.wallW, 2);

            for (const token of room.tokens) {
                if (token.collected) continue;
                const tx = sx(token.x),
                    ty = Math.round(token.y + Math.sin(frameTick / 11 + token.x) * 1.5),
                    halfWidth = 1 + Math.round(Math.abs(Math.cos(frameTick / 10 + token.x)) * 3);
                drawRect("#a87d12", tx - halfWidth - 1, ty - 5, halfWidth * 2 + 2, 10);
                drawRect("#ffd84a", tx - halfWidth, ty - 4, halfWidth * 2, 8);
                drawRect("#fff6c0", tx - halfWidth, ty - 4, Math.max(1, halfWidth - 1), 2);
            }

            if (room.relic && !room.relic.collected) {
                const col = (RELICS[currentLevelIndex] || RELICS[0])[1], rx = sx(room.relic.x), ry = Math.round(room.relic.y + Math.sin(frameTick / 13) * 2);
                drawCircle("rgba(255,240,170," + (.22 + .12 * Math.sin(frameTick / 7)) + ")", rx, ry, 12);
                for (let k = -5; k <= 5; k++) { const w = 6 - Math.abs(k); drawRect(k < 0 ? "#fff" : col, rx - w, ry + k, w * 2 + 1, 1) } // Raute
                drawRect("rgba(0,0,0,.25)", rx, ry - 4, 4, 9); drawRect("#fff", rx - 3, ry - 3, 2, 2);
                drawRect("#fff", rx + Math.cos(frameTick / 9) * 10, ry + Math.sin(frameTick / 9) * 7, 2, 2); drawRect("#fff", rx + Math.cos(frameTick / 9 + 3.14) * 10, ry + Math.sin(frameTick / 9 + 3.14) * 7, 1, 1)
            }

            if (!room.pickup.collected) {
                const px = sx(room.pickup.x),
                    py = Math.round(room.pickup.y + Math.sin(frameTick / 12 + room.pickup.x) * 2),
                    info = POWER_INFO[room.pickup.type];
                drawCircle("rgba(255,255,255,.25)", px, py, 8);
                drawCircle(info[1], px, py, 6);
                context.font = "bold 6px Arial";
                context.fillStyle = "#fff";
                context.fillText(info[0], px - info[0].length * 1.7, py + 2.5);
            }

            if (!room.cup.collected) {
                const cx = sx(room.cup.x),
                    cy = room.cup.y;
                drawRect("#fff", cx, cy, 7, 8);
                drawRect("#6b4a2a", cx + 1, cy + 1, 5, 2);
                drawRect("#fff", cx + 7, cy + 2, 2, 4);
                drawRect("rgba(255,255,255,.6)", cx + 2, cy - 4 - ((frameTick >> 3) % 3), 1, 2);
            }

            if (room.key && !room.key.collected) {
                const kx = sx(room.key.x),
                    ky = Math.round(room.key.y + Math.sin(frameTick / 14) * 2);
                drawCircle("rgba(255,240,150," + (.2 + .1 * Math.sin(frameTick / 8)) + ")", kx, ky, 11);
                if (LEVEL_THEMES[room.key.target].keyArt == "banner") { // zusammengerolltes Protest-Transparent an zwei Stöcken
                    drawRect("#8a6a3a", kx - 8, ky - 8, 2, 16); drawRect("#8a6a3a", kx + 6, ky - 8, 2, 16);
                    drawRect("#f4f1e6", kx - 6, ky - 6, 12, 9); drawRect("#2f9a4a", kx - 6, ky - 6, 12, 2);
                    drawRect("#d52b2b", kx - 1, ky - 3, 2, 4); drawRect("#d52b2b", kx - 1, ky + 1, 2, 1)
                } else {
                    drawRect("#a87d12", kx - 7, ky - 5, 14, 10);
                    drawRect("#ffd84a", kx - 6, ky - 4, 12, 8);
                    drawRect("#fff6c0", kx - 6, ky - 4, 12, 1);
                    drawRect("#3f9a52", kx - 2, ky - 2, 4, 4);
                    drawRect("#2f6b3a", kx - 1, ky - 1, 2, 2);
                    drawRect("#a87d12", kx - 8, ky - 1, 2, 2);
                    drawRect("#a87d12", kx + 6, ky - 1, 2, 2)
                }
                drawRect("#fff", kx + Math.cos(frameTick / 10) * 9, ky - 7 + Math.sin(frameTick / 10) * 3, 2, 2)
            }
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

    const npcPalette = npc => npc.palette || (npc.palette = makePlayerPalette(npc.colors[0], npc.colors[1]));

    function drawMechs(cameraX) {
        const sx = x => Math.round(x - cameraX);
        for (const conveyor of conveyors) {
            if (conveyor.look) continue; // Magnetschienen zeichnet sections.js
            drawRect("#2a2f35", sx(conveyor.x), GROUND_Y - 3, conveyor.w, 3);
            for (let i = 0; i < conveyor.w; i += 8) drawRect("#c9a21a", sx(conveyor.x) + ((i + frameTick * conveyor.dir * .5) % conveyor.w + conveyor.w) % conveyor.w, GROUND_Y - 3, 3, 3);
            drawRect("#666", sx(conveyor.x) - 2, GROUND_Y - 4, 4, 4);
            drawRect("#666", sx(conveyor.x + conveyor.w) - 2, GROUND_Y - 4, 4, 4)
        }
        for (const zone of windZones) {
            drawRect("rgba(180,220,255,.07)", sx(zone.x), 60, zone.w, 90);
            for (let k = 0; k < 6; k++) drawRect("rgba(220,240,255,.55)", sx(zone.x) + ((frameTick * zone.dir * 1.2 + k * zone.w / 6) % zone.w + zone.w) % zone.w, 70 + k * 13 % 70, 6, 1)
        }
        for (const laser of lasers) {
            const state = hazardCycle(laser.x, 240, 120, 170);
            drawRect("#3a424a", sx(laser.x) - 3, 0, 10, 5);
            drawRect("#3a424a", sx(laser.x) - 3, GROUND_Y - 3, 10, 3);
            if (state == 1 && (frameTick >> 2) & 1) drawRect("rgba(255,80,80,.5)", sx(laser.x) + 1, 5, 1, GROUND_Y - 8);
            if (state == 2) { drawRect("rgba(255,60,60,.3)", sx(laser.x) - 1, 5, 6, GROUND_Y - 8); drawRect("#ff4040", sx(laser.x), 5, 4, GROUND_Y - 8); drawRect("#fff", sx(laser.x) + 1, 5, 2, GROUND_Y - 8) }
        }
        for (const pendulum of pendulums) {
            const position = pendulumPosition(pendulum);
            context.strokeStyle = "#222";
            context.beginPath();
            context.moveTo(sx(pendulum.x), 16);
            context.lineTo(sx(position[0]), position[1]);
            context.stroke();
            drawRect("#444", sx(pendulum.x) - 3, 12, 6, 5);
            drawRect("#e8b020", sx(position[0]) - 6, position[1] - 6, 12, 12);
            drawRect("#222", sx(position[0]) - 6, position[1] - 1, 12, 3)
        }
        for (const fence of fences) {
            const state = hazardCycle(fence.x, 200, 100, 130);
            drawRect("#6b727c", sx(fence.x), GROUND_Y - 22, 3, 22);
            drawRect("#6b727c", sx(fence.x + fence.w) - 3, GROUND_Y - 22, 3, 22);
            drawRect(state == 1 && (frameTick >> 2) & 1 ? "#ffd84a" : "#3a424a", sx(fence.x) + 3, GROUND_Y - 20, fence.w - 6, 1);
            if (state == 2) for (let x = 3; x < fence.w - 3; x += 3) drawRect(x % 2 ? "#fff" : "#7df", sx(fence.x) + x, GROUND_Y - 6 - (x * 7 + frameTick) % 14, 2, 3)
        }
        for (const zone of antigrav) {
            drawRect("rgba(0,240,255,.08)", sx(zone.x), 40, zone.w, 110);
            for (let k = 0; k < 6; k++) drawRect("rgba(180,255,255,.6)", sx(zone.x) + 8 + k * 16, 148 - (frameTick * .6 + k * 23) % 100, 2, 2)
        }
        for (const mover of movingPlatforms) {
            if (!mover.style) continue;
            const x = sx(mover.x), y = Math.round(mover.y);
            if (mover.style == "cart") { drawRect("#111", x + 3, y + 8, 5, 4); drawRect("#111", x + mover.w - 8, y + 8, 5, 4); drawRect("#1c1c1c", x + 2, y - 3, mover.w - 4, 3) }
            if (mover.style == "grab") { drawRect("#222", x + mover.w / 2, 0, 1, y); drawRect("#e8b020", x + mover.w / 2 - 3, y - 3, 7, 3) }
            if (mover.style == "balloon") { // Ballon-Lift: Pappbrett an einem Luftballon-Strauß
                drawRect("#cdb98a", x, y, mover.w, 8); drawRect("#efe3bc", x, y, mover.w, 2); drawRect("#8a7a52", x, y + 6, mover.w, 2);
                for (let k = 0; k < 3; k++) {
                    const bx = x + mover.w / 2 + (k - 1) * 8, by = y - 30 - k % 2 * 4;
                    drawRect("rgba(255,255,255,.6)", bx, by + 5, 1, y - by - 5);
                    drawCircle(["#e84a5f", "#38bdf8", "#ffd84a"][k], bx, by, 5);
                    drawRect("rgba(255,255,255,.6)", bx - 2, by - 3, 2, 2)
                }
            }
            if (mover.style == "vine") {
                drawRect("#7a5632", x, y, mover.w, 8); drawRect("#9a7446", x, y, mover.w, 2); drawRect("#5a3e22", x, y + 6, mover.w, 2);
                drawRect("#2f6b3a", x + mover.w / 2, 0, 1, y); drawRect("#3f9a52", x + mover.w / 2 - 3, y - 3, 7, 2); drawRect("#6aad58", x + mover.w / 2 - 5, y - 2, 3, 2); drawRect("#6aad58", x + mover.w / 2 + 3, y - 2, 3, 2)
            }
            if (mover.style == "floatcart") { // Motivwagen-Plattform: Rot-Weiß-Deck mit Wimpeln; Fähren rollen auf Rädern, Lifte hängen an einer Luftschlange
                drawRect("#1c3f86", x, y, mover.w, 6); for (let k = 0; k < mover.w; k += 6) drawRect(k / 6 % 2 ? "#ffffff" : "#d52b2b", x + k, y, Math.min(6, mover.w - k), 2); drawRect("#ffd84a", x, y + 5, mover.w, 1);
                for (let k = 3; k < mover.w - 2; k += 8) drawRect(["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff"][k / 8 % 4 | 0], x + k, y - 3 - (k / 8 % 2 | 0), 2, 3);
                if (mover.axis == "x") { drawRect("#1a1a1a", x + 4, y + 6, 6, 5); drawRect("#1a1a1a", x + mover.w - 10, y + 6, 6, 5); drawRect("#666666", x + 6, y + 8, 2, 2); drawRect("#666666", x + mover.w - 8, y + 8, 2, 2) }
                else { drawRect("#d52b2b", x + mover.w / 2, 0, 1, y); drawRect("#ffd84a", x + mover.w / 2 - 1, y - 2, 3, 2) }
            }
            if (mover.style == "sleigh") { // Schlitten-Lift: roter Schlitten an einer Seilwinde, Geschenk und Glöckchen
                drawRect("#a8231f", x, y, mover.w, 6); drawRect("#d8433a", x, y, mover.w, 2); drawRect("#6a1410", x, y + 5, mover.w, 1);
                drawRect("#c9a040", x - 2, y + 7, mover.w + 4, 1); drawRect("#c9a040", x - 2, y + 5, 2, 3); drawRect("#c9a040", x + mover.w, y + 5, 2, 3);
                drawRect("#3a7bd5", x + 5, y - 5, 7, 5); drawRect("#fff", x + 8, y - 5, 1, 5);
                drawRect("#2f6b3a", x + mover.w / 2, 0, 1, y); drawRect("#ffd84a", x + mover.w / 2 - 2, y - 3, 5, 3)
            }
            if (mover.style == "car") { drawRect("#7df", x + 4, y - 4, mover.w - 8, 4); drawRect("#fff", x + mover.w - 3, y + 2, 3, 2); drawRect("rgba(0,240,255,.5)", x + 6, y + 8, mover.w - 12, 2) }
        }
        for (const vent of steamVents) {
            const x = sx(vent.x),
                state = ventState(vent);
            if (x > 330 || x < -30) continue;
            drawRect("#444b53", x - 2, GROUND_Y - 4, 22, 4);
            drawRect("#2a2f35", x + 3, GROUND_Y - 6, 12, 3);
            if (state == 1) for (let k = 0; k < 3; k++) drawRect("rgba(255,255,255,.55)", x + 4 + k * 4, GROUND_Y - 10 - (frameTick * .7 + k * 9) % 14, 2, 2);
            if (state == 2) {
                drawRect("rgba(235,240,245,.14)", x, 50, 18, 100);
                for (let k = 0; k < 8; k++) {
                    const age = (frameTick * 1.6 + k * 13) % 100;
                    context.fillStyle = "rgba(240,244,248," + .35 * (1 - age / 100) + ")";
                    context.beginPath();
                    context.arc(x + 9 + Math.sin(age / 8 + k) * 4, 148 - age, 3 + age / 30, 0, 6.28);
                    context.fill()
                }
            }
        }
        for (const pickup of pickups) {
            if (pickup.collected) continue;
            const x = sx(pickup.x), y = Math.round(pickup.y + Math.sin(frameTick / 12 + pickup.x) * 2), info = POWER_INFO[pickup.type];
            if (pickup.type == "duck") { // Debug-Ente
                drawRect("#f2b800", x - 5, y + 1, 4, 3); drawRect("#ffd84a", x - 4, y, 9, 5); drawRect("#ffd84a", x + 1, y - 4, 5, 5); drawRect("#ff8a1f", x + 6, y - 2, 3, 2); drawRect("#111", x + 4, y - 3, 1, 1); drawRect("#f2b800", x - 3, y + 1, 4, 2); drawRect("rgba(255,255,255,.4)", x - 4, y + 5, 9, 1);
                continue
            }
            drawCircle("rgba(255,255,255,.25)", x, y, 8);
            drawCircle(info[1], x, y, 6);
            context.fillStyle = "#fff";
            context.font = "bold 6px Arial";
            context.fillText(info[0], x - info[0].length * 1.7, y + 2.5)
        }
        for (const npc of npcs) {
            const x = sx(npc.x);
            if (x < -30 || x > 340) continue;
            const idleBob = Math.sin(frameTick / 22 + npc.x) > 0.75 ? -0.5 : 0;
            const blink = ((frameTick + Math.floor(npc.x)) % 150) < 5;
            const pal = blink ? Object.assign({}, npcPalette(npc), { e: npcPalette(npc).s, f: npcPalette(npc).s }) : npcPalette(npc);
            drawShadow(x + 5, GROUND_Y, 12);
            drawSprite(PLAYER_FRAME_IDLE, pal, x - PLAYER_SPRITE.padX, GROUND_Y - PLAYER_SPRITE.h + idleBob, 1, player.x < npc.x);
            if (Math.abs(player.x - npc.x) < 80) {
                const text = npc.tips[(frameTick / 360 | 0) % npc.tips.length], width = text.length * 3.6 + 8;
                context.font = "bold 6px Arial";
                drawRect("#222", x - width / 2 + 5, GROUND_Y - 41, width + 2, 15);
                drawRect("#fff", x - width / 2 + 6, GROUND_Y - 40, width, 13);
                drawRect("#fff", x + 3, GROUND_Y - 27, 3, 3);
                context.fillStyle = "#888";
                context.fillText(npc.name, x - width / 2 + 8, GROUND_Y - 36);
                context.fillStyle = "#111";
                context.fillText(text, x - width / 2 + 8, GROUND_Y - 30)
            }
        }
        for (const death of deaths) if ((death.t >> 1) & 1) drawSprite(death.type.rows, death.type.palette, sx(death.x), death.y - death.t, death.type.scale, death.dir < 0);
        if (boss && boss.isAlive && !(boss.inv > 0 && (frameTick >> 1) & 1)) {
            const info = BOSSES[currentLevelIndex],
                bossSprite = BOSS_SPRITES[currentLevelIndex],
                phase = boss.hp <= 1 ? 3 : boss.hp <= Math.ceil(boss.maxHp * .6) ? 2 : 1,
                padX = (bossSprite.frames[0][0].length - boss.w) / 2,
                x = sx(boss.x),
                y = Math.round(boss.y),
                frameIndex = boss.active ? (frameTick >> (5 - phase)) & 1 : 0,   // wird mit sinkender Gesundheit hektischer
                rageShake = phase == 3 && boss.active ? ((frameTick >> 1) & 1 ? .5 : -.5) : 0;
            drawShadow(x + boss.w / 2, y + boss.h, boss.w + 4);
            if (phase == 3 && boss.active) { context.shadowColor = "rgba(255,70,40,.95)"; context.shadowBlur = 10 }   // rotes Leuchten in der Wutphase
            if (currentLevelIndex == LEVEL_COUNT - 1) drawHologram(bossSprite.frames[frameIndex], bossSprite.palette, x - padX + rageShake, y, 1, boss.dir < 0, frameTick, boss.active);
            else drawSprite(bossSprite.frames[frameIndex], bossSprite.palette, x - padX + rageShake, y, 1, boss.dir < 0);
            context.shadowColor = "transparent";
            context.shadowBlur = 0;
            drawRect("#300", x, y - 8, boss.w, 3);
            drawRect("#e33", x, y - 8, boss.w * boss.hp / boss.maxHp, 3);
            if (boss.active) {
                const label = boss.stageName ? info[0] + " · " + (boss.stage + 1) + "/6 " + boss.stageName : info[0]; // Finale: aktuelle Phase mit Motiv
                context.font = "bold 6px Arial"; context.fillStyle = "#fff"; context.fillText(label, x + boss.w / 2 - label.length * 1.8, y - 11);
                if (boss.stageName) for (let k = 1; k < 6; k++) drawRect("#fff", x + boss.w * k / 6, y - 8, 1, 3) // Phasenmarken in der Lebensleiste
            }
        }
    }

    // Rechenzentrum: im Hintergrund regnen 1en und 0en (Matrix-Stil, ohne eigenen Zustand, nur von frameTick abhängig)
    function drawBitRain() {
        context.font = "bold 6px Arial";
        for (let column = 0; column < BIT_RAIN_COLUMNS; column++) {
            const x = column * 12 + column * 5 % 7,
                speed = .5 + column * 7 % 5 * .15,
                length = 5 + column % 4,
                head = (frameTick * speed + column * 37) % (GROUND_Y + length * 7),
                rgb = column % 3 == 0 ? "43,208,240" : "61,220,132";
            for (let k = 0; k < length; k++) {
                const y = Math.round(head - k * 7);
                if (y < 0 || y > GROUND_Y - 2) continue;
                const bit = (column * 31 + k * 17 + ((frameTick / (8 + column % 5)) | 0) * (k % 2 + 1)) & 1;
                context.fillStyle = k == 0 ? "rgba(200,255,220,.7)" : "rgba(" + rgb + "," + (.4 * (1 - k / length)).toFixed(2) + ")";
                context.fillText(bit ? "1" : "0", x, y)
            }
        }
    }

    // Autofähre (Level „Konventionelle Kraftwerke“ und „Windpark“): Deck mit Fahrspur, Rampen, Rumpf mit Wasserlinie und ein kleines Auto
    function drawCarFerry(screenX, y, width, direction, liquidTop) {
        const carColor = currentLevelIndex == 1 ? "#d52b2b" : "#e8b020",
            carX = direction > 0 ? screenX + 3 : screenX + width - 17;
        drawRect("rgba(255,255,255,.35)", screenX - 3, liquidTop - 1 + (frameTick >> 4 & 1), width + 6, 1);   // Bugwelle
        drawRect("#24405f", screenX + 1, y + 3, width - 2, 8);                                                  // Rumpf
        drawRect("#a02a2a", screenX + 2, y + 9, width - 4, 2);                                                   // Bootsanstrich unter Wasser
        drawRect("#e8edf2", screenX + 1, y + 7, width - 2, 1);                                                   // Wasserlinie
        for (let port = 6; port < width - 8; port += 10) drawRect("#9fd4ff", screenX + port, y + 4, 3, 2);       // Bullaugen
        drawRect("#5a6570", screenX, y, width, 3);                                                                // Deck
        drawRect("#9aa6b0", screenX, y, width, 1);
        for (let stripe = 3; stripe < width - 3; stripe += 6) drawRect("#ffd84a", screenX + stripe, y + 1, 3, 1); // Fahrspur
        drawRect("#7a848e", screenX - 2, y + 1, 2, 2); drawRect("#7a848e", screenX + width, y + 1, 2, 2);         // Auffahrrampen
        drawRect("#222", screenX + 1, y - 2, 2, 2); drawRect("#222", screenX + width - 3, y - 2, 2, 2);          // Poller
        drawRect(direction > 0 ? "#3ddc84" : "#ff5a4a", direction > 0 ? screenX + width - 2 : screenX + 1, y + 4, 1, 1);   // Positionslicht am Bug
        drawRect(carColor, carX, y - 3, 14, 3); drawRect(carColor, carX + 3, y - 5, 8, 2);                       // Auto
        drawRect("#9fd4ff", carX + 4, y - 5, 2, 1); drawRect("#9fd4ff", carX + 7, y - 5, 3, 1);
        drawRect("#111", carX + 2, y - 1, 3, 1); drawRect("#111", carX + 9, y - 1, 3, 1)
    }

    function drawFx(cameraX) {
        const sx = x => Math.round(x - cameraX);
        for (const proj of enemyProjectiles) {
            drawCircle("rgba(255,211,61,.35)", sx(proj.x), Math.round(proj.y), 4);
            drawCircle(proj.color, sx(proj.x), Math.round(proj.y), 2);
        }
        for (const shot of bossShots) { drawRect(BOSSES[currentLevelIndex][3], sx(shot.x) - 3, shot.y - 3, 6, 7); drawRect("#111", sx(shot.x) - 2, shot.y - 1, 4, 1) }
        if (powers.helm) { context.strokeStyle = "rgba(255,211,61,.8)"; context.beginPath(); context.arc(sx(player.x) + 5, player.y + 9, 12, 0, 6.28); context.stroke() }
        if (powers.glide > 0 && player.vy > .6 && !player.onGround) { drawRect("#e8f4ff", sx(player.x) - 5, player.y + 3, 6, 2); drawRect("#e8f4ff", sx(player.x) + 9, player.y + 3, 6, 2); drawRect("#9fd4ff", sx(player.x) - 3, player.y + 5, 4, 1); drawRect("#9fd4ff", sx(player.x) + 9, player.y + 5, 4, 1) }
        if (powers.bot > 0) { drawRect("#3ddc84", sx(bot.x), bot.y, 8, 7); drawRect("#111", sx(bot.x) + 2, bot.y + 2, 1, 2); drawRect("#111", sx(bot.x) + 5, bot.y + 2, 1, 2); drawRect("#3ddc84", sx(bot.x) + 3, bot.y - 3, 2, 3) }
        for (const ping of pings) { context.strokeStyle = "rgba(61,220,132," + ping.life / 8 + ")"; context.beginPath(); context.moveTo(sx(ping.x1), ping.y1); context.lineTo(sx(ping.x2), ping.y2); context.stroke() }
        const kind = currentLevelIndex == DATA_CENTER_LEVEL ? "none" : AMBIENT[currentLevelIndex][0], wind = currentLevelIndex == 4 ? getWindPush() || -.4 : 0;
        ambient.forEach((p, index) => {
            if (kind == "ash") { p.y += .3 * p.v; p.x += Math.sin(frameTick / 40 + index) * .2 - .1; drawRect("rgba(40,35,30,.7)", p.x, p.y, 1 + index % 2, 1 + index % 2) }
            if (kind == "rain") { p.y += 4 * p.v; p.x -= 1; drawRect("rgba(200,220,255,.5)", p.x, p.y, 1, 5) }
            if (kind == "confetti") { p.y += .45 * p.v; p.x += Math.sin(frameTick / 28 + index) * .6; drawRect(["#d52b2b", "#ffd84a", "#38bdf8", "#4ade80", "#fff"][index % 5], p.x, p.y, 2, 2) }
            if (kind == "leaf") { p.y += .4 * p.v; p.x += Math.sin(frameTick / 30 + index) * .5; drawRect(index % 2 ? "rgba(70,150,60,.8)" : "rgba(190,200,70,.8)", p.x, p.y, 3, 2) }
            if (kind == "snow") { p.y += .35 * p.v + .15; p.x += Math.sin(frameTick / 35 + index) * .35; drawRect(index % 3 ? "rgba(255,255,255,.85)" : "rgba(210,230,255,.7)", p.x, p.y, 1 + index % 2, 1 + index % 2) }
            if (kind == "ember") { p.y -= .5 * p.v; p.x += Math.sin(frameTick / 20 + index) * .3; drawRect(index % 2 ? "#ff8a1f" : "#ffd33d", p.x, p.y, 1 + index % 2, 1 + index % 2) }
            if (kind == "data") { p.y += 1.2 * p.v; drawRect(index % 2 ? "rgba(61,220,132,.6)" : "rgba(43,208,240,.6)", p.x, p.y, 1, 3) }
            if (kind == "wind") { p.x += 3 * p.v * wind; drawRect("rgba(255,255,255," + (.15 + Math.abs(wind) * .3) + ")", p.x, p.y, 6, 1) }
            if (kind == "dust") { p.y += .2; p.x -= .3; drawRect("rgba(220,190,130,.5)", p.x, p.y, 1, 1) }
            if (kind == "spark") { p.y += .4 * p.v; if ((frameTick + index) % 20 < 3) drawRect("#ffe066", p.x, p.y, 1, 1) }
            if (kind == "mote") { p.y -= .25 * p.v; p.x += Math.sin(frameTick / 30 + index) * .2; drawRect("rgba(120,255,255,.6)", p.x, p.y, 1, 1) }
            if (p.y > 150) { p.y = 0; p.x = Math.random() * 320 } else if (p.y < 0) { p.y = 150; p.x = Math.random() * 320 }
            if (p.x < 0) p.x = 320; else if (p.x > 320) p.x = 0
        });
        drawEvents(cameraX);
        if (fx.lightning > 0) drawRect("rgba(255,255,255," + fx.lightning * .06 + ")", 0, 0, VIEW_WIDTH, VIEW_HEIGHT), fx.lightning--;
        if (fx.flash > 0) drawRect("rgba(255,40,40," + fx.flash * .02 + ")", 0, 0, VIEW_WIDTH, VIEW_HEIGHT), fx.flash--;
        context.translate(0, -cameraY); // Ab hier Bildschirmkoordinaten (HUD)
        context.font = "bold 7px Arial";
        if (fx.combo > 1) {
            const level = Math.min(5, fx.combo), pop = fx.comboPop > 0 ? fx.comboPop-- : 0,
                scale = 1 + pop / 14 * .35 + (level >= 5 ? Math.sin(frameTick / 3) * .06 : 0),
                cols = COMBO_COLORS[level - 2], urgent = fx.comboTimer < 45 && (frameTick >> 2 & 1);
            context.save();
            context.translate(160, 22);
            context.scale(scale, scale);
            context.textAlign = "center";
            context.font = "bold " + (8 + level) + "px Arial";
            context.fillStyle = "rgba(0,0,0,.6)";
            context.fillText("KOMBO x" + level, 1, 1);
            context.fillStyle = urgent ? "#ffffff" : cols[0];
            context.fillText("KOMBO x" + level, 0, 0);
            context.font = "bold 6px Arial";
            context.fillStyle = cols[1];
            if (level > 1) context.fillText(["", "", "Doppelt!", "Dreifach!", "Vierfach!", "MAXIMAL!"][level], 0, 8);
            context.restore();
            drawRect("rgba(0,0,0,.5)", 130, 32, 60, 3);
            drawRect(urgent ? "#ff5a4a" : cols[0], 130, 32, Math.round(fx.comboTimer / 150 * 60), 3)
        }
        let row = 0;
        for (const key in powers) if (powers[key] > 0) {
            const info = POWER_INFO[key];
            const fading = key != "helm" && powers[key] < 90 && (frameTick >> 3 & 1); // blinkt kurz vor Ablauf
            if (fading) { row++; continue }
            drawRect(info[1], 4, 20 + row * 10, 6, 6);
            context.fillStyle = "#fff";
            context.fillText(info[2], 13, 26 + row * 10);
            if (key != "helm") drawRect(info[1], 70, 22 + row * 10, powers[key] / info[3] * 30, 2);
            row++
        }
    }

    // Röhrenfernseher-Effekt: Bild fällt zu einer hellen Linie zusammen, wird zum Punkt, bleibt kurz schwarz und klappt wieder auf
    function drawCrtEffect() {
        const crt = fx.crt;
        if (!crt) return;
        const t = crt.t;
        let openV = 1, openH = 1, dot = 0, lit = 0;
        if (t < CRT_COLLAPSE) {
            const p = t / CRT_COLLAPSE;
            openV = (1 - p) * (1 - p);
            lit = p * p
        } else if (t < CRT_COLLAPSE + CRT_LINE) {
            openV = 0;
            openH = 1 - (t - CRT_COLLAPSE) / CRT_LINE;
            lit = 1
        } else if (t < CRT_OFF) {
            drawRect("#000", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            dot = 1 - (t - CRT_COLLAPSE - CRT_LINE) / CRT_DOT;
            drawRect("rgba(200,230,255," + .25 * dot + ")", VIEW_WIDTH / 2 - 4, VIEW_HEIGHT / 2 - 3, 8, 6);
            drawRect("rgba(255,255,255," + dot + ")", VIEW_WIDTH / 2 - 2, VIEW_HEIGHT / 2 - 1, 4, 2);
            return
        } else if (t < CRT_OFF + CRT_HOLD) {
            drawRect("#000", 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
            return
        } else {
            const u = t - CRT_OFF - CRT_HOLD;
            if (u < CRT_ON_LINE) {
                openV = 0;
                openH = u / CRT_ON_LINE;
                lit = 1
            } else {
                const p = (u - CRT_ON_LINE) / CRT_ON_OPEN;
                openV = 1 - (1 - p) * (1 - p);
                lit = (1 - p) * (1 - p)
            }
        }
        const visibleH = Math.max(2, openV * VIEW_HEIGHT), visibleW = Math.max(4, openH * VIEW_WIDTH),
            top = (VIEW_HEIGHT - visibleH) / 2, left = (VIEW_WIDTH - visibleW) / 2;
        drawRect("#000", 0, 0, VIEW_WIDTH, top);
        drawRect("#000", 0, top + visibleH, VIEW_WIDTH, VIEW_HEIGHT - top - visibleH);
        drawRect("#000", 0, top, left, visibleH);
        drawRect("#000", left + visibleW, top, left, visibleH);
        drawRect("rgba(235,245,255," + Math.min(1, lit) + ")", left, top, visibleW, visibleH);
        drawRect("rgba(150,200,255," + .22 * Math.min(1, lit + .3) + ")", left, top - 3, visibleW, visibleH + 6)
    }

    /* ===== Ausgangstüren: je Level passend zum Thema =====
       Alle Türen belegen die gleiche Fläche wie zuvor (30 x 52 px, Oberkante y = 98, Bodenkante y = 150); Rahmen und Zierde dürfen ein paar Pixel darüber hinausragen.
       Die Statuslampe (rot = gesperrt, grün = offen) sitzt bei allen Designs an derselben Stelle. D(farbe, dx, y, breite, höhe) zeichnet relativ zur Tür, t = frameTick. */
    const EXIT_DOOR_DESIGNS = {
        // Level 0 – Die Vergangenheit (1899): Backsteinbogen, Holztor mit Eisenbändern, Gaslaterne
        0: (D, open, t) => {
            D("#5a2a20", -3, 94, 36, 56);
            for (let row = 0; row < 7; row++) {
                D("#4a2018", -3, 98 + row * 8, 36, 1);
                for (let col = row % 2 ? 0 : 6; col < 36; col += 12) D("#4a2018", -3 + col, 98 + row * 8, 1, 8)
            }
            D("#7a3b2e", -3, 94, 36, 4);
            D("#3a2512", 0, 98, 30, 52);
            D("#6b4a2a", 2, 100, 12, 50); D("#6b4a2a", 16, 100, 12, 50);
            D("#8a6238", 2, 100, 12, 1); D("#8a6238", 16, 100, 12, 1);
            for (const y of [118, 134, 146]) { D("#1c1c1c", 2, y, 12, 2); D("#1c1c1c", 16, y, 12, 2); D("#9a9a9a", 3, y, 1, 1); D("#9a9a9a", 12, y, 1, 1); D("#9a9a9a", 17, y, 1, 1); D("#9a9a9a", 26, y, 1, 1) }
            D(open ? "#ffd37a" : "#2a1a0c", 14, 100, 2, 50);
            if (open) D("rgba(255,211,122,.28)", 12, 100, 6, 50);
            D("#222", 14, 84, 2, 5);
            D("#222", 12, 89, 6, 1);
            D(open || (t >> 3 & 1) ? "#ffd37a" : "#c9923a", 13, 90, 4, 4);
            D("#222", 12, 94, 6, 1)
        },
        // Level 1 – Konventionelle Kraftwerke: Stahlschott mit Warnstreifen
        1: (D, open) => {
            D("#2e343b", -2, 96, 34, 54);
            for (let i = 0; i < 17; i++) D(i % 2 ? "#222" : "#fdd835", -2 + i * 2, 96, 2, 3);
            D("#6b7480", 1, 99, 28, 51);
            D("#4a525c", 1, 99, 28, 2);
            for (const [rx, ry] of [[3, 102], [26, 102], [3, 143], [26, 143]]) D("#a8b0b8", rx, ry, 1, 1);
            D("#1c2430", 6, 118, 18, 12);
            D(open ? "#9be37a" : "#34404f", 7, 119, 16, 10);
            D("#4a525c", 14, 119, 2, 10);
            D("#c9ced3", 25, 134, 3, 8);
            for (let i = 0; i < 14; i++) D(i % 2 ? "#222" : "#fdd835", 1 + i * 2, 145, 2, 5)
        },
        // Level 2 – Müllheizkraftwerk: rostiges Rolltor, dahinter Ofenglut
        2: (D, open, t) => {
            D("#3a3f45", -2, 96, 34, 54);
            D("#1a1410", 1, 98, 28, 52);
            const bottom = open ? 114 : 150;
            if (open) {
                D("#ff8a2a", 1, 114, 28, 36);
                D("#ffb03a", 1, 130, 28, 20);
                const flame = (t >> 2) % 3;
                D("#ffd04a", 6 + flame * 7, 138, 5, 8);
                D("#fff2a0", 8 + flame * 7, 142, 2, 4)
            }
            for (let y = 98; y < bottom; y += 4) { D("#8a5a3a", 1, y, 28, 3); D("#5e3a24", 1, y + 3, 28, 1) }
            D("#b0703a", 5, 99, 4, 2); D("#b0703a", 21, 103, 3, 2);
            D("#fdd835", 3, bottom - 3, 24, 2)
        },
        // Level 3 – Rechenzentrum Green Rocks: gläserne Schiebetür, grüne LED-Leisten, Bit-Regen
        3: (D, open, t) => {
            D("#10181c", -2, 96, 34, 54);
            D("#3ad17a", -2, 96, 34, 1);
            D(open ? "#0f3b33" : "#16242a", 1, 98, 28, 52);
            if (open) {
                D("#1f6f5a", 7, 98, 16, 52);
                for (let i = 0; i < 4; i++) D("#7fffc0", 9 + i * 4, 100 + ((t >> 1) + i * 13) % 46, 1, 3)
            }
            const panel = open ? 6 : 14;
            for (const [px, edge] of [[1, 1 + panel - 1], [29 - panel, 29 - panel]]) {
                D("#1d2c33", px, 98, panel, 52);
                D("#2a4450", px, 98, panel, 2);
                D("#3ad17a", edge, 98, 1, 52)
            }
            D("#0b0f12", 31, 118, 3, 8);
            D(t >> 4 & 1 ? (open ? "#7fffc0" : "#ff5a5a") : "#222", 31, 120, 2, 2)
        },
        // Level 4 – Windpark: Trafohäuschen mit Hochspannungsschild und kleinem Windrad
        4: (D, open, t) => {
            D("#c9ced3", -3, 92, 36, 58);
            D("#8a9199", -4, 90, 38, 3);
            D("#aab1b8", -3, 93, 36, 2);
            D("#4a6b8a", 1, 98, 28, 52);
            D("#3b5870", 1, 98, 28, 2);
            for (let y = 138; y < 149; y += 3) D("#35516b", 3, y, 24, 1);
            // Warndreieck mit Blitz
            for (let k = 0; k < 5; k++) D("#fdd835", 15 - k, 117 + k * 2, 1 + k * 2, 2);
            D("#222", 15, 120, 1, 3); D("#222", 14, 123, 2, 1); D("#222", 14, 124, 1, 2);
            // Windrad auf dem Dach
            D("#d8dde2", 15, 82, 1, 8);
            for (let b = 0; b < 3; b++) {
                const angle = t / 18 + b * 2.094;
                for (let r = 1; r <= 8; r += .5) D("#f4f6f8", Math.round(15 + Math.cos(angle) * r), Math.round(81 + Math.sin(angle) * r), 1, 1)
            }
            D("#6b7480", 14, 80, 3, 3);
            if (open) D("rgba(160,255,200,.22)", 1, 98, 28, 52)
        },
        // Level 5 – Baustelle Campus: orangefarbener Baucontainer mit Absperrband
        5: (D, open) => {
            D("#a84a0c", -2, 94, 34, 56);
            for (let i = -2; i < 32; i += 4) D("#c75d14", i, 94, 2, 56);
            if (open) {
                D("#2a2018", 1, 98, 28, 52);
                D("rgba(255,214,120,.25)", 8, 98, 14, 52);
                D("#e0701a", 1, 98, 7, 52); D("#e0701a", 22, 98, 7, 52)
            } else {
                D("#e0701a", 1, 98, 13, 52); D("#e0701a", 16, 98, 13, 52);
                D("#6a2a06", 14, 98, 2, 52)
            }
            for (let i = 2; i < 29; i += 4) if (i < 8 || i > 21 || !open) D("#c75d14", i, 98, 1, 52);
            D("#9aa3ac", 5, 98, 2, 52); D("#9aa3ac", 23, 98, 2, 52);
            for (const y of [102, 126, 144]) { D("#555", 4, y, 4, 3); D("#555", 22, y, 4, 3) }
            if (!open) for (let i = 0; i < 7; i++) D(i % 2 ? "#f4f1e6" : "#d52b2b", 1 + i * 4, 126, 4, 6)
        },
        // Level 6 – Batteriespeicher: Stahltür mit Ladeanzeige und Blitzsymbol
        6: (D, open, t) => {
            D("#2e3640", -2, 96, 34, 54);
            D("#4a5560", 1, 98, 28, 52);
            D("#3a444e", 1, 98, 28, 2);
            for (const [rx, ry] of [[3, 100], [26, 100], [3, 146], [26, 146]]) D("#9aa3ac", rx, ry, 1, 1);
            D("#111", 5, 116, 20, 10);
            for (let i = 0; i < 4; i++) {
                const lit = open ? true : i == 0;
                D(lit ? (open ? ((t >> 4 & 1) && i == 3 ? "#9be37a" : "#5fbf3a") : "#f33") : "#2e3640", 6 + i * 5, 117, 4, 8)
            }
            for (let y = 130; y < 148; y += 3) D("#2e3640", 4, y, 22, 1);
            D("#fdd835", 12, 131, 7, 9);
            D("#222", 16, 132, 1, 3); D("#222", 14, 135, 3, 1); D("#222", 14, 136, 1, 3)
        },
        // Level 7 – Fusionskraftwerk (2050): Plasma-Portal mit Neonrahmen
        7: (D, open, t) => {
            D("#0b1226", -3, 94, 36, 56);
            D("#1d2b52", -3, 94, 36, 2);
            D("#3ad6ff", -3, 94, 1, 56); D("#3ad6ff", 32, 94, 1, 56);
            D(open ? "#0a1a3a" : "#07101f", 1, 98, 28, 52);
            if (open) {
                for (let k = 0; k < 4; k++) {
                    const r = 3 + ((t >> 1) + k * 6) % 24, rx = Math.min(14, r), ry = Math.min(25, Math.round(r * 1.8)), color = k % 2 ? "#b46bff" : "#3ad6ff";
                    D(color, 15 - rx, 124 - ry, rx * 2, 1); D(color, 15 - rx, 124 + ry - 1, rx * 2, 1);
                    D(color, 15 - rx, 124 - ry, 1, ry * 2); D(color, 15 + rx - 1, 124 - ry, 1, ry * 2)
                }
                D("#e8faff", 13, 122, 4, 4)
            } else {
                for (let y = 100; y < 150; y += 8) D("#14294f", 1, y, 28, 1);
                for (let x = 5; x < 29; x += 8) D("#14294f", x, 98, 1, 52);
                D("rgba(58,214,255,.55)", 1, 98 + (t >> 1) % 52, 28, 1)
            }
        },
        // Bonuslevel – Faultierhaus: Tropenhallen-Glastür mit Holzrahmen und Lianen
        bonus: (D, open, t) => {
            D("#7a5232", -2, 96, 34, 54);
            D("#a87a4a", -2, 96, 34, 2);
            D(open ? "#e8f7c8" : "#a9d6a0", 1, 98, 28, 52);
            D("rgba(255,255,255,.3)", 3, 100, 4, 46);
            D("#7a5232", 14, 98, 2, 52); D("#7a5232", 1, 124, 28, 2);
            for (const vx of [2, 8, 21, 26]) {
                const len = 6 + (vx * 3) % 9;
                D("#3f8a3a", vx, 98, 2, len);
                D("#6bbf4a", vx - 1, 98 + len, 4, 2)
            }
            D("#6a4a2a", 0, 98, 30, 2);
            D("#6a4a2a", 8, 90, 1, 6); D("#6a4a2a", 21, 90, 1, 6);
            D("#8a6238", 6, 84, 18, 7); D("#a87a4a", 6, 84, 18, 1);
            D("#3f8a3a", 12, 86, 6, 3); D("#6bbf4a", 13, 85, 4, 2); D("#3f8a3a", 15, 88, 1, 2)
        },
        // Fastnachtslevel – Fastnachtsumzug: Narrenpforte mit gestreiftem Baldachin, Samtvorhang mit Quasten und Schellenkappe
        fastnacht: (D, open, t) => {
            D("#5a3a22", -3, 98, 36, 52); D("#7a4a2a", -2, 98, 34, 2);
            for (let k = 0; k < 6; k++) { D(k % 2 ? "#ffffff" : "#d52b2b", -3 + k * 6, 92, 6, 7); D(k % 2 ? "#ffffff" : "#d52b2b", -3 + k * 6, 99, 6, 2) }
            D("#c9a02a", -3, 91, 36, 1);
            D(open ? "#ffd37a" : "#1a1030", 2, 101, 26, 49);
            if (open) {
                D("rgba(255,255,255,.25)", 7, 101, 16, 49);
                for (let i = 0; i < 6; i++) D(["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a", "#e8708a"][i], 7 + (i * 5 + (t >> 2)) % 15, 102 + ((t >> 1) + i * 11) % 44, 2, 2);
                D("#2a5fc0", 2, 101, 5, 49); D("#d52b2b", 23, 101, 5, 49)
            } else { D("#2a5fc0", 2, 101, 13, 49); D("#d52b2b", 15, 101, 13, 49); for (let k = 0; k < 6; k++) { D("rgba(0,0,0,.2)", 4 + k * 2 + (k > 2 ? 2 : 0), 101, 1, 49); D("rgba(255,255,255,.14)", 5 + k * 2 + (k > 2 ? 2 : 0), 101, 1, 49) } D("#ffd84a", 13, 126, 4, 2); D("#c9a02a", 14, 128, 2, 5) }
            D("#d52b2b", 8, 84, 7, 6); D("#2a5fc0", 15, 84, 7, 6); D("#ffffff", 8, 89, 14, 1); D("#d52b2b", 6, 82, 3, 4); D("#2a5fc0", 21, 82, 3, 4);
            D("#ffd84a", 5, 85, 3, 3); D(t >> 3 & 1 ? "#ffd84a" : "#fff2c0", 22, 85, 3, 3); D("#ffd84a", 13, 81, 3, 3)
        },
        // Weihnachtslevel – Weihnachtsmarkt East Side: Lebkuchenhaus-Tür mit Zuckerstangen, Kranz und Schneehaube
        christmas: (D, open, t) => {
            D("#f2f6fb", -3, 92, 36, 6);
            for (let k = 0; k < 6; k++) D("#f2f6fb", -3 + k * 6, 98, 4, 2 + k % 2 * 2);
            D("#7a4a2a", -2, 98, 34, 52);
            D("#a8683a", 1, 101, 28, 49);
            D("#8a5228", 1, 101, 28, 2);
            for (let y = 99; y < 150; y += 4) { D("#d52b2b", -2, y, 3, 2); D("#fff", -2, y + 2, 3, 2); D("#fff", 29, y, 3, 2); D("#d52b2b", 29, y + 2, 3, 2) }
            for (let k = 0; k < 5; k++) { D("#fff", 4 + k * 5, 117 + k % 2 * 3, 3, 2); D("#fff", 5 + k * 5, 142 - k % 2 * 3, 3, 2) }
            D("#1d6a40", 10, 122, 10, 2); D("#1d6a40", 10, 134, 10, 2); D("#1d6a40", 8, 124, 3, 10); D("#1d6a40", 19, 124, 3, 10);
            D("#2f8a50", 11, 122, 8, 1); D("#d52b2b", 9, 126, 1, 1); D("#d52b2b", 20, 130, 1, 1); D("#ffd84a", 14, 134, 2, 1);
            D("#d52b2b", 12, 133, 6, 4); D("#8e1b1b", 14, 133, 2, 4);
            D(open ? "#ffd37a" : "#6a3a1a", 24, 101, 5, 49);
            if (open) D("rgba(255,211,122,.3)", 1, 101, 28, 49);
            D(t >> 4 & 1 ? "#ffd84a" : "#fff2c0", 14, 86, 2, 3); D(t >> 4 & 1 ? "#ffd84a" : "#fff2c0", 13, 87, 4, 1)
        },
        // Geheimlevel – Demo auf der Aue: Bauzaun-Tor mit Transparent und Luftballons
        protest: (D, open, t) => {
            const bob = Math.round(Math.sin(t / 20) * 2);
            D("#7b848c", -2, 96, 3, 54); D("#7b848c", 29, 96, 3, 54);
            const gateW = open ? 10 : 28;
            if (open) D("#1a1f24", 1, 98, 28, 52);
            D("#2a3138", 1, 98, gateW, 52);
            for (let y = 98; y < 150; y += 4) D("#aeb6bd", 1, y, gateW, 1);
            for (let x = 1; x < 1 + gateW; x += 4) D("#aeb6bd", x, 98, 1, 52);
            D("#7b848c", 1, 98, gateW, 2); D("#7b848c", 1, 148, gateW, 2);
            D("#f4f1e6", -2, 98, 34, 6);
            D("#d52b2b", -2, 98, 34, 1);
            for (const [bx, bw] of [[2, 6], [11, 4], [18, 8]]) D("#d52b2b", bx, 101, bw, 2);
            D("#d52b2b", 3, 82 + bob, 5, 7); D("#fff", 5, 89 + bob, 1, 6);
            D("#3a7bd5", 24, 80 - bob, 5, 7); D("#fff", 26, 87 - bob, 1, 7)
        }
    };

    // Zeichnet die Ausgangstür des aktuellen Levels bei Bildschirm-x; unbekannte Level erhalten die schlichte Standardtür

    /* ===== Finale: KMW-Zeitmaschine (Kapsel mit Tesla-Spule und Zeitringen) und Kais automatische Abreise ===== */
    function startFinale() {
        finale = { t: 0, state: "walk", open: 0, charge: 0, lift: 0, vlift: 0, hide: 0, gone: 0, flash: 0, ring: 0, done: 0 };
        bossShots = []; enemyProjectiles = []; sfx.music("rest");
        showBanner("Die Zeitmaschine ist bereit!", 2200)
    }

    function updateFinale() {
        const f = finale, podX = levelWidth - 84, targetX = podX + 10;
        particles.forEach(particle => { particle.x += particle.vx; particle.y += particle.vy; particle.vy += .05; particle.life-- });
        particles = particles.filter(particle => particle.life > 0);
        f.t++;
        if (f.state == "walk") {
            player.onGround = 1; player.vy = 0; player.y = GROUND_Y - PLAYER_HEIGHT;
            const dx = targetX - player.x;
            if (Math.abs(dx) > 2) { player.direction = dx > 0 ? 1 : -1; player.vx = player.direction * 1.7; player.x += player.vx }
            else { player.vx = 0; player.direction = 1; f.state = "board"; f.t = 0 }
        } else if (f.state == "board") {
            f.open = f.t < 24 ? Math.min(1, f.t / 10) : Math.max(0, 1 - (f.t - 24) / 10);
            if (f.t == 12) { f.hide = 1; burst(player.x + 5, player.y + 6, ["#7fd0ff", "#ffffff"], 14, 1.6); sfx.play("powerup", player.x) }
            if (f.t >= 36) { f.state = "charge"; f.t = 0; showBanner("Zeitringe laden … Zurück in die Gegenwart!", 3200) }
        } else if (f.state == "charge") {
            f.charge = Math.min(1, f.t / 110);
            if (f.t % 18 == 0) sfx.play("zap", podX);
            if (f.t % 7 == 0) burst(podX + 15 + (Math.random() * 30 - 15), GROUND_Y - 6, ["#7fd0ff", "#ffd84a", "#fff"], 2, 1.2);
            if (f.t > 40 && f.t % 10 == 0) fx.shake = Math.max(fx.shake, 1);
            if (f.t >= 120) { f.state = "lift"; f.t = 0; sfx.play("thunder") }
        } else if (f.state == "lift") {
            f.vlift += .07; f.lift += f.vlift; f.charge = 1;
            if (f.t % 2 == 0) burst(podX + 15, GROUND_Y - f.lift, ["#7fd0ff", "#ffffff", "#ffd84a"], 3, 1.4);
            if (f.t % 12 == 0) fx.shake = Math.max(fx.shake, 2);
            if (f.lift > 150) { f.state = "flash"; f.t = 0; f.gone = 1; f.flash = 1; fx.shake = 14; sfx.play("bossDefeat") }
        } else if (f.state == "flash") {
            f.flash = Math.max(0, f.flash - .018); f.ring += 5;
            if (f.t >= 75 && !f.done) { f.done = 1; showLevelCompleteOverlay() }
        }
    }

    function drawTimeMachine(x, ready) {
        const f = finale, t = frameTick, lift = f ? f.lift : 0, charge = f ? f.charge : 0, open = f ? f.open : 0;
        if (f && f.gone) return;
        const y0 = GROUND_Y - lift, glow = Math.min(1, ready ? .45 + .3 * Math.sin(t / 9) + charge * .6 : .12);
        context.save();
        context.lineWidth = 1.5;
        for (let k = 0; k < 2; k++) { // Zeitringe hinter der Kapsel
            context.strokeStyle = "rgba(90,220,255," + glow + ")";
            context.beginPath(); context.ellipse(x - 3 - k * 6, y0 - 14, 3 + k, 12 + k * 2 + charge * 4, 0, 0, 6.283); context.stroke()
        }
        context.restore();
        drawRect("#3a3f47", x + 3, y0 - 4, 4, 4); drawRect("#3a3f47", x + 23, y0 - 4, 4, 4); drawRect("#5a6270", x + 2, y0 - 1, 6, 1); drawRect("#5a6270", x + 22, y0 - 1, 6, 1);
        for (let r = 0; r < 19; r++) { // Rumpf: liegende Kapsel
            const d = (r - 9) / 9.6, w = Math.round(31 * Math.sqrt(Math.max(0, 1 - d * d * .85)));
            drawRect(r > 15 ? "#aab4be" : r < 4 ? "#f2f5f8" : r == 11 ? "#ffd84a" : r >= 8 && r <= 10 ? "#1f5aa6" : "#dfe5ea", x + Math.round((31 - w) / 2), y0 - 23 + r, w, 1)
        }
        drawCircle("#10283f", x + 19, y0 - 14, 5); drawCircle(ready ? "#7fd0ff" : "#3a6a8a", x + 19, y0 - 14, 3); drawRect("#fff", x + 17, y0 - 16, 1, 1);
        drawRect("#8a929c", x + 8, y0 - 31, 2, 8); drawCircle("#ffd84a", x + 9, y0 - 32, 2); // Tesla-Spule
        if (open > 0) { drawRect("#0b1622", x + 12, y0 - 24, 10, 2); drawRect("#c8d0d8", x + 11, y0 - 25 - open * 6, 12, 2) } // Dachluke
        drawRect(ready && (t >> 3 & 1) ? "#3ddc84" : ready ? "#1d7a47" : "#d33", x + 27, y0 - 12, 2, 2);
        if (charge > 0 || (ready && t % 40 < 6)) { // Blitze von der Spule zu den Ringen
            context.save(); context.strokeStyle = "rgba(160,240,255,.9)"; context.lineWidth = 1;
            for (let k = 0; k < 2; k++) {
                context.beginPath(); context.moveTo(x + 9, y0 - 32);
                let px = x + 9, py = y0 - 32; const tx = x - 6 + Math.random() * 14 - 7, ty = y0 - 24 + Math.random() * 20;
                for (let s = 1; s <= 3; s++) { px += (tx - px) / (4 - s + 1) + Math.random() * 4 - 2; py += (ty - py) / (4 - s + 1) + Math.random() * 4 - 2; context.lineTo(px, py) }
                context.stroke()
            }
            context.restore()
        }
    }

    function drawFinaleFx(cameraX) {
        const f = finale;
        if (f.state == "flash") {
            const cx = levelWidth - 69 - cameraX, cy = GROUND_Y - 150;
            context.save(); context.strokeStyle = "rgba(160,240,255," + Math.max(0, 1 - f.ring / 160) + ")"; context.lineWidth = 2;
            for (let k = 0; k < 3; k++) { context.beginPath(); context.arc(cx, Math.max(10, cy + 60), f.ring - k * 18 > 0 ? f.ring - k * 18 : 0, 0, 6.283); context.stroke() }
            context.fillStyle = "rgba(255,255,255," + f.flash + ")"; context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT); context.restore()
        }
    }

    function drawExitDoor(x, isOpen) {
        const D = (color, dx, y, width, height) => drawRect(color, x + dx, y, width, height),
            design = EXIT_DOOR_DESIGNS[currentLevelIndex == BONUS_LEVEL ? "bonus" : currentLevelIndex == PROTEST_LEVEL ? "protest" : currentLevelIndex == CHRISTMAS_LEVEL ? "christmas" : currentLevelIndex == FASTNACHT_LEVEL ? "fastnacht" : currentLevelIndex];
        if (design) design(D, isOpen, frameTick);
        else { D("#445", 0, 98, 30, 52); D("#223", 3, 102, 24, 48) }
        D("#111", 9, 105, 12, 8);
        D(isOpen ? "#7fb523" : "#f33", 10, 106, 10, 6)
    }

    function renderFrame() {
        frameTick++;
        if (cine) { drawCine(); return }
        context.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        context.save();
        if (fx.shake > 0) { fx.shake--; context.translate(Math.round(Math.random() * 4 - 2) / RENDER_SCALE, Math.round(Math.random() * 4 - 2) / RENDER_SCALE) }
        let cameraX = Math.max(0, Math.min(levelWidth - VIEW_WIDTH, Math.round(player.x - CAMERA_OFFSET_X + cameraLook + (events.sway > 0 ? Math.sin(frameTick / 26 + 1.2) * 7 * Math.min(1, (420 - events.sway) / 45, events.sway / 45) : 0)))),
            theme = LEVEL_THEMES[currentLevelIndex],
            sceneIndex = currentLevelIndex - 1;
        if (sections && sections.hasZones()) cameraX = Math.max(0, sections.camera(cameraX)); // Auto-Scroll bei Verfolgungen
        context.fillStyle = "#0b0e12";
        context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        backgrounds.draw(context, cameraX, frameTick, currentLevelIndex, levelWidth);
        drawRect(AMBIENT[currentLevelIndex][1], 0, 0, VIEW_WIDTH, SKY_HEIGHT);
        if (currentLevelIndex == DATA_CENTER_LEVEL) drawBitRain();
        // Vertikale Kamera: steigt Kai über den oberen Bildrand, wandert die Welt weich nach unten mit
        const targetY = Math.max(0, Math.min(150, 46 - player.y));
        cameraY += (targetY - cameraY) * (targetY > cameraY ? .18 : .1);
        if (Math.abs(targetY - cameraY) < .3) cameraY = targetY;
        cameraY = Math.round(cameraY * 2) / 2;
        context.translate(0, cameraY);
        drawRect("#0b0e12", 0, GROUND_Y, VIEW_WIDTH, PIT_DEPTH);
        drawRect("rgba(0,0,0,.35)", 0, GROUND_Y, 320, 4);

        const liquidTop = GROUND_Y + LIQUID_OFFSET;
        for (const gap of gaps) {
            if (gap[1] < cameraX - OFFSCREEN_MARGIN || gap[0] > cameraX + VIEW_WIDTH + OFFSCREEN_MARGIN) continue;
            const gapScreenX = gap[0] - cameraX,
                gapW = gap[1] - gap[0];
            drawRect(theme.liquidColor, gapScreenX, liquidTop + 1, gapW, 30);
            for (let column = 0; column < gapW; column += 2) {
                const columnWidth = Math.min(2, gapW - column),
                    waveTop = liquidTop + Math.round(Math.sin(frameTick / 12 + (gap[0] + column) / 7));
                drawRect(theme.liquidColor, gapScreenX + column, waveTop, columnWidth, 2);
                drawRect("rgba(255,255,255,.4)", gapScreenX + column, waveTop, columnWidth, 1)
            }
            for (let b = 0; b < 3; b++) {
                const bx = gapScreenX + 6 + ((b * 29 + Math.floor(gap[0])) % Math.max(8, gapW - 10)),
                    by = liquidTop + 22 - ((frameTick * 0.45 + b * 11) % 18);
                drawRect("rgba(255,255,255,.25)", bx, by, 1.5, 1.5);
            }
        }

        for (let worldX = Math.floor(cameraX / TILE_SIZE) * TILE_SIZE; worldX < cameraX + VIEW_WIDTH + OFFSCREEN_MARGIN; worldX += TILE_SIZE) {
            const screenX = worldX - cameraX,
                isAlternateTile = (worldX / TILE_SIZE) & 1,
                groundSegment = groundSegments.find(segment => worldX + TILE_SIZE > segment[0] && worldX < segment[1]);
            if (groundSegment) {
                const clipLeft = Math.max(worldX, groundSegment[0]),
                    clipRight = Math.min(worldX + TILE_SIZE, groundSegment[1]),
                    isPartialTile = clipRight - clipLeft < TILE_SIZE;
                if (isPartialTile) {
                    context.save();
                    context.beginPath();
                    context.rect(clipLeft - cameraX, 0, clipRight - clipLeft, 200);
                    context.clip()
                }
                drawRect(theme.groundColor, screenX, GROUND_Y, TILE_SIZE, PIT_DEPTH);
                drawRect(theme.groundTopColor, screenX, GROUND_Y, TILE_SIZE, 3);
                drawRect("rgba(255,255,255,.2)", screenX, GROUND_Y, TILE_SIZE, 1);
                drawRect("rgba(0,0,0,.2)", screenX, GROUND_Y + 18, TILE_SIZE, 12);
                drawRect("rgba(0,0,0,.25)", screenX + 2, GROUND_Y + 6, 1, 1);
                drawRect("rgba(0,0,0,.25)", screenX + 17, GROUND_Y + 6, 1, 1);
                if (sceneIndex == 3) for (let blade = 0; blade < 3; blade++) drawRect(blade % 2 ? "#8bd05a" : "#5f9a34", screenX + 2 + (worldX / TILE_SIZE * 7 + blade * 6) % 16, GROUND_Y - 3, 1, 3);
                if (sceneIndex == 0) drawRect(isAlternateTile ? "#222" : "#fdd835", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                if (sceneIndex == 5) {
                    drawRect(isAlternateTile ? "#40464d" : "#5c636a", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#2e3338", screenX, GROUND_Y + 3, 1, 27);
                    if (isAlternateTile) drawRect("#b8921a", screenX + 3, GROUND_Y + 9, 14, 1)
                }
                if (sceneIndex == 6) drawRect(isAlternateTile ? "#00f0ff" : "#ff2a85", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                if (sceneIndex == 3) drawRect("#6aab3a", screenX + isAlternateTile * 10, GROUND_Y - 2, 2, 3);
                if (sceneIndex == 2) {
                    drawRect(isAlternateTile ? "#1c222a" : "#323b45", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#0f1419", screenX, GROUND_Y + 3, 1, 27);
                    for (let hole = 0; hole < 3; hole++) drawRect("#161c23", screenX + 4 + hole * 5, GROUND_Y + 10, 2, 2)
                }
                if (currentLevelIndex == PROTEST_LEVEL) { // Wiese der Aue mit Papierschnipseln
                    drawRect(isAlternateTile ? "#6b5a3a" : "#7a6844", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#4a3a24", screenX, GROUND_Y + 3, 1, 27);
                    for (let blade = 0; blade < 3; blade++) drawRect(blade % 2 ? "#9fe06a" : "#58a83e", screenX + 2 + (worldX / TILE_SIZE * 7 + blade * 6) % 16, GROUND_Y - 3, 1, 3);
                    if ((worldX / TILE_SIZE | 0) % 5 == 2) drawRect(["#fff", "#ffd84a", "#d52b2b"][(worldX / TILE_SIZE | 0) % 3], screenX + 6, GROUND_Y - 1, 3, 1)
                }
                if (currentLevelIndex == FASTNACHT_LEVEL) { // Umzugsstraße: Pflaster mit Konfetti und Luftschlangen-Resten
                    drawRect(isAlternateTile ? "#6a665e" : "#7a766e", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#4a4640", screenX, GROUND_Y + 3, 1, 27);
                    for (let k = 0; k < 3; k++) drawRect(["#d52b2b", "#ffd84a", "#2a5fc0", "#ffffff", "#2f9a4a"][((worldX / TILE_SIZE | 0) * 3 + k) % 5], screenX + 2 + (k * 7 + (worldX / TILE_SIZE | 0) * 5) % 16, GROUND_Y - 1 + k % 2, 2, 1);
                    if ((worldX / TILE_SIZE | 0) % 5 == 2) { drawRect("#d52b2b", screenX + 3, GROUND_Y - 2, 8, 1); drawRect("#ffd84a", screenX + 8, GROUND_Y - 3, 5, 1) }
                }
                if (currentLevelIndex == CHRISTMAS_LEVEL) { // verschneites Kopfsteinpflaster
                    drawRect(isAlternateTile ? "#4a3d36" : "#5a4b42", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#2e2520", screenX, GROUND_Y + 3, 1, 27);
                    drawRect("#f2f6fb", screenX, GROUND_Y - 1, TILE_SIZE, 2);
                    if ((worldX / TILE_SIZE | 0) % 3 == 1) drawRect("#fff", screenX + 4 + isAlternateTile * 6, GROUND_Y - 3, 5, 2);
                    if ((worldX / TILE_SIZE | 0) % 7 == 3) drawRect("#ffd84a", screenX + 9, GROUND_Y - 2, 2, 1)
                }
                if (currentLevelIndex == BONUS_LEVEL) {
                    drawRect(isAlternateTile ? "#5d4a30" : "#6e5838", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#4a3a24", screenX, GROUND_Y + 3, 1, 27);
                    for (let blade = 0; blade < 3; blade++) drawRect(blade % 2 ? "#8bd05a" : "#4f9a3a", screenX + 2 + (worldX / TILE_SIZE * 7 + blade * 6) % 16, GROUND_Y - 3, 1, 3)
                }
                if (sceneIndex < 0) {
                    drawRect(isAlternateTile ? "#2a211b" : "#5b4a3b", screenX, GROUND_Y + 3, TILE_SIZE, 2);
                    drawRect("#0f0c0a", screenX + isAlternateTile * 9 + 3, GROUND_Y - 1, 3, 2);
                    drawRect("#0f0c0a", screenX + 12 - isAlternateTile * 6, GROUND_Y - 2, 2, 2)
                }
                drawRect("rgba(0,0,0,.22)", screenX + isAlternateTile * 8, 162, 6, 2);
                if (isPartialTile) context.restore()
            }
        }

        drawRect("rgba(0,0,0,.16)", 0, GROUND_Y + 3, VIEW_WIDTH, 3);
        drawRect("rgba(0,0,0,.08)", 0, GROUND_Y + 6, VIEW_WIDTH, 4);
        for (const gap of gaps) {
            if (gap[1] < cameraX - OFFSCREEN_MARGIN || gap[0] > cameraX + VIEW_WIDTH + OFFSCREEN_MARGIN) continue;
            const leftRimX = gap[0] - cameraX - 2,
                rightRimX = gap[1] - cameraX;
            drawRect("rgba(0,0,0,.45)", leftRimX, GROUND_Y + 3, 2, 27);
            drawRect("rgba(255,255,255,.12)", leftRimX, GROUND_Y, 2, 1);
            drawRect("rgba(0,0,0,.45)", rightRimX, GROUND_Y + 3, 2, 27);
            drawRect("rgba(255,255,255,.12)", rightRimX, GROUND_Y, 2, 1);
        }

        if (sections) { sections.drawBlocks(cameraX); sections.drawBack(cameraX) }
        for (const platform of platforms) {
            if (platform[1] >= GROUND_Y || platform[3] == "x") continue;
            const screenX = platform[0] - cameraX;
            if (screenX > 330 || screenX < -60) continue;
            if (platform[3]) { drawStyledPlatform(screenX, platform[1], platform[2], platform[3], platform); continue }
            const postH = GROUND_Y - platform[1] - 7;
            drawRect(theme.platformColor, screenX, platform[1], platform[2], 7);
            drawRect("rgba(255,255,255,.32)", screenX, platform[1], platform[2], 2);
            drawRect("rgba(0,0,0,.28)", screenX, platform[1] + 5, platform[2], 2);
            drawRect("rgba(0,0,0,.38)", screenX + 3, platform[1] + 7, 3, postH);
            drawRect("rgba(0,0,0,.38)", screenX + platform[2] - 6, platform[1] + 7, 3, postH);
            if (postH > 12) {
                drawRect("rgba(0,0,0,.25)", screenX + 6, platform[1] + 12, Math.max(0, platform[2] - 12), 1.5);
            }
        }

        drawSecretRooms(cameraX);

        for (const movingPlatform of movingPlatforms) {
            const screenX = Math.round(movingPlatform.x - cameraX),
                platformY = Math.round(movingPlatform.y);
            if (screenX > 330 || screenX < -60) continue;
            if (movingPlatform.custom) { sections.drawMover(movingPlatform, screenX, platformY); continue }
            if (movingPlatform.axis == "y") {
                drawRect("rgba(0,0,0,.4)", screenX + Math.round(movingPlatform.w / 2) - 1, movingPlatform.min, 2, liquidTop - movingPlatform.min);
                drawRect("#2a3038", screenX + Math.round(movingPlatform.w / 2) - 3, movingPlatform.min - 3, 6, 3);
            } else {
                const railGap = gaps.find(gap => movingPlatform.min < gap[1] && movingPlatform.max + movingPlatform.w > gap[0]);
                if (railGap) drawRect("rgba(0,0,0,.35)", Math.round(railGap[0] - cameraX), GROUND_Y + 7, railGap[1] - railGap[0], 1);
            }
            if (movingPlatform.axis == "x" && FERRY_LEVELS.includes(currentLevelIndex)) { drawCarFerry(screenX, platformY, movingPlatform.w, movingPlatform.dir, liquidTop); continue }
            drawRect("rgba(0,0,0,.45)", screenX - 1, platformY, movingPlatform.w + 2, 9);
            drawRect("#3a424a", screenX, platformY, movingPlatform.w, 8);
            drawRect("#8c969f", screenX, platformY, movingPlatform.w, 2);
            for (let stripe = 0; stripe < movingPlatform.w; stripe += 8) {
                drawRect("#d9b01a", screenX + stripe, platformY + 5, Math.min(4, movingPlatform.w - stripe), 3);
            }
            drawRect(frameTick >> 3 & 1 ? "#3ddc84" : "#16301f", screenX + 3, platformY + 3, 2, 2);
        }

        for (const crumbler of crumblers) {
            if (crumbler.state == 2) continue;
            const screenX = Math.round(crumbler.x - cameraX) + (crumbler.state == 1 ? (frameTick >> 1 & 1 ? 1 : -1) : 0);
            if (screenX > 330 || screenX < -60) continue;
            if (crumbler.styled) drawStyledPlatform(screenX, crumbler.y, crumbler.w, "p", crumbler);
            else { drawRect("#7b6f5f", screenX, crumbler.y, crumbler.w, 7); drawRect("rgba(255,255,255,.3)", screenX, crumbler.y, crumbler.w, 2) }
            drawRect("#3b342c", screenX + 6, crumbler.y + 2, 1, 5);
            drawRect("#3b342c", screenX + 7, crumbler.y + 4, 3, 1);
            drawRect("#3b342c", screenX + crumbler.w - 10, crumbler.y + 1, 1, 6);
            drawRect("#3b342c", screenX + crumbler.w - 12, crumbler.y + 5, 3, 1)
        }

        for (const spring of springs) {
            const screenX = spring.x - cameraX;
            if (screenX > 330 || screenX < -30) continue;
            const height = spring.anim > 0 ? 3 : 7;
            drawRect("#2a3038", screenX, GROUND_Y - 2, 16, 2);
            for (let coil = 0; coil < height - 2; coil += 2) drawRect("#b8c0c8", screenX + 3, GROUND_Y - 2 - coil - 1, 10, 1);
            drawRect("#c0651a", screenX, GROUND_Y - height - 2, 16, 3)
        }

        for (const token of tokens) {
            if (token.collected) continue;
            const screenX = token.x - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            const halfWidth = 1 + Math.round(Math.abs(Math.cos(frameTick / 10 + token.x)) * 3);
            drawRect("#a87d12", screenX - halfWidth - 1, token.y - 5, halfWidth * 2 + 2, 10);
            drawRect("#ffd84a", screenX - halfWidth, token.y - 4, halfWidth * 2, 8);
            drawRect("#fff6c0", screenX - halfWidth, token.y - 4, Math.max(1, halfWidth - 1), 2)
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
        if (currentLevelIndex == LEVEL_COUNT - 1) drawTimeMachine(levelWidth - 84 - cameraX, collectedCount >= collectibles.length && !(boss && boss.isAlive));
        else if (exitDoorScreenX < 340) drawExitDoor(exitDoorScreenX, collectedCount == collectibles.length && !(boss && boss.isAlive));

        for (const item of collectibles)
            if (!item.collected) {
                const screenX = item.x - cameraX;
                if (screenX > -30 && screenX < 350) drawCollectible(screenX, item.y, item.index)
            }
        for (const cup of coffeeCups) {
            if (cup.collected) continue;
            const screenX = cup.x - cameraX;
            if (screenX < -10 || screenX > 330) continue;
            const driftX = Math.sin(frameTick / 14 + cup.x) * 1.2, kind = foodOf(cup), by = cup.y + (kind == "coffee" ? 0 : Math.round(Math.sin(frameTick / 12 + cup.x)));
            if (kind == "coffee") {
                drawRect("#fff", screenX, cup.y, 7, 8);
                drawRect("#6b4a2a", screenX + 1, cup.y + 1, 5, 2);
                drawRect("#fff", screenX + 7, cup.y + 2, 2, 4);
                drawRect("rgba(255,255,255,.65)", screenX + 2 + driftX, cup.y - 4 - ((frameTick >> 3) % 4), 1.5, 2)
            } else {
                drawRect("rgba(0,0,0,.25)", screenX, cup.y + 9, 9, 1);
                drawFood(kind, screenX, by);
                if ((frameTick + cup.x) % 90 < 6) drawRect("#fff", screenX + 8, by - 1, 1, 1)
            }
        }

        drawMechs(cameraX);

        for (const enemy of enemies) {
            if (!enemy.isAlive) continue;
            const enemyType = enemy.type,
                spriteW = enemyType.rows[0].length * enemyType.scale,
                spriteH = enemyType.rows.length * enemyType.scale,
                screenX = enemy.x - cameraX;
            if (screenX > 350 || screenX < -60) continue;
            if (enemy.invulnerableTimer > 0 && (frameTick >> 2) & 1) continue;
            if (!enemy.hanging) drawShadow(screenX + spriteW / 2, enemy.y + spriteH, spriteW);

            if (enemyType.gustEmitter && enemy.gustActive) {
                const dir = enemy.direction || 1;
                for (let g = 0; g < 5; g++) {
                    const gx = screenX + spriteW / 2 + dir * (10 + g * 11),
                        gy = enemy.y + spriteH / 2 + Math.sin(frameTick * .35 + g) * 5;
                    drawRect("rgba(180,235,255,.55)", gx, gy, 7, 2);
                }
            }

            if (enemy.hanging) {
                enemyType.hangRows = enemyType.hangRows || enemyType.rows.slice().reverse(); // kopfüber am Ast
                drawSprite(enemyType.hangRows, enemyType.palette, screenX + Math.round(Math.sin(frameTick / 50 + enemy.phase) * 1.2), enemy.y, enemyType.scale, enemy.direction < 0);
                continue
            }
            drawSprite(enemyType.rows, enemyType.palette, screenX, enemy.y, enemyType.scale, enemy.direction < 0);

            if (enemyType.frontShield) {
                const shieldX = enemy.direction > 0 ? screenX + spriteW - 2 : screenX - 1;
                drawRect("#ffd33d", shieldX, enemy.y + 3, 3, spriteH - 5);
                drawRect("#fff", shieldX + 1, enemy.y + 5, 1, spriteH - 9);
            }

            if (enemyType.maxHp > 1)
                for (let hpIndex = 0; hpIndex < enemy.hp; hpIndex++) drawRect("#d33", screenX + hpIndex * 5, enemy.y - 5, 4, 3)
        }

        if (!(finale && finale.hide) && !(player.invulnerableTimer > 0 && (frameTick >> 2) & 1)) {
            let currentSprite = PLAYER_FRAME_IDLE;
            let idleOffsetY = 0;
            if (!player.onGround) {
                currentSprite = PLAYER_FRAME_JUMP;
            } else if (player.vx !== 0) {
                const walkIndex = (frameTick >> 2) % PLAYER_WALK_FRAMES.length;
                currentSprite = PLAYER_WALK_FRAMES[walkIndex];
                if (player.vx * player.direction < -.4) {
                    drawRect("rgba(255,255,255,.55)", player.x + 5 - cameraX, player.y + PLAYER_HEIGHT - 2, 3, 2);
                }
            } else {
                idleOffsetY = Math.sin(frameTick / 18) > 0.65 ? -0.5 : 0;
            }
            drawShadow(player.x + 4 - cameraX, player.y + PLAYER_HEIGHT, 12);
            const spriteX = player.x - PLAYER_SPRITE.padX - cameraX, spriteY = player.y - PLAYER_SPRITE.padTop + idleOffsetY;
            if (player.slide > 0 || player.pound) {
                // Rutschen: flach gedrückt; Abrollen: Drehung um die Körpermitte; Stampfer: gestreckt mit Speedlines
                const cx = player.x + 5 - cameraX, cy = player.y + PLAYER_HEIGHT;
                context.save();
                if (player.pound) {
                    context.translate(cx, cy - 8); context.scale(.85, 1.15); context.translate(-cx, -(cy - 8));
                    drawSprite(PLAYER_FRAME_JUMP, PLAYER_PALETTE, spriteX, spriteY, 1, player.direction < 0);
                    context.restore();
                    for (let k = 0; k < 3; k++) drawRect("rgba(255,255,255,.6)", cx - 6 + k * 5, player.y - 10 - (frameTick * 3 + k * 5) % 10, 1, 6)
                } else if (player.roll) {
                    const angle = (16 - player.slide) / 16 * Math.PI * 2 * player.slideDir;
                    context.translate(cx, cy - 6); context.rotate(angle); context.scale(.75, .75); context.translate(-cx, -(cy - 8));
                    drawSprite(PLAYER_FRAME_JUMP, PLAYER_PALETTE, spriteX, spriteY, 1, player.direction < 0);
                    context.restore()
                } else {
                    context.translate(cx, cy); context.scale(1.15, .5); context.translate(-cx, -cy);
                    drawSprite(PLAYER_FRAME_JUMP, PLAYER_PALETTE, spriteX, spriteY, 1, player.direction < 0);
                    context.restore()
                }
            } else drawSprite(currentSprite, PLAYER_PALETTE, spriteX, spriteY, 1, player.direction < 0);
        }

        if (sections) sections.drawFront(cameraX);
        if (finale) drawFinaleFx(cameraX);
        drawFx(cameraX);
        context.translate(0, cameraY);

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
        context.translate(0, -cameraY);

        const vignette = context.createRadialGradient(160, 90, 70, 160, 90, 200);
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,.38)");
        context.fillStyle = vignette;
        context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        context.restore();
        drawCrtEffect();

        const hudText = getLevelLabel(currentLevelIndex) + " · " + LEVEL_THEMES[currentLevelIndex].name + " · " + getDiff().label + " · " + "♥".repeat(hearts) + "♡".repeat(Math.max(0, 3 - hearts)) + " · Items " + collectedCount + "/" + collectibles.length + " · Zeit " + formatDuration(levelTimeMs) + (levelStats.relic ? " · ◆ Relikt" : "") + " · Score: " + totalScore;
        if (hudText != lastHudText) {
            lastHudText = hudText;
            querySelector("#hud").textContent = hudText
        }
    }

    /* ===== Vorspann & Abspann: Comic-Panels auf dem Spielfeld ===== */
    // Panel = Szene (Zeichenfunktion in lokalen Koordinaten 304x124) + Bildunterschrift mit Schreibmaschineneffekt.
    // Enter/Leertaste/Tippen: Text vervollständigen bzw. weiter · Esc/„Überspringen“: alles überspringen · automatisch weiter nach kurzer Lesezeit.
    const CW = 304, CH = 124, CG = 100;
    let cine = null;
    const clamp01 = v => Math.max(0, Math.min(1, v)),
        cineStars = Array.from({ length: 46 }, (_, k) => [(k * 97 + 13) % CW, (k * 53 + 7) % 70, k % 3]);

    function cineSky(t, dawn) {
        const bands = dawn ? ["#2a2f6a", "#6a3f7a", "#c8587a", "#f08a5a", "#ffc27a"] : ["#050814", "#0a1126", "#101c3a", "#17294d", "#203a62"];
        bands.forEach((c, i) => drawRect(c, 0, i * 20, CW, 21));
        if (!dawn) {
            cineStars.forEach(([x, y, s], k) => { if (s || (t + k * 7) >> 4 & 1) drawRect(s == 2 ? "#fff" : "#9fb4d8", x, y, 1, 1) });
            drawCircle("#e8eef8", 250, 22, 8); drawCircle("#c4cfe4", 247, 20, 2); drawCircle("#c4cfe4", 253, 26, 1)
        }
    }

    function cineSkyline(t, lit, dawn, sunT) {
        cineSky(t, dawn);
        if (dawn) { const sy = 112 - 52 * clamp01(sunT == null ? 1 : sunT); drawCircle("#ffe8a0", 70, sy, 13); drawCircle("#fff6d0", 70, sy, 9) }
        drawRect(dawn ? "#2a2a4a" : "#0b1020", 0, 82, CW, 22); // ferne Hügel
        for (let x = 0; x < CW; x += 6) drawRect(dawn ? "#2a2a4a" : "#0b1020", x, 78 + Math.round(Math.sin(x / 31) * 4 + 4), 6, 6);
        const body = dawn ? "#3a3f5e" : "#1a2236", edge = dawn ? "#565c80" : "#2a3552";
        for (let y = 52; y < CG; y++) { // Kühlturm mit Dampf
            const w = Math.round(20 + 8 * Math.pow((y - 52) / 48, 1.6) + (y < 70 ? (70 - y) * .25 : 0));
            drawRect(body, 56 - w / 2, y, w, 1); drawRect(edge, 56 - w / 2, y, 1, 1)
        }
        for (let k = 0; k < 4; k++) { const p = ((t * .35 + k * 25) % 100); drawCircle(dawn ? "rgba(255,230,210,.5)" : "rgba(200,215,240,.35)", 56 + Math.sin(p / 9 + k) * 5 + p * .12, 50 - p * .5, 4 + p / 22) }
        drawRect(body, 100, 62, 104, 38); drawRect(edge, 100, 62, 104, 2); drawRect(body, 112, 54, 80, 8);
        drawRect("#d52b2b", 128, 55, 48, 10); context.font = "bold 8px Arial"; context.fillStyle = "#fff"; context.fillText("KMW", 140, 63);
        let k = 0;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++, k++) {
            const on = k / 27 < lit && !(lit < 1 && lit > .05 && ((t >> 2) + k * 5) % 9 == 0);
            drawRect(on ? "#ffd84a" : dawn ? "#22263f" : "#0e1424", 106 + c * 10, 68 + r * 9, 6, 5);
            if (on && !dawn) drawRect("rgba(255,216,74,.18)", 105 + c * 10, 67 + r * 9, 8, 7)
        }
        drawRect(body, 222, 28, 10, 72); for (let y = 28; y < 44; y += 8) drawRect("#d52b2b", 222, y, 10, 4);
        if ((t >> 5) & 1) drawCircle("#ff4040", 227, 25, 1);
        for (const tx of [262, 288]) { // Windräder
            drawRect(dawn ? "#c8cde0" : "#6a7790", tx, 56, 2, 44);
            const a = t * .035 + tx;
            context.save(); context.strokeStyle = dawn ? "#e8ecf8" : "#8a97b4"; context.lineWidth = 1.5;
            for (let b = 0; b < 3; b++) { const an = a + b * 2.094; context.beginPath(); context.moveTo(tx + 1, 56); context.lineTo(tx + 1 + Math.cos(an) * 20, 56 + Math.sin(an) * 20); context.stroke() }
            context.restore(); drawCircle(dawn ? "#fff" : "#9aa7c0", tx + 1, 56, 2)
        }
        drawRect(dawn ? "#1c2038" : "#070a14", 0, CG, CW, CH - CG); drawRect(dawn ? "#4a4f70" : "#1a2236", 0, CG, CW, 1)
    }

    function cineControlRoom(t, level, power, flick) {
        drawRect("#1c2333", 0, 0, CW, CG); drawRect("#11151f", 0, CG, CW, CH - CG); drawRect("#2a3350", 0, CG, CW, 1);
        for (let m = 0; m < 3; m++) { // drei große Anzeigetafeln mit Balkendiagramm
            const x = 34 + m * 80;
            drawRect("#0a0d14", x - 2, 14, 68, 52); drawRect("#2e384f", x - 2, 14, 68, 1);
            drawRect("#06231a", x, 16, 64, 48);
            for (let b = 0; b < 6; b++) {
                const h = Math.round(level * (14 + ((b * 7 + m * 11) % 5) * 6)), col = level > .55 ? "#3ddc84" : level > .2 ? "#ffd84a" : "#ff4d4d";
                if (power) drawRect(col, x + 6 + b * 10, 62 - h, 7, Math.max(1, h))
            }
            if (power) { drawRect("rgba(61,220,132,.5)", x, 22, 64, 1); drawRect(level > .2 ? "#9fffc8" : "#ff8a8a", x + 4, 18, Math.round(10 + 40 * level), 2) }
        }
        drawRect("#2a3350", 14, 84, 108, 16); drawRect("#3a4468", 14, 84, 108, 2); drawRect("#10141f", 20, 100, 4, 8); drawRect("#10141f", 112, 100, 4, 8);
        for (let k = 0; k < 6; k++) drawRect(power && ((t + k * 9) >> 3) % 5 ? "#3ddc84" : "#223", 24 + k * 14, 88, 8, 3);
        if (power) { drawRect("rgba(255,244,200,.12)", 60, 0, 70, CG); drawRect("rgba(255,244,200,.12)", 190, 0, 70, CG) }
        for (const lx of [80, 214]) drawRect(power && !flick ? "#fff6d0" : "#3a3f50", lx - 20, 2, 40, 3);
        if (!power) { context.fillStyle = "rgba(0,0,0,.72)"; context.fillRect(0, 0, CW, CH); if ((t >> 4) & 1) { context.fillStyle = "rgba(255,40,40,.16)"; context.fillRect(0, 0, CW, CH); drawCircle("#ff3030", 152, 7, 3) } }
    }

    const cineKai = (x, y, scale, flip) => drawSprite(PLAYER_FRAME_IDLE, PLAYER_PALETTE, x, y, scale || 1, flip),
        cineAvatar = (x, y, t, flip) => { const sp = BOSS_SPRITES[LEVEL_COUNT - 1]; drawHologram(sp.frames[(t >> 4) & 1], sp.palette, x, y, 1, flip, t, 1) },
        cineCup = (x, y, t) => { drawRect("#f4f4f4", x, y, 5, 5); drawRect("#6b3a1e", x, y, 5, 1); drawRect("#f4f4f4", x + 5, y + 1, 2, 3); if (t != null) for (let s = 0; s < 2; s++) drawRect("rgba(255,255,255,.5)", x + 1 + s * 2 + Math.sin((t >> 2) + s) , y - 3 - ((t >> 3) + s * 2) % 5, 1, 2) };

    function cineBolts(t, n) {
        context.save(); context.strokeStyle = "rgba(190,245,255,.95)"; context.lineWidth = 1;
        for (let k = 0; k < n; k++) {
            let x = 20 + ((t * 13 + k * 97) % 264), y = 0; context.beginPath(); context.moveTo(x, y);
            while (y < 90) { x += Math.random() * 14 - 7; y += 12 + Math.random() * 8; context.lineTo(x, y) }
            context.stroke()
        }
        context.restore()
    }

    const CINE = {
        intro: [
            { text: "Mainz-Wiesbaden, kurz vor Mitternacht. Die KMW läuft rund um die Uhr – ganz wie immer.",
                draw: t => cineSkyline(t, clamp01(t / 90)) },
            { text: "Im Kontrollraum fallen alle Anzeigen auf null. Stromausfall – dabei hat niemand einen Schalter angerührt.",
                on: { 170: () => sfx.play("zap") },
                draw: t => { const lv = 1 - clamp01((t - 40) / 120); cineControlRoom(t, lv, t < 170, t > 20 && t < 60 && (t >> 2) % 3 == 0); cineKai(60, 69, 2); cineCup(92, 79, t) } },
            { text: "Energiemanager B.I.F.F. (2050) meldet: Verbrauch 0 kWh, Effizienz 100 %. Dann löscht er die Betriebsarchive – und die KMW-Geschichte.",
                on: { 20: () => sfx.play("powerup"), 150: () => sfx.play("warn") },
                draw: t => {
                    cineControlRoom(t, 0, 0, 0);
                    const sw = Math.min(1, t / 25);
                    drawRect("#021418", 92, 8 + (1 - sw) * 40, 120, 92 * sw); context.strokeStyle = "#00e5ff"; context.lineWidth = 1; context.strokeRect(92.5, 8.5 + (1 - sw) * 40, 119, 92 * sw - 1);
                    if (sw >= 1) {
                        cineAvatar(128, 14, t);
                        context.font = "bold 6px monospace"; context.fillStyle = "#7fe8ff";
                        context.fillText("B.I.F.F. · EFFIZIENZ 100 %", 100, 66); context.fillText("VERBRAUCH: 0 kWh", 100, 74);
                        const pr = clamp01((t - 50) / 130), yr = Math.round(2050 - 151 * pr);
                        context.fillStyle = "#ff8a4a"; context.fillText("ARCHIV LÖSCHEN … " + yr, 100, 84);
                        drawRect("#0a3a46", 100, 88, 104, 5); drawRect("#ff4d4d", 100, 88, Math.round(104 * pr), 5)
                    }
                } },
            { text: "Nur einer hat noch Licht: KAI. Er startet den Zeitprototyp aus dem Forschungslabor – eine Schnittstelle in die gelöschten Archive.",
                on: { 110: () => sfx.play("thunder") },
                draw: t => {
                    cineSkyline(t, 0); context.fillStyle = "rgba(0,0,0,.35)"; context.fillRect(0, 0, CW, CH);
                    context.save(); context.translate(0, CG - GROUND_Y); drawTimeMachine(190, t > 100); context.restore();
                    const run = clamp01((t - 20) / 90);
                    if (t < 112) { cineKai(20 + run * 135, 83, 1, 0); if (t > 20 && t % 6 < 2) drawRect("rgba(200,200,200,.4)", 18 + run * 135, 98, 3, 2) }
                    if (t >= 100 && t < 118) { context.fillStyle = "rgba(255,255,255," + (1 - (t - 100) / 18) + ")"; context.fillRect(0, 0, CW, CH) }
                    if (t > 112 && t % 16 < 4) cineBolts(t, 1)
                } },
            { text: "Um die Archive wiederherzustellen, muss KAI in jede Epoche der KMW: von 1899 bis 2050 – Level für Level.", last: "Enter ▸ Schicht beginnen",
                on: { 30: () => sfx.play("zap"), 130: () => sfx.play("levelComplete") },
                draw: t => {
                    drawRect("#04060c", 0, 0, CW, CH);
                    const sp = clamp01((t - 30) / 90), year = Math.round(2050 - (2050 - 1899) * (1 - Math.pow(1 - sp, 3)));
                    context.save(); context.strokeStyle = "rgba(90,220,255,.55)"; context.lineWidth = 1;
                    for (let k = 0; k < 6; k++) { context.beginPath(); context.arc(152, 60, 14 + ((t * .9 + k * 18) % 108), 0, 6.283); context.stroke() }
                    context.restore();
                    context.textAlign = "center"; context.font = "bold 34px Arial"; context.fillStyle = "#ffd84a"; context.fillText("KAI", 106, 58);
                    context.font = "bold 14px Arial"; context.fillStyle = "#fff"; context.fillText("unter Strom ⚡", 198, 56);
                    context.font = "bold 9px Arial"; context.fillStyle = "#7fd0ff"; context.fillText("Das Abenteuer KMW", 152, 74);
                    context.font = "bold 16px Arial"; context.fillStyle = sp < 1 ? "#ff8a4a" : "#3ddc84"; context.fillText(String(year), 152, 100);
                    context.textAlign = "left";
                    if (t % 24 < 3) cineBolts(t, 1)
                } }
        ],
        outro: [
            { text: "Zurück in der Gegenwart: Die Archive sind wiederhergestellt, die Zeitmaschine landet pünktlich zum Sonnenaufgang.",
                on: { 40: () => sfx.play("powerup"), 100: () => sfx.play("checkpoint") },
                draw: t => {
                    cineSkyline(t, clamp01((t - 20) / 150), 1, t / 220);
                    const dy = Math.max(0, 70 - t * 1.1);
                    context.save(); context.translate(0, CG - GROUND_Y - dy); drawTimeMachine(190, t > 70); context.restore();
                    if (t > 120) { const p = clamp01((t - 120) / 80); cineKai(214 - p * 40, 83, 1, 1); cineCup(209 - p * 40, 83, t) }
                } },
            { text: "Neustart aus dem Backup: B.I.F.F. läuft wieder – optimiert aber ab sofort nur noch den Speiseplan der Kantine.",
                on: { 30: () => sfx.play("token"), 120: () => sfx.play("collect") },
                draw: t => {
                    cineControlRoom(t, clamp01((t - 10) / 110), 1, 0);
                    cineKai(60, 69, 2); cineCup(92, 79, t);
                    drawRect("#1c2333", 190, 12, 74, 56); drawRect("#021418", 192, 16, 66, 48); context.strokeStyle = "#00e5ff"; context.lineWidth = 1; context.strokeRect(192.5, 16.5, 65, 47);
                    cineAvatar(201, 18, t);
                    context.font = "bold 5.5px monospace"; context.fillStyle = "#7fe8ff"; context.fillText("NEUSTART OK", 197, 61);
                    const show = t > 90; drawRect("#d52b2b", 176, 74, 100, 14); context.font = "bold 6px Arial"; context.fillStyle = "#fff";
                    context.fillText(show ? "KANTINE: Linseneintopf (optimal)" : "Systemstart …", 180, 83)
                } },
            { text: "Schichtende bei den Kraftwerken Mainz-Wiesbaden. Der Kaffee ist kalt, die Netze sind stabil.", last: "Enter ▸ Abspann",
                draw: t => {
                    cineSkyline(t, 1, 1, 1);
                    context.textAlign = "center"; context.font = "bold 30px Arial"; context.fillStyle = "rgba(0,0,0,.45)"; context.fillText("ENDE", 154, 32);
                    context.fillStyle = "#ffd84a"; context.fillText("ENDE", 152, 30);
                    context.font = "bold 9px Arial"; context.fillStyle = "#fff"; context.fillText("Der Strom fließt – dank KAI ⚡", 152, 46);
                    context.textAlign = "left";
                    cineKai(130, 83, 1); cineCup(150, 83, t)
                } }
        ]
    };

    function playCine(kind, done) {
        hideOverlay();
        sfx.ambience(-1);
        isPaused = 1;
        const hud = querySelector("#hud"); if (hud) hud.textContent = "";
        cine = { kind, panels: CINE[kind], i: 0, t: 0, typed: 0, out: 0, wait: 0, done, hold: 0 }
    }

    function cineFinish() {
        const done = cine && cine.done;
        cine = null;
        if (done) done()
    }

    function cineAdvance() {
        if (!cine || cine.out) return;
        if (cine.typed < cine.panels[cine.i].text.length) { cine.typed = cine.panels[cine.i].text.length; return }
        cine.out = 1
    }

    function updateCine() {
        const c = cine, p = c.panels[c.i];
        c.t++;
        if (p.on && p.on[c.t]) p.on[c.t]();
        if (c.out) {
            if (++c.out > 18) { c.i++; c.t = 0; c.typed = 0; c.out = 0; c.wait = 0; if (c.i >= c.panels.length) cineFinish() }
            return
        }
        if (c.t > 14 && c.typed < p.text.length) c.typed = Math.min(p.text.length, c.typed + .55);
        if (c.typed >= p.text.length) { if (++c.wait > 420 && c.i < c.panels.length - 1) c.out = 1 } // Autoplay (nicht beim letzten Panel)
    }

    function cineWrap(text, maxWidth) {
        const lines = []; let line = "";
        for (const word of text.split(" ")) {
            const test = line ? line + " " + word : word;
            if (context.measureText(test).width > maxWidth && line) { lines.push(line); line = word } else line = test
        }
        lines.push(line); return lines
    }

    function drawCine() {
        const c = cine; if (!c) return;
        const p = c.panels[c.i];
        context.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        context.fillStyle = "#07090f"; context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        context.save();
        context.beginPath(); context.rect(8, 6, CW, CH); context.clip();
        context.translate(8, 6);
        p.draw(c.t);
        context.restore();
        const fade = c.out ? clamp01(c.out / 18) : 1 - clamp01(c.t / 18);
        if (fade > 0) { context.fillStyle = "rgba(0,0,0," + fade + ")"; context.fillRect(8, 6, CW, CH) }
        context.strokeStyle = "#ffd84a"; context.lineWidth = 1.5; context.strokeRect(7.5, 5.5, CW + 1, CH + 1);
        drawRect("#0d111a", 8, 134, CW, 40); drawRect("#2a3350", 8, 134, CW, 1);
        context.font = "bold 7.5px Arial"; context.fillStyle = "#f2f5f8";
        const lines = cineWrap(p.text, CW - 16); let left = Math.floor(c.typed);
        lines.forEach((ln, k) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; if (part) context.fillText(part, 16, 146 + k * 10) });
        context.font = "5.5px Arial"; context.fillStyle = "#8a97b4";
        const hint = p.last || "Enter ▸ weiter", skip = "Esc ▸ überspringen";
        context.fillText(hint, 16, 170); context.fillText(skip, 8 + CW - 8 - context.measureText(skip).width, 170);
        for (let k = 0; k < c.panels.length; k++) drawCircle(k == c.i ? "#ffd84a" : "#3a4468", 140 + k * 8, 169, 1)
    }

    const cineKey = code => {
        if (code == "Enter" || code == "Space" || code == "ArrowRight") cineAdvance();
        else if (code == "Escape") cineFinish()
    };
    canvas.addEventListener("pointerdown", event => {
        if (!cine) return;
        const r = canvas.getBoundingClientRect();
        if (event.clientX > r.left + r.width * .72 && event.clientY > r.top + r.height * .9) cineFinish(); else cineAdvance()
    });

    const beginRun = () => {
        const idx = getStartLevelIndex();
        if (saveData.intro) startLevel(idx);
        else playCine("intro", () => { saveData.intro = 1; persist(); startLevel(idx) })
    };

    /* ===== Eingabe und Loop ===== */
    addEventListener("keydown", event => {
        const keyCode = event.code;
        if (cine) { if (!event.repeat) cineKey(keyCode); event.preventDefault(); return }
        if (!isPaused) { // Easter Egg: Konami-Code aktiviert den Chef-Modus (alle Power-ups + Levelwahl)
            konamiIndex = keyCode == KONAMI[konamiIndex] ? konamiIndex + 1 : keyCode == KONAMI[0] ? 1 : 0;
            if (konamiIndex == KONAMI.length) {
                konamiIndex = 0;
                for (const key in powers) powers[key] = POWER_INFO[key][3];
                chefModeUsed = 1;
                hearts = 3;
                levelNavContainer.style.display = "inline";
                sfx.play("powerup");
                burst(player.x + 5, player.y + 6, ["#ffd84a", "#ff4d6d", "#38bdf8", "#4ade80"], 30, 2.4);
                showBanner("Chef-Modus: Dienstweg verkürzt! Alle Power-ups & Levelwahl aktiv.", 3200);
            }
        }
        if (keyCode == "Enter" && overlayCloseCallback) {
            overlayCloseCallback();
            return
        }
        if (keyCode == "ArrowLeft" || keyCode == "KeyA") inputState.left = 1;
        if (keyCode == "ArrowRight" || keyCode == "KeyD") inputState.right = 1;
        if ((keyCode == "ArrowDown" || keyCode == "KeyS") && !inputState.down) { inputState.down = 1; inputState.downTap = 6 }
        if (keyCode == "ArrowUp" || keyCode == "KeyW" || keyCode == "Space") {
            jumpBufferFrames = 8;
            jumpHeld = 1;
            if (!isPaused) event.preventDefault()
        }
        if (keyCode == "KeyM") toggleSound();
        if (keyCode.startsWith("Arrow")) event.preventDefault()
    });
    addEventListener("keyup", event => {
        const keyCode = event.code;
        if (keyCode == "ArrowLeft" || keyCode == "KeyA") inputState.left = 0;
        if (keyCode == "ArrowRight" || keyCode == "KeyD") inputState.right = 0;
        if (keyCode == "ArrowDown" || keyCode == "KeyS") inputState.down = 0;
        if (keyCode == "ArrowUp" || keyCode == "KeyW" || keyCode == "Space") jumpHeld = 0
    });

    const bindHoldButton = (selector, onStateChange) => {
        const button = querySelector(selector);
        button.onpointerdown = event => {
            event.preventDefault();
            onStateChange(1)
        };
        ["pointerup", "pointerleave", "pointercancel"].forEach(eventName => button.addEventListener(eventName, () => onStateChange(0)))
    };
    // Touch: Runter-Knopf (Rutschen / Stampfen) wird neben dem Sprungknopf ergänzt, falls die Seite ihn nicht mitbringt
    if (!querySelector("#bs") && querySelector("#bj")) {
        const jumpButton = querySelector("#bj"), downButton = jumpButton.cloneNode(false);
        downButton.id = "bs";
        downButton.textContent = "▼";
        downButton.title = "Rutschen (am Boden) / Stampfen (in der Luft)";
        jumpButton.parentNode.insertBefore(downButton, jumpButton);
    }
    if (querySelector("#bs")) bindHoldButton("#bs", isPressed => { if (isPressed && !inputState.down) inputState.downTap = 6; inputState.down = isPressed });
    bindHoldButton("#bl", isPressed => inputState.left = isPressed);
    bindHoldButton("#br", isPressed => inputState.right = isPressed);
    bindHoldButton("#bj", isPressed => {
        jumpHeld = isPressed;
        if (isPressed) jumpBufferFrames = 8
    });

    for (let levelIndex = 0; levelIndex < LEVEL_COUNT; levelIndex++) {
        const button = document.createElement("button");
        button.textContent = levelIndex + 1;
        button.title = "Level " + (levelIndex + 1);
        button.onclick = () => {
            totalScore = Math.max(0, totalScore - levelScore);
            totalTimeMs = Math.max(0, totalTimeMs - levelTimeMs);
            startLevel(levelIndex);
        };
        querySelector("#nav").appendChild(button);
    }

    const navElement = querySelector("#nav");
    navElement.textContent = "";

    const levelNavContainer = document.createElement("span");
    levelNavContainer.id = "level-nav";
    levelNavContainer.style.display = "none";
    levelNavContainer.append("Level springen: ");

    // Reguläre Level (1 bis LEVEL_COUNT) und danach die Geheimlevel, die am Ende von LEVEL_THEMES stehen
    let secretNumber = 0;
    for (let levelIndex = 0; levelIndex < LEVEL_THEMES.length; levelIndex++) {
        const isSecret = isSecretLevel(levelIndex),
            button = document.createElement("button");
        if (isSecret) {
            secretNumber++;
            button.textContent = "G" + secretNumber;
            button.title = "Geheimlevel " + secretNumber + ": " + LEVEL_THEMES[levelIndex].name;
        } else {
            button.textContent = levelIndex + 1;
            button.title = "Level " + (levelIndex + 1) + ": " + LEVEL_THEMES[levelIndex].name;
        }
        button.className = isSecret ? "level-button secret-level-button" : "level-button";
        button.onclick = () => {
            totalScore = Math.max(0, totalScore - levelScore);
            totalTimeMs = Math.max(0, totalTimeMs - levelTimeMs);
            startLevel(levelIndex);
        };
        levelNavContainer.appendChild(button);
    }
    navElement.appendChild(levelNavContainer);

    const soundButton = document.createElement("button");
    const updateSoundButton = () => {
        soundButton.textContent = sfx.isEnabled() ? "Ton: an" : "Ton: aus";
        soundButton.setAttribute("aria-pressed", sfx.isEnabled() ? "true" : "false");
    };
    const toggleSound = () => {
        sfx.setEnabled(!sfx.isEnabled());
        updateSoundButton();
    };
    soundButton.title = "Soundeffekte und Hintergrundgeräusche an/aus (Taste M)";
    soundButton.className = "snd";
    soundButton.onclick = () => { toggleSound(); soundButton.blur(); };
    updateSoundButton();
    navElement.appendChild(soundButton);

    let lastTimestamp = 0,
        accumulatedTimeMs = 0;

    function gameLoop(timestamp) {
        const deltaMs = lastTimestamp ? Math.min(50, timestamp - lastTimestamp) : 0;
        accumulatedTimeMs += deltaMs;
        lastTimestamp = timestamp;
        while (accumulatedTimeMs >= TICK_MS) {
            if (cine) updateCine();
            else if (!isPaused) {
                levelTimeMs += TICK_MS;
                totalTimeMs += TICK_MS;
                updateGame();
            }
            accumulatedTimeMs -= TICK_MS
        }
        renderFrame();
        requestAnimationFrame(gameLoop)
    }

    showTitleScreen();
    requestAnimationFrame(gameLoop);
})();