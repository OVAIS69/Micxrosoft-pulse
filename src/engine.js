/*
 * PulseFX — real-time Web Audio processing graph.
 *
 * Signal flow:
 *
 *   source ──► input ──┬─► dryGain ──────────────────────────────────┐
 *                      │                                             ▼
 *                      └─► EQ (10 bands) ─► Bass ─► Clarity ─► M/S   busGain ─► master ─► out
 *                                                          widen      ▲
 *                                                             │       │
 *                                                             ▼       │
 *                                              Dynamic Boost ─► Limiter ─► wetGain
 *                                                   │
 *                                                   └─► Ambience send ─► Convolver ─► Limiter
 *
 * The dry/wet crossfade gives a click-free bypass and keeps audio flowing
 * even when the enhancer is switched off.
 */
(function () {
  'use strict';

  const { EQ_FREQUENCIES } = window.PulsePresets;

  const SMOOTH_TC = 0.025;
  const BYPASS_TC = 0.015;
  const EQ_MIN = -12;
  const EQ_MAX = 12;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function makeImpulseResponse(ctx, seconds, decay) {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * seconds));
    const buffer = ctx.createBuffer(2, length, sampleRate);
    let seed = 0x1a2b3c4d;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const attack = Math.min(1, i / 240);
        // Decaying noise: a smooth diffuse tail with no harsh early spikes.
        const envelope = Math.pow(1 - t, 2.1) * Math.exp(-t * decay) * attack;
        data[i] = random() * envelope;
      }
    }
    return buffer;
  }

  class PulseEngine {
    constructor() {
      this.ctx = null;
      this.nodes = null;
      this.mediaSource = null;
      this.streamSource = null;

      this.eqValues = EQ_FREQUENCIES.map(() => 0);
      this.effects = { bass: 0, clarity: 0, ambience: 0, surround: 0, dynamic: 0 };
      this.volume = 0.85;
      this.enabled = true;

      this._freqData = null;
      this._timeData = null;
    }

    init() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.ctx = ctx;
      this.nodes = this._buildGraph(ctx);
      this._freqData = new Uint8Array(this.nodes.analyser.frequencyBinCount);
      this._timeData = new Uint8Array(this.nodes.analyser.fftSize);
      this._applyAll(true);
      return ctx;
    }

    async resume() {
      this.init();
      if (this.ctx.state !== 'running') {
        try {
          await this.ctx.resume();
        } catch (_) {
          /* ignore — a later user gesture will resume it */
        }
      }
      return this.ctx.state;
    }

    // ---------------------------------------------------------------- graph

    _buildGraph(ctx) {
      const gain = (value = 1) => {
        const node = ctx.createGain();
        node.gain.value = value;
        return node;
      };

      const input = gain(1);
      const dryGain = gain(0);
      const wetGain = gain(1);
      const busGain = gain(1);
      const masterGain = gain(this.volume);

      // 10-band graphic EQ --------------------------------------------------
      const eqFilters = EQ_FREQUENCIES.map((freq, index) => {
        let type = 'peaking';
        if (index === 0) type = 'lowshelf';
        else if (index === EQ_FREQUENCIES.length - 1) type = 'highshelf';
        const filter = ctx.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = freq;
        filter.Q.value = 1.1;
        filter.gain.value = 0;
        return filter;
      });

      // Bass boost ----------------------------------------------------------
      const bassFilter = ctx.createBiquadFilter();
      bassFilter.type = 'lowshelf';
      bassFilter.frequency.value = 110;
      bassFilter.gain.value = 0;

      // Clarity: presence + air --------------------------------------------
      const clarityPeak = ctx.createBiquadFilter();
      clarityPeak.type = 'peaking';
      clarityPeak.frequency.value = 2600;
      clarityPeak.Q.value = 0.9;
      clarityPeak.gain.value = 0;

      const clarityAir = ctx.createBiquadFilter();
      clarityAir.type = 'highshelf';
      clarityAir.frequency.value = 7500;
      clarityAir.gain.value = 0;

      // Surround: mid/side stereo widening ---------------------------------
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      const midFromL = gain(0.5);
      const midFromR = gain(0.5);
      const mid = gain(1);
      const sideFromL = gain(0.5);
      const sideFromR = gain(-0.5);
      const sideGain = gain(1); // widened by the Surround slider
      const sideInv = gain(-1);
      const outL = gain(1);
      const outR = gain(1);

      splitter.connect(midFromL, 0);
      splitter.connect(midFromR, 1);
      midFromL.connect(mid);
      midFromR.connect(mid);
      splitter.connect(sideFromL, 0);
      splitter.connect(sideFromR, 1);
      sideFromL.connect(sideGain);
      sideFromR.connect(sideGain);

      mid.connect(outL);
      mid.connect(outR);
      sideGain.connect(outL);
      sideGain.connect(sideInv);
      sideInv.connect(outR);
      outL.connect(merger, 0, 0);
      outR.connect(merger, 0, 1);

      // Dynamic boost: gentle compressor + makeup gain ---------------------
      const dynComp = ctx.createDynamicsCompressor();
      dynComp.threshold.value = 0;
      dynComp.knee.value = 0;
      dynComp.ratio.value = 1;
      dynComp.attack.value = 0.006;
      dynComp.release.value = 0.22;
      const dynMakeup = gain(1);

      // Ambience: convolution reverb fed from a send ------------------------
      const ambSend = gain(0);
      const convolver = ctx.createConvolver();
      convolver.normalize = true;
      convolver.buffer = makeImpulseResponse(ctx, 2.0, 3.0);
      const ambReturn = gain(1);

      // Brick-wall-ish limiter ---------------------------------------------
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.5;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.1;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.82;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -12;

      // Wire it up ----------------------------------------------------------
      input.connect(dryGain);
      dryGain.connect(busGain);

      let cursor = input;
      for (const filter of eqFilters) {
        cursor.connect(filter);
        cursor = filter;
      }
      cursor.connect(bassFilter);
      bassFilter.connect(clarityPeak);
      clarityPeak.connect(clarityAir);
      clarityAir.connect(splitter);

      merger.connect(dynComp);
      dynComp.connect(dynMakeup);

      dynMakeup.connect(limiter);
      dynMakeup.connect(ambSend);
      ambSend.connect(convolver);
      convolver.connect(ambReturn);
      ambReturn.connect(limiter);

      limiter.connect(wetGain);
      wetGain.connect(busGain);

      busGain.connect(masterGain);
      masterGain.connect(analyser);
      masterGain.connect(ctx.destination);

      return {
        input,
        dryGain,
        wetGain,
        eqFilters,
        bassFilter,
        clarityPeak,
        clarityAir,
        sideGain,
        dynComp,
        dynMakeup,
        ambSend,
        convolver,
        ambReturn,
        limiter,
        busGain,
        masterGain,
        analyser,
      };
    }

    _setParam(param, value, immediate, tc = SMOOTH_TC) {
      if (!this.ctx || !param) return;
      const now = this.ctx.currentTime;
      if (immediate) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(value, now);
      } else {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(value, now, tc);
      }
    }

    _applyAll(immediate) {
      if (!this.ctx) return;
      this.eqValues.forEach((db, i) => {
        this._setParam(this.nodes.eqFilters[i].gain, db, immediate);
      });
      Object.keys(this.effects).forEach((key) => this._applyEffect(key, immediate));
      this._setParam(this.nodes.masterGain.gain, this.volume, immediate);
      this._applyBypass(immediate);
    }

    _applyBypass(immediate) {
      if (!this.ctx) return;
      const on = this.enabled;
      this._setParam(this.nodes.wetGain.gain, on ? 1 : 0, immediate, BYPASS_TC);
      this._setParam(this.nodes.dryGain.gain, on ? 0 : 1, immediate, BYPASS_TC);
    }

    _applyEffect(key, immediate) {
      if (!this.ctx || !this.nodes) return;
      const v = clamp(Number(this.effects[key]) || 0, 0, 100) / 100;
      switch (key) {
        case 'bass': {
          // Up to +16 dB low shelf around 110 Hz.
          this._setParam(this.nodes.bassFilter.gain, v * 16, immediate);
          break;
        }
        case 'clarity': {
          // Presence bump (+9 dB @ 2.6 kHz) + air shelf (+4.5 dB @ 7.5 kHz).
          this._setParam(this.nodes.clarityPeak.gain, v * 9, immediate);
          this._setParam(this.nodes.clarityAir.gain, v * 4.5, immediate);
          break;
        }
        case 'ambience': {
          this._setParam(this.nodes.ambSend.gain, v * 0.5, immediate);
          break;
        }
        case 'surround': {
          // Side gain 1 = unchanged, up to 2.6 = wide stereo image.
          this._setParam(this.nodes.sideGain.gain, 1 + v * 1.6, immediate);
          break;
        }
        case 'dynamic': {
          const comp = this.nodes.dynComp;
          this._setParam(comp.threshold, -v * 32, immediate);
          this._setParam(comp.ratio, 1 + v * 5, immediate);
          this._setParam(comp.knee, v > 0.001 ? 14 : 0, immediate);
          const makeup = Math.pow(10, (v * 4.5) / 20);
          this._setParam(this.nodes.dynMakeup.gain, makeup, immediate);
          break;
        }
        default:
          break;
      }
    }

    async setOutputDevice(deviceId) {
      this.init();
      const target = deviceId || 'default';
      if (typeof this.ctx.setSinkId !== 'function') {
        if (target === 'default') return this.ctx.sinkId || 'default';
        throw new Error('This version of Chromium cannot route audio to a specific output device.');
      }
      await this.ctx.setSinkId(target);
      return this.ctx.sinkId;
    }

    // ------------------------------------------------------------- controls

    setEnabled(enabled, immediate = false) {
      this.enabled = Boolean(enabled);
      this._applyBypass(immediate);
    }

    setVolume(volume, immediate = false) {
      this.volume = clamp(Number(volume) || 0, 0, 1);
      if (!this.ctx) return;
      this._setParam(this.nodes.masterGain.gain, this.volume, immediate);
    }

    setEqBand(index, db, immediate = false) {
      if (index < 0 || index >= this.eqValues.length) return;
      const value = clamp(Number(db) || 0, EQ_MIN, EQ_MAX);
      this.eqValues[index] = value;
      if (!this.ctx) return;
      this._setParam(this.nodes.eqFilters[index].gain, value, immediate);
    }

    setEq(values, immediate = false) {
      if (!Array.isArray(values)) return;
      for (let i = 0; i < this.eqValues.length; i++) {
        this.setEqBand(i, Number(values[i]) || 0, immediate);
      }
    }

    setEffect(key, value, immediate = false) {
      if (!(key in this.effects)) return;
      this.effects[key] = clamp(Number(value) || 0, 0, 100);
      this._applyEffect(key, immediate);
    }

    setEffects(effects, immediate = false) {
      if (!effects || typeof effects !== 'object') return;
      Object.keys(this.effects).forEach((key) => {
        if (typeof effects[key] === 'number') this.setEffect(key, effects[key], immediate);
      });
    }

    applySnapshot(snapshot, immediate = false) {
      if (!snapshot) return;
      if (Array.isArray(snapshot.eq)) this.setEq(snapshot.eq, immediate);
      if (snapshot.effects) this.setEffects(snapshot.effects, immediate);
    }

    // -------------------------------------------------------------- sources

    connectMediaElement(element) {
      this.init();
      if (!this.mediaSource) {
        this.mediaSource = this.ctx.createMediaElementSource(element);
      }
      try {
        this.mediaSource.disconnect();
      } catch (_) {
        /* not connected yet */
      }
      this.mediaSource.connect(this.nodes.input);
    }

    connectStream(stream) {
      this.init();
      this.disconnectStream();
      this.streamSource = this.ctx.createMediaStreamSource(stream);
      this.streamSource.connect(this.nodes.input);
    }

    disconnectStream() {
      if (this.streamSource) {
        try {
          this.streamSource.disconnect();
        } catch (_) {
          /* already disconnected */
        }
        this.streamSource = null;
      }
    }

    // ------------------------------------------------------------ analysis

    getSpectrum() {
      if (!this.ctx || !this.nodes) return null;
      this.nodes.analyser.getByteFrequencyData(this._freqData);
      return this._freqData;
    }

    getPeakLevel() {
      if (!this.ctx || !this.nodes) return 0;
      this.nodes.analyser.getByteTimeDomainData(this._timeData);
      let peak = 0;
      for (let i = 0; i < this._timeData.length; i += 8) {
        const v = Math.abs(this._timeData[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      return peak;
    }

    getDebugState() {
      const n = this.nodes;
      const round = (v) => Math.round(v * 100) / 100;
      if (!this.ctx || !n) {
        return { initialized: false, enabled: this.enabled };
      }
      return {
        initialized: true,
        state: this.ctx.state,
        sampleRate: this.ctx.sampleRate,
        enabled: this.enabled,
        wet: round(n.wetGain.gain.value),
        dry: round(n.dryGain.gain.value),
        eq: n.eqFilters.map((f) => round(f.gain.value)),
        bass: round(n.bassFilter.gain.value),
        clarityPeak: round(n.clarityPeak.gain.value),
        clarityAir: round(n.clarityAir.gain.value),
        ambience: round(n.ambSend.gain.value),
        sideGain: round(n.sideGain.gain.value),
        dynThreshold: round(n.dynComp.threshold.value),
        dynRatio: round(n.dynComp.ratio.value),
        dynMakeup: round(n.dynMakeup.gain.value),
        master: round(n.masterGain.gain.value),
      };
    }
  }

  window.PulseEngine = PulseEngine;
})();
