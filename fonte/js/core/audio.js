// Efeitos sonoros sintetizados com WebAudio (sem arquivos externos).
export class Audio {
  constructor() { this.ctx = null; this.volume = 0.6; this.muted = false; this.loops = {}; }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.startAmbience();
    } catch { this.ctx = null; }
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = this.muted ? 0 : v; }
  toggleMute() { this.muted = !this.muted; this.setVolume(this.volume); return this.muted; }

  tone({ f = 440, f2 = null, t = 0.2, type = 'sine', g = 0.2, delay = 0, q = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, now = c.currentTime + delay;
    const o = c.createOscillator(), gn = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + t);
    gn.gain.setValueAtTime(0.0001, now);
    gn.gain.exponentialRampToValueAtTime(g, now + Math.min(0.03, t / 4));
    gn.gain.exponentialRampToValueAtTime(0.0001, now + t);
    let node = o;
    if (q) { const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; o.connect(fl); node = fl; }
    node.connect(gn); gn.connect(this.master);
    o.start(now); o.stop(now + t + 0.05);
  }
  noise({ t = 0.3, g = 0.2, f = 1200, type = 'lowpass' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * t);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const gn = c.createGain(); gn.gain.value = g;
    s.connect(fl); fl.connect(gn); gn.connect(this.master); s.start();
  }

  play(name) {
    switch (name) {
      case 'pulso': this.tone({ f: 520, f2: 140, t: 0.28, type: 'sawtooth', g: 0.12, q: 3 }); this.noise({ t: 0.2, g: 0.08, f: 900 }); break;
      case 'escudo': this.tone({ f: 220, f2: 330, t: 0.25, type: 'triangle', g: 0.12 }); break;
      case 'bloqueio': this.tone({ f: 900, f2: 600, t: 0.12, type: 'square', g: 0.06 }); break;
      case 'invisivel': this.tone({ f: 800, f2: 200, t: 0.6, type: 'sine', g: 0.12 }); this.tone({ f: 1200, f2: 300, t: 0.6, g: 0.05, delay: 0.05 }); break;
      case 'visivel': this.tone({ f: 200, f2: 700, t: 0.4, type: 'sine', g: 0.1 }); break;
      case 'campo': this.tone({ f: 90, f2: 40, t: 0.7, type: 'sawtooth', g: 0.2, q: 1 }); this.noise({ t: 0.6, g: 0.18, f: 500 }); break;
      case 'barreira': this.tone({ f: 160, f2: 420, t: 0.35, type: 'square', g: 0.08, q: 2 }); break;
      case 'prisao': this.tone({ f: 300, f2: 900, t: 0.5, type: 'triangle', g: 0.12 }); this.tone({ f: 450, f2: 1300, t: 0.5, g: 0.06, delay: 0.08 }); break;
      case 'plataforma': this.tone({ f: 600, f2: 900, t: 0.15, type: 'triangle', g: 0.1 }); break;
      case 'grupo': [262, 330, 392, 523].forEach((f, i) => this.tone({ f, t: 0.9, type: 'sine', g: 0.07, delay: i * 0.06 })); break;
      case 'disparo': this.tone({ f: 1400, f2: 500, t: 0.15, type: 'square', g: 0.04 }); break;
      case 'dano': this.noise({ t: 0.18, g: 0.25, f: 700 }); this.tone({ f: 160, f2: 80, t: 0.18, type: 'square', g: 0.08 }); break;
      case 'inimigoDano': this.tone({ f: 300, f2: 120, t: 0.12, type: 'square', g: 0.06 }); break;
      case 'explosao': this.noise({ t: 0.7, g: 0.3, f: 400 }); this.tone({ f: 120, f2: 30, t: 0.6, type: 'sawtooth', g: 0.12 }); break;
      case 'alerta': this.tone({ f: 880, t: 0.1, type: 'square', g: 0.06 }); this.tone({ f: 880, t: 0.1, type: 'square', g: 0.06, delay: 0.15 }); break;
      case 'alarme': for (let i = 0; i < 4; i++) this.tone({ f: i % 2 ? 620 : 820, t: 0.22, type: 'sawtooth', g: 0.07, delay: i * 0.25 }); break;
      case 'missao': [523, 659, 784, 1046].forEach((f, i) => this.tone({ f, t: 0.5, type: 'triangle', g: 0.08, delay: i * 0.1 })); break;
      case 'objetivo': [659, 880].forEach((f, i) => this.tone({ f, t: 0.35, type: 'triangle', g: 0.08, delay: i * 0.1 })); break;
      case 'item': this.tone({ f: 988, t: 0.12, type: 'triangle', g: 0.08 }); this.tone({ f: 1319, t: 0.3, type: 'triangle', g: 0.08, delay: 0.08 }); break;
      case 'eco': [392, 494, 587, 784, 988].forEach((f, i) => this.tone({ f, t: 1.2, type: 'sine', g: 0.05, delay: i * 0.12 })); break;
      case 'ui': this.tone({ f: 660, t: 0.06, type: 'triangle', g: 0.05 }); break;
      case 'texto': this.tone({ f: 420 + Math.random() * 80, t: 0.03, type: 'triangle', g: 0.015 }); break;
      case 'pulo': this.tone({ f: 240, f2: 380, t: 0.12, type: 'sine', g: 0.05 }); break;
      case 'semEnergia': this.tone({ f: 200, f2: 120, t: 0.2, type: 'square', g: 0.05 }); break;
      case 'nivel': [392, 523, 659, 784, 1046, 1319].forEach((f, i) => this.tone({ f, t: 0.6, type: 'triangle', g: 0.07, delay: i * 0.08 })); break;
      case 'neutraliza': this.tone({ f: 700, f2: 200, t: 0.4, type: 'sine', g: 0.1 }); this.noise({ t: 0.3, g: 0.1, f: 2000, type: 'highpass' }); break;
      // ---------- Atualização 4: combate ----------
      case 'esquiva': this.noise({ t: 0.18, g: 0.12, f: 2400, type: 'highpass' }); this.tone({ f: 500, f2: 900, t: 0.12, type: 'sine', g: 0.05 }); break;
      case 'esquivaPerfeita': this.tone({ f: 1200, f2: 2400, t: 0.35, type: 'sine', g: 0.08 }); this.tone({ f: 600, f2: 300, t: 0.5, type: 'triangle', g: 0.05, delay: 0.05 }); break;
      case 'esquivaInimigo': this.noise({ t: 0.12, g: 0.06, f: 1800, type: 'highpass' }); break;
      case 'bloqueioPerfeito': this.tone({ f: 1568, t: 0.25, type: 'triangle', g: 0.1 }); this.tone({ f: 2093, t: 0.4, type: 'sine', g: 0.08, delay: 0.04 }); this.noise({ t: 0.12, g: 0.1, f: 3000, type: 'highpass' }); break;
      case 'quebraEscudo': this.noise({ t: 0.5, g: 0.25, f: 3000, type: 'highpass' }); this.tone({ f: 600, f2: 90, t: 0.5, type: 'sawtooth', g: 0.1 }); break;
      case 'sobrecarga': for (let i = 0; i < 3; i++) this.tone({ f: 1100, t: 0.06, type: 'square', g: 0.04, delay: i * 0.09 }); break;
      case 'contra': this.tone({ f: 200, f2: 60, t: 0.3, type: 'sawtooth', g: 0.16, q: 2 }); this.noise({ t: 0.25, g: 0.2, f: 900 }); this.tone({ f: 1320, t: 0.2, type: 'triangle', g: 0.06 }); break;
      case 'golpe': this.tone({ f: 260, f2: 90, t: 0.18, type: 'square', g: 0.09 }); this.noise({ t: 0.12, g: 0.14, f: 1200 }); break;
      case 'critico': this.tone({ f: 320, f2: 100, t: 0.2, type: 'square', g: 0.1 }); this.tone({ f: 1760, t: 0.12, type: 'triangle', g: 0.06 }); break;
      case 'aviso': this.tone({ f: 740, t: 0.08, type: 'triangle', g: 0.05 }); break;
      case 'avisoPesado': this.tone({ f: 220, f2: 330, t: 0.35, type: 'sawtooth', g: 0.08, q: 4 }); this.tone({ f: 110, t: 0.4, type: 'square', g: 0.04 }); break;
      case 'janela': this.tone({ f: 2200, t: 0.05, type: 'sine', g: 0.05 }); break;
      case 'golpeInimigo': this.noise({ t: 0.12, g: 0.1, f: 1400 }); break;
      case 'impactoPesado': this.noise({ t: 0.4, g: 0.28, f: 300 }); this.tone({ f: 80, f2: 35, t: 0.4, type: 'sawtooth', g: 0.14 }); break;
      case 'pisao': this.noise({ t: 0.6, g: 0.3, f: 220 }); this.tone({ f: 60, f2: 28, t: 0.6, type: 'sine', g: 0.25 }); break;
      case 'tiroCarregado': this.tone({ f: 2000, f2: 300, t: 0.3, type: 'sawtooth', g: 0.08 }); this.noise({ t: 0.2, g: 0.1, f: 2500 }); break;
      case 'arremessoInimigo': this.tone({ f: 400, f2: 700, t: 0.15, type: 'triangle', g: 0.04 }); break;
      case 'armadilha': this.tone({ f: 900, f2: 1300, t: 0.15, type: 'square', g: 0.04 }); this.tone({ f: 600, t: 0.2, type: 'triangle', g: 0.04, delay: 0.1 }); break;
      case 'grade': for (let i = 0; i < 4; i++) this.tone({ f: 500 + i * 120, t: 0.08, type: 'square', g: 0.035, delay: i * 0.05 }); break;
      case 'choque': this.noise({ t: 0.3, g: 0.22, f: 4000, type: 'highpass' }); this.tone({ f: 140, f2: 60, t: 0.3, type: 'square', g: 0.08 }); break;
      case 'scanner': this.tone({ f: 300, f2: 1400, t: 0.5, type: 'sine', g: 0.05 }); this.tone({ f: 1400, f2: 300, t: 0.5, type: 'sine', g: 0.03, delay: 0.5 }); break;
      case 'propulsor': this.noise({ t: 0.5, g: 0.12, f: 900 }); break;
      case 'bloqueioInimigo': this.tone({ f: 520, f2: 380, t: 0.1, type: 'square', g: 0.05 }); break;
      case 'quebraGuarda': this.noise({ t: 0.3, g: 0.2, f: 2000, type: 'highpass' }); this.tone({ f: 400, f2: 120, t: 0.3, type: 'square', g: 0.07 }); break;
      case 'combo': [659, 880, 1175].forEach((f, i) => this.tone({ f, t: 0.22, type: 'triangle', g: 0.06, delay: i * 0.05 })); break;
      case 'sincronia': [523, 784, 1046, 1568].forEach((f, i) => this.tone({ f, t: 0.5, type: 'sine', g: 0.06, delay: i * 0.07 })); break;
      case 'mergulho': this.tone({ f: 900, f2: 150, t: 0.35, type: 'sawtooth', g: 0.08 }); break;
      case 'finalizacaoInicio': this.tone({ f: 110, f2: 220, t: 0.8, type: 'sawtooth', g: 0.08, q: 3 }); this.tone({ f: 880, f2: 1760, t: 0.8, type: 'sine', g: 0.04 }); break;
      case 'finalizacao': this.noise({ t: 0.9, g: 0.32, f: 500 }); this.tone({ f: 90, f2: 30, t: 0.9, type: 'sawtooth', g: 0.18 }); [784, 1046, 1568].forEach((f, i) => this.tone({ f, t: 0.6, type: 'triangle', g: 0.05, delay: 0.1 + i * 0.06 })); break;
      case 'compressao': this.tone({ f: 200, f2: 1600, t: 0.4, type: 'sawtooth', g: 0.07 }); break;
      case 'lamina': this.noise({ t: 0.14, g: 0.12, f: 3500, type: 'highpass' }); this.tone({ f: 1500, f2: 700, t: 0.12, type: 'sawtooth', g: 0.04 }); break;
      case 'investida': this.noise({ t: 0.45, g: 0.16, f: 700 }); this.tone({ f: 300, f2: 120, t: 0.4, type: 'sawtooth', g: 0.07 }); break;
      case 'teleporte': this.tone({ f: 1800, f2: 200, t: 0.25, type: 'sine', g: 0.07 }); break;
      // Atualização 7: poderes novos e combinações
      case 'projecao': this.tone({ f: 180, f2: 620, t: 0.35, type: 'sawtooth', g: 0.1, q: 2 }); this.noise({ t: 0.35, g: 0.12, f: 1400 }); break;
      case 'prisaoE': for (let i = 0; i < 5; i++) this.tone({ f: 420 + i * 140, t: 0.12, type: 'triangle', g: 0.05, delay: i * 0.04 }); this.tone({ f: 200, f2: 120, t: 0.4, type: 'square', g: 0.04, delay: 0.2 }); break;
      case 'repulsao': this.tone({ f: 140, f2: 60, t: 0.35, type: 'sawtooth', g: 0.14, q: 1 }); this.noise({ t: 0.3, g: 0.16, f: 700 }); this.tone({ f: 900, f2: 1600, t: 0.15, type: 'sine', g: 0.04 }); break;
      case 'escadaE': [600, 760, 900, 1060].forEach((f, i) => this.tone({ f, t: 0.12, type: 'triangle', g: 0.06, delay: i * 0.07 })); break;
      case 'expansivo': this.tone({ f: 160, f2: 480, t: 0.6, type: 'triangle', g: 0.1 }); [392, 523, 659].forEach((f, i) => this.tone({ f, t: 0.6, type: 'sine', g: 0.04, delay: 0.1 + i * 0.05 })); break;
      case 'distorcao': this.tone({ f: 700, f2: 500, t: 0.5, type: 'sine', g: 0.07, q: 6 }); this.tone({ f: 710, f2: 520, t: 0.5, type: 'sine', g: 0.05 }); break;
      case 'investidaV': this.noise({ t: 0.25, g: 0.16, f: 2200, type: 'highpass' }); this.tone({ f: 300, f2: 1200, t: 0.2, type: 'sawtooth', g: 0.06 }); break;
      case 'estilhaco': this.noise({ t: 0.35, g: 0.2, f: 5000, type: 'highpass' }); [1568, 2093, 2637].forEach((f, i) => this.tone({ f, t: 0.25, type: 'triangle', g: 0.04, delay: i * 0.03 })); break;
      // Atualização 8: poderes de sombra
      case 'sombraTeleporte': this.noise({ t: 0.3, g: 0.14, f: 500 }); this.tone({ f: 90, f2: 900, t: 0.22, type: 'sawtooth', g: 0.06, q: 3 }); this.tone({ f: 1400, f2: 300, t: 0.3, type: 'sine', g: 0.05, delay: 0.12 }); break;
      case 'sombraCorrente': for (let i = 0; i < 6; i++) this.noise({ t: 0.05, g: 0.1, f: 2600 + i * 300, type: 'highpass', delay: i * 0.05 }); this.tone({ f: 110, f2: 70, t: 0.45, type: 'square', g: 0.06 }); break;
      case 'sombraClone': this.tone({ f: 330, f2: 220, t: 0.5, type: 'triangle', g: 0.07, q: 4 }); this.tone({ f: 335, f2: 225, t: 0.5, type: 'triangle', g: 0.05, delay: 0.06 }); this.noise({ t: 0.4, g: 0.08, f: 400 }); break;
      case 'sombraOnda': this.tone({ f: 70, f2: 35, t: 0.7, type: 'sawtooth', g: 0.16, q: 1 }); this.noise({ t: 0.6, g: 0.2, f: 350 }); this.tone({ f: 600, f2: 120, t: 0.4, type: 'sine', g: 0.05 }); break;
      // Atualização 9: poderes de luz
      case 'luzClarao': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone({ f, f2: f * 1.5, t: 0.35, type: 'triangle', g: 0.05, delay: i * 0.02 })); this.noise({ t: 0.3, g: 0.16, f: 5200, type: 'highpass' }); break;
      case 'luzFio': this.tone({ f: 500, f2: 1900, t: 0.18, type: 'sawtooth', g: 0.05, q: 3 }); this.noise({ t: 0.22, g: 0.1, f: 3000, type: 'highpass' }); this.tone({ f: 240, f2: 480, t: 0.3, type: 'sine', g: 0.07, delay: 0.1 }); break;
      case 'luzAurora': [392, 494, 587, 784].forEach((f, i) => this.tone({ f, t: 1.1, type: 'sine', g: 0.05, delay: i * 0.12 })); break;
      case 'luzBolha': this.tone({ f: 900, f2: 180, t: 0.7, type: 'sine', g: 0.09 }); this.tone({ f: 450, f2: 90, t: 0.8, type: 'triangle', g: 0.06, delay: 0.08 }); break;
      case 'luzVagalumes': [1319, 1568, 1976, 2349].forEach((f, i) => this.tone({ f, t: 0.18, type: 'sine', g: 0.05, delay: i * 0.07 })); break;
      case 'luzPicada': this.tone({ f: 2100, f2: 1200, t: 0.1, type: 'triangle', g: 0.035 }); break;
      case 'combinacao': [523, 784, 1046, 1318].forEach((f, i) => this.tone({ f, t: 0.3, type: 'triangle', g: 0.05, delay: i * 0.05 })); break;
      case 'disruptor': this.tone({ f: 60, f2: 400, t: 0.8, type: 'sawtooth', g: 0.12, q: 2 }); this.noise({ t: 0.7, g: 0.2, f: 1500 }); break;
      case 'tempestade': this.tone({ f: 500, f2: 250, t: 0.3, type: 'square', g: 0.06 }); break;
      case 'chefeChegada': this.tone({ f: 55, f2: 110, t: 1.4, type: 'sawtooth', g: 0.12, q: 2 }); this.noise({ t: 1.2, g: 0.1, f: 400 }); break;
      case 'chefeRugido': this.tone({ f: 140, f2: 70, t: 1, type: 'sawtooth', g: 0.16, q: 1 }); this.tone({ f: 210, f2: 90, t: 1, type: 'square', g: 0.06 }); this.noise({ t: 0.8, g: 0.16, f: 800 }); break;
      case 'chefeFase': [196, 233, 294, 392].forEach((f, i) => this.tone({ f, t: 0.6, type: 'sawtooth', g: 0.06, delay: i * 0.08, q: 2 })); this.noise({ t: 0.6, g: 0.15, f: 600 }); break;
      case 'chefeDerrota': [392, 330, 262, 196, 131].forEach((f, i) => this.tone({ f, t: 0.7, type: 'triangle', g: 0.08, delay: i * 0.14 })); break;
      default: break;
    }
  }

  // Trilha ambiente: acordes lentos e suaves.
  startAmbience() {
    const c = this.ctx; if (!c) return;
    const g = c.createGain(); g.gain.value = 0.035; g.connect(this.master);
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(g);
    const chords = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 233.1, 293.7]];
    let i = 0;
    const playChord = () => {
      if (!this.ctx) return;
      const now = c.currentTime;
      chords[i % chords.length].forEach(f => {
        const o = c.createOscillator(), og = c.createGain();
        o.type = 'triangle'; o.frequency.value = f / 2 * (1 + (Math.random() - 0.5) * 0.004);
        og.gain.setValueAtTime(0.0001, now); og.gain.exponentialRampToValueAtTime(1, now + 2);
        og.gain.exponentialRampToValueAtTime(0.0001, now + 7.5);
        o.connect(og); og.connect(fl); o.start(now); o.stop(now + 8);
      });
      i++;
    };
    playChord();
    this.ambTimer = setInterval(playChord, 6500);
    this.ambGain = g;
  }
  setTension(on) { if (this.ambGain) this.ambGain.gain.value = on ? 0.05 : 0.035; }
}
