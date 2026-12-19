import { THREE, rand } from '../core/util.js';
import { buildCharacter, animateCharacter } from '../world/models.js';
import { toon, glow, labelSprite } from '../core/fx.js';
import { EVENT_TEMPLATES, EVENT_SPOTS } from '../data/events.js';
import { CHARACTERS, EXTRAS } from '../data/characters.js';

// Lugares conhecidos para descrever onde o evento acontece.
const LANDMARKS = [
  ['da Praça Ipê', 28, 30], ['do Mercadinho Sol', -15, 18], ['do portão da escola', 0, -60], ['da Rua do Trilho', -45, 30],
  ['do Galpão 3', -50, 52], ['da sua casa', -26, -8], ['do sobrado amarelo', 27, -12], ['do terreno baldio', 62, 74],
  ['da esquina das Acácias', 0, 0], ['da casa do Caio', -11, -12], ['do fim da Rua das Acácias', 80, 0], ['do começo da Rua das Acácias', -80, 0],
];
// Nós das ruas (para a rota de fuga do ladrão).
const NODES = { A: [-88, 0], B: [-45, 0], C: [0, 0], D: [45, 0], E: [88, 0], F: [0, 30], G: [0, 60], H: [0, 90], I: [0, -30], J: [0, -58], K: [-45, 30], L: [-88, 30] };
const EDGES = { A: 'B', B: 'ACK', C: 'BDFI', D: 'CE', E: 'D', F: 'CGK', G: 'FH', H: 'G', I: 'CJ', J: 'I', K: 'BFL', L: 'K' };

// Pessoa parada no mundo durante um evento (vítima, criança, idoso, gente presa na fumaça).
class Figure {
  constructor(game, visual, x, z, { scale = 1, mood = 'calmo' } = {}) {
    this.game = game; this.rig = buildCharacter(visual); this.mood = mood;
    this.rig.root.scale.setScalar(scale);
    this.pos = this.rig.root.position; this.pos.set(x, 0, z);
    this.rig.root.rotation.y = rand(0, 6.28); this.t = rand(0, 5);
    game.scene.add(this.rig.root);
    this.icon = labelSprite('!', '#ff7a95', 0.6); game.scene.add(this.icon);
    this.icon.visible = false;
  }
  update(dt) {
    this.t += dt;
    const pl = this.game.player.pos, d = this.pos.distanceTo(pl);
    if (d < 7 && this.mood !== 'preso') { const to = pl.clone().sub(this.pos); this.rig.root.rotation.y = Math.atan2(to.x, to.z); }
    animateCharacter(this.rig, dt, { speed: 0, grounded: true, scared: this.mood === 'preso' || this.mood === 'aflito' });
    if (this.mood === 'feliz') { this.rig.body.position.y = Math.abs(Math.sin(this.t * 6)) * 0.18; this.rig.armL.rotation.x = this.rig.armR.rotation.x = -2.8; }
    if (this.mood === 'preso') { this.rig.body.rotation.x = 0.5 + Math.sin(this.t * 3) * 0.05; }
    this.icon.position.set(this.pos.x, 2.2 * this.rig.root.scale.y + 0.2, this.pos.z);
  }
  dispose() { this.game.scene.remove(this.rig.root); this.game.scene.remove(this.icon); }
}

// Eventos dinâmicos: chamados que surgem na exploração. A jogadora aceita (T) ou ignora (N).
export class EventManager {
  constructor(game) {
    this.game = game; this.seq = 0;
    this.reset();
  }
  reset() {
    this.cleanup();
    this.offer = null; this.activeId = null; this.cool = 40; this.last = null;
  }

  templates() { return EVENT_TEMPLATES; }

  // ---------- Quando um chamado pode surgir ----------
  canOffer() {
    const g = this.game, ms = g.missions;
    if (!g.controlsEnabled || this.activeId || this.offer) return false;
    if (ms.status('p1') !== 'concluida') return false;
    for (const m of ms.active()) {
      const o = ms.current(m.id);
      if (!o) continue;
      if (o.limite || ['semDetectar', 'escapar', 'canalizar', 'derrotar', 'resgatar'].includes(o.tipo)) return false;
      if (m.tipo === 'desafio') return false;
    }
    if (g.enemies.alive().length) return false;
    return true;
  }

  pickTemplate() {
    const g = this.game;
    const list = EVENT_TEMPLATES.filter(t => t.id !== this.last && (!t.requerPoder || g.abilities.unlocked(t.requerPoder)));
    let sum = list.reduce((a, t) => a + t.peso, 0), r = Math.random() * sum;
    for (const t of list) { r -= t.peso; if (r <= 0) return t; }
    return list[0];
  }
  pickSpot() {
    const pl = this.game.player.pos;
    const ok = EVENT_SPOTS.filter(([x, z]) => { const d = Math.hypot(x - pl.x, z - pl.z); return d > 22 && d < 85; });
    const list = ok.length ? ok : EVENT_SPOTS;
    const [x, z] = list[Math.floor(Math.random() * list.length)];
    return { x, z };
  }
  makeCtx(tpl, spot) {
    const id = 'ev_' + (++this.seq) + '_' + tpl.id;
    let lm = LANDMARKS[0], bd = 1e9;
    for (const l of LANDMARKS) { const d = Math.hypot(l[1] - spot.x, l[2] - spot.z); if (d < bd) { bd = d; lm = l; } }
    let casa = null; bd = 1e9;
    for (const c of this.game.world.map) if (c.tipo === 'casa' && c.topo) { const d = Math.hypot(c.x - spot.x, c.z - spot.z); if (d < bd) { bd = d; casa = c; } }
    return { id, spot, casa, nomeLocal: lm[0] };
  }

  createOffer(tpl = this.pickTemplate(), spot = this.pickSpot()) {
    const ctx = this.makeCtx(tpl, spot);
    this.offer = { tpl, ctx, t: 20, texto: tpl.chamada(ctx) };
    this.game.audio.play('alerta');
    this.game.ui.eventOffer(this.offer);
    return this.offer;
  }
  ignore() {
    if (!this.offer) return;
    this.game.state.historicoEventos.unshift({ titulo: this.offer.tpl.titulo, resultado: 'ignorado', quando: Date.now() });
    this.trimHistory();
    this.offer = null; this.cool = 55; this.game.ui.eventOffer(null);
  }
  trimHistory() { this.game.state.historicoEventos.length = Math.min(this.game.state.historicoEventos.length, 12); }

  // ---------- Montar o evento no mundo ----------
  accept() {
    const of = this.offer; if (!of) return null;
    const g = this.game, { tpl, ctx } = of;
    this.offer = null; g.ui.eventOffer(null);
    const def = tpl.montar(ctx);
    const m = {
      id: ctx.id, tipo: 'evento', titulo: tpl.titulo, categoriaEvento: tpl.categoria, inicio: 'evento',
      resumo: def.resumo, local: { x: ctx.spot.x, z: ctx.spot.z, nome: 'Perto ' + ctx.nomeLocal },
      objetivos: def.objetivos, recompensas: def.recompensas,
    };
    this.def = def; this.ctx = ctx; this.tpl = tpl;
    this.figures = []; this.items = []; this.meshes = []; this.civs = []; this.smoke = null; this.timers = [];
    this.build(def.props, ctx);
    g.missions.register(m);
    g.missions.start(m.id);
    this.activeId = m.id; this.last = tpl.id;
    return m;
  }

  addInteractable(id, nome, x, y, z, extra = {}) {
    const it = { id, nome, pos: new THREE.Vector3(x, y, z), raio: extra.raio ?? 2.2, ativo: false, evento: this.ctx.id, ...extra };
    this.game.world.interactables.push(it); this.items.push(it);
    return it;
  }
  addMesh(m, x, y, z) { m.position.set(x, y, z); m.castShadow = true; this.game.scene.add(m); this.meshes.push(m); return m; }
  // ponto livre de prédios perto de (x, z)
  freeSpot(x, z, r = 3) {
    const c = this.game.colliders;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, d = i === 0 ? 0 : rand(1, r);
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!c.pointInside || !c.pointInside(px, 0.5, pz)) return [px, pz];
    }
    return [x, z];
  }

  build(p, ctx) {
    const g = this.game, { x, z } = ctx.spot, id = ctx.id;
    if (p.vitima) {
      const [vx, vz] = this.freeSpot(x, z, 1);
      const f = new Figure(g, EXTRAS[p.vitima.extra].visual, vx, vz, { mood: 'aflito' }); this.figures.push(f); f.icon.visible = true;
      this.addInteractable(id + '_vitima', 'Devolver a bolsa', vx, 0, vz, { alvoFig: f });
    }
    if (p.ladrao) {
      const route = this.fleeRoute(x, z);
      const [lx, lz] = this.freeSpot(x + 3, z + 1.5, 1.5);
      g.enemies.spawnDefs(id + '_ladrao', [{ tipo: 'ladrao', pos: [lx, lz], patrulha: route, fugaEvento: 'fuga_' + id }]);
    }
    if (p.crianca) {
      const [cx, cz] = this.freeSpot(x, z, 1);
      const f = new Figure(g, EXTRAS.rafael.visual, cx, cz, { scale: 0.72, mood: 'aflito' }); this.figures.push(f); f.icon.visible = true;
      this.addInteractable(id + '_crianca', 'Devolver a pipa ao Rafinha', cx, 0, cz, { alvoFig: f });
    }
    if (p.pipa) {
      const c = ctx.casa;
      const kite = new THREE.Group();
      const sail = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), toon('#ff5d8f')); sail.scale.set(1, 1.3, 0.12); kite.add(sail);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), toon('#ffd23f')); tail.position.y = -1.1; tail.rotation.z = 0.3; kite.add(tail);
      this.addMesh(kite, c.x, c.topo + 0.8, c.z);
      kite.rotation.set(0.4, 0.7, 0.2);
      this.addInteractable(id + '_pipa', 'Soltar a pipa do telhado', c.x, c.topo, c.z, { raio: 2.6, mesh: kite, item: true, texto: 'Pipa solta! Agora é descer sem ninguém ver.' });
    }
    if (p.idoso) {
      const [ix, iz] = this.freeSpot(x, z, 1);
      const f = new Figure(g, EXTRAS.jorge.visual, ix, iz, { mood: 'aflito' }); this.figures.push(f); f.icon.visible = true;
      this.addInteractable(id + '_idoso', 'Devolver as compras ao Seu Jorge', ix, 0, iz, { alvoFig: f });
    }
    if (p.itens) {
      const looks = [['Laranja', '#ff9a2a', new THREE.SphereGeometry(0.16, 10, 8)], ['Pacote de café', '#7a4a2a', new THREE.BoxGeometry(0.3, 0.4, 0.15)], ['Vidro de remédio', '#d9f0ff', new THREE.CylinderGeometry(0.09, 0.09, 0.28, 10)]];
      for (let i = 0; i < p.itens; i++) {
        const a = i / p.itens * Math.PI * 2 + rand(0, 1), d = rand(5, 9);
        const [ix, iz] = this.freeSpot(x + Math.cos(a) * d, z + Math.sin(a) * d, 2);
        const [nome, cor, geo] = looks[i % looks.length];
        const mesh = this.addMesh(new THREE.Mesh(geo, toon(cor)), ix, 0.2, iz);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 20), new THREE.MeshBasicMaterial({ color: 0xff7a95, transparent: true, opacity: 0.7, side: THREE.DoubleSide, toneMapped: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = -0.17; mesh.add(ring);
        this.addInteractable(`${id}_i${i + 1}`, `Pegar: ${nome}`, ix, 0, iz, { raio: 1.8, mesh, item: true });
      }
    }
    if (p.drone) {
      const pts = [[x + 6, z + 6], [x - 6, z + 6], [x - 6, z - 6], [x + 6, z - 6]];
      g.enemies.spawnDefs(id + '_drone', [{ tipo: 'sentinela', pos: [x + 6, z], patrulha: pts, miraCivis: true }]);
    }
    if (p.pedestres) {
      const vis = ['marta', 'lia', 'jorge'];
      for (let i = 0; i < p.pedestres; i++) {
        const [cx, cz] = this.freeSpot(x + (i ? -3 : 3), z + 2, 1.5);
        this.civs.push(g.npcs.addCivilian({ extra: vis[i % vis.length], pos: [cx, cz] }));
      }
    }
    if (p.resgate) {
      const vis = [EXTRAS.marta.visual, EXTRAS.rafael.visual, EXTRAS.lia.visual];
      for (let i = 0; i < p.resgate; i++) {
        const [rx, rz] = this.freeSpot(x + (i ? -2.2 : 2.2), z + rand(-1.5, 1.5), 1);
        const f = new Figure(g, vis[i % vis.length], rx, rz, { mood: 'preso', scale: i === 1 ? 0.8 : 1 }); this.figures.push(f); f.icon.visible = true;
        this.addInteractable(`${id}_r${i + 1}`, 'Tirar da fumaça', rx, 0, rz, { grupoResgate: id, alvoFig: f, resgate: true });
      }
    }
    if (p.fumaca) {
      const box = this.addMesh(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.4), toon('#3a3f48')), x, 0.55, z - 3.2);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow('#ffb34a', 3)); spark.position.set(0, 0.3, 0.22); box.add(spark);
      const light = new THREE.PointLight(0xff8a3a, 4, 9, 2); light.position.set(x, 1.15, z - 2.7); this.game.gfx?.addVirtualLight(light, light.position, () => this.smoke && this.smoke.light === light);
      // nuvens de fumaça (malhas semitransparentes que sobem e somem)
      const puffs = [];
      const geo = new THREE.IcosahedronGeometry(1, 1);
      for (let i = 0; i < 16; i++) {
        const mat = new THREE.MeshLambertMaterial({ color: 0x4a454f, transparent: true, opacity: 0, depthWrite: false });
        const m = this.addMesh(new THREE.Mesh(geo, mat), x, 0, z); m.castShadow = false;
        puffs.push({ m, mat, age: i / 16 * 4, life: 4 });
      }
      this.smoke = { x, z, r: 5, spark, light, t: 0, puffs };
    }
  }

  fleeRoute(x, z) {
    // entra na rua mais próxima e corre ~170 m pelo mapa, sem voltar pelo mesmo caminho
    let start = 'C', bd = 1e9;
    for (const [k, [nx, nz]] of Object.entries(NODES)) { const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; start = k; } }
    const pts = [], pl = this.game.player.pos;
    // foge para o lado oposto à Violeta
    let cur = start, prev = null, len = 0;
    const first = NODES[start];
    if (Math.abs(x) > 4 && Math.abs(z) < 12) pts.push([x, 0]); else if (Math.abs(x) < 12) pts.push([0, z]);
    pts.push(first);
    while (len < 170 && pts.length < 12) {
      const opts = EDGES[cur].split('').filter(k => k !== prev);
      const choices = opts.length ? opts : EDGES[cur].split('');
      choices.sort((a, b) => Math.hypot(NODES[b][0] - pl.x, NODES[b][1] - pl.z) - Math.hypot(NODES[a][0] - pl.x, NODES[a][1] - pl.z));
      const next = Math.random() < 0.7 ? choices[0] : choices[Math.floor(Math.random() * choices.length)];
      len += Math.hypot(NODES[next][0] - NODES[cur][0], NODES[next][1] - NODES[cur][1]);
      pts.push(NODES[next]); prev = cur; cur = next;
    }
    return pts;
  }

  // ---------- Interações e andamento ----------
  isTarget(itId) {
    const m = this.activeId && this.game.missions.get(this.activeId);
    const o = m && this.game.missions.current(m.id); if (!o) return false;
    const p = this.game.state.missoes[m.id].prog;
    if (o.alvo === itId) return true;
    if (o.alvos && o.alvos.includes(itId) && !p.feitos.includes(itId)) return true;
    return false;
  }
  interact(it) {
    const g = this.game;
    if (it.resgate) {
      it.ativo = false; it.usado = true;
      const f = it.alvoFig, [sx, sz] = this.freeSpot(this.ctx.spot.x + 8, this.ctx.spot.z + 5, 2);
      g.particles.burst(f.pos.x, 1, f.pos.z, 24, { speed: 3, color: 0xffffff, size: 0.5, life: 0.6 });
      f.pos.set(sx, 0, sz); f.mood = 'feliz'; f.rig.body.rotation.x = 0; f.icon.visible = false;
      g.audio.play('item');
      g.ui.toast('Pessoa a salvo, longe da fumaça!', 'bom');
      g.missions.notify('resgatado', { grupo: it.grupoResgate });
      return;
    }
    if (it.alvoFig) { it.alvoFig.mood = 'feliz'; it.alvoFig.icon.visible = false; g.audio.play('item'); }
    if (it.item) {
      it.usado = true;
      g.audio.play('item');
      g.particles.burst(it.pos.x, it.pos.y + 0.5, it.pos.z, 16, { speed: 3, color: 0xff7a95, size: 0.35, life: 0.5 });
      if (it.texto) g.ui.toast(it.texto, 'info');
    }
    g.missions.notify('interagiu', { alvo: it.id });
  }

  update(dt) {
    const g = this.game;
    if (!g.playing) return;
    // chamado esperando resposta
    if (this.offer) {
      if (g.controlsEnabled) this.offer.t -= dt;
      if (g.controlsEnabled && g.input.hit('KeyT')) { g.audio.play('ui'); this.accept(); }
      else if (g.controlsEnabled && g.input.hit('KeyN')) { g.audio.play('ui'); this.ignore(); }
      else if (this.offer.t <= 0) { this.ignore(); g.ui.toast('O chamado foi atendido por outra pessoa.', 'info'); }
      else g.ui.eventOfferTick(this.offer);
    } else if (!this.activeId) {
      if (this.canOffer()) { this.cool -= dt; if (this.cool <= 0) this.createOffer(); }
    }
    // mundo do evento
    if (!this.figures) return;
    this.figures.forEach(f => f.update(dt));
    if (this.activeId) for (const it of this.items) if (!it.usado) it.ativo = this.isTarget(it.id) || (it.resgate && this.isResgateActive());
    for (const it of this.items) if (it.mesh) { it.mesh.visible = !it.usado; if (it.item && !it.usado) it.mesh.rotation.y += dt * 1.5; }
    const s = this.smoke;
    if (s) {
      s.t += dt;
      if (s.t > 0.05) {
        s.t = 0;
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * 6.28, d = Math.random() * s.r;
          g.particles.spawn(s.x + Math.cos(a) * d, rand(0.2, 1.4), s.z + Math.sin(a) * d, { vy: rand(0.6, 1.4), vx: rand(-0.3, 0.3), life: rand(1.6, 2.6), size: rand(1.4, 2.4), color: 0x55505a, drag: 0.4 });
        }
      }
      s.light.intensity = 3 + Math.random() * 3;
      for (const pf of s.puffs) {
        pf.age += dt;
        if (pf.age > pf.life) { pf.age = 0; const a = Math.random() * 6.28, d = Math.random() * s.r * 0.8; pf.ox = Math.cos(a) * d; pf.oz = Math.sin(a) * d; pf.sz = rand(1.2, 2.2); }
        const k = pf.age / pf.life;
        pf.m.position.set(s.x + (pf.ox || 0), 0.6 + k * 4.5, s.z + (pf.oz || 0));
        pf.m.scale.setScalar((pf.sz || 1.6) * (0.6 + k * 0.9));
        pf.m.rotation.y += dt * 0.3;
        pf.mat.opacity = Math.sin(k * Math.PI) * 0.55;
      }
      // fumaça machuca de leve quem fica dentro sem escudo
      const pl = g.player.pos;
      if (this.activeId && Math.hypot(pl.x - s.x, pl.z - s.z) < s.r && !g.abilities.shieldUp && !g.abilities.domeProtects?.(pl)) {
        const st = g.state.player; st.vida = Math.max(5, st.vida - 2.5 * dt);
      }
    }
  }
  isResgateActive() {
    const o = this.activeId && this.game.missions.current(this.activeId);
    return o?.tipo === 'resgatar';
  }

  // ---------- Fim ----------
  onComplete(m) {
    const g = this.game, st = g.state;
    st.estatisticas.eventos++;
    let extra = '';
    if (this.civs?.length) {
      const ok = this.civs.filter(c => !c.fainted).length;
      this.civs.forEach(c => { if (!c.fainted) c.safe = true; });
      if (ok === this.civs.length) { st.player.moedas += 5; extra = ' Ninguém se machucou: +5 moedas.'; }
      st.estatisticas.civisSalvos += ok;
      if (ok) g.progress.gain(ok * 8, 'Civis resgatados');
    }
    st.historicoEventos.unshift({ titulo: m.titulo, resultado: 'ajudou', quando: Date.now() });
    this.trimHistory();
    if (extra) g.ui.toast(extra.trim(), 'bom');
    this.finish(m, 7);
  }
  onFail(m, motivo) {
    const g = this.game;
    g.state.historicoEventos.unshift({ titulo: m.titulo, resultado: 'falhou', quando: Date.now() });
    this.trimHistory();
    g.ui.banner('Evento perdido', `${motivo} Outros chamados vão aparecer pela vila.`);
    g.enemies.despawnGroup(m.id + '_ladrao'); g.enemies.despawnGroup(m.id + '_drone');
    this.finish(m, 0);
  }
  finish(m, delay) {
    const g = this.game;
    delete g.state.missoes[m.id];
    if (g.state.rastreada === m.id) g.state.rastreada = g.missions.tracked()?.id ?? null;
    g.missions.unregister(m.id);
    this.activeId = null; this.cool = rand(70, 110);
    this.items.forEach(it => { it.ativo = false; it.usado = true; });
    const snapshot = { figures: this.figures, items: this.items, meshes: this.meshes, civs: this.civs, smoke: this.smoke };
    this.smoke = null;
    const t = setTimeout(() => this.disposeSet(snapshot), delay * 1000);
    this.timers.push(t);
    this.figures = snapshot.figures.slice(); // continuam animando até sumir
    this.pendingSet = snapshot;
    g.autosave(true);
  }
  disposeSet(s) {
    const g = this.game;
    s.figures.forEach(f => f.dispose());
    if (this.figures) this.figures = this.figures.filter(f => !s.figures.includes(f));
    s.meshes.forEach(mm => g.scene.remove(mm));
    const list = g.world.interactables;
    for (let i = list.length - 1; i >= 0; i--) if (s.items.includes(list[i])) list.splice(i, 1);
    if (s.civs.length) g.npcs.removeCivilians(s.civs);
  }
  cleanup() {
    if (!this.game) return;
    (this.timers || []).forEach(clearTimeout); this.timers = [];
    if (this.figures || this.items) this.disposeSet({ figures: this.figures || [], items: this.items || [], meshes: this.meshes || [], civs: this.civs || [] });
    if (this.activeId) { this.game.missions.unregister(this.activeId); delete this.game.state.missoes[this.activeId]; }
    this.figures = null; this.items = []; this.meshes = []; this.civs = []; this.smoke = null;
    this.game.ui?.eventOffer?.(null);
  }
}
