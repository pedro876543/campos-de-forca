import { DIALOGUES } from '../data/dialogues.js';
import { CHARACTERS } from '../data/characters.js';
import { check, apply } from './effects.js';

const SPEAKERS = { narrador: { nome: '', cor: '#d2c8e8' } };

// Caixa de diálogo com texto digitado e escolhas.
export class Dialogue {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('dialogue');
    this.nameEl = document.getElementById('dlg-name');
    this.textEl = document.getElementById('dlg-text');
    this.choicesEl = document.getElementById('dlg-choices');
    this.portrait = document.getElementById('dlg-portrait');
    this.open = false; this.queue = [];
    this.el.addEventListener('click', (e) => { if (!e.target.closest('button')) this.advance(); });
  }

  start(id, ctx = {}) {
    const d = DIALOGUES[id];
    if (!d) { console.warn('Diálogo inexistente', id); return; }
    if (this.open) { this.queue.push([id, ctx]); return; }
    this.id = id; this.ctx = ctx; this.d = d; this.open = true;
    this.el.hidden = false; this.fresh = true;
    this.game.input.releaseLock();
    this.show('inicio');
  }

  show(nodeId) {
    const g = this.game;
    let node = this.d.nos[nodeId];
    // nós de ramificação
    let guard = 0;
    while (node && node.ramos && guard++ < 10) {
      const r = node.ramos.find(rr => check(g, rr.se));
      node = this.d.nos[r ? r.proximo : node.senao];
    }
    if (!node) { this.end(); return; }
    this.node = node;
    apply(g, node.efeitos);
    const sp = CHARACTERS[node.quem] || SPEAKERS[node.quem] || { nome: node.quem, cor: '#fff' };
    this.nameEl.textContent = sp.nome;
    this.nameEl.style.color = sp.cor;
    this.portrait.style.setProperty('--c', sp.cor);
    this.portrait.textContent = sp.nome ? sp.nome.replace(/^(Dona|Seu) /, '')[0] : '✦';
    this.portrait.hidden = !sp.nome;
    this.el.classList.toggle('narrador', node.quem === 'narrador');
    this.choicesEl.innerHTML = '';
    this.full = node.texto; this.shown = 0; this.typing = true;
    this.textEl.textContent = '';
    this.choices = (node.escolhas || []).filter(c => check(g, c.se));
  }

  renderChoices() {
    this.choicesEl.innerHTML = '';
    if (!this.choices.length) {
      const hint = document.createElement('div'); hint.className = 'dlg-next';
      hint.textContent = 'E / Espaço / clique para continuar';
      this.choicesEl.appendChild(hint);
      return;
    }
    this.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'dlg-choice';
      const k = document.createElement('span'); k.className = 'k'; k.textContent = i + 1;
      b.append(k, document.createTextNode(c.texto));
      b.addEventListener('click', () => this.choose(i));
      this.choicesEl.appendChild(b);
    });
  }

  choose(i) {
    const c = this.choices[i]; if (!c) return;
    this.game.audio.play('ui');
    apply(this.game, c.efeitos);
    if (c.proximo) this.show(c.proximo); else this.end();
  }

  advance() {
    if (!this.open) return;
    if (this.typing) { this.shown = this.full.length; return; }
    if (this.choices.length) return;
    if (this.node.proximo) this.show(this.node.proximo); else this.end();
  }

  end() {
    const id = this.id, ctx = this.ctx;
    this.open = false; this.el.hidden = true;
    this.game.missions.notify('falou', { npc: ctx.npc, dialogo: id });
    if (this.queue.length) { const [nid, nctx] = this.queue.shift(); setTimeout(() => this.start(nid, nctx), 60); }
  }

  update(dt) {
    if (!this.open) return;
    const inp = this.game.input;
    if (this.typing) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.full.length, this.shown + dt * 55);
      const n = Math.floor(this.shown);
      if (n !== before && n % 3 === 0) this.game.audio.play('texto');
      this.textEl.textContent = this.full.slice(0, n);
      if (n >= this.full.length) { this.typing = false; this.renderChoices(); }
    }
    if (this.fresh) { this.fresh = false; return; }
    if (inp.hit('KeyE', 'Space', 'Enter')) this.advance();
    for (let i = 0; i < 4; i++) if (inp.hit('Digit' + (i + 1), 'Numpad' + (i + 1)) && !this.typing) this.choose(i);
  }
}
