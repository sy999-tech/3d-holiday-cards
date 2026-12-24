(function (global) {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;

  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var reverbInput = null;
  var unlocked = false;
  var muted = false;
  var bgmActive = false;
  var currentSongId = 0;
  var schedulerTimer = null;
  var nextNoteTime = 0;
  var currentEventIndex = 0;
  var lastFireworkTime = 0;

  var NOTE_FREQ = {
    R: 0,
    G3: 196.0,
    A3: 220.0,
    B3: 246.94,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    Fs4: 369.99,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    Fs5: 739.99,
    G5: 783.99,
    A5: 880.0,
    B5: 987.77,
    C6: 1046.5,
    D6: 1174.66,
    E6: 1318.51,
    F6: 1396.91,
    Fs6: 1479.98,
    G6: 1567.98,
    A6: 1760.0,
    B6: 1975.53,
    C7: 2093.0,
    D7: 2349.32,
    E7: 2637.02
  };

  // Song 0: We Wish You a Merry Christmas (G major, 3/4, ~110 BPM)
  // Each entry: [beats, melodyNotes[], bassNotes[]]
  var SONG_WE_WISH = {
    bpm: 112,
    events: [
      // Pickup
      [1, ['D5'], []],
      // Bar 1: G | G A G F#
      [1, ['G5'], ['G3', 'B3', 'D4']],
      [0.5, ['G5'], []],
      [0.5, ['A5'], []],
      [0.5, ['G5'], []],
      [0.5, ['Fs5'], []],
      // Bar 2: E | E E
      [1, ['E5'], ['C4', 'E4']],
      [1, ['E5'], ['G4']],
      [1, ['E5'], ['C4']],
      // Bar 3: A | A B A G
      [1, ['A5'], ['A3', 'C4', 'E4']],
      [0.5, ['A5'], []],
      [0.5, ['B5'], []],
      [0.5, ['A5'], []],
      [0.5, ['G5'], []],
      // Bar 4: F# | D D
      [1, ['Fs5'], ['D4', 'Fs4']],
      [1, ['D5'], ['A4']],
      [1, ['D5'], ['D4']],
      // Bar 5: B | B C B A
      [1, ['B5'], ['B3', 'D4', 'G4']],
      [0.5, ['B5'], []],
      [0.5, ['C6'], []],
      [0.5, ['B5'], []],
      [0.5, ['A5'], []],
      // Bar 6: G | E D D
      [1, ['G5'], ['E4', 'G4']],
      [0.5, ['E5'], ['C4']],
      [0.5, ['D5'], []],
      [1, ['D5'], ['G3']],
      // Bar 7: E | A F#
      [1, ['E5'], ['C4', 'G4']],
      [1, ['A5'], ['D4', 'Fs4']],
      [1, ['Fs5'], ['A4']],
      // Bar 8: G (2) | D
      [2, ['G5'], ['G3', 'B3', 'D4']],
      [1, ['D5'], []],
      // Bar 9: G G G
      [1, ['G5'], ['G3', 'B3', 'D4']],
      [1, ['G5'], ['G4']],
      [1, ['G5'], ['B3']],
      // Bar 10: F# (2) | F#
      [2, ['Fs5'], ['D4', 'Fs4', 'A4']],
      [1, ['Fs5'], []],
      // Bar 11: G F# E
      [1, ['G5'], ['E4', 'G4']],
      [1, ['Fs5'], ['B3', 'Fs4']],
      [1, ['E5'], ['C4', 'E4']],
      // Bar 12: D (2) | A
      [2, ['D5'], ['D4', 'Fs4', 'A4']],
      [1, ['A5'], []],
      // Bar 13: B A G
      [1, ['B5'], ['G3', 'D4']],
      [1, ['A5'], ['D4', 'Fs4']],
      [1, ['G5'], ['E4', 'G4']],
      // Bar 14: D6 | D5 D5 D5
      [1, ['D6'], ['B3', 'G4']],
      [0.5, ['D5'], ['G3']],
      [0.5, ['D5'], []],
      [1, ['D5'], ['D4']],
      // Bar 15: E | A F#
      [1, ['E5'], ['C4', 'E4']],
      [1, ['A5'], ['D4', 'Fs4']],
      [1, ['Fs5'], ['A4']],
      // Bar 16: G (3)
      [2.2, ['G5'], ['G3', 'B3', 'D4']],
      [0.8, ['R'], []]
    ]
  };

  // Song 1: Silent Night (C major, 3/4, ~82 BPM)
  var SONG_SILENT_NIGHT = {
    bpm: 84,
    events: [
      // Bar 1: G. A G
      [1.5, ['G5'], ['C4', 'E4']],
      [0.5, ['A5'], ['G4']],
      [1, ['G5'], ['E4']],
      // Bar 2: E (3)
      [1.5, ['E5'], ['C4', 'G4']],
      [1.5, ['R'], ['E4']],
      // Bar 3: G. A G
      [1.5, ['G5'], ['C4', 'E4']],
      [0.5, ['A5'], ['G4']],
      [1, ['G5'], ['E4']],
      // Bar 4: E (3)
      [2.0, ['E5'], ['C4', 'G4']],
      [1.0, ['R'], ['E4']],
      // Bar 5: D6 D6
      [2, ['D6'], ['G3', 'D4', 'G4']],
      [1, ['D6'], ['B3']],
      // Bar 6: B (3)
      [2.2, ['B5'], ['G3', 'D4', 'G4']],
      [0.8, ['R'], ['D4']],
      // Bar 7: C6 C6
      [2, ['C6'], ['C4', 'E4', 'G4']],
      [1, ['C6'], ['E4']],
      // Bar 8: G (3)
      [2.2, ['G5'], ['C4', 'E4', 'G4']],
      [0.8, ['R'], ['G4']],
      // Bar 9: A A
      [2, ['A5'], ['F4', 'A4']],
      [1, ['A5'], ['C4']],
      // Bar 10: C6. B A
      [1.5, ['C6'], ['F4', 'C5']],
      [0.5, ['B5'], ['A4']],
      [1, ['A5'], ['F4']],
      // Bar 11: G. A G
      [1.5, ['G5'], ['C4', 'E4']],
      [0.5, ['A5'], ['G4']],
      [1, ['G5'], ['E4']],
      // Bar 12: E (3)
      [2.2, ['E5'], ['C4', 'G4']],
      [0.8, ['R'], ['E4']],
      // Bar 13: A A
      [2, ['A5'], ['F4', 'A4']],
      [1, ['A5'], ['C4']],
      // Bar 14: C6. B A
      [1.5, ['C6'], ['F4', 'C5']],
      [0.5, ['B5'], ['A4']],
      [1, ['A5'], ['F4']],
      // Bar 15: G. A G
      [1.5, ['G5'], ['C4', 'E4']],
      [0.5, ['A5'], ['G4']],
      [1, ['G5'], ['E4']],
      // Bar 16: E (3)
      [2.2, ['E5'], ['C4', 'G4']],
      [0.8, ['R'], ['E4']],
      // Bar 17: D6 D6
      [2, ['D6'], ['G3', 'B3', 'D4']],
      [1, ['D6'], ['G4']],
      // Bar 18: F6. D6 B5
      [1.5, ['F6'], ['G3', 'B3', 'F4']],
      [0.5, ['D6'], ['D4']],
      [1, ['B5'], ['B3']],
      // Bar 19: C6 (3)
      [2.5, ['C6'], ['C4', 'E4', 'G4']],
      [0.5, ['R'], []],
      // Bar 20: E6 (3)
      [2.5, ['E6'], ['C4', 'G4', 'C5']],
      [0.5, ['R'], []],
      // Bar 21: C6. G E
      [1.5, ['C6'], ['C4', 'E4']],
      [0.5, ['G5'], ['G4']],
      [1, ['E5'], ['E4']],
      // Bar 22: G. F D
      [1.5, ['G5'], ['G3', 'D4']],
      [0.5, ['F5'], ['B3']],
      [1, ['D5'], ['G4']],
      // Bar 23-24: C5 (3) rest
      [3.5, ['C5'], ['C4', 'E4', 'G4']],
      [1.0, ['R'], []]
    ]
  };

  var SONG_LIST = [SONG_WE_WISH, SONG_SILENT_NIGHT];

  function initContext() {
    if (ctx || !AudioCtx) return;
    try {
      ctx = new AudioCtx();
    } catch (err) {
      return;
    }

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.72;
    masterGain.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.72;
    musicGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.85;
    sfxGain.connect(masterGain);

    // Soft stereo feedback delay reverb bus for a delicate music-box shimmer
    reverbInput = ctx.createGain();
    reverbInput.gain.value = 0.28;

    var lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 3200;

    var delayL = ctx.createDelay(0.6);
    var delayR = ctx.createDelay(0.6);
    delayL.delayTime.value = 0.24;
    delayR.delayTime.value = 0.34;

    var fbL = ctx.createGain();
    var fbR = ctx.createGain();
    fbL.gain.value = 0.32;
    fbR.gain.value = 0.28;

    var merger = null;
    if (typeof ctx.createChannelMerger === 'function') {
      merger = ctx.createChannelMerger(2);
      reverbInput.connect(lowpass);
      lowpass.connect(delayL);
      lowpass.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(merger, 0, 0);
      delayR.connect(merger, 0, 1);
      merger.connect(masterGain);
    } else {
      reverbInput.connect(lowpass);
      lowpass.connect(delayL);
      delayL.connect(fbL);
      fbL.connect(delayL);
      delayL.connect(masterGain);
    }
  }

  function playNote(freq, startTime, duration, velocity, dest) {
    if (!ctx || !freq || freq <= 0) return;
    var target = dest || musicGain;
    var vel = velocity == null ? 0.16 : velocity;
    var t0 = Math.max(startTime, ctx.currentTime + 0.005);
    var dur = Math.max(duration, 0.25);

    // Fundamental warm celesta tone
    var osc1 = ctx.createOscillator();
    var gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    gain1.gain.setValueAtTime(0.0001, t0);
    gain1.gain.linearRampToValueAtTime(vel, t0 + 0.006);
    gain1.gain.exponentialRampToValueAtTime(vel * 0.35, t0 + Math.min(0.18, dur * 0.3));
    gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 1.45);
    osc1.connect(gain1);
    gain1.connect(target);
    if (reverbInput) gain1.connect(reverbInput);
    osc1.start(t0);
    osc1.stop(t0 + dur * 1.55);

    // 3rd harmonic sparkle (tine character)
    if (freq < 2200) {
      var osc2 = ctx.createOscillator();
      var gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 3.0, t0);
      gain2.gain.setValueAtTime(0.0001, t0);
      gain2.gain.linearRampToValueAtTime(vel * 0.14, t0 + 0.004);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.28, dur * 0.45));
      osc2.connect(gain2);
      gain2.connect(target);
      osc2.start(t0);
      osc2.stop(t0 + Math.min(0.32, dur * 0.5));
    }

    // Metallic 5.4th overtone click (very subtle)
    if (freq < 1400) {
      var osc3 = ctx.createOscillator();
      var gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 5.4, t0);
      gain3.gain.setValueAtTime(0.0001, t0);
      gain3.gain.linearRampToValueAtTime(vel * 0.06, t0 + 0.002);
      gain3.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
      osc3.connect(gain3);
      gain3.connect(target);
      osc3.start(t0);
      osc3.stop(t0 + 0.11);
    }
  }

  function scheduleLoop() {
    if (!ctx || !bgmActive || ctx.state !== 'running') return;
    var song = SONG_LIST[currentSongId] || SONG_LIST[0];
    var secPerBeat = 60 / song.bpm;
    var horizon = ctx.currentTime + 0.45;

    if (nextNoteTime < ctx.currentTime + 0.05) {
      nextNoteTime = ctx.currentTime + 0.08;
    }

    while (nextNoteTime < horizon) {
      var ev = song.events[currentEventIndex];
      var beats = ev[0];
      var mel = ev[1];
      var bass = ev[2];
      var dur = beats * secPerBeat;

      for (var i = 0; i < mel.length; i++) {
        var f = NOTE_FREQ[mel[i]] || 0;
        if (f > 0) {
          playNote(f, nextNoteTime, Math.max(0.55, dur * 1.35), 0.16, musicGain);
        }
      }
      for (var j = 0; j < bass.length; j++) {
        var bf = NOTE_FREQ[bass[j]] || 0;
        if (bf > 0) {
          playNote(bf, nextNoteTime + j * 0.025, Math.max(0.85, dur * 1.8), 0.065, musicGain);
        }
      }

      nextNoteTime += dur;
      currentEventIndex = (currentEventIndex + 1) % song.events.length;
    }
  }

  function startScheduler() {
    if (schedulerTimer) return;
    schedulerTimer = window.setInterval(scheduleLoop, 120);
  }

  function stopScheduler() {
    if (schedulerTimer) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  function unlock() {
    initContext();
    if (!ctx) return false;
    unlocked = true;
    if (ctx.state === 'suspended' && !muted) {
      var p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
    if (masterGain) {
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.04);
    }
    return true;
  }

  function startBGM(songId) {
    if (songId === 0 || songId === 1) {
      currentSongId = songId;
    }
    unlock();
    if (!ctx) return;
    bgmActive = true;
    currentEventIndex = 0;
    nextNoteTime = ctx.currentTime + 0.25;
    startScheduler();
    scheduleLoop();
  }

  function setSong(songId) {
    var normalized = Number(songId) === 1 ? 1 : 0;
    if (normalized === currentSongId && bgmActive) return;
    currentSongId = normalized;
    currentEventIndex = 0;
    if (ctx) {
      nextNoteTime = ctx.currentTime + 0.12;
      if (bgmActive && !muted) {
        scheduleLoop();
      }
    }
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
    if (!ctx || !masterGain) return muted;
    var now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.05);
    if (!muted && ctx.state === 'suspended') {
      var p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
    if (!muted && bgmActive) {
      nextNoteTime = ctx.currentTime + 0.15;
      startScheduler();
    }
    return muted;
  }

  function toggleMute() {
    if (!unlocked) {
      unlock();
      muted = false;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(0.72, ctx.currentTime, 0.04);
      }
      if (bgmActive) {
        startScheduler();
      }
      return false;
    }
    return setMuted(!muted);
  }

  function playEnvelopeOpen() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime + 0.02;
    var chord = ['C5', 'E5', 'G5', 'B5', 'D6', 'G6'];
    for (var i = 0; i < chord.length; i++) {
      playNote(NOTE_FREQ[chord[i]], now + i * 0.075, 1.3, 0.13, sfxGain);
    }
  }

  function playStarIgnite() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime + 0.02;
    var chord = ['G5', 'B5', 'D6', 'Fs6', 'A6'];
    for (var i = 0; i < chord.length; i++) {
      playNote(NOTE_FREQ[chord[i]], now + i * 0.05, 1.85, 0.1, sfxGain);
    }
  }

  function playFirework() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var nowMs = Date.now();
    if (nowMs - lastFireworkTime < 90) return;
    lastFireworkTime = nowMs;

    var pool = ['G6', 'A6', 'C7', 'D7', 'E7'];
    var pick1 = pool[Math.floor(Math.random() * pool.length)];
    var pick2 = pool[Math.floor(Math.random() * pool.length)];
    var now = ctx.currentTime + 0.01;
    playNote(NOTE_FREQ[pick1], now, 0.55, 0.085, sfxGain);
    playNote(NOTE_FREQ[pick2], now + 0.055, 0.48, 0.055, sfxGain);
  }

  function playCardOpen() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime + 0.01;
    playNote(NOTE_FREQ.E5, now, 0.9, 0.11, sfxGain);
    playNote(NOTE_FREQ.B5, now + 0.11, 1.15, 0.1, sfxGain);
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx || !unlocked) return;
    if (document.hidden) {
      stopScheduler();
      if (ctx.state === 'running') {
        var sp = ctx.suspend();
        if (sp && typeof sp.catch === 'function') sp.catch(function () {});
      }
    } else if (!muted) {
      var rp = ctx.resume();
      if (rp && typeof rp.then === 'function') {
        rp.then(function () {
          if (bgmActive) {
            nextNoteTime = ctx.currentTime + 0.15;
            startScheduler();
          }
        }).catch(function () {});
      }
    }
  });

  global.FestiveAudio = {
    unlock: unlock,
    startBGM: startBGM,
    setSong: setSong,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: function () { return muted; },
    getSongId: function () { return currentSongId; },
    playEnvelopeOpen: playEnvelopeOpen,
    playStarIgnite: playStarIgnite,
    playFirework: playFirework,
    playCardOpen: playCardOpen
  };
})(window);
