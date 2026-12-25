import { THREE } from '../core/util.js';
import { MISSIONS, MISSION_BY_ID, CATEGORIES } from '../data/missions.js';
import { ABILITY_BY_ID, ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { apply, addItem, check } from './effects.js';

// Efeitos que reconstroem o mundo ao carregar um save (sem repetir toasts, itens ou diálogos).
const RESTORE_TYPES = new Set(['spawn', 'civis', 'interagivel', 'sensores', 'cameras', 'treino']);

// Motor de missões: categorias, estados (bloqueada/disponível/ativa/concluída), objetivos ligados ao mundo,
// progresso, limites de tempo, falhas com checkpoint e recompensas.
export class Missions {
  constructor(game) { this.game = game; this.dynamic = {}; this.known = null; }

  get s() { return this.game.state.missoes; }
  get(id) { return MISSION_BY_ID[id] || this.dynamic[id] || null; }
  all() { return [...MISSIONS, ...Object.values(this.dynamic)]; }
  register(m) { this.dynamic[m.id] = m; }
  unregister(id) { delete this.dynamic[id]; }

  status(id) {
    const st = this.s[id];
    if (st) return st.estado;
    const m = this.get(id);
    return m && (!m.requer || check(this.game, m.requer)) ? 'disponivel' : 'bloqueada';
  }
  available() { return MISSIONS.filter(m => this.status(m.id) === 'disponivel'); }

  start(id, silent = false) {
    if (this.s[id]) return false;
    const m = this.get(id); if (!m) return false;
    this.s[id] = { estado: 'ativa', obj: 0, prog: this.freshProg() };
    const tr = this.get(this.game.state.rastreada);
    const trActive = tr && tr.id !== id && this.s[tr.id]?.estado === 'ativa';
    if (!trActive) this.game.state.rastreada = silent ? (this.active().find(x => x.tipo === 'principal')?.id ?? id) : id;
    else if (!silent && ['principal', 'evento', 'desafio'].includes(m.tipo)) this.game.state.rastreada = id;
    if (!silent) {
      this.game.ui.missionCard('Missão iniciada', m);
      this.game.audio.play('missao');
    }
    this.enterObjective(m, silent);
    return true;
  }
  freshProg() { return { n: 0, feitos: [], t: 0, t2: 0, canal: 0, ativo: false }; }

  enterObjective(m, silent = false) {
    const o = this.current(m.id); if (!o) return;
    apply(this.game, o.aoIniciar);
    if (o.dica && !silent) this.game.ui.hint(o.dica);
  }

  // Inicia missões automáticas e restaura o estado do mundo (save carregado).
  boot(isNewGame) {
    for (const m of MISSIONS) if (m.inicio === 'auto' && !this.s[m.id] && this.status(m.id) === 'disponivel') this.start(m.id, !isNewGame || m.tipo !== 'principal');
    if (!isNewGame) this.restore();
    this.syncUnlocks();
    this.known = new Set(this.available().map(m => m.id));
  }

  // Poderes cuja missão de desbloqueio já foi concluída (saves antigos ganham os poderes novos).
  syncUnlocks() {
    const d = this.game.state.desbloqueados;
    for (const a of ABILITIES) if (!d.includes(a.id) && (a.desbloqueio === 'inicial' || this.status(a.desbloqueio) === 'concluida')) d.push(a.id);
  }

  restore() {
    const g = this.game;
    for (const [id, st] of Object.entries(this.s)) {
      const m = this.get(id); if (!m) continue;
      st.prog ||= this.freshProg();
      const upto = st.estado === 'concluida' ? m.objetivos.length : st.obj;
      for (let i = 0; i < upto; i++) {
        const o = m.objetivos[i];
        apply(g, (o.aoIniciar || []).filter(e => e.tipo === 'interagivel'));
        apply(g, (o.aoConcluir || []).filter(e => e.tipo === 'interagivel'));
        if (o.tipo === 'coletar') o.alvos.forEach(id => { const it = g.world.interactables.find(i => i.id === id); if (it) it.ativo = false; });
      }
      if (st.estado === 'ativa') {
        const o = m.objetivos[st.obj];
        apply(g, (o.aoIniciar || []).filter(e => RESTORE_TYPES.has(e.tipo)));
        apply(g, o.aoRestaurar); // Atualização 9: inimigos que nasceram em um objetivo anterior
        // itens já recolhidos não voltam a aparecer; o resto do objetivo volta a ficar interagível
        if (o.tipo === 'coletar') o.alvos.forEach(a => { const it = g.world.interactables.find(i => i.id === a); if (it) it.ativo = !st.prog.feitos.includes(a); });
        if (['interagir', 'investigar', 'canalizar'].includes(o.tipo)) { const it = g.world.interactables.find(i => i.id === o.alvo); if (it && !o.aoIniciar?.some(e => e.tipo === 'interagivel')) it.ativo = true; }
      }
    }
    g.setSensors(this.current('m1')?.id === 'galpao');
    g.props.setCameras(this.current('p5')?.id === 'entrar');
  }

  current(id) {
    const st = this.s[id]; if (!st || st.estado !== 'ativa') return null;
    return this.get(id)?.objetivos[st.obj] || null;
  }
  active() { return this.all().filter(m => this.s[m.id]?.estado === 'ativa'); }
  tracked() {
    const id = this.game.state.rastreada;
    if (id && this.s[id]?.estado === 'ativa' && this.get(id)) return this.get(id);
    const act = this.active();
    return act.find(m => m.tipo === 'principal') || act[0] || null;
  }

  dialogueFor(npc) {
    for (const m of this.active()) { const o = this.current(m.id); if (o?.tipo === 'falar' && o.npc === npc) return o.dialogo; }
    return null;
  }

  // ---------- Progresso ----------
  progress(m) {
    const st = this.s[m.id], total = m.objetivos.length;
    if (!st) return { done: 0, total, frac: 0 };
    if (st.estado === 'concluida') return { done: total, total, frac: 1 };
    const o = m.objetivos[st.obj];
    const sub = this.subProgress(m, o);
    return { done: st.obj, total, frac: (st.obj + (sub ? sub.frac : 0)) / total, sub };
  }
  subProgress(m, o) {
    const p = this.s[m.id]?.prog; if (!p || !o) return null;
    const f = (a, b, label) => ({ a, b, frac: Math.min(1, a / b), label: label ?? `${a}/${b}` });
    switch (o.tipo) {
      case 'contar': case 'resgatar': return f(p.n, o.total);
      case 'coletar': return f(p.feitos.length, o.alvos.length);
      case 'visitar': return f(p.feitos.length, o.pontos.length);
      case 'coletarEcos': return f(this.game.state.ecos.length, o.total);
      case 'derrotar': { const left = this.game.enemies.groupAlive(o.grupo); return { a: 0, b: 0, frac: 0, label: `${left} restante${left === 1 ? '' : 's'}` }; }
      case 'manter': return f(Math.floor(p.t2), o.segundos, `${p.t2.toFixed(1)}s / ${o.segundos}s`);
      case 'canalizar': return f(p.canal, o.segundos, `${Math.floor(p.canal / o.segundos * 100)}%`);
      default: return null;
    }
  }
  timeLeft(m) {
    const o = this.current(m.id), p = this.s[m.id]?.prog; if (!o || !p) return null;
    const lim = o.limite ?? (o.tipo === 'escapar' ? o.segundos : null);
    return lim ? Math.max(0, lim - p.t) : null;
  }

  // ---------- Eventos do jogo ----------
  notify(type, data = {}) {
    for (const m of this.active()) {
      const o = this.current(m.id); if (!o) continue;
      const p = this.s[m.id].prog;
      if (o.falhaEvento && type === o.falhaEvento) { this.fail(m, type.startsWith('fuga') ? 'O ladrão escapou.' : 'Você foi vista pelos sensores.'); continue; }
      let done = false;
      // Atualização 7: desafios que só permitem alguns poderes
      if (type === 'poder' && o.permitidos && !o.permitidos.includes(data.id)) { this.fail(m, 'Você usou um poder fora da regra do desafio.'); continue; }
      if (type === 'falou' && o.tipo === 'falar' && o.npc === data.npc && o.dialogo === data.dialogo) done = true;
      if (type === 'grupoDerrotado' && o.tipo === 'derrotar' && o.grupo === data.grupo) done = true;
      if (type === 'interagiu') {
        if ((o.tipo === 'interagir' || o.tipo === 'investigar') && o.alvo === data.alvo) done = true;
        if (o.tipo === 'coletar' && o.alvos.includes(data.alvo) && !p.feitos.includes(data.alvo)) {
          p.feitos.push(data.alvo);
          if (p.feitos.length < o.alvos.length) this.game.ui.toast(`${o.texto}: ${p.feitos.length}/${o.alvos.length}`, 'objetivo');
          done = p.feitos.length >= o.alvos.length;
        }
        if (o.tipo === 'canalizar' && o.alvo === data.alvo) { p.ativo = true; this.game.ui.toast(o.aviso || 'Copiando... fique perto do terminal.', 'info'); }
      }
      if (type === 'eco' && o.tipo === 'coletarEcos' && this.game.state.ecos.length >= o.total) done = true;
      if (o.tipo === 'contar' && type === o.evento && (o.valor === undefined || data.id === o.valor)) { p.n++; done = p.n >= o.total; }
      if (o.tipo === 'resgatar' && type === 'resgatado' && data.grupo === o.grupo) { p.n++; done = p.n >= o.total; }
      if (type === 'detectada' && o.tipo === 'semDetectar') { this.fail(m, 'Você foi detectada!'); continue; }
      if (done) this.advance(m);
    }
  }

  update(dt) {
    const g = this.game, pl = g.player.pos;
    for (const m of this.active()) {
      const o = this.current(m.id); if (!o) continue;
      const p = this.s[m.id].prog;
      p.t += dt;
      const inArea = (a) => Math.hypot(pl.x - a.x, pl.z - a.z) < a.r && (a.yMin === undefined || pl.y >= a.yMin);
      let done = false;
      switch (o.tipo) {
        case 'chegar': case 'semDetectar': done = inArea(o.area); break;
        case 'encontrar': { const n = g.npcs.get(o.npc); done = n && n.pos.distanceTo(pl) < (o.raio || 4); break; }
        case 'visitar':
          for (const pt of o.pontos) if (!p.feitos.includes(pt.nome) && inArea(pt)) {
            p.feitos.push(pt.nome); g.audio.play('item'); g.ui.toast(`Lugar visitado: ${pt.nome} (${p.feitos.length}/${o.pontos.length})`, 'objetivo');
          }
          done = p.feitos.length >= o.pontos.length; break;
        case 'manter':
          if (o.condicao === 'invisivel' && g.abilities.invisible) p.t2 += dt; else p.t2 = 0;
          done = p.t2 >= o.segundos; break;
        case 'curar': { const n = g.npcs.get(o.npc); done = !!n && !!g.luz?.auroras.some(a => a.t > 1.2 && Math.hypot(n.pos.x - a.c.x, n.pos.z - a.c.z) < a.pr.raio); break; } // Atualização 9
        case 'escapar': done = Math.hypot(pl.x - o.centro.x, pl.z - o.centro.z) > o.raio; break;
        case 'canalizar': {
          const it = g.world.interactables.find(i => i.id === o.alvo);
          if (p.ativo) {
            if (it && it.pos.distanceTo(pl) < (o.raio || 3)) { p.canal += dt; g.world.setMonitor?.(Math.sin(p.t * 10) * 0.5 + 0.5); }
            else { p.ativo = false; g.ui.toast(o.avisoPausa || 'Cópia pausada: volte para perto do terminal e aperte E.', 'ruim'); }
          }
          done = p.canal >= o.segundos; break;
        }
        // Atualização 8: se o grupo do objetivo já foi todo derrotado (por exemplo antes de o objetivo começar), ele conclui sozinho
        case 'contar': case 'derrotar':
          if (m.capitulo >= 2 && (o.grupo) && p.t > 0.6 && g.enemies.list.some(e => e.grupo === o.grupo) && g.enemies.groupAlive(o.grupo) === 0) done = true;
          break;
        default: break;
      }
      if (done) { this.advance(m); continue; }
      const lim = o.limite ?? (o.tipo === 'escapar' ? o.segundos : null);
      if (lim && p.t > lim) this.fail(m, o.tipo === 'escapar' ? 'Os reforços te cercaram.' : 'O tempo acabou.');
    }
    // avisa quando missões novas ficam disponíveis
    if (this.known) {
      for (const m of this.available()) if (!this.known.has(m.id)) {
        this.known.add(m.id);
        if (m.inicio !== 'auto') { this.game.ui.missionCard(m.tipo === 'desafio' ? 'Novo desafio disponível' : 'Nova missão disponível', m); this.game.audio.play('objetivo'); }
      }
    }
  }

  fail(m, motivo) {
    const g = this.game, st = this.s[m.id], o = this.current(m.id);
    if (!st || !o) return;
    apply(g, o.aoFalhar);
    g.audio.play('semEnergia');
    if (m.tipo === 'evento') { g.events.onFail(m, motivo); return; }
    if (m.tipo === 'desafio') {
      delete this.s[m.id];
      g.ui.banner('Desafio falhou', `${motivo} Volte ao feixe roxo para tentar de novo.`);
      return;
    }
    st.prog = this.freshProg();
    g.ui.banner('Objetivo reiniciado', motivo);
    if (o.checkpoint) { g.player.pos.set(o.checkpoint[0], 0, o.checkpoint[1]); g.player.vel.set(0, 0, 0); }
    g.abilities.setInvisible(false);
    g.enemies.resetAggro();
    apply(g, (o.aoIniciar || []).filter(e => RESTORE_TYPES.has(e.tipo)));
  }

  advance(m) {
    const g = this.game, st = this.s[m.id];
    const o = m.objetivos[st.obj];
    g.hooks.beforeObjectiveDone?.(m, o);
    apply(g, o.aoConcluir);
    st.obj++; st.prog = this.freshProg();
    if (st.obj >= m.objetivos.length) this.complete(m);
    else {
      const next = m.objetivos[st.obj];
      g.audio.play('objetivo');
      g.ui.objectiveFlash(next.texto, m);
      this.enterObjective(m);
    }
    if (m.tipo !== 'evento') g.autosave();
  }

  complete(m) {
    const g = this.game, st = this.s[m.id], r = m.recompensas || {};
    st.estado = 'concluida';
    g.audio.play('missao');
    g.ui.missionCard('Missão concluída', m, rewardLines(r));
    if (r.xp) apply(g, [{ tipo: 'xp', valor: r.xp, motivo: ({ principal: 'Missão principal', secundaria: 'Missão secundária', desafio: 'Desafio', evento: 'Chamado' })[m.tipo] || 'Missão' }]);
    if (r.moedas) g.state.player.moedas += r.moedas;
    if (r.pontos) g.state.player.pontos += r.pontos;
    (r.itens || []).forEach(([id, q]) => addItem(g, id, q));
    (r.desbloqueiaPoderes || []).forEach(id => apply(g, [{ tipo: 'desbloquear', poder: id }]));
    (r.melhorias || []).forEach(([id, nivel]) => apply(g, [{ tipo: 'nivelPoder', poder: id, nivel }]));
    g.progress?.sync();
    if (m.tipo === 'desafio') g.state.estatisticas.desafios++;
    apply(g, r.efeitos);
    if (m.tipo === 'evento') g.events.onComplete(m);
    if (g.state.rastreada === m.id) g.state.rastreada = this.tracked()?.id ?? null;
  }

  // ---------- Onde fica o objetivo ----------
  targets(m) {
    const o = m && this.current(m.id); if (!o) return [];
    const g = this.game, p = this.s[m.id].prog, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const itPos = (id) => { const it = g.world.interactables.find(i => i.id === id); return it ? it.pos.clone().setY(it.pos.y + 1.2) : null; };
    switch (o.tipo) {
      case 'falar': case 'encontrar': case 'curar': { const n = g.npcs.get(o.npc); return n ? [n.pos.clone().setY(2.2)] : []; }
      case 'chegar': case 'semDetectar': return [V(o.area.x, (o.area.yMin || 0) + 1, o.area.z)];
      case 'visitar': return o.pontos.filter(pt => !p.feitos.includes(pt.nome)).map(pt => V(pt.x, (pt.yMin || 0) + 1, pt.z));
      case 'interagir': case 'investigar': case 'canalizar': return [itPos(o.alvo)].filter(Boolean);
      case 'coletar': return o.alvos.filter(a => !p.feitos.includes(a)).map(itPos).filter(Boolean);
      case 'resgatar': return g.world.interactables.filter(i => i.ativo && i.grupoResgate === o.grupo).map(i => i.pos.clone().setY(1.6));
      case 'derrotar': return g.enemies.alive().filter(e => e.grupo === o.grupo).map(e => e.center().setY(e.headY + 0.8));
      case 'escapar': { const pl = g.player.pos, d = V(pl.x - o.centro.x, 0, pl.z - o.centro.z).normalize(); return [V(o.centro.x + d.x * (o.raio + 3), 1, o.centro.z + d.z * (o.raio + 3))]; }
      case 'contar': {
        const pr = g.props;
        if (o.evento === 'anel') { const r = pr.rings.find(x => !x.lit); return r ? [r.pos.clone()] : []; }
        if (o.evento === 'alvo') return [V(pr.T.x, 1.5, pr.T.z + 8)];
        if (o.evento.startsWith('sensor')) return [V(pr.laser.x, 1.5, (pr.laser.z1 + pr.laser.z2) / 2)];
        if (o.evento === 'bloqueio') return [pr.launcher.position.clone().setY(1.5)];
        return [];
      }
      default: return [];
    }
  }
  targetPos(m = this.tracked()) {
    const list = this.targets(m); if (!list.length) return null;
    const pl = this.game.player.pos;
    return list.reduce((a, b) => (a.distanceTo(pl) <= b.distanceTo(pl) ? a : b));
  }
}

export function rewardLines(r = {}) {
  const out = [];
  if (r.xp) out.push(`+${r.xp} XP`);
  if (r.moedas) out.push(`+${r.moedas} moedas`);
  if (r.pontos) out.push(`+${r.pontos} ponto${r.pontos > 1 ? 's' : ''} de habilidade`);
  (r.desbloqueiaPoderes || []).forEach(id => out.push(`Novo poder: ${ABILITY_BY_ID[id].nome}`));
  (r.melhorias || []).forEach(([id, n]) => out.push(`${ABILITY_BY_ID[id].nome} nível ${n}`));
  (r.itens || []).forEach(([id, q]) => out.push(`${ITEMS[id]?.nome ?? id}${q > 1 ? ' ×' + q : ''}`));
  return out;
}

export { CATEGORIES };
