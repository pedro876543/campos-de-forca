import { THREE, storage, clamp } from './core/util.js';
import { Stage } from './core/scene.js';
import { Colliders } from './core/collision.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { Particles, Transients, updateEnergyTime } from './core/fx.js';
import { buildVila } from './world/vila.js';
import { Player, CameraRig, CAM_DEFAULTS, CAM_LIMITS } from './game/player.js';
import { Abilities } from './game/abilities.js';
import { ABILITIES, XP_TABLE } from './data/abilities.js'; // Atualização 8
import { Enemies } from './game/enemies.js';
import { NPCs } from './game/npcs.js';
import { Missions } from './game/missions.js';
import { EventManager } from './game/events.js';
import { MissionProps } from './world/props.js';
import { Dialogue } from './game/dialogue.js';
import { UI } from './game/ui.js';
import { newState, Save } from './game/state.js';
import { apply, addXP } from './game/effects.js';
import { Progression } from './game/progression.js';
import { XP_VALUES } from './data/skilltree.js';
import { ITEMS } from './data/items.js';
import { CHARACTERS } from './data/characters.js';
import { Combat } from './game/combat.js';
import { Powers } from './game/powers.js';
import { Evolution } from './game/evolution.js';
import { Graphics } from './render/graficos.js'; // Atualização 5
import { buildArena } from './world/arena.js';
import { Sombras } from './game/sombras.js';
import { buildCentro } from './world/centro.js';
import { Luz, LIGHT_POWERS } from './game/luz.js'; // Atualização 9
import { buildParque } from './world/parque.js';
import { DIFFICULTY } from './data/combat.js';

const $ = (s) => document.getElementById(s);
const SETTINGS_KEY = 'entre-sombras-config';

class Game {
  constructor() {
    this.canvas = $('game');
    const saved = storage.get(SETTINGS_KEY) || {};
    // configuração antiga tinha uma sensibilidade só
    if (saved.sens !== undefined && saved.sensH === undefined) { saved.sensH = saved.sensV = saved.sens; }
    this.settings = { volume: 0.6, qualidade: 'alta', dificuldade: 'normal', ...CAM_DEFAULTS, ...saved };
    // Atualização 7: o ajuste automático antigo gravava "Média" por cima da escolha do jogador. Volta uma vez para Alta e passa a respeitar a escolha.
    if (!this.settings.qualidadeRestaurada) { if (this.settings.qualidade === 'media' && !this.settings.qualidadeEscolhida) this.settings.qualidade = 'alta'; this.settings.qualidadeRestaurada = true; this.settings.qualidadeEscolhida = true; }
    this.stage = new Stage(this.canvas);
    this.stage.baseFov = this.settings.fov;
    this.scene = this.stage.scene;
    this.colliders = new Colliders();
    this.input = new Input(this.canvas);
    this.input.gameActive = () => this.controlsEnabled;
    this.audio = new Audio(); this.audio.setVolume(this.settings.volume);
    this.particles = new Particles(this.scene);
    this.fx = new Transients(this.scene);
    this.state = newState();
    this.hooks = {};
    this.world = buildVila(this);
    this.props = new MissionProps(this);
    this.arena = buildArena(this); // Atualização 4: Pátio de Testes do Véu
    this.centro = buildCentro(this); // Atualização 8: Centro de Nova Aurora (Capítulo 3)
    this.parque = buildParque(this); // Atualização 9: Parque das Garças, Observatório e Bloco de Ciências (Capítulo 2)
    this.world.interactables.forEach(i => { i.padrao = i.ativo; });
    this.player = new Player(this);
    this.camRig = new CameraRig(this);
    this.abilities = new Abilities(this);
    this.progress = new Progression(this);
    this.enemies = new Enemies(this);
    this.enemies.perches = this.arena.perches;
    this.combat = new Combat(this); this.cinematic = false;
    this.powers = new Powers(this); // Atualização 7: poderes novos, talentos e combinações
    this.evolution = new Evolution(this); // Atualização 7: energia avançada, modificadores e visual
    this.sombras = new Sombras(this); // Atualização 8: poderes de sombra (Capítulo 3)
    this.luz = new Luz(this); // Atualização 9: poderes de luz (Capítulo 2)
    this.npcs = new NPCs(this);
    this.missions = new Missions(this);
    this.dialogue = new Dialogue(this);
    this.ui = new UI(this);
    this.events = new EventManager(this);
    this.playing = false; this.paused = false; this.time = 0; this.fpsProbe = { t: 0, n: 0, done: false };
    this.player.pos.set(this.world.spawn.x, 0, this.world.spawn.z);
    this.stage.setTime('dia', true);
    this.applyQuality(this.settings.qualidade);

    this.hooks.beforeObjectiveDone = (m, o) => {
      if (o.id === 'proteger') {
        const r = this.npcs.releaseCivilians();
        this.state.estatisticas.civisSalvos += r.salvos;
        if (r.salvos) addXP(this, r.salvos * XP_VALUES.civil, 'Civis resgatados');
        this.ui.toast(r.desmaiados === 0 ? 'Todos os vizinhos estão a salvo!' : `${r.salvos} vizinhos a salvo, ${r.desmaiados} desmaiaram com o susto.`, r.desmaiados ? 'info' : 'bom');
        if (r.desmaiados === 0) apply(this, [{ tipo: 'flag', id: 'praca_perfeita', valor: true }]);
      }
      if (o.id === 'galpao') this.setSensors(false);
      // Atualização 9: alunos no pátio da escola
      if (o.id === 'alunos' && m.id === 'r1') {
        const r = this.npcs.releaseCivilians();
        this.state.estatisticas.civisSalvos += r.salvos;
        if (r.salvos) addXP(this, r.salvos * XP_VALUES.civil, 'Civis resgatados');
        this.ui.toast(r.desmaiados === 0 ? 'Todos os alunos estão a salvo!' : `${r.salvos} alunos a salvo, ${r.desmaiados} desmaiaram com o susto.`, r.desmaiados ? 'info' : 'bom');
      }
      // Atualização 8: funcionários do Banco Aurora
      if (o.id === 'refens' && m.id === 'q2') {
        const r = this.npcs.releaseCivilians();
        this.state.estatisticas.civisSalvos += r.salvos;
        if (r.salvos) addXP(this, r.salvos * XP_VALUES.civil, 'Civis resgatados');
        this.ui.toast(r.desmaiados === 0 ? 'Os funcionários do banco estão a salvo!' : `${r.salvos} funcionários a salvo, ${r.desmaiados} desmaiaram com o susto.`, r.desmaiados ? 'info' : 'bom');
      }
    };

    this.bindMenus();
    this.setupTouch();
    this.gfx = new Graphics(this); // Atualização 5: gráficos avançados
    window.__gfx = this.gfx;
    window.__game = this;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  // Altera uma configuração, aplica na hora e salva (camera: true atualiza só o rótulo do slider).
  setSetting(k, v, fromWheel = false) {
    this.settings[k] = v;
    if (k === 'fov') { this.stage.baseFov = v; this.stage.resize(); }
    if (k === 'camDist' && !fromWheel) this.camRig.targetDist = v;
    if (k === 'volume') this.audio.setVolume(v);
    this.saveSettings();
    if (fromWheel) this.refreshCameraSettings?.();
  }
  resetCameraSettings() {
    for (const [k, v] of Object.entries(CAM_DEFAULTS)) this.setSetting(k, v);
    this.refreshCameraSettings();
  }
  buildCameraSettings() {
    const box = $('cam-settings'); if (!box) return;
    const fmt = { sensH: v => v.toFixed(2) + '×', sensV: v => v.toFixed(2) + '×', camDist: v => v.toFixed(1) + ' m', suavidade: v => Math.round(v) + '%', fov: v => Math.round(v) + '°' };
    const names = { sensH: 'Sensibilidade horizontal', sensV: 'Sensibilidade vertical', camDist: 'Distância da câmera', suavidade: 'Suavidade', fov: 'Campo de visão (FOV)' };
    const help = { sensH: 'Velocidade ao girar para os lados', sensV: 'Velocidade ao olhar para cima e para baixo', camDist: 'Perto ou longe da Violeta (a roda do mouse também muda)', suavidade: '0% acompanha na hora, 100% bem macia', fov: 'Amplitude da visão' };
    box.innerHTML = Object.keys(fmt).map(k => {
      const [mn, mx, st] = CAM_LIMITS[k];
      return `<label class="cam-row"><span class="cam-name">${names[k]}<small>${help[k]}</small></span>
        <input type="range" id="cam-${k}" min="${mn}" max="${mx}" step="${st}"><output id="cam-${k}-v"></output></label>`;
    }).join('') + `<label class="cam-row check"><span class="cam-name">Inverter eixo vertical<small>Mouse para cima olha para baixo</small></span><input type="checkbox" id="cam-invertY"><output id="cam-invertY-v"></output></label>`;
    for (const k of Object.keys(fmt)) {
      const inp = $('cam-' + k);
      inp.addEventListener('input', () => { this.setSetting(k, +inp.value); $('cam-' + k + '-v').textContent = fmt[k](+inp.value); $('cam-saved').textContent = 'Salvo automaticamente'; });
    }
    $('cam-invertY').addEventListener('change', e => { this.setSetting('invertY', e.target.checked); $('cam-invertY-v').textContent = e.target.checked ? 'Sim' : 'Não'; $('cam-saved').textContent = 'Salvo automaticamente'; });
    $('cam-reset').addEventListener('click', () => { this.audio.play('ui'); this.resetCameraSettings(); $('cam-saved').textContent = 'Padrões restaurados'; });
    this.camFmt = fmt;
  }
  refreshCameraSettings() {
    if (!this.camFmt) return;
    for (const k of Object.keys(this.camFmt)) { const inp = $('cam-' + k); if (!inp) continue; inp.value = this.settings[k]; $('cam-' + k + '-v').textContent = this.camFmt[k](+this.settings[k]); }
    $('cam-invertY').checked = !!this.settings.invertY; $('cam-invertY-v').textContent = this.settings.invertY ? 'Sim' : 'Não';
  }

  get controlsEnabled() { return this.playing && !this.paused && !this.ui.menuOpen && !this.dialogue.open && !this.cinematic; }

  // ---------- Fluxo de jogo ----------
  resetWorld() {
    this.enemies.clear(); this.npcs.clearCivilians(); this.abilities.cancelAll(); this.combat.cancelAll();
    this.world.interactables.forEach(i => { i.ativo = i.padrao; if (i.mesh) i.mesh.visible = true; });
    this.setSensors(false);
    this.events.reset();
    this.ui.clearQueue();
    this.props.treino('parar'); this.props.treino('alvos'); this.props.treino('aneis'); this.props.setCameras(false);
    this.world.setDoorOpen(false); this.doorOpen = false;
    this.dialogue.queue = [];
  }

  newGame() {
    this.state = newState();
    this.resetWorld();
    this.progress.sync(); this.progress.restore(); this.evolution.init();
    const sp = this.world.spawn;
    this.player.pos.set(sp.x, 0, sp.z); this.player.rot = sp.rot; this.camRig.yaw = 0; this.camRig.pitch = 0.3;
    this.stage.setTime('dia', true);
    this.startPlaying();
    this.ui.banner('Entre Sombras', 'Capítulo 1 · Vila Jacarandá, sábado de manhã');
    setTimeout(() => { if (this.playing) this.missions.boot(true); }, 1600);
    setTimeout(() => this.ui.hint('WASD para andar, Shift para correr, Espaço para pular. Clique na tela para girar a câmera com o mouse.'), 900);
  }

  // Atualização 9: começar direto no Capítulo 2. O Capítulo 1 conta como concluído, com os poderes da história e nível 6.
  newGameChapter2() {
    const st = this.state = newState();
    this.resetWorld();
    this.skipMissions(['p1', 'p2', 'p3', 'p4', 'm1', 'p5']);
    Object.assign(st.flags, { capitulo1: true, operacao_noturna: true, galpao_aberto: true, inicio_cap2: true });
    const p = st.player, lv = 6;
    p.nivel = lv; p.xp = XP_TABLE[lv];
    p.pontos = (lv - 1) + 1 + 4; // pontos dos níveis (+1 do marco do nível 5) e das missões do Capítulo 1
    p.energiaMax = p.energia = 100 + (lv - 1) * 6; p.vidaMax = p.vida = 100 + (lv - 1) * 8; p.moedas = 90;
    st.inventario = { caderno: 1, barra_turbo: 2, curativo: 2, cartao_veu: 1, pendrive: 1 };
    st.afinidade.caio = 70; st.afinidade.helena = 60;
    this.progress.sync(); this.progress.restore(); this.evolution.init();
    this.player.pos.set(0, 0, -48); this.player.rot = Math.PI; this.camRig.yaw = 0; this.camRig.pitch = 0.3;
    this.stage.setTime('dia', true);
    this.startPlaying();
    this.missions.boot(false);
    this.missions.known = new Set(this.missions.available().map(m => m.id));
    setTimeout(() => { if (this.playing && !this.missions.s.r1) this.missions.start('r1'); }, 1400);
    setTimeout(() => this.ui.hint('Você começou no Capítulo 2: tem pontos de habilidade guardados (U). Os poderes de luz vão para a barra 2 (Y).'), 6000);
  }
  // marca missões como concluídas e libera os poderes que elas dão
  skipMissions(ids) {
    const st = this.state;
    for (const id of ids) st.missoes[id] = { estado: 'concluida', obj: this.missions.get(id).objetivos.length, prog: this.missions.freshProg() };
    for (const a of ABILITIES) if (a.desbloqueio !== 'arvore' && !st.desbloqueados.includes(a.id) && this.missions.status(a.desbloqueio) === 'concluida') st.desbloqueados.push(a.id);
  }

  // Atualização 8: começar direto no Capítulo 3. Os Capítulos 1 e 2 contam como concluídos (Atualização 9),
  // com os poderes da história, nível 8 e pontos guardados para gastar na árvore.
  newGameChapter3() {
    const st = this.state = newState();
    this.resetWorld();
    this.skipMissions(['p1', 'p2', 'p3', 'p4', 'm1', 'p5', 'r1', 'r2', 'r3', 'r4']);
    Object.assign(st.flags, { capitulo1: true, operacao_noturna: true, galpao_aberto: true, inicio_cap3: true, capitulo2: true, escola_aberta: true, base_ativa: true });
    LIGHT_POWERS.forEach((id, i) => { st.loadoutAlt[i] = id; }); // Atualização 9: poderes do Capítulo 2 na barra 2 (sobram 4 espaços para os de sombra)
    const p = st.player, lv = 8;
    p.nivel = lv; p.xp = XP_TABLE[lv];
    p.pontos = (lv - 1) + 1 + 4; // pontos dos níveis (+1 do marco do nível 5) e das missões do Capítulo 1
    p.energiaMax = p.energia = 100 + (lv - 1) * 6; p.vidaMax = p.vida = 100 + (lv - 1) * 8; p.moedas = 120;
    st.inventario = { caderno: 1, barra_turbo: 2, curativo: 2, cartao_veu: 1, pendrive: 1, diario_pai: 1, chave_pendrive: 1 };
    st.afinidade.caio = 70; st.afinidade.helena = 60;
    st.tempo = 'entardecer'; st.regiao = 'centro';
    this.progress.sync(); this.progress.restore(); this.evolution.init();
    this.player.pos.set(101, 0, 0); this.player.rot = -Math.PI / 2; this.camRig.yaw = Math.PI / 2; this.camRig.pitch = 0.3;
    this.stage.setTime('entardecer', true);
    this.startPlaying();
    this.missions.boot(false);
    this.missions.known = new Set(this.missions.available().map(m => m.id));
    setTimeout(() => { if (this.playing && !this.missions.s.q1) this.missions.start('q1'); }, 1400);
    setTimeout(() => this.ui.hint('Você começou no Capítulo 3: tem pontos de habilidade guardados (U). Os poderes de sombra vão para a barra 2 (Y).'), 6000);
  }

  loadGame(data) {
    const st = data || Save.read();
    if (!st) { this.ui.toast('Nenhum jogo salvo encontrado', 'ruim'); return; }
    this.state = st;
    this.resetWorld();
    const p = st.player;
    this.player.pos.set(p.x, p.y, p.z); this.player.rot = p.rot; this.camRig.yaw = p.rot + Math.PI;
    this.stage.setTime(st.tempo, true);
    this.missions.boot(false);
    this.progress.sync(); this.progress.restore(); this.evolution.init();
    st.ecos.forEach(id => { const it = this.world.interactables.find(i => i.id === id); if (it) { it.ativo = false; it.mesh.visible = false; } });
    this.startPlaying();
    this.ui.banner('Jogo carregado', st.salvoEm ? `Salvo em ${new Date(st.salvoEm).toLocaleString('pt-BR')}` : '');
  }

  startPlaying() {
    this.playing = true; this.paused = false;
    $('title').hidden = true; $('hud').hidden = false; $('pause').hidden = true;
    document.body.classList.add('in-game');
    this.audio.unlock();
  }

  toTitle() {
    this.playing = false; this.paused = false;
    $('pause').hidden = true; this.ui.closeMenu(); this.dialogue.open = false; $('dialogue').hidden = true;
    $('hud').hidden = true; $('title').hidden = false;
    document.body.classList.remove('in-game', 'invisible');
    this.refreshTitle();
  }

  snapshot() {
    const p = this.player.pos;
    Object.assign(this.state.player, { x: p.x, y: p.y, z: p.z, rot: this.player.rot });
    return JSON.parse(JSON.stringify(this.state));
  }
  autosave(silent = false) {
    if (!this.playing) return;
    const ok = Save.write(this.snapshot());
    if (!silent) { const s = $('save-ind'); s.hidden = false; s.textContent = ok ? 'Progresso salvo' : 'Não foi possível salvar neste navegador'; clearTimeout(this.sit); this.sit = setTimeout(() => { s.hidden = true; }, 1800); }
    return ok;
  }

  setSensors(on) {
    const s = this.world.sensor; s.ativo = on; s.mesh.visible = on; s.disparado = false;
  }
  queueDialogue(id) { this.dialogue.start(id, {}); }

  useItem(id) {
    const it = ITEMS[id], inv = this.state.inventario;
    if (!it || it.tipo !== 'consumivel' || !(inv[id] > 0)) { this.ui.toast(`Você não tem ${it ? it.nome : 'esse item'}`, 'ruim'); return; }
    inv[id]--; if (!inv[id]) delete inv[id];
    apply(this, it.usar);
    this.audio.play('item');
    this.ui.toast(`Usou ${it.nome}`, 'bom');
  }

  // ---------- Interação ----------
  findInteraction() {
    const p = this.player.pos;
    const fin = this.combat.finisherOption(); // Atualização 4: finalizações
    if (fin) return fin;
    const trapped = this.enemies.trappedNear(p);
    if (trapped) return { texto: `Neutralizar ${trapped.type.nome}`, run: () => trapped.neutralize() };
    let best = null, bd = 2.8;
    for (const n of this.npcs.story) {
      const d = n.pos.distanceTo(p);
      if (d < bd && Math.abs(p.y - n.pos.y) < 1.5) { bd = d; best = { texto: `Falar com ${n.def.nome}`, run: () => this.talkTo(n) }; }
    }
    const beacon = this.props.beaconNear(p);
    if (beacon && bd > 1.2) { bd = 1.2; best = { texto: `Iniciar missão: ${beacon.titulo}`, run: () => this.missions.start(beacon.id) }; }
    for (const it of this.world.interactables) {
      if (!it.ativo) continue;
      if (it.soInvisivel && !this.abilities.invisible) continue;
      const d = it.pos.distanceTo(p.clone().setY(p.y + (it.eco ? 1 : 0)));
      if (d < it.raio && d < bd + 0.5) { bd = d; best = { texto: it.nome, run: () => this.useInteractable(it) }; }
    }
    return best;
  }

  talkTo(npc) {
    const mission = this.missions.dialogueFor(npc.id);
    const id = mission || npc.def.dialogos[0].id;
    this.dialogue.start(id, { npc: npc.id });
  }

  useInteractable(it) {
    const s = this.state;
    if (it.id === 'casa' || it.id === 'base_descanso') {
      s.player.vida = s.player.vidaMax; s.player.energia = s.player.energiaMax;
      this.abilities.cancelAll();
      this.audio.play('item');
      this.autosave();
      this.ui.toast('Você descansou um pouco. Vida e energia restauradas, jogo salvo.', 'bom');
      return;
    }
    if (it.id === 'placa_escola' && s.flags.escola_aberta) { this.ui.banner('Escola Horizonte', '"Aulas normais. Clube de Robótica: Bloco de Ciências, à esquerda. Traga biscoito."'); return; } // Atualização 9
    if (it.id === 'placa_escola') { this.ui.banner('Escola Horizonte', '"Volta às aulas na segunda-feira." O dia a dia escolar chega no Capítulo 2.'); return; }
    // Atualização 9: a base no Observatório
    if (it.id === 'base_casos') { this.audio.play('ui'); this.ui.openMenu('missoes'); return; }
    if (it.id === 'base_treino') { this.audio.play('ui'); this.ui.openMenu('progressao'); return; }
    if (it.eco) {
      it.ativo = false; it.mesh.visible = false;
      s.ecos.push(it.id);
      this.audio.play('eco');
      this.particles.burst(it.pos.x, it.pos.y, it.pos.z, 60, { speed: 5, color: 0xd2b4ff, size: 0.5, life: 1.2 });
      addXP(this, XP_VALUES.eco, 'Objeto especial: eco de memória');
      this.dialogue.start(it.id, {});
      this.missions.notify('eco');
      return;
    }
    if (it.evento) { this.events.interact(it); return; }
    if (it.requerItem) {
      if (!(s.inventario[it.requerItem] > 0)) { this.audio.play('semEnergia'); this.ui.toast(`Você precisa de: ${ITEMS[it.requerItem]?.nome ?? it.requerItem}`, 'ruim'); return; }
      if (it.consome) { s.inventario[it.requerItem]--; if (!s.inventario[it.requerItem]) delete s.inventario[it.requerItem]; }
    }
    if (it.id === 'pipoca') { this.audio.play('item'); this.ui.toast('Pipoca pulou no seu colo, ronronando.', 'bom'); }
    if (it.id === 'transmissor') { this.fx.shockwave(it.pos.clone().setY(it.pos.y + 1), 3, 0x4ff7e6, 0.6); this.audio.play('explosao'); }
    if (it.id === 'porta_galpao') { this.world.setDoorOpen(true); this.doorOpen = true; this.audio.play('item'); this.ui.toast('Bip. A porta de enrolar subiu com um rangido.', 'info'); }
    if (it.item) { it.ativo = false; this.audio.play('item'); this.particles.burst(it.pos.x, it.pos.y + 0.8, it.pos.z, 18, { speed: 3, color: 0x6fc3ff, size: 0.35, life: 0.5 }); }
    if (it.texto) this.ui.toast(it.texto, 'info');
    if (it.dialogo) this.dialogue.start(it.dialogo, {});
    this.missions.notify('interagiu', { alvo: it.id });
  }

  // ---------- Quadro ----------
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.time += dt;
    try { this.update(dt); } catch (e) { console.error(e); }
    this.stage.render();
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  update(dt) {
    const inp = this.input;
    const running = this.playing && !this.paused;
    const sim = running && !this.ui.menuOpen;
    // Atualização 4: câmera lenta e pausas de impacto valem para a simulação (câmera e interface seguem normais)
    const sdt = dt * this.combat.timeScale;
    if (sim) {
      this.state.estatisticas.tempoJogo += dt;
      this.player.update(sdt);
      this.abilities.update(sdt);
      this.powers.update(sdt);
      this.evolution.update(sdt);
      this.progress.update(dt);
      this.enemies.update(sdt);
      this.combat.update(dt);
      this.missions.update(dt);
      this.events.update(dt);
      this.checkSensors();
    }
    this.npcs.update(sim ? dt : dt * 0.3, this.time);
    if (running) this.dialogue.update(dt);

    if (this.playing) this.camRig.update(dt); else this.titleCamera(dt);

    // mundo reativo a flags
    const f = this.state.flags;
    this.world.setTransmitterOn(!f.capitulo1 && this.missions.s.m1?.obj <= 6);
    const cat = this.world.interactables.find(i => i.id === 'pipoca');
    if (f.pipoca_salva) { cat.mesh.position.set(14.2, 0, -9); cat.mesh.visible = true; }
    this.world.interactables.forEach(it => { if (it.eco && it.ativo) it.mesh.visible = !it.soInvisivel || this.abilities.invisible; });

    if (!!f.galpao_aberto !== !!this.doorOpen) { this.doorOpen = !!f.galpao_aberto; this.world.setDoorOpen(this.doorOpen); }
    if (!!f.escola_aberta !== !!this.gateOpen) { this.gateOpen = !!f.escola_aberta; this.world.setGateOpen(this.gateOpen); } // Atualização 9
    this.beaconT = (this.beaconT || 0) - dt;
    if (this.beaconT <= 0 && this.playing) { this.beaconT = 0.5; this.props.syncBeacons(this.missions.available().filter(m => m.inicio === 'local')); }
    this.props.update(sim ? dt : 0, this.time);
    this.centro?.update(sim ? dt : 0, this.time); // Atualização 8
    this.parque?.update(sim ? dt : 0, this.time); // Atualização 9
    this.world.update(this.time);
    this.particles.update(sdt);
    this.fx.update(sdt);
    updateEnergyTime(this.time);
    this.stage.update(dt, this.player.pos, this.time);
    this.audio.setTension?.(this.enemies.alive().some(e => e.state === 'combate'));

    if (this.playing) {
      this.ui.update(dt);
      const act = this.controlsEnabled ? this.findInteraction() : null;
      this.ui.prompt(act ? act.texto : null);
      if (act && inp.hit('KeyE')) act.run();
      this.handleKeys();
      this.probeFps(dt);
    }
  }

  checkSensors() {
    const s = this.world.sensor, p = this.player.pos;
    if (!s.ativo || s.disparado || this.abilities.invisible) return;
    const z = s.zona;
    if (p.x > z.minX && p.x < z.maxX && p.z > z.minZ && p.z < z.maxZ && p.y < 2.2) {
      s.disparado = true;
      this.audio.play('alarme');
      this.state.estatisticas.alarmes++;
      this.ui.banner('Alarme!', 'Os sensores viram você. Reforços do Véu estão chegando.');
      this.enemies.spawnGroup('alarme');
      this.enemies.alive().forEach(e => { e.state = 'busca'; e.searchT = 10; e.lastSeen.copy(p); });
      s.mat.color.set(0xffffff);
      setTimeout(() => s.mat.color.set(0xff2d55), 300);
    }
  }

  handleKeys() {
    const inp = this.input, ui = this.ui;
    if (this.dialogue.open || this.paused) {
      if (this.paused && inp.hit('Escape', 'KeyP')) this.setPaused(false);
      return;
    }
    const tabs = { KeyJ: 'missoes', Tab: 'missoes', KeyK: 'habilidades', KeyU: 'progressao', KeyO: 'combinacoes', Digit0: 'violeta', KeyI: 'inventario', KeyL: 'relacoes', KeyM: 'mapa' };
    for (const [k, tab] of Object.entries(tabs)) if (inp.hit(k)) {
      this.audio.play('ui');
      if (ui.menuOpen && ui.tab === tab) ui.closeMenu(); else ui.openMenu(tab);
      return;
    }
    if (inp.hit('Escape', 'KeyP')) { if (ui.menuOpen) ui.closeMenu(); else this.setPaused(true); return; }
    if (!this.controlsEnabled) return;
    if (inp.hit('KeyG')) this.useItem('barra_turbo');
    if (inp.hit('KeyH')) this.useItem('curativo');
  }

  setPaused(on) {
    this.paused = on; $('pause').hidden = !on;
    $('pause').classList.remove('from-title'); document.querySelector('.pause-head h2').textContent = 'Pausa';
    if (on) { this.input.releaseLock(); this.refreshPause(); }
  }

  probeFps(dt) {
    const p = this.fpsProbe; if (p.done) return;
    p.t += dt; p.n++;
    if (p.t > 5) {
      p.done = true;
      const fps = p.n / p.t;
      // só ajusta sozinho se o jogador nunca escolheu a qualidade, e não grava o ajuste automático
      if (fps < 28 && this.settings.qualidade === 'alta' && !this.settings.qualidadeEscolhida) { this.autoQ = 'alta'; this.applyQuality('media', false); this.ui.toast('Qualidade ajustada para Média nesta sessão para rodar mais liso. Dá para voltar para Alta na Pausa.', 'info'); }
    }
  }
  // o ajuste automático de qualidade vale só para a sessão: o arquivo guarda a escolha do jogador
  saveSettings() { storage.set(SETTINGS_KEY, this.autoQ ? { ...this.settings, qualidade: this.autoQ } : this.settings); }
  applyQuality(q, salvar = true) {
    this.settings.qualidade = q;
    const r = this.stage.renderer, sun = this.stage.sun;
    const shadows = q !== 'baixa';
    r.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'alta' ? 1.75 : q === 'media' ? 1.25 : 1));
    if (r.shadowMap.enabled !== shadows) {
      r.shadowMap.enabled = shadows; sun.castShadow = shadows;
      this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    const size = q === 'alta' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    this.stage.resize();
    if (salvar) this.autoQ = null;
    this.saveSettings();
  }

  titleCamera(dt) {
    const t = this.time * 0.05;
    const cam = this.stage.camera;
    cam.position.set(-20 + Math.cos(t) * 26, 9 + Math.sin(t * 0.7) * 2, -2 + Math.sin(t) * 22);
    cam.lookAt(-20, 2.5, -10);
    this.player.rig.root.rotation.y = Math.PI * 0.85;
  }

  // ---------- Telas ----------
  refreshTitle() {
    const has = Save.exists();
    $('btn-continue').hidden = !has;
    const s = has ? Save.read() : null;
    $('save-info').textContent = s ? `Último save: nível ${s.player.nivel}, ${s.salvoEm ? new Date(s.salvoEm).toLocaleString('pt-BR') : ''}` : '';
  }
  refreshPause() {
    $('opt-volume').value = this.settings.volume;
    this.refreshCameraSettings();
    $('opt-quality').value = this.settings.qualidade;
    if ($('opt-diff')) { $('opt-diff').value = this.settings.dificuldade || 'normal'; const h = $('opt-diff-desc'); if (h) h.textContent = (DIFFICULTY[this.settings.dificuldade] || DIFFICULTY.normal).desc; }
    $('pause-msg').textContent = '';
  }
  bindMenus() {
    const click = (id, fn) => $(id).addEventListener('click', () => { this.audio.unlock(); this.audio.play('ui'); fn(); });
    click('btn-new', () => {
      if (Save.exists() && !this.confirmNew) { this.confirmNew = true; $('btn-new').textContent = 'Começar do zero? Clique de novo'; setTimeout(() => { this.confirmNew = false; $('btn-new').textContent = 'Novo jogo'; }, 3000); return; }
      this.confirmNew = false; $('btn-new').textContent = 'Novo jogo';
      this.newGame();
    });
    click('btn-continue', () => this.loadGame());
    // Atualização 9: começar direto no Capítulo 2 (pede confirmação se já existe um save)
    click('btn-cap2', () => {
      if (Save.exists() && !this.confirmCap2) { this.confirmCap2 = true; $('btn-cap2').textContent = 'Substituir o save atual? Clique de novo'; setTimeout(() => { this.confirmCap2 = false; $('btn-cap2').textContent = 'Começar no Capítulo 2'; }, 3000); return; }
      this.confirmCap2 = false; $('btn-cap2').textContent = 'Começar no Capítulo 2';
      this.newGameChapter2();
    });
    // Atualização 8: começar direto no Capítulo 3 (pede confirmação se já existe um save)
    click('btn-cap3', () => {
      if (Save.exists() && !this.confirmCap3) { this.confirmCap3 = true; $('btn-cap3').textContent = 'Substituir o save atual? Clique de novo'; setTimeout(() => { this.confirmCap3 = false; $('btn-cap3').textContent = 'Começar no Capítulo 3'; }, 3000); return; }
      this.confirmCap3 = false; $('btn-cap3').textContent = 'Começar no Capítulo 3';
      this.newGameChapter3();
    });
    click('btn-controls', () => { $('controls-panel').hidden = !$('controls-panel').hidden; });
    click('btn-resume', () => this.setPaused(false));
    click('btn-save', () => { const ok = this.autosave(true); $('pause-msg').textContent = ok ? 'Jogo salvo neste navegador.' : 'Este navegador bloqueou o salvamento.'; });
    click('btn-load', () => { if (Save.exists()) { this.loadGame(); } else $('pause-msg').textContent = 'Nenhum jogo salvo ainda.'; });
    click('btn-pause-controls', () => { $('pause-controls').hidden = !$('pause-controls').hidden; });
    click('btn-quit', () => { this.autosave(true); this.toTitle(); });
    $('opt-volume').addEventListener('input', e => this.setSetting('volume', +e.target.value));
    this.buildCameraSettings();
    click('btn-settings', () => { document.querySelector('.pause-head h2').textContent = 'Configurações'; this.settingsFromTitle = true; $('pause').hidden = false; $('pause').classList.add('from-title'); this.refreshPause(); });
    click('btn-settings-close', () => { if (this.settingsFromTitle) { this.settingsFromTitle = false; $('pause').hidden = true; $('pause').classList.remove('from-title'); } else this.setPaused(false); });
    $('opt-quality').addEventListener('change', e => { this.settings.qualidadeEscolhida = true; this.applyQuality(e.target.value); }); // escolha do jogador nunca é trocada sozinha
    // Atualização 4: dificuldade
    const od = $('opt-diff');
    if (od) {
      od.innerHTML = Object.entries(DIFFICULTY).map(([k, d]) => `<option value="${k}">${d.nome}</option>`).join('');
      od.addEventListener('change', e => { this.setSetting('dificuldade', e.target.value); const h = $('opt-diff-desc'); if (h) h.textContent = DIFFICULTY[e.target.value].desc; });
    }
    $('btn-pause-hud').addEventListener('click', () => this.setPaused(true));
    $('btn-menu-hud').addEventListener('click', () => this.ui.openMenu('missoes'));
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.controlsEnabled && !this.lockGrace) this.setPaused(true);
    });
    this.canvas.addEventListener('mousedown', () => this.audio.unlock());
    this.refreshTitle();
  }

  // ---------- Toque ----------
  setupTouch() {
    const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (!coarse) return;
    document.body.classList.add('touch');
    this.input.wantLock = false; this.input.ignoreMouse = true;
    this.touch = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } };
    const stick = $('stick'), knob = $('stick-knob');
    let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0;
    stick.addEventListener('pointerdown', e => { sid = e.pointerId; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; stick.setPointerCapture(sid); this.audio.unlock(); });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId !== sid) return;
      let dx = (e.clientX - sx) / 50, dy = (e.clientY - sy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      this.touch.move.x = dx; this.touch.move.y = -dy; knob.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
      this.input.virtual[Math.hypot(dx, dy) > 0.92 ? 'add' : 'delete']('ShiftLeft');
    });
    const endStick = e => { if (e.pointerId !== sid) return; sid = null; this.touch.move.x = this.touch.move.y = 0; knob.style.transform = ''; this.input.virtual.delete('ShiftLeft'); };
    stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);
    this.canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
    this.canvas.addEventListener('pointermove', e => { if (e.pointerId === lid) { this.touch.look.x += e.clientX - lx; this.touch.look.y += e.clientY - ly; lx = e.clientX; ly = e.clientY; } });
    const endLook = e => { if (e.pointerId === lid) lid = null; };
    this.canvas.addEventListener('pointerup', endLook); this.canvas.addEventListener('pointercancel', endLook);
    document.querySelectorAll('[data-touch]').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.audio.unlock(); this.input.press(b.dataset.touch); if (b.dataset.touch === 'Space') this.input.virtual.add('Space'); if (b.dataset.touch === 'KeyB') this.input.virtual.add('Dodge'); });
      if (b.dataset.touch === 'Space') ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => this.input.virtual.delete('Space')));
    });
  }
}

function start(hot) {
  const game = new Game();
  window.claude?.hot?.snapshot?.(() => (game.playing ? game.snapshot() : null));
  if (hot && hot.versao) game.loadGame(hot);
}
// Atualização 8: tela inicial de dispositivo. Detecta celular ou computador, mostra a sugestão e espera a escolha.
// O jogo só é criado depois, porque o renderizador do celular nasce com antialias nativo e perfil gráfico próprio.
const DEVICE_KEY = 'entre-sombras-dispositivo';
function detectDevice() {
  const ua = navigator.userAgent || '';
  const coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (coarse && small) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua)) ? 'celular' : 'computador';
}
function chooseDevice(then) {
  const box = document.getElementById('device');
  const det = detectDevice();
  if (!box) { window.__ES_DISPOSITIVO = det; then(); return; }
  document.getElementById('dev-det').textContent = det === 'celular' ? 'Parece que você está num celular ou tablet.' : 'Parece que você está num computador.';
  box.querySelectorAll('[data-dev]').forEach(b => {
    b.classList.toggle('rec', b.dataset.dev === det);
    b.addEventListener('click', () => {
      window.__ES_DISPOSITIVO = b.dataset.dev;
      storage.set(DEVICE_KEY, b.dataset.dev);
      document.body.classList.toggle('modo-celular', b.dataset.dev === 'celular');
      box.hidden = true;
      then();
    }, { once: true });
  });
  box.hidden = false;
  box.querySelector('.rec')?.focus();
}
try {
  if (!window.THREE) throw new Error('three.js não carregou');
  const boot = (hot) => {
    // recarga a quente (mesma sessão): reaproveita a escolha anterior sem perguntar de novo
    if (hot && hot.versao && storage.get(DEVICE_KEY)) { window.__ES_DISPOSITIVO = storage.get(DEVICE_KEY); document.body.classList.toggle('modo-celular', window.__ES_DISPOSITIVO === 'celular'); start(hot); return; }
    chooseDevice(() => start(hot));
  };
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? null);
} catch (e) {
  console.error(e);
  const f = document.getElementById('fatal'); if (f) { f.hidden = false; f.querySelector('span').textContent = e.message; }
}
