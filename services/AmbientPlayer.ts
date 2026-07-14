/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type EnvironmentPreset = 'forest' | 'ocean' | 'city';
export type SynthWaveform = 'preset' | 'triangle' | 'sine' | 'sawtooth' | 'square';

class AmbientPlayer {
  private ctx: AudioContext | null = null;
  private mainGain: GainNode | null = null;
  private isPlaying: boolean = false;
  private timerId: any = null;
  private activeNodes: { osc: OscillatorNode; gain: GainNode }[] = [];
  private chordIndex = 0;
  private preset: EnvironmentPreset = 'forest';

  // Customizable Music Options
  private volume: number = 0.5; // 0.0 to 1.0
  private customWaveform: SynthWaveform = 'preset';
  private chordDuration: number = 7; // 4 to 15 seconds
  private enableChords: boolean = true;
  private enableAmbience: boolean = true;
  private enableMelody: boolean = true;

  // Soundscapes customizable intensities
  private windIntensity: number = 0.5; // 0.0 to 1.0
  private waveIntensity: number = 0.5; // 0.0 to 1.0
  private cityNoiseIntensity: number = 0.5; // 0.0 to 1.0

  // Sub-generator trackers
  private forestTimerId: any = null;
  private forestWindSource: AudioBufferSourceNode | null = null;
  private forestWindGain: GainNode | null = null;
  private forestWindFilter: BiquadFilterNode | null = null;
  private forestWindTimerId: any = null;
  
  private oceanTimerId: any = null;
  private oceanWaveSource: AudioBufferSourceNode | null = null;
  private oceanWaveGain: GainNode | null = null;
  private oceanBreezeSource: AudioBufferSourceNode | null = null;
  private oceanBreezeGain: GainNode | null = null;
  private oceanBreezeFilter: BiquadFilterNode | null = null;
  private oceanBreezeTimerId: any = null;

  private cityTimerId: any = null;
  private cityHumOsc1: OscillatorNode | null = null;
  private cityHumOsc2: OscillatorNode | null = null;
  private cityHumGain: GainNode | null = null;
  private cityStreetSource: AudioBufferSourceNode | null = null;
  private cityStreetGain: GainNode | null = null;
  private cityStreetFilter: BiquadFilterNode | null = null;
  private cityStreetTimerId: any = null;
  private cityAmbientFxTimerId: any = null;

  // 1. Soothing Forest Chord Progression: Cmaj9, Am9, Fmaj7, G6 (Warm, grounded)
  private forestChords = [
    [130.81, 196.00, 261.63, 329.63, 392.00, 493.88], // C3, G3, C4, E4, G4, B4
    [110.00, 164.81, 220.00, 261.63, 329.63, 392.00], // A2, E3, A3, C4, E4, G4
    [87.31, 130.81, 174.61, 220.00, 261.63, 329.63],  // F2, C3, F3, A3, C4, E4
    [98.00, 146.83, 196.00, 246.94, 293.66, 392.00]   // G2, D3, G3, B3, D4, G4
  ];

  // 2. Serene Ocean Chord Progression: Suspended, drifting maj7/add9 harmonies
  private oceanChords = [
    [130.81, 196.00, 293.66, 329.63, 392.00, 587.33], // C3, G3, D4, E4, G4, D5 (Cmaj9)
    [98.00, 146.83, 220.00, 293.66, 349.23, 392.00],  // G2, D3, A3, D4, F4, G4 (G7sus4)
    [87.31, 130.81, 174.61, 220.00, 329.63, 392.00],  // F2, C3, F3, A3, E4, G4 (Fmaj9)
    [116.54, 174.61, 233.08, 293.66, 349.23, 440.00]  // Bb2, F3, Bb3, D4, F4, A4 (Bbmaj9)
  ];

  // 3. Cyberpunk City Chord Progression: Retro-futuristic, cozy synth-wave chords
  private cityChords = [
    [110.00, 164.81, 220.00, 277.18, 329.63, 440.00], // A2, E3, A3, C#4, E4, A4 (Amajor)
    [116.54, 174.61, 233.08, 293.66, 349.23, 440.00], // Bb2, F3, Bb3, D4, F4, A4 (Bbmaj7)
    [130.81, 196.00, 246.94, 293.66, 392.00, 493.88], // C3, G3, B3, D4, G4, B4 (Cmaj9)
    [98.00, 146.83, 196.00, 261.63, 293.66, 392.00]   // G2, D3, G3, C4, D4, G4 (G7sus)
  ];

  // --- Getters & Setters ---
  public getPreset(): EnvironmentPreset {
    return this.preset;
  }

  public setPreset(newPreset: EnvironmentPreset) {
    if (this.preset === newPreset) return;
    
    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.clearBackgroundOnly();
    }
    
    this.preset = newPreset;
    
    if (wasPlaying) {
      this.startBackgroundSoundscapes();
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.isPlaying && this.ctx && this.mainGain) {
      const now = this.ctx.currentTime;
      this.mainGain.gain.setValueAtTime(this.mainGain.gain.value, now);
      this.mainGain.gain.linearRampToValueAtTime(this.volume * 0.24, now + 0.15);
    }
  }

  public getCustomWaveform(): SynthWaveform {
    return this.customWaveform;
  }

  public setCustomWaveform(w: SynthWaveform) {
    this.customWaveform = w;
  }

  public getChordDuration(): number {
    return this.chordDuration;
  }

  public setChordDuration(d: number) {
    this.chordDuration = Math.max(4, Math.min(15, d));
  }

  public getEnableChords(): boolean {
    return this.enableChords;
  }

  public setEnableChords(val: boolean) {
    this.enableChords = val;
  }

  public getEnableAmbience(): boolean {
    return this.enableAmbience;
  }

  public setEnableAmbience(val: boolean) {
    const prev = this.enableAmbience;
    this.enableAmbience = val;
    if (this.isPlaying) {
      if (!val && prev) {
        this.clearBackgroundOnly();
      } else if (val && !prev) {
        this.startBackgroundSoundscapes();
      }
    }
  }

  public getEnableMelody(): boolean {
    return this.enableMelody;
  }

  public setEnableMelody(val: boolean) {
    this.enableMelody = val;
  }

  public getWindIntensity(): number {
    return this.windIntensity;
  }

  public setWindIntensity(val: number) {
    this.windIntensity = Math.max(0, Math.min(1, val));
    if (this.isPlaying && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.forestWindGain) {
        this.forestWindGain.gain.setValueAtTime(this.forestWindGain.gain.value, now);
        this.forestWindGain.gain.linearRampToValueAtTime(this.windIntensity * 0.015, now + 0.5);
      }
      if (this.oceanBreezeGain) {
        this.oceanBreezeGain.gain.setValueAtTime(this.oceanBreezeGain.gain.value, now);
        this.oceanBreezeGain.gain.linearRampToValueAtTime(this.windIntensity * 0.008, now + 0.5);
      }
    }
  }

  public getWaveIntensity(): number {
    return this.waveIntensity;
  }

  public setWaveIntensity(val: number) {
    this.waveIntensity = Math.max(0, Math.min(1, val));
    if (this.isPlaying && this.ctx && this.oceanWaveGain) {
      const now = this.ctx.currentTime;
      this.oceanWaveGain.gain.setValueAtTime(this.oceanWaveGain.gain.value, now);
      // Sweeping handles the exact volume, but we change its base scaling level here
      this.oceanWaveGain.gain.linearRampToValueAtTime(0.008 * this.waveIntensity, now + 0.5);
    }
  }

  public getCityNoiseIntensity(): number {
    return this.cityNoiseIntensity;
  }

  public setCityNoiseIntensity(val: number) {
    this.cityNoiseIntensity = Math.max(0, Math.min(1, val));
    if (this.isPlaying && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.cityHumGain) {
        this.cityHumGain.gain.setValueAtTime(this.cityHumGain.gain.value, now);
        this.cityHumGain.gain.linearRampToValueAtTime(this.cityNoiseIntensity * 0.005, now + 0.5);
      }
      if (this.cityStreetGain) {
        this.cityStreetGain.gain.setValueAtTime(this.cityStreetGain.gain.value, now);
        this.cityStreetGain.gain.linearRampToValueAtTime(this.cityNoiseIntensity * 0.008, now + 0.5);
      }
    }
  }

  private getCurrentChords() {
    switch (this.preset) {
      case 'ocean': return this.oceanChords;
      case 'city': return this.cityChords;
      case 'forest':
      default:
        return this.forestChords;
    }
  }

  public start() {
    if (this.isPlaying) return;

    // Lazy initialization of AudioContext to satisfy browser autoplay policies
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    this.mainGain = this.ctx.createGain();
    
    // Smooth fade in
    const targetGain = this.volume * 0.24;
    this.mainGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.mainGain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 2.0);
    this.mainGain.connect(this.ctx.destination);

    this.chordIndex = 0;
    this.playNextChord();

    // Start background soundscapes based on active environment preset
    this.startBackgroundSoundscapes();
  }

  private playNextChord() {
    if (!this.isPlaying || !this.ctx || !this.mainGain) return;

    const chordsList = this.getCurrentChords();
    const chord = chordsList[this.chordIndex];
    const now = this.ctx.currentTime;
    const duration = this.chordDuration;
    const attack = duration * 0.35;
    const release = duration * 0.45;

    // Trigger each note in the chord
    if (this.enableChords) {
      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.mainGain) return;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        // Soft triangle/sawtooth blend depending on environment or user selection
        if (this.customWaveform !== 'preset') {
          osc.type = this.customWaveform;
        } else if (this.preset === 'city') {
          osc.type = 'sawtooth';
        } else {
          osc.type = 'triangle';
        }

        if (osc.type === 'sawtooth') {
          // Retro cyberpunk: warm lowpass filtered sawtooth
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(550, now);
          osc.connect(filter);
          filter.connect(gainNode);
        } else {
          osc.connect(gainNode);
        }
        
        // Detune slightly for stereo-chorus lushness
        const detuneAmount = (Math.random() - 0.5) * 8;
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detuneAmount, now);

        gainNode.gain.setValueAtTime(0, now);
        
        // Stagger note entries slightly
        const noteDelay = idx * 0.15;
        const maxVolume = osc.type === 'sawtooth' ? 0.015 : 0.03;
        gainNode.gain.linearRampToValueAtTime(maxVolume, now + noteDelay + attack);
        gainNode.gain.setValueAtTime(maxVolume, now + duration - release);
        gainNode.gain.linearRampToValueAtTime(0, now + duration);

        gainNode.connect(this.mainGain);

        osc.start(now);
        osc.stop(now + duration);

        this.activeNodes.push({ osc, gain: gainNode });
      });
    }

    // Clean up nodes after chord finishes
    setTimeout(() => {
      this.activeNodes = this.activeNodes.filter(n => {
        try {
          n.osc.disconnect();
          n.gain.disconnect();
        } catch (e) {}
        return false;
      });
    }, duration * 1000);

    this.chordIndex = (this.chordIndex + 1) % chordsList.length;
    // 2s overlap for seamless crossfading
    const nextChordDelay = Math.max(1, duration - 2);
    this.timerId = setTimeout(() => this.playNextChord(), nextChordDelay * 1000);
  }

  private startBackgroundSoundscapes() {
    if (!this.isPlaying || !this.ctx || !this.mainGain || !this.enableAmbience) return;

    if (this.preset === 'forest') {
      // Start procedural bird calls & whispering wind
      this.playBirdChirp();
      this.initForestWind();
    } else if (this.preset === 'ocean') {
      // Start procedural rolling waves & sea breeze
      this.initOceanWaves();
      this.initOceanBreeze();
    } else if (this.preset === 'city') {
      // Start procedural neon hum, cyberpunk street rumble, chimes & city FX
      this.initCityHum();
      this.playCityChime();
      this.initCityStreets();
      this.playCityAmbientFx();
    }
  }

  // --- GENERAL PROCEDURAL NOISE BUFFER ---
  private createNoiseBuffer(durationSeconds = 2): AudioBuffer {
    if (!this.ctx) throw new Error("AudioContext is not initialized");
    const bufferSize = durationSeconds * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Pink noise filter parameters
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.1; // normalise volume
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // --- FOREST SUB-GENERATORS ---
  private playBirdChirp() {
    if (!this.isPlaying || !this.ctx || !this.mainGain || this.preset !== 'forest' || !this.enableAmbience) return;
    
    if (this.enableMelody) {
      const now = this.ctx.currentTime;
      const duration = 0.12 + Math.random() * 0.12;
      
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      
      osc.type = 'sine';
      const startFreq = 1400 + Math.random() * 600;
      const endFreq = startFreq + 900 + Math.random() * 500;
      
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.004, now + 0.02); // quiet, atmospheric chirp
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      
      osc.connect(gainNode);
      gainNode.connect(this.mainGain);
      
      osc.start(now);
      osc.stop(now + duration + 0.1);
    }
    
    const nextChirpDelay = 4000 + Math.random() * 6000;
    this.forestTimerId = setTimeout(() => this.playBirdChirp(), nextChirpDelay);
  }

  private initForestWind() {
    if (!this.ctx || !this.mainGain) return;

    try {
      const noiseBuffer = this.createNoiseBuffer(2);
      this.forestWindSource = this.ctx.createBufferSource();
      this.forestWindSource.buffer = noiseBuffer;
      this.forestWindSource.loop = true;

      this.forestWindFilter = this.ctx.createBiquadFilter();
      this.forestWindFilter.type = 'lowpass';
      this.forestWindFilter.frequency.setValueAtTime(320, this.ctx.currentTime);
      this.forestWindFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

      this.forestWindGain = this.ctx.createGain();
      this.forestWindGain.gain.setValueAtTime(this.windIntensity * 0.012, this.ctx.currentTime);

      this.forestWindSource.connect(this.forestWindFilter);
      this.forestWindFilter.connect(this.forestWindGain);
      this.forestWindGain.connect(this.mainGain);

      this.forestWindSource.start(0);
      this.sweepForestWind();
    } catch (e) {
      console.error("Failed to initialize forest wind sound:", e);
    }
  }

  private sweepForestWind() {
    if (!this.isPlaying || !this.ctx || !this.forestWindFilter || !this.forestWindGain || this.preset !== 'forest' || !this.enableAmbience) return;

    const now = this.ctx.currentTime;
    const period = 5 + Math.random() * 4; // 5 to 9 seconds sweep period

    const targetFreq = 200 + Math.random() * 380; // 200Hz to 580Hz
    const targetGain = (0.01 + Math.random() * 0.018) * this.windIntensity;

    this.forestWindFilter.frequency.setValueAtTime(this.forestWindFilter.frequency.value, now);
    this.forestWindFilter.frequency.exponentialRampToValueAtTime(targetFreq, now + period * 0.5);

    this.forestWindGain.gain.setValueAtTime(this.forestWindGain.gain.value, now);
    this.forestWindGain.gain.linearRampToValueAtTime(targetGain, now + period * 0.5);
    this.forestWindGain.gain.linearRampToValueAtTime(0.005 * this.windIntensity, now + period);

    this.forestWindTimerId = setTimeout(() => this.sweepForestWind(), period * 1000);
  }

  // --- OCEAN SUB-GENERATORS ---
  private initOceanWaves() {
    if (!this.ctx || !this.mainGain) return;

    try {
      const bufferSize = 2 * this.ctx.sampleRate;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      
      // Generate pink-tinted random noise
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.11; // normalise volume
        b6 = white * 0.115926;
      }

      this.oceanWaveSource = this.ctx.createBufferSource();
      this.oceanWaveSource.buffer = noiseBuffer;
      this.oceanWaveSource.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, this.ctx.currentTime);

      this.oceanWaveGain = this.ctx.createGain();
      this.oceanWaveGain.gain.setValueAtTime(0.008 * this.waveIntensity, this.ctx.currentTime);

      this.oceanWaveSource.connect(filter);
      filter.connect(this.oceanWaveGain);
      this.oceanWaveGain.connect(this.mainGain);

      this.oceanWaveSource.start(0);
      this.sweepOceanWaves();
    } catch (e) {
      console.error("Failed to initialize ocean waves sound:", e);
    }
  }

  private sweepOceanWaves() {
    if (!this.isPlaying || !this.ctx || !this.oceanWaveGain || this.preset !== 'ocean' || !this.enableAmbience) return;

    const now = this.ctx.currentTime;
    const period = 7 + Math.random() * 3; // 7 to 10 seconds per wave loop

    this.oceanWaveGain.gain.setValueAtTime(this.oceanWaveGain.gain.value, now);
    // Smooth swell up scaled by waveIntensity
    const maxSwell = 0.038 * this.waveIntensity;
    const minSwell = 0.008 * this.waveIntensity;
    
    this.oceanWaveGain.gain.linearRampToValueAtTime(maxSwell, now + period * 0.45);
    // Smooth release down
    this.oceanWaveGain.gain.linearRampToValueAtTime(minSwell, now + period);

    this.oceanTimerId = setTimeout(() => this.sweepOceanWaves(), period * 1000);
  }

  private initOceanBreeze() {
    if (!this.ctx || !this.mainGain) return;

    try {
      const noiseBuffer = this.createNoiseBuffer(3);
      this.oceanBreezeSource = this.ctx.createBufferSource();
      this.oceanBreezeSource.buffer = noiseBuffer;
      this.oceanBreezeSource.loop = true;

      this.oceanBreezeFilter = this.ctx.createBiquadFilter();
      this.oceanBreezeFilter.type = 'bandpass';
      this.oceanBreezeFilter.frequency.setValueAtTime(420, this.ctx.currentTime);
      this.oceanBreezeFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);

      this.oceanBreezeGain = this.ctx.createGain();
      this.oceanBreezeGain.gain.setValueAtTime(this.windIntensity * 0.006, this.ctx.currentTime);

      this.oceanBreezeSource.connect(this.oceanBreezeFilter);
      this.oceanBreezeFilter.connect(this.oceanBreezeGain);
      this.oceanBreezeGain.connect(this.mainGain);

      this.oceanBreezeSource.start(0);
      this.sweepOceanBreeze();
    } catch (e) {
      console.error("Failed to initialize ocean breeze sound:", e);
    }
  }

  private sweepOceanBreeze() {
    if (!this.isPlaying || !this.ctx || !this.oceanBreezeFilter || !this.oceanBreezeGain || this.preset !== 'ocean' || !this.enableAmbience) return;

    const now = this.ctx.currentTime;
    const period = 6 + Math.random() * 5; // 6 to 11 seconds

    const targetFreq = 300 + Math.random() * 450; // 300Hz to 750Hz
    const targetGain = (0.004 + Math.random() * 0.01) * this.windIntensity;

    this.oceanBreezeFilter.frequency.setValueAtTime(this.oceanBreezeFilter.frequency.value, now);
    this.oceanBreezeFilter.frequency.exponentialRampToValueAtTime(targetFreq, now + period * 0.5);

    this.oceanBreezeGain.gain.setValueAtTime(this.oceanBreezeGain.gain.value, now);
    this.oceanBreezeGain.gain.linearRampToValueAtTime(targetGain, now + period * 0.5);
    this.oceanBreezeGain.gain.linearRampToValueAtTime(0.002 * this.windIntensity, now + period);

    this.oceanBreezeTimerId = setTimeout(() => this.sweepOceanBreeze(), period * 1000);
  }

  // --- CITY SUB-GENERATORS ---
  private initCityHum() {
    if (!this.ctx || !this.mainGain) return;

    try {
      this.cityHumOsc1 = this.ctx.createOscillator();
      this.cityHumOsc2 = this.ctx.createOscillator();
      this.cityHumGain = this.ctx.createGain();

      this.cityHumOsc1.type = 'sine';
      this.cityHumOsc1.frequency.setValueAtTime(58.27, this.ctx.currentTime); // A#1 - Cyberpunk low hum

      this.cityHumOsc2.type = 'sine';
      this.cityHumOsc2.frequency.setValueAtTime(116.54, this.ctx.currentTime); // A#2 - octave higher

      this.cityHumGain.gain.setValueAtTime(0.005 * this.cityNoiseIntensity, this.ctx.currentTime); // gentle backdrop level

      this.cityHumOsc1.connect(this.cityHumGain);
      this.cityHumOsc2.connect(this.cityHumGain);
      this.cityHumGain.connect(this.mainGain);

      this.cityHumOsc1.start(0);
      this.cityHumOsc2.start(0);
    } catch (e) {
      console.error("Failed to initialize city hum sound:", e);
    }
  }

  private playCityChime() {
    if (!this.isPlaying || !this.ctx || !this.mainGain || this.preset !== 'city' || !this.enableAmbience) return;

    if (this.enableMelody) {
      const now = this.ctx.currentTime;
      const duration = 1.2 + Math.random() * 1.5;

      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      // High, shimmering bells
      osc.type = 'sine';
      const freqs = [880.00, 987.77, 1174.66, 1318.51, 1567.98]; // A5, B5, D6, E6, G6 (Pentatonic cyber-scale)
      const chosenFreq = freqs[Math.floor(Math.random() * freqs.length)];

      osc.frequency.setValueAtTime(chosenFreq, now);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.012, now + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gainNode);
      gainNode.connect(this.mainGain);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    }

    const nextChimeDelay = 4500 + Math.random() * 6500;
    this.cityTimerId = setTimeout(() => this.playCityChime(), nextChimeDelay);
  }

  private initCityStreets() {
    if (!this.ctx || !this.mainGain) return;

    try {
      const noiseBuffer = this.createNoiseBuffer(4);
      this.cityStreetSource = this.ctx.createBufferSource();
      this.cityStreetSource.buffer = noiseBuffer;
      this.cityStreetSource.loop = true;

      this.cityStreetFilter = this.ctx.createBiquadFilter();
      this.cityStreetFilter.type = 'lowpass';
      this.cityStreetFilter.frequency.setValueAtTime(140, this.ctx.currentTime);
      this.cityStreetFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

      this.cityStreetGain = this.ctx.createGain();
      this.cityStreetGain.gain.setValueAtTime(this.cityNoiseIntensity * 0.008, this.ctx.currentTime);

      this.cityStreetSource.connect(this.cityStreetFilter);
      this.cityStreetFilter.connect(this.cityStreetGain);
      this.cityStreetGain.connect(this.mainGain);

      this.cityStreetSource.start(0);
      this.sweepCityStreets();
    } catch (e) {
      console.error("Failed to initialize city street sound:", e);
    }
  }

  private sweepCityStreets() {
    if (!this.isPlaying || !this.ctx || !this.cityStreetFilter || !this.cityStreetGain || this.preset !== 'city' || !this.enableAmbience) return;

    const now = this.ctx.currentTime;
    const period = 8 + Math.random() * 8; // 8 to 16 seconds representing traffic cycles

    const targetFreq = 100 + Math.random() * 120; // 100Hz to 220Hz low cyberpunk rumble
    const targetGain = (0.006 + Math.random() * 0.015) * this.cityNoiseIntensity;

    this.cityStreetFilter.frequency.setValueAtTime(this.cityStreetFilter.frequency.value, now);
    this.cityStreetFilter.frequency.linearRampToValueAtTime(targetFreq, now + period * 0.4);

    this.cityStreetGain.gain.setValueAtTime(this.cityStreetGain.gain.value, now);
    this.cityStreetGain.gain.linearRampToValueAtTime(targetGain, now + period * 0.4);
    this.cityStreetGain.gain.linearRampToValueAtTime(0.004 * this.cityNoiseIntensity, now + period);

    this.cityStreetTimerId = setTimeout(() => this.sweepCityStreets(), period * 1000);
  }

  private playCityAmbientFx() {
    if (!this.isPlaying || !this.ctx || !this.mainGain || this.preset !== 'city' || !this.enableAmbience) return;

    const now = this.ctx.currentTime;
    const r = Math.random();

    if (r < 0.22 && this.enableMelody) {
      // 1. Play distant car horn
      try {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(342, now); // F4
        osc2.frequency.setValueAtTime(348, now); // Detuned

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.0022 * this.cityNoiseIntensity, now + 0.05);
        gainNode.gain.setValueAtTime(0.0022 * this.cityNoiseIntensity, now + 0.25);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.mainGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.4);
        osc2.stop(now + 0.4);
      } catch (e) {}
    } else if (r < 0.42 && this.enableMelody) {
      // 2. Distant emergency cyber-siren sweep
      try {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        const startFreq = 480 + Math.random() * 120;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.linearRampToValueAtTime(startFreq + 140, now + 1.2);
        osc.frequency.linearRampToValueAtTime(startFreq, now + 2.4);

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.001 * this.cityNoiseIntensity, now + 0.3);
        gainNode.gain.linearRampToValueAtTime(0.001 * this.cityNoiseIntensity, now + 2.0);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

        osc.connect(gainNode);
        gainNode.connect(this.mainGain);

        osc.start(now);
        osc.stop(now + 2.7);
      } catch (e) {}
    }

    const nextFxDelay = 10000 + Math.random() * 14000;
    this.cityAmbientFxTimerId = setTimeout(() => this.playCityAmbientFx(), nextFxDelay);
  }

  // --- CLEANUP ---
  private clearBackgroundOnly() {
    clearTimeout(this.forestTimerId);
    clearTimeout(this.forestWindTimerId);
    clearTimeout(this.oceanTimerId);
    clearTimeout(this.oceanBreezeTimerId);
    clearTimeout(this.cityTimerId);
    clearTimeout(this.cityStreetTimerId);
    clearTimeout(this.cityAmbientFxTimerId);

    // Stop and cleanup forest wind
    if (this.forestWindSource) {
      try { this.forestWindSource.stop(); } catch (e) {}
      try { this.forestWindSource.disconnect(); } catch (e) {}
      this.forestWindSource = null;
    }
    if (this.forestWindGain) {
      try { this.forestWindGain.disconnect(); } catch (e) {}
      this.forestWindGain = null;
    }
    this.forestWindFilter = null;

    // Stop and cleanup ocean
    if (this.oceanWaveSource) {
      try { this.oceanWaveSource.stop(); } catch (e) {}
      try { this.oceanWaveSource.disconnect(); } catch (e) {}
      this.oceanWaveSource = null;
    }
    if (this.oceanWaveGain) {
      try { this.oceanWaveGain.disconnect(); } catch (e) {}
      this.oceanWaveGain = null;
    }
    if (this.oceanBreezeSource) {
      try { this.oceanBreezeSource.stop(); } catch (e) {}
      try { this.oceanBreezeSource.disconnect(); } catch (e) {}
      this.oceanBreezeSource = null;
    }
    if (this.oceanBreezeGain) {
      try { this.oceanBreezeGain.disconnect(); } catch (e) {}
      this.oceanBreezeGain = null;
    }
    this.oceanBreezeFilter = null;

    // Stop and cleanup city
    if (this.cityHumOsc1) {
      try { this.cityHumOsc1.stop(); } catch (e) {}
      try { this.cityHumOsc1.disconnect(); } catch (e) {}
      this.cityHumOsc1 = null;
    }
    if (this.cityHumOsc2) {
      try { this.cityHumOsc2.stop(); } catch (e) {}
      try { this.cityHumOsc2.disconnect(); } catch (e) {}
      this.cityHumOsc2 = null;
    }
    if (this.cityHumGain) {
      try { this.cityHumGain.disconnect(); } catch (e) {}
      this.cityHumGain = null;
    }
    if (this.cityStreetSource) {
      try { this.cityStreetSource.stop(); } catch (e) {}
      try { this.cityStreetSource.disconnect(); } catch (e) {}
      this.cityStreetSource = null;
    }
    if (this.cityStreetGain) {
      try { this.cityStreetGain.disconnect(); } catch (e) {}
      this.cityStreetGain = null;
    }
    this.cityStreetFilter = null;
  }

  private clearSubGenerators() {
    this.clearBackgroundOnly();
  }

  public stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    clearTimeout(this.timerId);
    this.clearSubGenerators();

    if (this.mainGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.mainGain.gain.setValueAtTime(this.mainGain.gain.value, now);
      this.mainGain.gain.linearRampToValueAtTime(0, now + 1.5);

      const oldNodes = [...this.activeNodes];
      this.activeNodes = [];

      setTimeout(() => {
        oldNodes.forEach(n => {
          try {
            n.osc.stop();
            n.osc.disconnect();
            n.gain.disconnect();
          } catch (e) {}
        });
        if (this.mainGain) {
          this.mainGain.disconnect();
          this.mainGain = null;
        }
      }, 1600);
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const ambientPlayer = new AmbientPlayer();
