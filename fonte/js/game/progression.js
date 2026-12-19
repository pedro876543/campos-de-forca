import { DIFFICULTY } from '../data/combat.js';
import { THREE } from '../core/util.js';
import { energyMaterial } from '../core/fx.js';
import { ABILITY_BY_ID } from '../data/abilities.js';
import { SKILL_TREE, NODE_BY_ID, TREE_CATEGORIES, MAX_LEVEL, LEVEL_REWARD, XP_VALUES, SECRETS, FRAGMENTS } from '../data/skilltree.js';
import { xpForNext } from './state.js';

// Progressão: XP, níveis, pontos e árvore de habilidades.
// Reaproveita os níveis de poder (state.habilidades) e os talentos passivos que já existiam.
export class Progression {
  constructor(game) {
    this.game = game;
    this.scanT = 0;
    this.fragMeshes = [];
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    for (const f of FRAGMENTS) {
      const mat = energyMaterial({ color: 0x7fe7ff, opacity: 1, density: 4 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...f.pos); m.scale.set(1, 1.6, 1);
      game.scene.add(m);
      this.fragMeshes.push({ def: f, mesh: m, mat });
    }
  }
  get s() { return this.game.state; }
  get p() { return this.game.state.player; }

  // ---------- Árvore ----------
  nodeLevel(id) { return this.s.arvore?.[id] || 0; }
  talent(id) { return this.nodeLevel(id); }
  spentIn(cat) { return SKILL_TREE.filter(n => n.cat === cat).reduce((t, n) => t + n.niveis.slice(0, this.nodeLevel(n.id)).reduce((a, l) => a + l.custo, 0), 0); }
  totalSpent() { return TREE_CATEGORIES.reduce((t, c) => t + this.spentIn(c.id), 0); }
  // Estilo de jogo predominante (o visual da aura segue essa cor)
  style() {
    let best = null, bv = 0;
    for (const c of TREE_CATEGORIES) { const v = this.spentIn(c.id); if (v > bv) { bv = v; best = c; } }
    return best;
  }
  // Pode comprar o próximo nível? Retorna { ok, motivo, custo, nivel }
  check(id) {
    const n = NODE_BY_ID[id], lv = this.nodeLevel(id);
    if (lv >= n.niveis.length) return { ok: false, max: true, motivo: 'Nível máximo' };
    const next = n.niveis[lv], why = [];
    if (n.poder && !this.game.abilities.unlocked(n.poder)) {
      const m = this.game.missions.get(ABILITY_BY_ID[n.poder].desbloqueio);
      why.push(`Desperte ${ABILITY_BY_ID[n.poder].nome}${m ? ` na missão "${m.titulo}"` : ''}`);
    }
    for (const [rid, rl] of n.requer || []) if (this.nodeLevel(rid) < rl) why.push(`Requer ${NODE_BY_ID[rid].nome} nível ${rl}`);
    if (this.p.nivel < next.nivelReq) why.push(`Requer nível ${next.nivelReq} da Violeta`);
    if (this.p.pontos < next.custo) why.push(`Faltam ${next.custo - this.p.pontos} ponto${next.custo - this.p.pontos > 1 ? 's' : ''}`);
    return { ok: why.length === 0, motivo: why.join(' · '), custo: next.custo, nivel: lv + 1, next };
  }
  state(id) {
    const n = NODE_BY_ID[id], lv = this.nodeLevel(id), c = this.check(id);
    if (lv >= n.niveis.length) return 'max';
    if (c.ok) return 'disponivel';
    const struct = (n.poder && !this.game.abilities.unlocked(n.poder)) || (n.requer || []).some(([r, l]) => this.nodeLevel(r) < l) || this.p.nivel < n.niveis[lv].nivelReq;
    if (lv > 0) return struct ? 'parcial' : 'parcial-pontos';
    return struct ? 'bloqueado' : 'pontos';
  }
  buy(id) {
    const c = this.check(id); if (!c.ok) return false;
    const n = NODE_BY_ID[id], g = this.game;
    this.p.pontos -= c.custo;
    this.s.arvore[id] = c.nivel;
    for (const [pid, plv] of Object.entries(c.next.poderes || {})) if ((this.s.habilidades[pid] ?? 0) < plv) this.s.habilidades[pid] = plv;
    if (c.next.desbloqueia) g.powers?.grant(c.next.desbloqueia); // Atualização 7: poder novo
    g.audio.play('nivel');
    const pp = g.player.pos, col = new THREE.Color(TREE_CATEGORIES.find(t => t.id === n.cat).cor).getHex();
    g.particles.ring(pp.x, pp.y + 0.3, pp.z, 2.2, 40, { color: col, speed: 4, life: 0.8 });
    g.particles.burst(pp.x, pp.y + 1.1, pp.z, 40, { speed: 3, color: col, size: 0.4, life: 1, up: 2 });
    g.ui.toast(c.nivel === 1 ? `Habilidade desbloqueada: ${n.nome}` : `${n.nome} aprimorada para o nível ${c.nivel}`, 'especial');
    g.missions.notify?.('habilidade', { id });
    g.autosave(true);
    return true;
  }
  // Recompensas de missão podem subir um poder direto (ex.: Barreira 2). A árvore acompanha
  // quando o nível do nó só mexe em poderes que já estão nesse nível.
  sync() {
    const s = this.s; s.arvore ||= {};
    for (const n of SKILL_TREE) {
      let lv = s.arvore[n.id] || 0;
      while (lv < n.niveis.length) {
        const l = n.niveis[lv], pw = l.poderes;
        if (!pw || l.talento || !Object.entries(pw).every(([pid, plv]) => (s.habilidades[pid] ?? 0) >= plv)) break;
        lv++;
      }
      s.arvore[n.id] = lv;
    }
  }

  // ---------- XP e níveis ----------
  gain(v, motivo = '') {
    const g = this.game, p = this.p;
    if (!v || v <= 0) return;
    // Atualização 7: XP de combate e desafios proporcional à dificuldade
    if (/Inimigo|Combo|Desafio|Combinação|Chefe/.test(motivo)) v = Math.max(1, Math.round(v * (DIFFICULTY[g.settings?.dificuldade]?.xp ?? 1)));
    if (p.nivel >= MAX_LEVEL) { g.ui.xpPop(v, motivo, true); return; }
    p.xp += v;
    g.ui.toast(`+${v} XP${motivo ? ' · ' + motivo : ''}`, 'xp');
    g.ui.xpPop(v, motivo);
    while (p.nivel < MAX_LEVEL && p.xp >= xpForNext(p.nivel)) this.levelUp();
  }
  levelUp() {
    const g = this.game, p = this.p;
    p.nivel++;
    const marco = p.nivel % LEVEL_REWARD.marco === 0;
    const pts = LEVEL_REWARD.pontos + (marco ? 1 : 0);
    p.pontos += pts; p.energiaMax += LEVEL_REWARD.energia; p.vidaMax += LEVEL_REWARD.vida;
    p.energia = p.energiaMax; p.vida = p.vidaMax;
    const novas = SKILL_TREE.filter(n => n.niveis.some(l => l.nivelReq === p.nivel)).map(n => n.nome);
    g.audio.play('nivel');
    this.levelFX();
    const linhas = [`+${pts} ponto${pts > 1 ? 's' : ''} de habilidade${marco ? ' (marco!)' : ''}`, `+${LEVEL_REWARD.energia} energia máxima`, `+${LEVEL_REWARD.vida} vida máxima`, 'Recuperação de energia um pouco mais rápida'];
    g.ui.levelUp(p.nivel, linhas, novas);
  }
  // Animação 3D em volta da Violeta
  levelFX() {
    const g = this.game, pp = g.player.pos.clone();
    const c = pp.clone().setY(pp.y + 1);
    g.fx.shockwave(c, 4.5, 0xffd58a, 0.8);
    g.fx.groundRing(pp, 3.2, 0xffc977, 1);
    g.particles.ring(pp.x, pp.y + 0.2, pp.z, 3, 60, { color: 0xffd58a, speed: 5, life: 0.9 });
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 0.9;
      g.particles.spawn(pp.x + Math.cos(a) * r, pp.y + Math.random() * 0.5, pp.z + Math.sin(a) * r, { vx: Math.cos(a) * 0.4, vy: 3 + Math.random() * 4, vz: Math.sin(a) * 0.4, life: 1.2 + Math.random() * 0.6, size: 0.35, color: i % 3 ? 0xffd58a : 0xd2b4ff });
    }
    g.camRig.shake(0.2);
  }

  // ---------- Exploração: segredos, fragmentos e áreas ----------
  restore() {
    const got = this.s.fragmentos || [];
    for (const f of this.fragMeshes) f.mesh.visible = !got.includes(f.def.id);
  }
  update(dt) {
    const g = this.game, pp = g.player.pos, t = g.time;
    for (const f of this.fragMeshes) {
      if (!f.mesh.visible) continue;
      f.mesh.rotation.y = t * 1.8; f.mesh.position.y = f.def.pos[1] + Math.sin(t * 2.2 + f.def.pos[0]) * 0.18;
      const d = f.mesh.position.distanceTo(pp.clone().setY(pp.y + 1));
      if (d < 1.4) this.takeFragment(f);
      else if (d < 25 && Math.random() < 0.05) g.particles.spawn(f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, { vy: 0.8, life: 0.8, size: 0.25, color: 0x7fe7ff });
    }
    this.scanT -= dt; if (this.scanT > 0) return; this.scanT = 0.25;
    const s = this.s;
    for (const sc of SECRETS) {
      if (s.segredos.includes(sc.id)) continue;
      if (Math.hypot(pp.x - sc.x, pp.z - sc.z) < sc.r && pp.y >= (sc.yMin ?? -1) && (sc.yMin === undefined || g.player.grounded)) {
        s.segredos.push(sc.id);
        g.audio.play('eco');
        g.particles.burst(pp.x, pp.y + 1, pp.z, 40, { speed: 4, color: 0xffd58a, size: 0.4, life: 0.9 });
        g.ui.toast(`Local secreto: ${sc.nome} (${s.segredos.length}/${SECRETS.length})`, 'especial');
        this.gain(XP_VALUES.segredo, 'Local secreto');
        g.powers?.onExploreReward();
        g.missions.notify?.('segredo', { id: sc.id });
      }
    }
    for (const a of this.areas()) {
      if (s.areas.includes(a.nome)) continue;
      if (Math.hypot(pp.x - a.x, pp.z - a.z) < a.r) { s.areas.push(a.nome); g.ui.toast(`Área explorada: ${a.nome}`, 'info'); this.gain(XP_VALUES.area, 'Exploração'); }
    }
  }
  areas() {
    if (!this._areas) this._areas = this.game.world.map.filter(m => m.nome && m.nome !== 'Sua casa').map(m => ({ nome: m.nome.replace(/ \(Cap\. \d\)/, ''), x: m.x, z: m.z, r: (m.r || Math.max(m.w, m.d) / 2) + 5 }));
    return this._areas;
  }
  takeFragment(f) {
    const g = this.game, s = this.s, c = f.mesh.position;
    f.mesh.visible = false; s.fragmentos.push(f.def.id);
    g.audio.play('item');
    g.particles.burst(c.x, c.y, c.z, 30, { speed: 4, color: 0x7fe7ff, size: 0.35, life: 0.7 });
    this.p.energia = Math.min(this.p.energiaMax, this.p.energia + 10);
    g.ui.toast(`Fragmento de energia (${s.fragmentos.length}/${FRAGMENTS.length}) · +10 energia`, 'item');
    this.gain(XP_VALUES.fragmento, 'Objeto especial');
    g.powers?.onExploreReward();
  }
}
