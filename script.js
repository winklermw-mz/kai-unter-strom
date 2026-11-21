(() => {
    // DOM-Referenzen und Hilfsfunktionen für Zufallswerte (inkl. deterministischem Seed-RNG)
    const querySelector = selector => document.querySelector(selector),
        canvas = querySelector("#c"),
        context = canvas.getContext("2d"),
        overlayElement = querySelector("#ov"),
        bannerElement = querySelector("#bn");
    const getRandomElement = array => array[Math.random() * array.length | 0],
        createSeededRng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

    /* ===== Audio: 8-Bit-Soundeffekte und Hintergrund-Atmosphäre (rein synthetisch per Web Audio, standardmäßig AUS) ===== */
    const sfx = (() => {
        let audioContext = null, masterGain = null, effectsGain = null, ambienceGain = null, noiseBuffer = null,
            enabled = 0, desiredLevel = -1, ambienceToken = 0, ambienceNodes = [], ambienceTimers = [], volumeScale = 1;
        const lastPlayed = {};

        // AudioContext erst nach einer Benutzeraktion (Klick auf den Ton-Schalter) anlegen
        const ensureContext = () => {
            if (audioContext) return audioContext;
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return null;
            audioContext = new AudioContextClass();
            masterGain = audioContext.createGain();
            masterGain.gain.value = .7;
            masterGain.connect(audioContext.destination);
            effectsGain = audioContext.createGain();
            effectsGain.gain.value = 1;
            effectsGain.connect(masterGain);
            ambienceGain = audioContext.createGain();
            ambienceGain.gain.value = .55;
            ambienceGain.connect(masterGain);
            const length = audioContext.sampleRate * 2;
            noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let index = 0; index < length; index++) data[index] = Math.random() * 2 - 1;
            return audioContext;
        };

        // Rechteck-/Dreieck-/Sägezahn-Ton mit hartem Einsatz und exponentiellem Ausklingen (klassischer Chip-Sound)
        const tone = (type, freqStart, freqEnd, duration, volume, delay, destination) => {
            const startTime = audioContext.currentTime + (delay || 0),
                oscillator = audioContext.createOscillator(),
                gain = audioContext.createGain();
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(freqStart, startTime);
            if (freqEnd && freqEnd != freqStart) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), startTime + duration);
            gain.gain.setValueAtTime(Math.max(.0002, volume * volumeScale), startTime);
            gain.gain.exponentialRampToValueAtTime(.0001, startTime + duration);
            oscillator.connect(gain);
            gain.connect(destination || effectsGain);
            oscillator.start(startTime);
            oscillator.stop(startTime + duration + .03)
        };
        // Gefiltertes Rauschen (Zischen, Knistern, Donner, Aufprall)
        const noise = (duration, volume, filterType, freqStart, freqEnd, delay, destination) => {
            const startTime = audioContext.currentTime + (delay || 0),
                source = audioContext.createBufferSource(),
                filter = audioContext.createBiquadFilter(),
                gain = audioContext.createGain();
            source.buffer = noiseBuffer;
            source.loop = true;
            filter.type = filterType;
            filter.frequency.setValueAtTime(freqStart, startTime);
            if (freqEnd && freqEnd != freqStart) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
            gain.gain.setValueAtTime(Math.max(.0002, volume * volumeScale), startTime);
            gain.gain.exponentialRampToValueAtTime(.0001, startTime + duration);
            source.connect(filter);
            filter.connect(gain);
            gain.connect(destination || effectsGain);
            source.start(startTime, Math.random());
            source.stop(startTime + duration + .03)
        };
        const arpeggio = (type, notes, step, duration, volume, delay, destination) =>
            notes.forEach((frequency, index) => tone(type, frequency, frequency, duration, volume, (delay || 0) + index * step, destination));

        // Alle Soundeffekte des Spiels
        const SOUNDS = {
            jump: () => tone("square", 260, 640, .14, .1),
            doubleJump: () => { tone("square", 440, 900, .1, .09); tone("square", 700, 1300, .1, .09, .07) },
            land: () => noise(.07, .1, "lowpass", 700, 200),
            spring: () => { tone("square", 160, 900, .22, .1); tone("triangle", 320, 1200, .22, .1) },
            stomp: () => { tone("square", 320, 70, .12, .14); noise(.05, .08, "highpass", 2200, 2200) },
            enemyDie: () => arpeggio("square", [523, 392, 262, 196], .06, .09, .1),
            hit: () => { tone("sawtooth", 240, 50, .32, .13); noise(.22, .1, "lowpass", 1600, 300) },
            helm: () => { tone("triangle", 880, 440, .14, .12); noise(.08, .08, "highpass", 3000, 3000) },
            shield: () => { tone("square", 880, 880, .05, .09); tone("square", 1320, 1320, .08, .09, .05) },
            token: () => { tone("square", 988, 988, .05, .08); tone("square", 1319, 1319, .13, .08, .05) },
            collect: () => arpeggio("square", [523, 659, 784, 1047, 1319], .05, .1, .09),
            coffee: () => arpeggio("triangle", [392, 523, 659], .07, .14, .13),
            powerup: () => arpeggio("square", [262, 330, 392, 523, 659, 784, 1047], .045, .1, .09),
            checkpoint: () => arpeggio("triangle", [523, 659, 784, 1047], .09, .2, .14),
            crumble: () => noise(.3, .12, "lowpass", 1000, 200),
            droneShot: () => tone("square", 950, 200, .16, .07),
            bossShot: () => { tone("sawtooth", 420, 110, .22, .08); noise(.1, .05, "bandpass", 900, 300) },
            bossIntro: () => arpeggio("sawtooth", [110, 104, 98, 82], .16, .22, .12),
            bossHit: () => { tone("square", 220, 60, .28, .14); noise(.18, .1, "lowpass", 1400, 250) },
            bossDefeat: () => { noise(.5, .14, "lowpass", 1800, 120); arpeggio("square", [392, 523, 659, 784, 1047, 784, 1047, 1319], .08, .15, .1, .1) },
            fall: () => tone("square", 700, 45, .75, .11),
            locked: () => { tone("square", 160, 160, .1, .1); tone("square", 120, 120, .14, .1, .11) },
            npc: () => tone("triangle", 660, 880, .09, .09),
            thunder: () => { noise(1.6, .28, "lowpass", 500, 50) },
            gust: () => noise(1.1, .1, "bandpass", 300, 900),
            levelComplete: () => arpeggio("square", [523, 523, 523, 659, 784, 659, 784, 1047], .11, .17, .09),
            gameComplete: () => { arpeggio("square", [523, 659, 784, 1047, 784, 1047, 1319, 1047, 1319, 1568], .13, .2, .09); arpeggio("triangle", [262, 330, 392, 523], .26, .4, .12) },
            toggleOn: () => arpeggio("square", [659, 988], .07, .1, .08)
        };
        // Mindestabstand je Sound, damit schnelle Wiederholungen nicht zu einem Klangbrei werden
        const MIN_GAP_MS = { token: 30, land: 60, crumble: 250, droneShot: 120, locked: 600, stomp: 40, hit: 150, gust: 1500, thunder: 1500 };

        const play = (name, worldX) => {
            if (!enabled || !audioContext || !SOUNDS[name]) return;
            volumeScale = 1;
            if (worldX !== undefined) {
                const distance = Math.abs(worldX - player.x);
                if (distance > 260) return;
                volumeScale = 1 - distance / 340
            }
            const now = performance.now();
            if (now - (lastPlayed[name] || 0) < (MIN_GAP_MS[name] || 20)) return;
            lastPlayed[name] = now;
            if (audioContext.state == "suspended") audioContext.resume();
            try { SOUNDS[name]() } catch (error) { }
            volumeScale = 1
        };

        /* --- Hintergrund-Atmosphäre je Level --- */
        const stopAmbience = () => {
            ambienceToken++;
            ambienceTimers.forEach(clearTimeout);
            ambienceTimers = [];
            ambienceNodes.forEach(node => { try { node.stop() } catch (error) { } try { node.disconnect() } catch (error) { } });
            ambienceNodes = []
        };
        // Dauerhaftes Rauschen durch einen Filter, optional mit langsam pendelnder Filterfrequenz (Wind, Lüfter, Rumpeln)
        const loopNoise = (filterType, frequency, volume, lfoRate, lfoDepth) => {
            const source = audioContext.createBufferSource(),
                filter = audioContext.createBiquadFilter(),
                gain = audioContext.createGain();
            source.buffer = noiseBuffer;
            source.loop = true;
            filter.type = filterType;
            filter.frequency.value = frequency;
            gain.gain.value = volume;
            source.connect(filter);
            filter.connect(gain);
            gain.connect(ambienceGain);
            source.start();
            ambienceNodes.push(source);
            if (lfoRate) {
                const lfo = audioContext.createOscillator(), lfoGain = audioContext.createGain();
                lfo.frequency.value = lfoRate;
                lfoGain.gain.value = lfoDepth;
                lfo.connect(lfoGain);
                lfoGain.connect(filter.frequency);
                lfo.start();
                ambienceNodes.push(lfo)
            }
        };
        // Dauerton (Netzbrummen, Maschinen) mit optionalem Tremolo
        const hum = (type, frequency, volume, tremoloRate) => {
            const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
            oscillator.type = type;
            oscillator.frequency.value = frequency;
            gain.gain.value = volume;
            oscillator.connect(gain);
            gain.connect(ambienceGain);
            oscillator.start();
            ambienceNodes.push(oscillator);
            if (tremoloRate) {
                const lfo = audioContext.createOscillator(), lfoGain = audioContext.createGain();
                lfo.frequency.value = tremoloRate;
                lfoGain.gain.value = volume * .7;
                lfo.connect(lfoGain);
                lfoGain.connect(gain.gain);
                lfo.start();
                ambienceNodes.push(lfo)
            }
        };
        // Zufällig wiederkehrendes Einzelgeräusch (läuft nur, solange dieselbe Atmosphäre aktiv ist)
        const schedule = (minSeconds, maxSeconds, callback) => {
            const token = ambienceToken,
                run = () => {
                    if (token != ambienceToken || !enabled) return;
                    volumeScale = 1;
                    try { callback() } catch (error) { }
                    ambienceTimers.push(setTimeout(run, (minSeconds + Math.random() * (maxSeconds - minSeconds)) * 1000))
                };
            ambienceTimers.push(setTimeout(run, (minSeconds + Math.random() * (maxSeconds - minSeconds)) * 1000))
        };
        const pick = list => list[Math.random() * list.length | 0];

        const AMBIENCES = [
            // 0 Vergangenheit: stampfende Dampfmaschine, Dampfpfeife, ferne Glocke
            () => {
                loopNoise("lowpass", 240, .32, .4, 80);
                hum("triangle", 42, .1);
                schedule(.55, .55, () => noise(.14, .12, "bandpass", 1300, 500, 0, ambienceGain));
                schedule(9, 18, () => { tone("square", 700, 700, .4, .05, 0, ambienceGain); tone("square", 880, 880, .4, .04, 0, ambienceGain) });
                schedule(12, 24, () => { tone("triangle", 1046, 1046, .8, .06, 0, ambienceGain); tone("triangle", 1568, 1568, .6, .03, 0, ambienceGain) })
            },
            // 1 Konventionelle Kraftwerke: Netzbrummen, Turbinen, Dampfzischen
            () => {
                hum("triangle", 50, .16);
                hum("square", 100, .025);
                loopNoise("bandpass", 900, .1, .2, 200);
                schedule(6, 12, () => noise(.9, .07, "highpass", 3000, 6000, 0, ambienceGain));
                schedule(10, 20, () => tone("square", 440, 440, .12, .04, 0, ambienceGain))
            },
            // 2 Müllheizkraftwerk: Feuerungsrauschen, Knistern, Kranklappern
            () => {
                loopNoise("lowpass", 300, .38, .25, 120);
                schedule(.4, 1.6, () => noise(.04, .09, "highpass", 2500, 2500, 0, ambienceGain));
                schedule(6, 13, () => { tone("square", 330, 300, .08, .06, 0, ambienceGain); tone("square", 495, 470, .1, .05, .09, ambienceGain) });
                schedule(8, 16, () => noise(.6, .1, "lowpass", 700, 150, 0, ambienceGain))
            },
            // 3 Rechenzentrum: Lüfter, leises Server-Piepen
            () => {
                loopNoise("bandpass", 1100, .12, .1, 100);
                hum("square", 120, .012);
                schedule(.6, 2.2, () => { const frequency = pick([1568, 1975, 2349]); tone("square", frequency, frequency, .03, .035, 0, ambienceGain) });
                schedule(12, 25, () => arpeggio("square", [1319, 1760], .09, .06, .03, 0, ambienceGain))
            },
            // 4 Windpark: Wind, Rotorschlag, Böen
            () => {
                loopNoise("bandpass", 500, .26, .12, 250);
                loopNoise("highpass", 2500, .03, .08, 600);
                schedule(1.7, 1.9, () => noise(.35, .05, "lowpass", 320, 140, 0, ambienceGain));
                schedule(10, 20, () => noise(2, .1, "bandpass", 300, 800, 0, ambienceGain))
            },
            // 5 Baustelle Campus: Dieselmotor, Hammerschläge, Rückfahrwarner
            () => {
                loopNoise("lowpass", 180, .16, .3, 40);
                hum("sawtooth", 55, .05, 6);
                schedule(1.2, 3.5, () => { const times = pick([1, 2, 3]); for (let hit = 0; hit < times; hit++) { tone("square", 1800, 900, .05, .07, hit * .18, ambienceGain); noise(.03, .08, "highpass", 3000, 3000, hit * .18, ambienceGain) } });
                schedule(9, 15, () => { for (let beep = 0; beep < 4; beep++) tone("square", 1000, 1000, .22, .03, beep * .5, ambienceGain) })
            },
            // 6 Batteriespeicher: elektrisches Brummen, Zischen, Relais-Klicken
            () => {
                hum("sawtooth", 100, .045);
                hum("square", 50, .035);
                loopNoise("highpass", 5000, .025, 0, 0);
                schedule(2, 6, () => { noise(.1, .1, "highpass", 3000, 8000, 0, ambienceGain); tone("sawtooth", 2000, 200, .1, .04, 0, ambienceGain) });
                schedule(3, 7, () => { noise(.02, .12, "highpass", 1000, 1000, 0, ambienceGain); noise(.02, .12, "highpass", 1000, 1000, .12, ambienceGain) })
            },
            // 7 Fusionskraftwerk: tiefes pulsierendes Plasma-Brummen, glitzernde Sci-Fi-Töne
            () => {
                hum("sine", 55, .2, .25);
                hum("triangle", 82, .08, .4);
                loopNoise("lowpass", 150, .14, .15, 50);
                schedule(3, 7, () => arpeggio("sine", [1318, 1760, 2093, 2637], .12, .5, .035, 0, ambienceGain))
            }
        ];
        const startAmbience = () => {
            stopAmbience();
            if (!enabled || !audioContext || desiredLevel < 0 || !AMBIENCES[desiredLevel]) return;
            AMBIENCES[desiredLevel]()
        };

        document.addEventListener("visibilitychange", () => {
            if (!audioContext) return;
            if (document.hidden) audioContext.suspend(); else if (enabled) audioContext.resume()
        });

        return {
            isEnabled: () => enabled,
            play,
            // Atmosphäre des Levels merken und (falls Ton an) starten; -1 beendet sie (z. B. Titelbildschirm)
            ambience: levelIndex => { desiredLevel = levelIndex; startAmbience() },
            setEnabled: on => {
                if (on) {
                    if (!ensureContext()) return 0;
                    enabled = 1;
                    audioContext.resume();
                    startAmbience();
                    play("toggleOn")
                } else {
                    enabled = 0;
                    stopAmbience()
                }
                return enabled
            }
        }
    })();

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
            bullets: 5,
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
    let currentDifficultyKey = "mittel";
    const getDiff = () => DIFFICULTIES[currentDifficultyKey] || DIFFICULTIES.mittel;
    const awardPoints = basePoints => {
        const pts = Math.max(1, Math.round(basePoints * getDiff().scoreMult));
        levelScore += pts;
        totalScore += pts;
        return pts;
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
    // Basis-Koordinaten (interne virtuelle Auflösung: 320px Breite) und Spielerhöhe
    const GROUND_Y = 150,
        PLAYER_HEIGHT = 17;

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
    // Render-Auflösung 480x270 (1,5-fach); logische Koordinaten bleiben bei 320x180
    const RENDER_SCALE = 1.5;
    canvas.width = 480;
    canvas.height = 270;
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
        gaps, groundSegments, platforms, signs, enemies, enemyProjectiles = [], collectibles, hazards, coffeeCups, checkpoints, secretRooms = [], foundSecretsCount = 0, player, collectedCount = 0,
        movingPlatforms = [], crumblers = [], springs = [], tokens = [],
        steamVents = [], conveyors = [], windZones = [], lasers = [], pendulums = [], fences = [], antigrav = [], pickups = [], npcs = [], boss = null, bossShots = [], deaths = [], ambient = [], pings = [],
        fx = { shake: 0, flash: 0, hitStop: 0, combo: 0, comboTimer: 0, lightning: 0 },
        powers = { turbo: 0, helm: 0, jump2: 0, bot: 0 }, bot = { x: 0, y: 0 },
        hearts = 3,
        totalScore = 0,
        levelScore = 0,
        levelTimeMs = 0,
        totalTimeMs = 0,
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
            if (fx.combo > 1) spawnFloatingText(player.x, player.y - 14, "x" + Math.min(5, fx.combo) + " KOMBO!")
        },
        addDeath = enemy => {
            deaths.push({ type: enemy.type, x: enemy.x, y: enemy.y, dir: enemy.direction, t: 0 });
            burst(enemy.x + 8 * enemy.type.scale, enemy.y + 8 * enemy.type.scale, Object.values(enemy.type.palette), 14, 2)
        },
        getWindPush = () => {
            let total = currentLevelIndex == 4 && frameTick % 600 >= 480 ? ((frameTick / 600 | 0) % 2 ? -1 : 1) * .9 : 0;
            // Aktive Böen-Wächter in der Nähe von Kai drücken ihn ebenfalls zur Seite
            for (const enemy of enemies) {
                if (!enemy.isAlive || !enemy.type.gustEmitter) continue;
                const width = 16 * enemy.type.scale,
                    centerX = enemy.x + width / 2,
                    centerY = enemy.y + width / 2,
                    dx = (player.x + 5) - centerX,
                    dy = (player.y + PLAYER_HEIGHT / 2) - centerY;
                if (Math.abs(dx) < 88 && Math.abs(dy) < 42 && enemy.gustActive) {
                    total += (dx >= 0 ? 1 : -1) * .68;
                }
            }
            return total;
        },
        ventState = vent => { const c = (frameTick + vent.phase) % 260; return c < 70 ? 0 : c < 130 ? 1 : 2 },
        hazardCycle = (x, length, off, warn) => {
            const mult = getDiff().hazardSpeedMult,
                c = ((frameTick * mult) + x * 5) % length;
            return c < off ? 0 : c < warn ? 1 : 2
        },
        pendulumPosition = pendulum => { const angle = Math.sin(frameTick * pendulum.speed + pendulum.phase) * .75; return [pendulum.x + Math.sin(angle) * pendulum.len, 16 + Math.cos(angle) * pendulum.len] },
        overlaps = (x, y, w, h) => player.x + 10 > x && player.x < x + w && player.y + PLAYER_HEIGHT > y && player.y < y + h;

    // Erzeugt genau 1 Geheimraum pro Level auf einer erhöhten Plattform (nie auf dem Boden)
    function buildSecretRooms(levelIndex, seededRandom) {
        secretRooms = [];
        foundSecretsCount = 0;
        const roomName = SECRET_ROOM_NAMES[levelIndex] || "Geheimraum",
            powerPool = ["turbo", "helm", "jump2", "bot"];

        // Geeignete erhöhte Plattformen suchen (y < GROUND_Y), auf denen weder Detail noch Bröckelplattform sitzt
        let elevatedPlatforms = platforms.filter(p =>
            p[1] < GROUND_Y &&
            p[0] > 240 &&
            p[0] + p[2] < levelWidth - 460 &&
            !collectibles.some(c => Math.abs(c.x - (p[0] + p[2] / 2)) < 45)
        );

        // Falls nötig, eigene erhöhte Geheimraum-Plattform anlegen
        let targetPlatform;
        if (elevatedPlatforms.length > 0) {
            const pickIdx = Math.floor(elevatedPlatforms.length * .55 + (seededRandom() - .5) * Math.min(2, elevatedPlatforms.length * .4));
            targetPlatform = elevatedPlatforms[Math.max(0, Math.min(elevatedPlatforms.length - 1, pickIdx))];
        } else {
            const fallbackX = Math.round(levelWidth * .5 / 20) * 20;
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
            pickup: roomPickup,
            cup: roomCup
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

            // Power-up im Geheimraum einsammeln
            if (!room.pickup.collected && overlaps(room.pickup.x - 6, room.pickup.y - 6, 12, 12)) {
                room.pickup.collected = 1;
                powers[room.pickup.type] = room.pickup.type == "turbo" ? 480 : room.pickup.type == "helm" ? 1 : room.pickup.type == "jump2" ? 720 : 600;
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
        }
    }

    // Erzeugt nach dem Besiegen eines Fusionsteilers zwei kleine, flinke Ableger
    function spawnSplitChildren(parentEnemy) {
        const childType = ENEMY_TYPES.find(t => t.isSplitChild);
        if (!childType) return;
        const segment = getGroundSegmentAt(parentEnemy.x + 8),
            segMin = segment ? segment[0] + 6 : Math.max(20, parentEnemy.x - 90),
            segMax = segment ? segment[1] - 6 : Math.min(levelWidth - 20, parentEnemy.x + 106),
            childWidth = 16 * childType.scale;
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
                y: Math.min(GROUND_Y - childWidth, parentEnemy.y + 4),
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
    function killEnemy(enemy) {
        sfx.play("enemyDie", enemy.x);
        enemy.isAlive = 0;
        addDeath(enemy);
        if (enemy.type.splitsOnDeath) spawnSplitChildren(enemy);
        const points = awardPoints(enemy.type.points || 100);
        spawnFloatingText(enemy.x, enemy.y - 10, "+" + points + " Pkt.")
    }

    // Aktualisiert Mini-Boss, Mechaniken, Power-ups, NPCs und Effekte (wird von updateGame aufgerufen)
    function updateExtras(previousBottom, wasOnGround, impactVy) {
        if (player.onGround && !wasOnGround && impactVy > 2.5) sfx.play("land");
        if (player.onGround && !wasOnGround && impactVy > 2.5) burst(player.x + 5, player.y + PLAYER_HEIGHT, ["#bbb", "#888"], 5, .8);
        if (powers.turbo > 0 && frameTick % 4 == 0 && player.vx) burst(player.x + 5, player.y + 15, ["#ff8a1f", "#ffd33d"], 2, .6);
        for (const key in powers) if (powers[key] > 0 && key != "helm") powers[key]--;
        if (fx.comboTimer > 0 && --fx.comboTimer == 0) fx.combo = 0;
        // Geheimraum aktualisieren
        updateSecretRooms();
        // Level-Mechaniken
        for (const laser of lasers) if (hazardCycle(laser.x, 240, 120, 170) == 2 && overlaps(laser.x, 0, 4, GROUND_Y)) damagePlayer();
        for (const pendulum of pendulums) { const position = pendulumPosition(pendulum); if (overlaps(position[0] - 6, position[1] - 6, 12, 12)) damagePlayer() }
        for (const fence of fences) if (hazardCycle(fence.x, 200, 100, 130) == 2 && overlaps(fence.x, GROUND_Y - 22, fence.w, 22)) damagePlayer();
        if (currentLevelIndex == 4 && frameTick % 600 == 420) { spawnFloatingText(player.x - 10, player.y - 20, "Windböe!"); sfx.play("gust") }
        if (currentLevelIndex == 1 && frameTick % 700 == 5) { fx.lightning = 4; sfx.play("thunder") }
        // Power-ups
        for (const pickup of pickups)
            if (!pickup.collected && overlaps(pickup.x - 6, pickup.y - 6, 12, 12)) {
                pickup.collected = 1;
                sfx.play("powerup");
                powers[pickup.type] = pickup.type == "turbo" ? 480 : pickup.type == "helm" ? 1 : pickup.type == "jump2" ? 720 : 600;
                spawnFloatingText(pickup.x - 20, pickup.y - 8, POWER_INFO[pickup.type][2] + "!");
                burst(pickup.x, pickup.y, [POWER_INFO[pickup.type][1], "#fff"], 12, 1.8)
            }
        if (powers.bot > 0) {
            bot.x += (player.x - 14 * player.direction - bot.x) * .08;
            bot.y += (player.y - 12 + Math.sin(frameTick / 10) * 3 - bot.y) * .1;
            if (frameTick % 70 == 0) {
                const target = enemies.filter(enemy => enemy.isAlive && Math.abs(enemy.x - player.x) < 150).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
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
                showBanner("Mini-Boss: " + BOSSES[currentLevelIndex][0] + "!", 2500)
            }
            if (boss.active) {
                const diff = getDiff();
                const phase = boss.hp <= 1 ? 3 : boss.hp <= Math.ceil(boss.maxHp * .6) ? 2 : 1;
                boss.dir = player.x + 5 < boss.x + 14 ? -1 : 1;
                boss.x = Math.max(boss.minX, Math.min(boss.maxX, boss.x + boss.dir * (.4 + .3 * phase) * diff.enemySpeedMult));
                boss.vy += .25;
                boss.y += boss.vy;
                if (boss.y >= GROUND_Y - boss.h) {
                    boss.y = GROUND_Y - boss.h;
                    boss.vy = 0;
                    if (phase > 1 && --boss.jumpTimer <= 0) { boss.vy = -5; boss.jumpTimer = 110 - phase * 20 }
                }
                if (--boss.shotTimer <= 0) {
                    boss.shotTimer = Math.max(45, Math.round((130 - phase * 25) * diff.shootCooldownMult));
                    sfx.play("bossShot", boss.x);
                    for (const vy of phase == 3 ? [-2.4, -1.4, -.4] : [-1.4]) bossShots.push({ x: boss.x + 14, y: boss.y + 8, vx: boss.dir * (1.2 + .3 * phase) * diff.projectileSpeedMult, vy })
                }
                if (boss.inv > 0) boss.inv--;
                else if (overlaps(boss.x + 2, boss.y + 2, boss.w - 4, boss.h - 2)) {
                    if (player.vy > 0 && previousBottom <= boss.y + 10) {
                        boss.hp--;
                        sfx.play("bossHit");
                        boss.inv = 45;
                        player.vy = -6;
                        bumpCombo();
                        fx.hitStop = 5;
                        fx.shake = 6;
                        burst(boss.x + 14, boss.y + 4, [BOSSES[currentLevelIndex][3], "#fff"], 12, 2);
                        if (boss.hp < 1) {
                            boss.isAlive = 0;
                            sfx.play("bossDefeat");
                            const points = awardPoints(500 * Math.min(5, Math.max(1, fx.combo)));
                            fx.shake = 14;
                            burst(boss.x + 14, boss.y + 15, [BOSSES[currentLevelIndex][2], BOSSES[currentLevelIndex][3], "#fff"], 40, 3);
                            spawnFloatingText(boss.x, boss.y - 14, "+" + points + " Pkt.");
                            showBanner("Mini-Boss besiegt! Die Tür ist frei.", 2500)
                        } else spawnFloatingText(boss.x, boss.y - 10, "Autsch!")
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
            bulletCount = PILLARS[levelIndex].bullets,
            seededRandom = createSeededRng(levelIndex ? (levelIndex - 1) * 977 + 13 : 1899),
            isPastLevel = levelIndex == 0,
            isFinalLevel = levelIndex == LEVEL_COUNT - 1,
            difficulty = Math.max(0, levelIndex - 1);
        levelWidth = 1500 + bulletCount * 420;
        enemyProjectiles = [];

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
                y: enemyType.canFly ? 98 + (seededRandom() * 14 | 0) : GROUND_Y - width,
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

        // Passenden Spezialgegner-Index je Level wählen:
        // - Drohne (7): NICHT im ersten Level (levelIndex === 0), dafür in allen anderen (1..7)
        // - Fusionsteiler (9): NUR im letzten Level (isFinalLevel)
        const getLevelSpecialEnemyIndex = (idx, rngVal) => {
            if (levelIndex === 0) return rngVal < .65 ? 8 : 11;
            if (isFinalLevel) {
                if (idx % 3 === 0) return 9; // Fusionsteiler nur hier
                return rngVal < .55 ? 7 : 8; // Drohne
            }
            // Level 2 bis 7 (levelIndex 1..6): Drohne immer dabei, kombiniert Böen-Wächter
            if (rngVal < .45) return 7; // Drohne
            if (levelIndex === 1 || levelIndex === 2) return 8;
            if (levelIndex === 4 || levelIndex === 6) return 11; // Böen-Wächter
            return idx % 2 === 0 ? 8 : 11;
        };

        // Gegner bei den Sammelobjekten platzieren (im Finale am Ende den Bossgegner Typ 5)
        collectibleXPositions.forEach((x, index) => {
            let enemyTypeIndex;
            if (isPastLevel) {
                enemyTypeIndex = Math.floor(seededRandom() * 3);
            } else if (isFinalLevel) {
                enemyTypeIndex = (index === bulletCount - 1) ? 5 : (index % 2 === 0 ? 9 : 7);
            } else {
                enemyTypeIndex = (levelIndex === 6) ? 6 : levelIndex - 1;
            }
            spawnEnemy(enemyTypeIndex, x, isFinalLevel && index === bulletCount - 1 ? 80 : 60);

            // In Level 2..8 mindestens einmal garantiert eine Drohne platzieren, sonst thematische Spezialgegner
            if (!isPastLevel && index === 1) {
                spawnEnemy(7, x + 45, 55);
            } else if (seededRandom() < .55) {
                spawnEnemy(getLevelSpecialEnemyIndex(index, seededRandom()), x + (index % 2 ? -45 : 45), 55);
            }
        });

        // Zusätzliche Patrouillen-Gegner (inkl. thematischer Spezialgegner) zwischen den Sammelobjekten verteilen
        const extraEnemiesPerGap = 1 + (difficulty >> 1);
        for (let index = -1; index < bulletCount; index++) {
            const rangeStart = index < 0 ? 300 : collectibleXPositions[index],
                rangeEnd = index < bulletCount - 1 ? collectibleXPositions[index + 1] : levelWidth - 300;
            for (let subIndex = 0; subIndex < extraEnemiesPerGap; subIndex++) {
                const posX = rangeStart + (rangeEnd - rangeStart) * (subIndex + 1) / (extraEnemiesPerGap + 1);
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

        // Level-spezifische Mechaniken, Power-ups, NPCs und Mini-Boss platzieren
        steamVents = []; conveyors = []; windZones = []; lasers = []; pendulums = []; fences = []; antigrav = []; pickups = []; npcs = []; bossShots = []; deaths = []; pings = [];
        boss = null;
        const used = [],
            isFree = (fromX, toX, loose) => fromX > 260 && toX < levelWidth - 440 && hasGroundBetween(fromX, toX) && !hasHazardBetween(fromX, toX) && (loose || !hasSignBetween(fromX, toX)) && !hasCupBetween(fromX, toX) &&
                !used.some(range => range[0] < toX + 20 && range[1] > fromX - 20) &&
                !movingPlatforms.some(mover => (mover.axis == "x" ? mover.min : mover.x) < toX + 20 && (mover.axis == "x" ? mover.max + mover.w : mover.x + mover.w) > fromX - 20) &&
                !crumblers.some(crumbler => crumbler.x < toX + 20 && crumbler.x + crumbler.w > fromX - 20) && !springs.some(spring => spring.x < toX + 20 && spring.x + 16 > fromX - 20) &&
                !collectibleXPositions.some(itemX => itemX > fromX - (loose ? 20 : 50) && itemX < toX + (loose ? 20 : 50)) && !checkpoints.some(checkpointX => checkpointX > fromX - 20 && checkpointX < toX + 20),
            place = (count, width, callback, startFraction, loose) => {
                for (let index = 0; index < count; index++) {
                    const target = Math.round((levelWidth * (startFraction || 0) + levelWidth * (1 - (startFraction || 0)) * (index + 1) / (count + 1)) / 20) * 20;
                    for (let offset = 0; offset <= 600; offset += 40)
                        for (const direction of [1, -1]) {
                            const x = target + direction * offset;
                            if (isFree(x, x + width, loose)) { used.push([x, x + width]); callback(x, index); offset = 1e9; break }
                        }
                }
            },
            mover = (x, y, w, axis, min, max, speed, style) => movingPlatforms.push({ x, y, w, axis, min, max, speed, dir: 1, dx: 0, dy: 0, style });
        // Dampfabschnitte (Dampfsäulen tragen den Spieler nach oben)
        place([0, 1, 2, 0, 1, 2, 1, 1][levelIndex], 190, x => {
            for (let k = 0; k < 3; k++) {
                steamVents.push({ x: x + 20 + k * 70, phase: k * 70 });
                platforms.push([x + 10 + k * 70, 64, 40]);
                tokens.push({ x: x + 30 + k * 70, y: 50, collected: 0 })
            }
        }, .2, 1);
        if (levelIndex == 0) place(2, 130, x => mover(x, 138, 30, "x", x, x + 100, .7, "cart"));
        if (levelIndex == 1) place(3, 120, (x, index) => conveyors.push({ x, w: 120, dir: index % 2 ? -1 : 1 }));
        if (levelIndex == 2) place(2, 40, x => { mover(x, 110, 34, "y", 84, 130, .7, "grab"); tokens.push({ x: x + 17, y: 70, collected: 0 }) });
        if (levelIndex == 3) { place(3, 24, x => lasers.push({ x: x + 10 })); place(2, 100, (x, index) => windZones.push({ x, w: 100, dir: index % 2 ? -1 : 1 })) }
        if (levelIndex == 5) place(3, 190, (x, index) => pendulums.push({ x: x + 95, len: 120, speed: .03 + .005 * index, phase: index * 2 }));
        if (levelIndex == 6) place(3, 36, x => fences.push({ x, w: 34 }));
        if (levelIndex == 7) { place(3, 110, x => antigrav.push({ x, w: 100 })); place(2, 200, x => { mover(x, 100, 36, "x", x, x + 160, .9, "car"); tokens.push({ x: x + 18, y: 84, collected: 0 }) }) }
        const powerTypes = ["turbo", "helm", "jump2", "bot"];
        place(3, 16, (x, index) => pickups.push({ x: x + 8, y: 128, type: powerTypes[(index + levelIndex) % 4], collected: 0 }), .05);
        place(2, 24, (x, index) => npcs.push({ x, name: NPCS[levelIndex][index][0], tips: NPCS[levelIndex][index][1], colors: [["#e8643c", "#2e7d4f"], ["#8a4fbf", "#c24a6b"], ["#2fa8a0", "#e0a020"]][(index + levelIndex) % 3], met: 0 }), .02);
        if (levelIndex < BOSSES.length) boss = { x: levelWidth - 330, y: GROUND_Y - 30, w: 28, h: 30, hp: 4 + (levelIndex >> 1), maxHp: 4 + (levelIndex >> 1), dir: -1, vy: 0, minX: levelWidth - 420, maxX: levelWidth - 120, shotTimer: 100, jumpTimer: 80, inv: 0, active: 0, isAlive: 1 };
        ambient = Array.from({ length: 40 }, () => ({ x: Math.random() * 320, y: Math.random() * 150, v: .5 + Math.random() }));
        powers = { turbo: 0, helm: 0, jump2: 0, bot: 0 };
        fx = { shake: 0, flash: 0, hitStop: 0, combo: 0, comboTimer: 0, lightning: 0 };
        bot = { x: 40, y: 100 };

        // 1 Geheimraum pro Level auf einer erhöhten Plattform aufbauen
        buildSecretRooms(levelIndex, seededRandom);

        // Level-Zustand und Spieler zurücksetzen
        collectedCount = 0;
        hearts = getDiff().startHearts;
        levelScore = 0;
        levelTimeMs = 0;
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
        player.invulnerableTimer = 90;
        player.vy = -3.5;
        hearts--;
        spawnFloatingText(player.x, player.y - 6, getRandomElement(DAMAGE_QUOTES));
        if (hearts < 1) {
            hearts = getDiff().respawnHearts;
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
        const mult = getDiff().hazardSpeedMult,
            cycle = ((frameTick * mult) + hazard[0] * 7) % 200;
        return cycle < 110 ? 0 : cycle < 140 ? 1 : 2
    };

    /* ===== Update ===== */
    // Aktualisiert Physik, Kollisionen, Gegner-KI, Sammelobjekte und Levelziel
    function updateGame() {
        if (fx.hitStop > 0) { fx.hitStop--; return }
        const diff = getDiff();
        const wasOnGround = player.onGround;
        if (wasOnGround) player.usedDouble = 0;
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
                sfx.play("crumble", crumbler.x);
                for (let index = 0; index < 8; index++) particles.push({ x: crumbler.x + crumbler.w * index / 8, y: crumbler.y + 3, vx: (index % 3 - 1) * .5, vy: .5 + (index % 2), life: 30, color: "#9aa0a8" })
            } else if (crumbler.state == 2 && --crumbler.timer <= 0) crumbler.state = 0
        }
        for (const spring of springs) if (spring.cooldown > 0) spring.cooldown--; else if (spring.anim > 0) spring.anim--;
        player.vx = (inputState.right - inputState.left) * 1.7 * (powers.turbo > 0 ? 1.5 : 1);
        if (player.vx) player.direction = player.vx > 0 ? 1 : -1;

        // Gepufferten Sprung ausführen, sobald der Spieler Bodenkontakt hat
        if (jumpBufferFrames > 0) {
            jumpBufferFrames--;
            if (wasOnGround) {
                player.vy = -5.4;
                sfx.play("jump");
                jumpBufferFrames = 0
            } else if (powers.jump2 > 0 && !player.usedDouble) {
                player.vy = -5;
                player.usedDouble = 1;
                sfx.play("doubleJump");
                jumpBufferFrames = 0;
                burst(player.x + 5, player.y + 16, ["#3a9ad9", "#fff"], 8, 1)
            }
        }

        // Gravitation anwenden und horizontale Bewegung begrenzen
        const inAntigrav = antigrav.some(zone => player.x + 5 > zone.x && player.x + 5 < zone.x + zone.w);
        player.vy = Math.min(inAntigrav ? 2 : 6, player.vy + (inAntigrav ? .13 : .28));
        for (const vent of steamVents)
            if (ventState(vent) == 2 && player.x + 10 > vent.x && player.x < vent.x + 18 && player.y + PLAYER_HEIGHT > 68) { player.vy = Math.max(-2.6, player.vy - .55); player.usedDouble = 0 }
        let push = getWindPush() * (wasOnGround ? .5 : 1);
        for (const conveyor of conveyors) if (wasOnGround && player.x + 5 > conveyor.x && player.x + 5 < conveyor.x + conveyor.w) push += conveyor.dir * .9;
        for (const zone of windZones) if (player.x + 5 > zone.x && player.x + 5 < zone.x + zone.w) push += zone.dir * (wasOnGround ? .5 : 1);
        player.x = Math.max(0, Math.min(levelWidth - 10, player.x + player.vx + push));

        // Vertikale Bewegung und One-Way-Plattform-Kollision beim Fallen prüfen
        const impactVy = player.vy;
        player.y += player.vy;
        player.onGround = 0;
        // Sprungfedern: schleudern den Spieler nach oben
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
                        sfx.play("crumble", crumbler.x);
                        crumbler.timer = 40
                    }
                }
        }

        updateExtras(previousBottom, wasOnGround, impactVy);
        if (player.invulnerableTimer > 0) player.invulnerableTimer--;

        // Absturz in einen Abgrund prüfen
        if (player.y > 200) {
            sfx.play("fall");
            player.invulnerableTimer = 0;
            damagePlayer();
            respawnPlayer()
        }

        // Kontrollpunkte freischalten
        for (const checkpointX of checkpoints)
            if (player.x > checkpointX && checkpointX > activeCheckpointX) {
                activeCheckpointX = checkpointX;
                spawnFloatingText(checkpointX, GROUND_Y - 40, "Kontrollpunkt!");
                sfx.play("checkpoint")
            }

        // Kollision mit aktiven Gefahrenstellen prüfen
        for (const hazard of hazards)
            if (getHazardState(hazard) == 2 && player.x + 10 > hazard[0] && player.x < hazard[0] + 14 && player.y + PLAYER_HEIGHT > GROUND_Y - 44) damagePlayer();

        // Gegner bewegen, Spezialfähigkeiten ausführen und Sprung-Angriffe von oben ("Stomp") auswerten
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

            // Spezialverhalten 1: Ziel-Drohne richtet sich auf Kai aus und feuert Schüsse ab
            if (enemyType.aimDrone && distToKai < 210) {
                enemy.direction = playerCenterX >= centerX ? 1 : -1;
                enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX - width, enemy.x + enemy.direction * enemyType.speed * .65 * diff.enemySpeedMult));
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
                enemy.x += enemy.direction * enemyType.speed * diff.enemySpeedMult;
                if (enemy.x < enemy.minX || enemy.x + width > enemy.maxX) {
                    enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX - width, enemy.x));
                    enemy.direction *= -1;
                }
                if (enemyType.canFly) {
                    enemy.y = 104 + Math.sin(frameTick / 25 + enemy.phase) * 14;
                } else {
                    enemy.vy += .25;
                    enemy.y += enemy.vy;
                    if (enemy.y >= GROUND_Y - height) {
                        enemy.y = GROUND_Y - height;
                        enemy.vy = 0;
                        if (enemyType.canHop && --enemy.hopCooldown <= 0) {
                            enemy.vy = enemyType.isSplitChild ? -3.6 : -4.4;
                            enemy.hopCooldown = enemyType.isSplitChild ? 38 : 60;
                        }
                    }
                }
            }

            // Spezialverhalten 4: Böen-Wächter schaltet zyklisch eine Windböe frei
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
            if (player.x + 10 > enemy.x + 2 && player.x < enemy.x + width - 2 && player.y + PLAYER_HEIGHT > enemy.y + 2 && player.y < enemy.y + height - 2) {
                if (player.vy > 0 && previousBottom <= enemy.y + 7) {
                    // Spezialverhalten 2: Schild blockt Angriffe von der Blickrichtung (Vorderseite) aus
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
                    player.vy = -4.5;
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

        // Gegner-Projektile (z. B. Überwachungs-Drohne) bewegen und Kollision prüfen
        for (const proj of enemyProjectiles) {
            proj.x += proj.vx;
            proj.y += proj.vy;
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

        // Sammelobjekte einsammeln und Partikel-Explosion auslösen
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

        // Token einsammeln (Bonuspunkte)
        for (const token of tokens)
            if (!token.collected && player.x + 10 > token.x - 4 && player.x < token.x + 4 && player.y + PLAYER_HEIGHT > token.y - 4 && player.y < token.y + 4) {
                token.collected = 1;
                const pts = awardPoints(25);
                sfx.play("token");
                spawnFloatingText(token.x - 6, token.y - 6, "+" + pts);
                for (let index = 0; index < 6; index++) particles.push({ x: token.x, y: token.y, vx: Math.cos(index * 1.05) * 1.2, vy: Math.sin(index * 1.05) * 1.2 - .5, life: 20, color: "#ffd84a" })
            }

        // Kaffeebecher für Motivation/Herzen einsammeln
        for (const cup of coffeeCups)
            if (!cup.collected && player.x + 10 > cup.x && player.x < cup.x + 8 && player.y + PLAYER_HEIGHT > cup.y) {
                cup.collected = 1;
                sfx.play("coffee");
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
            if (collectedCount < collectibles.length || (boss && boss.isAlive)) {
                player.x = levelWidth - 52;
                sfx.play("locked");
                showBanner(collectedCount < collectibles.length ? "Tür verschlossen: Es fehlen noch " + (collectibles.length - collectedCount) + " Details!" : "Tür verschlossen: Erst den Mini-Boss besiegen!", 2500)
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

    // Baut das gewählte Level auf und zeigt den Intro-Dialog
    function startLevel(levelIndex) {
        buildLevel(levelIndex);
        sfx.ambience(levelIndex);
        const pillar = PILLARS[levelIndex];
        showOverlay("<div class=eb>Level " + (levelIndex + 1) + " von " + LEVEL_COUNT + " · " + pillar.title + " · Stufe: " + getDiff().label + "</div><h1>" + LEVEL_THEMES[levelIndex].name + "</h1><p>" + LEVEL_THEMES[levelIndex].introMessage + "</p><p><button id=go>Los geht’s (Enter)</button></p>", () => hideOverlay());
        querySelector("#go").onclick = hideOverlay;
    }

    // Zeigt nach Abschluss eines Levels Punktzahl, Zeiten und inhaltliche Fakten zur Säule
    function showLevelCompleteOverlay() {
        sfx.ambience(-1);
        sfx.play("levelComplete");
        const pillar = PILLARS[currentLevelIndex],
            isLastLevel = currentLevelIndex == LEVEL_COUNT - 1;
        showOverlay(
            "<div class=eb>Level " + (currentLevelIndex + 1) + " geschafft · Stufe: " + getDiff().label + "</div>" +
            "<h1>" + pillar.title + "</h1>" +
            "<p class=score-box>" +
                "<strong>Aktuelles Level:</strong> +" + levelScore + " Punkte in " + formatDuration(levelTimeMs) + " (" + foundSecretsCount + " von " + secretRooms.length + " Geheimräumen)<br>" +
                "<strong>Gesamt:</strong> " + totalScore + " Punkte in " + formatDuration(totalTimeMs) +
            "</p>" +
            "<h2>" + pillar.summary + "</h2>" +
            "<p><button id=nx>" + (isLastLevel ? "Zum Finale" : "Weiter zu Level " + (currentLevelIndex + 2)) + " (Enter)</button></p>",
            () => isLastLevel ? showGameCompleteOverlay() : startLevel(currentLevelIndex + 1)
        );
        querySelector("#nx").onclick = overlayCloseCallback;
    }

    // Fügt einmalig die Styles für den cinematischen Abspann ein (Letterbox, Rolltitel, Einblendungen)
    function ensureCreditsStyles() {
        if (document.getElementById("credits-styles")) return;
        const styleElement = document.createElement("style");
        styleElement.id = "credits-styles";
        styleElement.textContent =
            ".credits-stage{position:fixed;inset:0;z-index:50;background:radial-gradient(ellipse at center,#0d1420 0%,#04060a 70%,#000 100%);overflow:hidden;color:#e6edf3;font-family:inherit;animation:cr-fade-in 1.4s ease-out both}" +
            ".credits-stage::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px);mix-blend-mode:overlay}" +
            ".credits-bar{position:absolute;left:0;right:0;height:12vh;background:#000;z-index:3;animation:cr-bar 1.6s cubic-bezier(.2,.7,.2,1) both}" +
            ".credits-bar.top{top:0;--cr-from:-12vh}.credits-bar.bottom{bottom:0;--cr-from:12vh}" +
            ".credits-body{position:absolute;inset:0;z-index:1}" +
            ".credits-roll{position:absolute;left:0;right:0;top:0;text-align:center;padding:0 6vw;animation:cr-roll var(--cr-duration,40s) linear 1.2s both;will-change:transform}" +
            ".credits-roll h1{font-size:clamp(28px,6vw,54px);letter-spacing:.08em;margin:0 0 .3em;text-shadow:0 0 24px rgba(255,216,74,.45)}" +
            ".credits-roll .cr-kicker{font-size:clamp(11px,1.6vw,14px);letter-spacing:.4em;text-transform:uppercase;color:#8b98a8;margin:0 0 1.2em}" +
            ".credits-roll .cr-section{font-size:clamp(11px,1.6vw,14px);letter-spacing:.35em;text-transform:uppercase;color:#ffd84a;margin:14vh 0 5vh}" +
            ".credits-roll .cr-actor{margin:0 auto 9vh;max-width:520px}" +
            ".credits-roll .cr-actor img{width:72px;height:72px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 14px rgba(255,255,255,.18));display:block;margin:0 auto 10px}" +
            ".credits-roll .cr-name{font-size:clamp(18px,3.2vw,28px);letter-spacing:.18em;text-transform:uppercase;font-weight:700}" +
            ".credits-roll .cr-meta{font-size:clamp(11px,1.6vw,14px);color:#9aa7b6;margin-top:.4em;letter-spacing:.06em}" +
            ".credits-roll .cr-quote{font-size:clamp(12px,1.8vw,15px);font-style:italic;color:#c9d4e0;margin-top:.7em}" +
            ".credits-roll .cr-note{font-size:clamp(11px,1.6vw,14px);color:#8b98a8;margin:0 auto;max-width:460px;line-height:1.6}" +
            ".credits-skip{position:absolute;right:3vw;bottom:calc(12vh + 10px);z-index:4;font-size:11px;letter-spacing:.12em;color:#6b7788;animation:cr-fade-in 2s 3s ease-out both}" +
            ".credits-final{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:14vh 6vw;gap:.6em;animation:cr-fade-in 1.6s ease-out both}" +
            ".credits-final h1{font-size:clamp(20px,3.6vw,34px);max-width:760px;margin:.2em 0}" +
            ".credits-final .score-box{margin:.6em 0}" +
            "@keyframes cr-fade-in{from{opacity:0}to{opacity:1}}" +
            "@keyframes cr-bar{from{transform:translateY(var(--cr-from))}to{transform:translateY(0)}}" +
            "@keyframes cr-roll{from{transform:translateY(100vh)}to{transform:translateY(-100%)}}";
        document.head.appendChild(styleElement);
    }

    // Baut den Rolltitel-Block mit allen Gegnern (Sprite, Name, Werte und letzte Worte)
    function buildEnemyCreditsHtml() {
        const credits = ENEMY_TYPES.filter(enemyType => !enemyType.isSplitChild).map(enemyType => {
            let extraTag = "";
            if (enemyType.aimDrone) extraTag = " · schießt";
            else if (enemyType.frontShield) extraTag = " · Schild vorn";
            else if (enemyType.splitsOnDeath) extraTag = " · teilt sich";
            else if (enemyType.gustEmitter) extraTag = " · Böen";
            return "<div class=cr-actor>" +
                "<img src='" + createEnemyPreviewDataUrl(enemyType) + "' alt='" + enemyType.name + "'>" +
                "<div class=cr-name>" + enemyType.name + "</div>" +
                "<div class=cr-meta>" + enemyType.points + " Punkte" + (enemyType.maxHp > 1 ? " · " + enemyType.maxHp + " ♡" : "") + extraTag + "</div>" +
                "<div class=cr-quote>„" + enemyType.defeatMessage + "“</div>" +
            "</div>";
        });
        return { html: credits.join(""), count: credits.length };
    }

    // Zeigt den Abspann als Film-Abspann: Letterbox, Rolltitel mit den Gegnern, danach Score und Gesamtzeit
    function showGameCompleteOverlay() {
        sfx.ambience(-1);
        sfx.play("gameComplete");
        ensureCreditsStyles();
        const enemyCredits = buildEnemyCreditsHtml(),
            rollSeconds = Math.round(16 + enemyCredits.count * 4.2),
            openedAt = performance.now();
        showOverlay(
            "<div class=credits-stage>" +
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
                "<div style='height:30vh'></div>" +
                "<div class=cr-kicker>KMW präsentiert</div>" +
                "<h1>KAI unter Strom ⚡</h1>" +
                "<div class=cr-kicker>Ein Rundgang durch Geschichte und Zukunft</div>" +
                "<div class=cr-section>In den Rollen der Widersacher</div>" +
                enemyCredits.html +
                "<div class=cr-section>Und in der Hauptrolle</div>" +
                "<div class=cr-actor><img src='" + createPlayerPreviewDataUrl() + "' alt='KAI' style='width:96px;height:136px'>" +
                    "<div class=cr-name>KAI</div>" +
                    "<div class=cr-meta>Springt, sammelt, rettet die Energiewende</div></div>" +
                "<p class=cr-note style='margin-top:14vh'>Bei den Dreharbeiten wurde kein Kraftwerk beschädigt.<br>Kein Regulator wurde dauerhaft reguliert.</p>" +
                "<div style='height:40vh'></div>" +
            "</div>";
        body.querySelector(".credits-roll").addEventListener("animationend", showCreditsFinalScreen)
    }

    // Letzte Einblendung des Abspanns: Gesamt-Score, Gesamt-Zeit und Neustart
    function showCreditsFinalScreen() {
        const body = overlayElement.querySelector(".credits-body");
        if (!body || body.querySelector(".credits-final")) return;
        const skipHint = overlayElement.querySelector(".credits-skip");
        if (skipHint) skipHint.remove();
        body.innerHTML =
            "<div class=credits-final>" +
                "<div class=eb>Rundgang abgeschlossen · Stufe: " + getDiff().label + "</div>" +
                "<h1>KAI hat seinen Rundgang durch die Geschichte der KMW und ihrer Anlagen abgeschlossen</h1>" +
                "<p class=score-box>🏆 <strong>Finaler Score: " + totalScore + " Punkte</strong> &nbsp;|&nbsp; ⏱ <strong>Gesamtzeit: " + formatDuration(totalTimeMs) + "</strong></p>" +
                "<p><button id=ag>Nochmal spielen (Enter)</button></p>" +
            "</div>";
        overlayCloseCallback = showTitleScreen;
        querySelector("#ag").onclick = showTitleScreen
    }

    // Erzeugt ein kleines Data-URL-Vorschaubild eines Gegners für die Titelgalerie
    function createEnemyPreviewDataUrl(enemyType) {
        const previewCanvas = document.createElement("canvas");
        previewCanvas.width = enemyType.rows[0].length;
        previewCanvas.height = enemyType.rows.length;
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

    // Zeigt den Startbildschirm inklusive Schwierigkeitswahl (kleiner, mittlerer, großer KAI) und Steuerungshinweisen
    function showTitleScreen() {
        sfx.ambience(-1);
        totalScore = 0;
        totalTimeMs = 0;
        buildLevel(0);
        const kaiSrc = createPlayerPreviewDataUrl();
        const kaiSizes = {
            einfach: { w: 26, h: 37 },
            mittel: { w: 38, h: 54 },
            schwer: { w: 52, h: 74 }
        };
        const difficultyPickerHtml =
            "<div class=diff-picker style='display:flex;align-items:flex-end;justify-content:center;gap:18px;flex-wrap:wrap;margin:12px 0 8px'>" +
            Object.entries(DIFFICULTIES).map(([key, cfg]) => {
                const selected = key === currentDifficultyKey;
                const sz = kaiSizes[key] || kaiSizes.mittel;
                return "<div role=button tabindex=0 class=diff-kai data-diff='" + key + "' aria-pressed='" + (selected ? "true" : "false") + "' style='" +
                    "display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer;padding:8px 12px;border-radius:8px;user-select:none;" +
                    (selected ? "background:rgba(255,216,74,.18);outline:2px solid #ffd84a" : "background:rgba(255,255,255,.04);opacity:.78") +
                    "'>" +
                    "<img src='" + kaiSrc + "' alt='" + cfg.label + " KAI' style='width:" + sz.w + "px;height:" + sz.h + "px;image-rendering:pixelated;display:block;margin-bottom:6px'>" +
                    "<span style='font-size:12px;font-weight:" + (selected ? "700" : "600") + ";color:" + (selected ? "#ffd84a" : "#e6edf3") + "'>" + cfg.label + "</span>" +
                "</div>";
            }).join("") +
            "</div>";

        showOverlay(
            "<div class=eb>Das Abenteuer KMW</div>" +
            "<h1>KAI unter Strom ⚡</h1>" +
            "<h2>Begleite KAI auf seinem (mehr oder weniger) offiziellen Betriebsrundgang durch die Anlagen und Baustellen der KMW!</h2>" +
            "<p>Von den verrußten Anfängen der Stromerzeugung anno 1899 über unsere konventionellen Kraftwerke, das MHKW und das Rechenzentrum bis hin zur Dauerbaustelle Campus und einer glänzenden Zukunftsvision im Jahr 2050: Jedes Level serviert dir ein weiteres Puzzleteil der KMW – ganz ohne langweilige PowerPoint-Präsentation.</p>" +
            "<p><strong>Wähle deinen KAI (und entscheide, wie viel Nervennahrung du gleich brauchst):</strong></p>" +
            difficultyPickerHtml +
            "<p>Zeig den Gegnern, wer hier das Hausrecht hat, und springe sie von oben an – nur beim Sicherheitsinspektor empfiehlt sich der taktische Angriff von hinten (wegen der Vorschriften!). Halte dich fern von tiefen Abgründen, heißem Dampf, offenen Flammen, Schweißfunken und übereifrigen Drohnen. Nutze Fähren und Aufzüge, beweise Mut auf bröckelnden Plattformen sowie Sprungfedern und staube Token für fette Bonuspunkte ab. Augen auf: Auf einer Plattform in jedem Level versteckt sich ein unsichtbarer Geheimraum! Am Ende wartet jeweils ein Mini-Boss auf dein persönliches Feedback. Power-ups retten dir den Tag, aufsteigende Dampfsäulen dienen als Express-Lift nach oben, und wer ohne Pause Gegner plattmacht, kassiert satte Kombo-Punkte.</p>" +
            "<p>🕹 <small>Steuere KAI mit den Pfeiltasten durch den Dienstplan und hebe mit der Leertaste elegant ab.</small></p>" +
            "<p><button id=go>Schicht beginnen (Enter)</button></p>",
            () => startLevel(0)
        );
        overlayElement.querySelectorAll(".diff-kai").forEach(el => {
            const selectDiff = () => {
                currentDifficultyKey = el.getAttribute("data-diff");
                showTitleScreen();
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
        querySelector("#go").onclick = () => startLevel(0);
    }

    /* ===== Zeichnen ===== */
    // Zeichnet den Plattform-Geheimraum erst, nachdem sein Schloss geöffnet wurde (vorher komplett unsichtbar)
    function drawSecretRooms(cameraX) {
        const sx = x => Math.round(x - cameraX),
            theme = LEVEL_THEMES[currentLevelIndex];

        for (const room of secretRooms) {
            if (!room.unlocked) continue;

            const wallScreenX = sx(room.wallX),
                roomScreenX = sx(room.roomX),
                roomEndScreenX = sx(room.roomEndX);

            if (roomEndScreenX < -30 || wallScreenX > 350) continue;

            // Geöffneter Innenraum auf der Plattform mit Decke, Rückwand und Schwellenmarkierung
            drawRect("rgba(10, 14, 22, 0.72)", roomScreenX, room.roomY, room.roomW, room.roomH);
            drawRect("rgba(255, 216, 74, 0.22)", roomScreenX, room.roomY, room.roomW, 2);
            drawRect(theme.platformColor, roomScreenX, room.roomY, room.roomW, 4);
            drawRect("#2a313c", roomEndScreenX - 3, room.roomY, 3, room.roomH);
            drawRect("rgba(255, 216, 74, 0.14)", wallScreenX, room.wallTop, room.wallW, room.wallH);
            drawRect("#ffd84a", wallScreenX, room.platformY - 2, room.wallW, 2);

            // Token im geöffneten Geheimraum
            for (const token of room.tokens) {
                if (token.collected) continue;
                const tx = sx(token.x),
                    ty = Math.round(token.y + Math.sin(frameTick / 11 + token.x) * 1.5),
                    halfWidth = 1 + Math.round(Math.abs(Math.cos(frameTick / 10 + token.x)) * 3);
                drawRect("#a87d12", tx - halfWidth - 1, ty - 5, halfWidth * 2 + 2, 10);
                drawRect("#ffd84a", tx - halfWidth, ty - 4, halfWidth * 2, 8);
                drawRect("#fff6c0", tx - halfWidth, ty - 4, Math.max(1, halfWidth - 1), 2);
            }

            // Power-up im geöffneten Geheimraum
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

            // Kaffeebecher im geöffneten Geheimraum
            if (!room.cup.collected) {
                const cx = sx(room.cup.x),
                    cy = room.cup.y;
                drawRect("#fff", cx, cy, 7, 8);
                drawRect("#6b4a2a", cx + 1, cy + 1, 5, 2);
                drawRect("#fff", cx + 7, cy + 2, 2, 4);
                drawRect("rgba(255,255,255,.6)", cx + 2, cy - 4 - ((frameTick >> 3) % 3), 1, 2);
            }
        }
    }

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
        const skyGradient = context.createLinearGradient(0, 0, 0, 150);
        skyGradient.addColorStop(0, skyColors[0]);
        skyGradient.addColorStop(.5, skyColors[1]);
        skyGradient.addColorStop(1, skyColors[2]);
        context.fillStyle = skyGradient;
        context.fillRect(0, 0, 320, 150);
        if ([0, 1, 3, 4, 5].includes(sceneIndex)) {
            // Weiche, langsam ziehende Wolken
            for (let cloud = 0; cloud < 5; cloud++) {
                const cloudX = ((cloud * 97 + frameTick * (.03 + cloud % 2 * .02) - cameraX * .08) % 420 + 420) % 420 - 50,
                    cloudY = 12 + cloud * 23 % 36;
                context.fillStyle = sceneIndex == 0 || sceneIndex == 3 ? "rgba(255,255,255,.14)" : "rgba(220,225,235,.08)";
                for (const part of [[0, 0, 22, 5], [-12, 2, 14, 4], [12, 2, 16, 4]]) { context.beginPath(); context.ellipse(cloudX + part[0], cloudY + part[1], part[2], part[3], 0, 0, 6.28); context.fill() }
            }
        }
        if ([0, 1, 4, 5].includes(sceneIndex)) {
            // Ferne Stadt-Skyline mit erleuchteten Fenstern und Dunstschleier am Horizont
            drawParallaxLayer(18, .12, cameraX, (index, screenX) => {
                const buildingHeight = 14 + index * 37 % 29,
                    buildingWidth = 12 + index * 11 % 6;
                drawRect("rgba(18,26,40,.42)", screenX, 150 - buildingHeight, buildingWidth, buildingHeight);
                if (index % 3 == 0) drawRect("rgba(18,26,40,.42)", screenX + buildingWidth / 2 - 1, 144 - buildingHeight, 2, 6);
                for (let windowY = 0; windowY < buildingHeight - 4; windowY += 5) if ((index * 7 + windowY) % 3 == 0) drawRect("rgba(255,220,140,.4)", screenX + 2 + windowY * 3 % 7, 153 - buildingHeight + windowY, 2, 2)
            });
            const haze = context.createLinearGradient(0, 105, 0, 150);
            haze.addColorStop(0, "rgba(200,210,225,0)");
            haze.addColorStop(1, "rgba(200,210,225,.16)");
            context.fillStyle = haze;
            context.fillRect(0, 105, 320, 45)
        }
        if (sceneIndex == 0 || sceneIndex == 1) {
            // Ferne Schornsteine mit aufsteigenden Dampffahnen und blinkendem Warnlicht
            drawParallaxLayer(340, .3, cameraX, (index, screenX) => {
                drawRect("#7b6a5c", screenX, 58, 8, 92);
                drawRect("#c33", screenX, 58, 8, 4);
                drawRect("#c33", screenX, 70, 8, 4);
                if ((frameTick >> 5) & 1) drawRect("#ff4040", screenX + 3, 55, 2, 2);
                for (let puff = 0; puff < 7; puff++) {
                    const age = (frameTick * .5 + puff * 12 + index * 9) % 84;
                    context.fillStyle = "rgba(235,235,240," + .28 * (1 - age / 84) + ")";
                    context.beginPath();
                    context.arc(screenX + 4 + age * .18 + Math.sin(age / 9 + puff) * 2, 56 - age * .55, 2 + age / 16, 0, 6.28);
                    context.fill()
                }
            })
        }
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
        drawBackgroundDetails(cameraX, sceneIndex)
    }

    // Zusätzliche Hintergrunddetails je Szene: Vögel, Signalfeuer, Kabelbündel, Plasma-Glühen
    function drawBackgroundDetails(cameraX, sceneIndex) {
        if (sceneIndex == 3)
            for (let bird = 0; bird < 4; bird++) {
                const birdX = (frameTick * .4 + bird * 110) % 380 - 30,
                    birdY = 34 + bird * 12 + Math.sin(frameTick / 25 + bird) * 3,
                    flap = (frameTick >> 3) + bird & 1;
                drawRect("rgba(30,40,40,.75)", birdX, birdY, 2, 1);
                drawRect("rgba(30,40,40,.75)", birdX - 2, birdY - flap, 2, 1);
                drawRect("rgba(30,40,40,.75)", birdX + 2, birdY - flap, 2, 1)
            }
        if (sceneIndex == 5) drawParallaxLayer(300, .4, cameraX, (index, screenX) => { if ((frameTick >> 5) + index & 1) { drawRect("rgba(255,60,60,.35)", screenX - 2, 41, 7, 5); drawRect("#ff4040", screenX, 43, 3, 2) } });
        if (sceneIndex == 2)
            drawParallaxLayer(96, .5, cameraX, (index, screenX) => {
                context.strokeStyle = index % 2 ? "#27313a" : "#1f5f82";
                context.lineWidth = 1.5;
                context.beginPath();
                context.moveTo(screenX, 40);
                context.quadraticCurveTo(screenX + 48, 54 + index % 3 * 4, screenX + 96, 40);
                context.stroke();
                drawRect((frameTick >> 3) + index & 1 ? "#3ddc84" : "#16301f", screenX + 46, 47 + index % 3 * 2, 2, 1)
            });
        if (sceneIndex == 6) {
            const glowX = 160 - cameraX * .04,
                glow = context.createRadialGradient(glowX, 70, 4, glowX, 70, 70 * (1 + Math.sin(frameTick / 30) * .08));
            glow.addColorStop(0, "rgba(0,240,255,.28)");
            glow.addColorStop(.5, "rgba(255,42,133,.10)");
            glow.addColorStop(1, "rgba(0,0,0,0)");
            context.fillStyle = glow;
            context.fillRect(0, 0, 320, 150)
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

    const npcPalette = npc => npc.palette || (npc.palette = Object.assign({}, PLAYER_PALETTE, { y: npc.colors[0], o: npc.colors[0], b: npc.colors[1] }));

    // Zeichnet Level-Mechaniken, NPCs, Power-ups, Mini-Boss und Todesanimationen
    function drawMechs(cameraX) {
        const sx = x => Math.round(x - cameraX);
        for (const conveyor of conveyors) {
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
            drawCircle("rgba(255,255,255,.25)", x, y, 8);
            drawCircle(info[1], x, y, 6);
            context.fillStyle = "#fff";
            context.font = "bold 6px Arial";
            context.fillText(info[0], x - info[0].length * 1.7, y + 2.5)
        }
        for (const npc of npcs) {
            const x = sx(npc.x);
            if (x < -30 || x > 340) continue;
            drawShadow(x + 5, GROUND_Y, 12);
            drawSprite(PLAYER_FRAME_IDLE, npcPalette(npc), x, GROUND_Y - PLAYER_HEIGHT, 1, player.x < npc.x);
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
            const info = BOSSES[currentLevelIndex], x = sx(boss.x), y = Math.round(boss.y);
            drawRect("#111", x + 3, y + 26, 8, 4);
            drawRect("#111", x + 17, y + 26, 8, 4);
            drawRect(info[2], x - 4, y + 10, 4, 10);
            drawRect(info[2], x + 28, y + 10, 4, 10);
            drawRect(info[2], x, y + 8, 28, 18);
            drawRect(info[3], x + 2, y + 13, 24, 8);
            context.font = "bold 6px Arial";
            context.fillStyle = "#111";
            context.fillText(info[1], x + 14 - info[1].length * 1.8, y + 20);
            drawRect(info[2], x + 4, y, 20, 10);
            drawRect(info[3], x + 3, y - 2, 22, 3);
            drawRect("#fff", x + 8, y + 4, 4, 3);
            drawRect("#fff", x + 16, y + 4, 4, 3);
            drawRect("#c00", x + 9 + boss.dir, y + 5, 2, 2);
            drawRect("#c00", x + 17 + boss.dir, y + 5, 2, 2);
            drawRect("#111", x + 7, y + 2, 6, 1);
            drawRect("#111", x + 15, y + 2, 6, 1);
            drawRect("#300", x, y - 8, 28, 3);
            drawRect("#e33", x, y - 8, 28 * boss.hp / boss.maxHp, 3);
            if (boss.active) { context.fillStyle = "#fff"; context.fillText(info[0], x + 14 - info[0].length * 1.8, y - 11) }
        }
    }

    // Zeichnet Gegner-Projektile, Boss-Projektile, Power-up-Effekte, Atmosphäre und Kombo-/Power-up-Anzeige
    function drawFx(cameraX) {
        const sx = x => Math.round(x - cameraX);
        for (const proj of enemyProjectiles) {
            drawCircle("rgba(255,211,61,.35)", sx(proj.x), Math.round(proj.y), 4);
            drawCircle(proj.color, sx(proj.x), Math.round(proj.y), 2);
        }
        for (const shot of bossShots) { drawRect(BOSSES[currentLevelIndex][3], sx(shot.x) - 3, shot.y - 3, 6, 7); drawRect("#111", sx(shot.x) - 2, shot.y - 1, 4, 1) }
        if (powers.helm) { context.strokeStyle = "rgba(255,211,61,.8)"; context.beginPath(); context.arc(sx(player.x) + 5, player.y + 9, 12, 0, 6.28); context.stroke() }
        if (powers.bot > 0) { drawRect("#3ddc84", sx(bot.x), bot.y, 8, 7); drawRect("#111", sx(bot.x) + 2, bot.y + 2, 1, 2); drawRect("#111", sx(bot.x) + 5, bot.y + 2, 1, 2); drawRect("#3ddc84", sx(bot.x) + 3, bot.y - 3, 2, 3) }
        for (const ping of pings) { context.strokeStyle = "rgba(61,220,132," + ping.life / 8 + ")"; context.beginPath(); context.moveTo(sx(ping.x1), ping.y1); context.lineTo(sx(ping.x2), ping.y2); context.stroke() }
        const kind = AMBIENT[currentLevelIndex][0], wind = currentLevelIndex == 4 ? getWindPush() || -.4 : 0;
        ambient.forEach((p, index) => {
            if (kind == "ash") { p.y += .3 * p.v; p.x += Math.sin(frameTick / 40 + index) * .2 - .1; drawRect("rgba(40,35,30,.7)", p.x, p.y, 1 + index % 2, 1 + index % 2) }
            if (kind == "rain") { p.y += 4 * p.v; p.x -= 1; drawRect("rgba(200,220,255,.5)", p.x, p.y, 1, 5) }
            if (kind == "ember") { p.y -= .5 * p.v; p.x += Math.sin(frameTick / 20 + index) * .3; drawRect(index % 2 ? "#ff8a1f" : "#ffd33d", p.x, p.y, 1 + index % 2, 1 + index % 2) }
            if (kind == "data") { p.y += 1.2 * p.v; drawRect(index % 2 ? "rgba(61,220,132,.6)" : "rgba(43,208,240,.6)", p.x, p.y, 1, 3) }
            if (kind == "wind") { p.x += 3 * p.v * wind; drawRect("rgba(255,255,255," + (.15 + Math.abs(wind) * .3) + ")", p.x, p.y, 6, 1) }
            if (kind == "dust") { p.y += .2; p.x -= .3; drawRect("rgba(220,190,130,.5)", p.x, p.y, 1, 1) }
            if (kind == "spark") { p.y += .4 * p.v; if ((frameTick + index) % 20 < 3) drawRect("#ffe066", p.x, p.y, 1, 1) }
            if (kind == "mote") { p.y -= .25 * p.v; p.x += Math.sin(frameTick / 30 + index) * .2; drawRect("rgba(120,255,255,.6)", p.x, p.y, 1, 1) }
            if (p.y > 150) { p.y = 0; p.x = Math.random() * 320 } else if (p.y < 0) { p.y = 150; p.x = Math.random() * 320 }
            if (p.x < 0) p.x = 320; else if (p.x > 320) p.x = 0
        });
        if (fx.lightning > 0) drawRect("rgba(255,255,255," + fx.lightning * .06 + ")", 0, 0, 320, 180), fx.lightning--;
        if (fx.flash > 0) drawRect("rgba(255,40,40," + fx.flash * .02 + ")", 0, 0, 320, 180), fx.flash--;
        context.font = "bold 7px Arial";
        if (fx.combo > 1) {
            context.fillStyle = "#ffd84a";
            context.fillText("KOMBO x" + Math.min(5, fx.combo), 130, 12);
            drawRect("#ffd84a", 130, 14, fx.comboTimer / 150 * 40, 2)
        }
        let row = 0;
        for (const key in powers) if (powers[key] > 0) {
            const info = POWER_INFO[key];
            drawRect(info[1], 4, 20 + row * 10, 6, 6);
            context.fillStyle = "#fff";
            context.fillText(info[2], 13, 26 + row * 10);
            if (key != "helm") drawRect(info[1], 70, 22 + row * 10, powers[key] / (key == "turbo" ? 480 : key == "jump2" ? 720 : 600) * 30, 2);
            row++
        }
    }

    // Rendert einen kompletten Frame inklusive Kamera, Boden, Plattformen, Entitäten und HUD
    function renderFrame() {
        frameTick++;
        context.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        context.save();
        if (fx.shake > 0) { fx.shake--; context.translate(Math.round(Math.random() * 4 - 2) / RENDER_SCALE, Math.round(Math.random() * 4 - 2) / RENDER_SCALE) }
        // Kamera dem Spieler mit horizontalem Offset folgen lassen und an Levelgrenzen klemmen
        const cameraX = Math.max(0, Math.min(levelWidth - 320, Math.round(player.x - 140))),
            theme = LEVEL_THEMES[currentLevelIndex],
            sceneIndex = currentLevelIndex - 1;
        // Gesamtes Bild zuerst komplett übermalen: Der Himmel deckt nur y 0-150 ab, darunter blieben in den Abgründen
        // sonst Reste alter Frames (Fähren/Aufzüge) stehen und verschmieren die Oberkante der Gräben
        context.fillStyle = "#0b0e12";
        context.fillRect(0, 0, 320, 180);
        drawBackground(cameraX);
        drawRect(AMBIENT[currentLevelIndex][1], 0, 0, 320, 150);
        // Dunkler, ruhiger Grabenhintergrund unterhalb der Bodenkante (Verlauf in festen Stufen statt weicher Überblendung)
        drawRect("#0b0e12", 0, GROUND_Y, 320, 30);
        drawRect("rgba(0,0,0,.35)", 0, GROUND_Y, 320, 4);

        // Flüssigkeit in den Abgründen: eine durchgehende Fläche je Abgrund (Wellen hängen an der Weltposition, nicht an Kacheln)
        const liquidTop = GROUND_Y + 10;
        for (const gap of gaps) {
            if (gap[1] < cameraX - 20 || gap[0] > cameraX + 340) continue;
            const gapScreenX = gap[0] - cameraX;
            drawRect(theme.liquidColor, gapScreenX, liquidTop + 1, gap[1] - gap[0], 30);
            for (let column = 0; column < gap[1] - gap[0]; column += 2) {
                const columnWidth = Math.min(2, gap[1] - gap[0] - column),
                    waveTop = liquidTop + Math.round(Math.sin(frameTick / 12 + (gap[0] + column) / 7));
                drawRect(theme.liquidColor, gapScreenX + column, waveTop, columnWidth, 2);
                drawRect("rgba(255,255,255,.4)", gapScreenX + column, waveTop, columnWidth, 1)
            }
        }

        // Kachelbasierten Boden zeichnen (an den Segmentkanten exakt abgeschnitten, auch wenn ein Abgrund nicht im 20-px-Raster liegt)
        for (let worldX = Math.floor(cameraX / 20) * 20; worldX < cameraX + 340; worldX += 20) {
            const screenX = worldX - cameraX,
                isAlternateTile = (worldX / 20) & 1,
                groundSegment = groundSegments.find(segment => worldX + 20 > segment[0] && worldX < segment[1]);
            if (groundSegment) {
                const clipLeft = Math.max(worldX, groundSegment[0]),
                    clipRight = Math.min(worldX + 20, groundSegment[1]),
                    isPartialTile = clipRight - clipLeft < 20;
                if (isPartialTile) {
                    context.save();
                    context.beginPath();
                    context.rect(clipLeft - cameraX, 0, clipRight - clipLeft, 200);
                    context.clip()
                }
                drawRect(theme.groundColor, screenX, GROUND_Y, 20, 30);
                drawRect(theme.groundTopColor, screenX, GROUND_Y, 20, 3);
                drawRect("rgba(255,255,255,.2)", screenX, GROUND_Y, 20, 1);
                drawRect("rgba(0,0,0,.2)", screenX, GROUND_Y + 18, 20, 12);
                drawRect("rgba(0,0,0,.25)", screenX + 2, GROUND_Y + 6, 1, 1);
                drawRect("rgba(0,0,0,.25)", screenX + 17, GROUND_Y + 6, 1, 1);
                if (sceneIndex == 3) for (let blade = 0; blade < 3; blade++) drawRect(blade % 2 ? "#8bd05a" : "#5f9a34", screenX + 2 + (worldX / 20 * 7 + blade * 6) % 16, GROUND_Y - 3, 1, 3);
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
                drawRect("rgba(0,0,0,.22)", screenX + isAlternateTile * 8, 162, 6, 2);
                if (isPartialTile) context.restore()
            }
        }

        // Dunkle Kante an der Innenseite jedes Abgrunds (unterhalb der Oberkante, damit diese sauber bleibt)
        for (const gap of gaps) {
            if (gap[1] < cameraX - 20 || gap[0] > cameraX + 340) continue;
            drawRect("rgba(0,0,0,.35)", gap[0] - cameraX - 1, GROUND_Y + 3, 1, 27);
            drawRect("rgba(0,0,0,.35)", gap[1] - cameraX, GROUND_Y + 3, 1, 27)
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

        // Plattform-Geheimraum (nur nach Öffnung sichtbar) zeichnen
        drawSecretRooms(cameraX);

        // Bewegliche Plattformen (Fähren und Aufzüge) mit Führungsschiene und Warnstreifen
        for (const movingPlatform of movingPlatforms) {
            const screenX = Math.round(movingPlatform.x - cameraX),
                platformY = Math.round(movingPlatform.y);
            if (screenX > 330 || screenX < -60) continue;
            if (movingPlatform.axis == "y") {
                drawRect("rgba(0,0,0,.4)", screenX + Math.round(movingPlatform.w / 2) - 1, movingPlatform.min, 2, liquidTop - movingPlatform.min);
                drawRect("#2a3038", screenX + Math.round(movingPlatform.w / 2) - 3, movingPlatform.min - 3, 6, 3);
            } else {
                const railGap = gaps.find(gap => movingPlatform.min < gap[1] && movingPlatform.max + movingPlatform.w > gap[0]);
                if (railGap) drawRect("rgba(0,0,0,.35)", Math.round(railGap[0] - cameraX), GROUND_Y + 7, railGap[1] - railGap[0], 1);
            }
            drawRect("rgba(0,0,0,.45)", screenX - 1, platformY, movingPlatform.w + 2, 9);
            drawRect("#3a424a", screenX, platformY, movingPlatform.w, 8);
            drawRect("#8c969f", screenX, platformY, movingPlatform.w, 2);
            for (let stripe = 0; stripe < movingPlatform.w; stripe += 8) {
                drawRect("#d9b01a", screenX + stripe, platformY + 5, Math.min(4, movingPlatform.w - stripe), 3);
            }
            drawRect(frameTick >> 3 & 1 ? "#3ddc84" : "#16301f", screenX + 3, platformY + 3, 2, 2);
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
            drawRect(collectedCount == collectibles.length && !(boss && boss.isAlive) ? "#7fb523" : "#f33", exitDoorScreenX + 10, 106, 10, 6)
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

        drawMechs(cameraX);

        // Aktive Gegner inkl. Treffer-Blinken, Spezial-Visuals und Lebensbalken zeichnen
        for (const enemy of enemies) {
            if (!enemy.isAlive) continue;
            const enemyType = enemy.type,
                spriteW = enemyType.rows[0].length * enemyType.scale,
                spriteH = enemyType.rows.length * enemyType.scale,
                screenX = enemy.x - cameraX;
            if (screenX > 350 || screenX < -60) continue;
            if (enemy.invulnerableTimer > 0 && (frameTick >> 2) & 1) continue;
            drawShadow(screenX + spriteW / 2, enemy.y + spriteH, spriteW);

            // Visueller Böen-Kegel für aktive Böen-Wächter
            if (enemyType.gustEmitter && enemy.gustActive) {
                const dir = enemy.direction || 1;
                for (let g = 0; g < 5; g++) {
                    const gx = screenX + spriteW / 2 + dir * (10 + g * 11),
                        gy = enemy.y + spriteH / 2 + Math.sin(frameTick * .35 + g) * 5;
                    drawRect("rgba(180,235,255,.55)", gx, gy, 7, 2);
                }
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

        // Spielerfigur KAI je nach Zustand (Sprung, Laufanimation, Stand) mit Blinken bei Unverwundbarkeit zeichnen
        if (!(player.invulnerableTimer > 0 && (frameTick >> 2) & 1)) {
            let currentSprite = PLAYER_FRAME_IDLE;
            if (!player.onGround) {
                currentSprite = PLAYER_FRAME_JUMP;
            } else if (player.vx !== 0) {
                const walkIndex = (frameTick >> 2) % PLAYER_WALK_FRAMES.length;
                currentSprite = PLAYER_WALK_FRAMES[walkIndex];
            }
            drawShadow(player.x + 4 - cameraX, player.y + PLAYER_HEIGHT, 12);
            drawSprite(currentSprite, PLAYER_PALETTE, player.x - 1 - cameraX, player.y, 1, player.direction < 0);
        }

        drawFx(cameraX);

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

        const vignette = context.createRadialGradient(160, 90, 70, 160, 90, 200);
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,.38)");
        context.fillStyle = vignette;
        context.fillRect(0, 0, 320, 180);
        context.restore();

        // HUD nur aktualisieren, wenn sich der Anzeigetext geändert hat
        const hudText = "Level " + (currentLevelIndex + 1) + "/" + LEVEL_COUNT + " · " + LEVEL_THEMES[currentLevelIndex].name + " · " + getDiff().label + " · " + "♥".repeat(hearts) + "♡".repeat(Math.max(0, 3 - hearts)) + " · Details " + collectedCount + "/" + collectibles.length + " · Zeit " + formatDuration(levelTimeMs) + " · Score: " + totalScore;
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
        if (keyCode == "KeyM") toggleSound();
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
            totalTimeMs = Math.max(0, totalTimeMs - levelTimeMs);
            startLevel(levelIndex);
        };
        querySelector("#nav").appendChild(button);
    }

    // Ton-Schalter (standardmäßig aus): Button in der Navigation oder Taste M
    const soundButton = document.createElement("button");
    const updateSoundButton = () => {
        soundButton.textContent = sfx.isEnabled() ? "Ton: an" : "Ton: aus";
        soundButton.setAttribute("aria-pressed", sfx.isEnabled() ? "true" : "false")
    };
    const toggleSound = () => {
        sfx.setEnabled(!sfx.isEnabled());
        updateSoundButton()
    };
    soundButton.title = "Soundeffekte und Hintergrundgeräusche an/aus (Taste M)";
    soundButton.style.cssText = "width:auto;min-width:0;padding-left:14px;padding-right:14px;margin-left:12px";
    soundButton.onclick = () => { toggleSound(); soundButton.blur() };
    updateSoundButton();
    querySelector("#nav").appendChild(soundButton);

    // Fixed-Timestep-Loop (~60 Hz Logik-Ticks, entkoppelt von der Monitor-Bildwiederholrate)
    let lastTimestamp = 0,
        accumulatedTimeMs = 0;

    function gameLoop(timestamp) {
        const deltaMs = lastTimestamp ? Math.min(50, timestamp - lastTimestamp) : 0;
        accumulatedTimeMs += deltaMs;
        lastTimestamp = timestamp;
        while (accumulatedTimeMs >= 16.7) {
            if (!isPaused) {
                levelTimeMs += 16.7;
                totalTimeMs += 16.7;
                updateGame();
            }
            accumulatedTimeMs -= 16.7
        }
        renderFrame();
        requestAnimationFrame(gameLoop)
    }

    // Startbildschirm anzeigen und Hauptschleife starten
    showTitleScreen();
    requestAnimationFrame(gameLoop);
})();