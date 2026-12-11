/* audio.js – 8-Bit-Soundeffekte und Hintergrund-Atmosphäre (rein synthetisch per Web Audio, standardmäßig AUS).
   Muss VOR script.js geladen werden. Stellt window.KMW.createAudio({ getPlayerX }) bereit. */
(() => {
    window.KMW = window.KMW || {};
    window.KMW.createAudio = ({ getPlayerX }) => {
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
            // Kombo: mit jeder Stufe eine Terz höher, ab x5 mit Glitzer
            combo2: () => arpeggio("square", [523, 659], .05, .08, .09),
            combo3: () => arpeggio("square", [587, 740, 880], .045, .08, .09),
            combo4: () => arpeggio("square", [659, 831, 988, 1319], .04, .08, .1),
            combo5: () => { arpeggio("square", [784, 988, 1175, 1568, 1976], .035, .09, .1); noise(.25, .05, "highpass", 6000, 6000, .12) },
            zip: () => { noise(.35, .06, "bandpass", 2400, 900, .1); tone("square", 520, 760, .12, .05) },
            slide: () => noise(.22, .07, "lowpass", 1800, 500),
            roll: () => { noise(.15, .06, "lowpass", 900, 300); tone("triangle", 220, 160, .12, .06) },
            poundStart: () => tone("square", 880, 300, .12, .07),
            pound: () => { noise(.3, .16, "lowpass", 700, 80); tone("sine", 110, 40, .25, .18) },
            zap: () => { tone("sawtooth", 1400, 200, .2, .08); noise(.12, .05, "highpass", 4000, 2000) },
            crack: () => { noise(.2, .12, "highpass", 2500, 800); tone("square", 140, 60, .15, .08) },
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
                const distance = Math.abs(worldX - getPlayerX());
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
            },
            // 8 Bonus Faultierhaus: Tropenhalle mit Nebelduschen, Wassertropfen und fernen Vögeln
            () => {
                loopNoise("bandpass", 650, .07, .1, 120);
                hum("sine", 64, .03, .2);
                schedule(.8, 2.6, () => { const f = pick([1500, 1800, 2200]); tone("sine", f, f * .6, .07, .035, 0, ambienceGain) });
                schedule(5, 11, () => noise(1.2, .05, "highpass", 4000, 6500, 0, ambienceGain));
                schedule(4, 9, () => { const f = pick([2093, 2349, 2794]); arpeggio("sine", [f, f * 1.26, f * 1.12], .07, .09, .03, 0, ambienceGain) });
                schedule(20, 38, () => { tone("sawtooth", 180, 110, .7, .03, 0, ambienceGain) })
            },
            // 9 Geheimlevel Protest: Stimmengewirr, Trommel, Trillerpfeifen, Applaus und Megafon
            () => {
                loopNoise("bandpass", 520, .06, .12, 150);
                hum("sine", 55, .03, .5);
                schedule(.45, .6, () => tone("sine", 110, 55, .12, .07, 0, ambienceGain));
                schedule(6, 12, () => { tone("square", 3200, 3000, .5, .02, 0, ambienceGain); tone("square", 3400, 3100, .4, .015, .08, ambienceGain) });
                schedule(9, 16, () => noise(1.1, .06, "bandpass", 1800, 900, 0, ambienceGain));
                schedule(12, 22, () => { for (let i = 0; i < 3; i++) tone("sawtooth", 300 + i * 20, 240, .3, .025, i * .45, ambienceGain) })
            },
            // 10 Weihnachtsmarkt East Side: leises Stimmengewirr, Glöckchen, Schlittenglocken und eine Spieluhr-Melodie
            () => {
                loopNoise("bandpass", 480, .05, .1, 130);
                hum("sine", 60, .02, .3);
                schedule(.9, 2.4, () => { const f = pick([2093, 2637, 3136]); tone("sine", f, f, .25, .03, 0, ambienceGain) });
                schedule(2.5, 4.5, () => { for (let k = 0; k < 4; k++) tone("sine", 2800 + k * 120, 2800 + k * 120, .08, .02, k * .09, ambienceGain) });
                schedule(14, 24, () => arpeggio("triangle", [784, 880, 988, 784, 1047, 988, 880, 784], .26, .3, .04, 0, ambienceGain))
            },
            // 11 Fastnachtsumzug: Stimmengewirr, Tuba-Marsch, Trommelwirbel, Fanfare und Schellen
            () => {
                loopNoise("bandpass", 520, .05, .12, 140);
                schedule(.45, .6, () => tone("square", 98, 98, .12, .03, 0, ambienceGain));
                schedule(.9, 1.2, () => noise(.05, .03, "highpass", 3000, 2500, 0, ambienceGain));
                schedule(2, 4, () => { for (let k = 0; k < 3; k++) tone("sine", 2600 + k * 140, 2600 + k * 140, .06, .02, k * .07, ambienceGain) });
                schedule(9, 15, () => arpeggio("square", [523, 659, 784, 1047, 784, 1047], .12, .16, .03, 0, ambienceGain))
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
    };
})();