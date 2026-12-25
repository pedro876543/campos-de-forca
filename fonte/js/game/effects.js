import { ITEMS } from '../data/items.js';
import { CHARACTERS } from '../data/characters.js';
import { ABILITY_BY_ID } from '../data/abilities.js';

// Condições usadas em diálogos e missões.
export function check(game, se) {
  if (!se) return true;
  if (se.ou && !se.ou.some(x => check(game, x))) return false; // Atualização 9: basta uma das condições
  const s = game.state;
  if (se.flag && !s.flags[se.flag]) return false;
  if (se.semFlag && s.flags[se.semFlag]) return false;
  if (se.missao) {
    const m = s.missoes[se.missao];
    const estado = m ? m.estado : 'nao';
    if (estado !== se.estado) return false;
  }
  if (se.missaoDisponivel && game.missions.status(se.missaoDisponivel) !== 'disponivel') return false;
  if (se.moedas !== undefined && s.player.moedas < se.moedas) return false;
  if (se.item && !(s.inventario[se.item] > 0)) return false;
  if (se.poder && !s.desbloqueados?.includes(se.poder)) return false; // Atualização 7: desafios que pedem um poder
  if (se.afinidade && (s.afinidade[se.afinidade.npc] ?? 0) < se.afinidade.min) return false;
  return true;
}

// Efeitos de jogo. Ponto único para diálogos, missões, itens e recompensas.
export function apply(game, efeitos = []) {
  const s = game.state;
  for (const e of efeitos) {
    switch (e.tipo) {
      case 'afinidade': {
        const before = s.afinidade[e.npc] ?? 0;
        s.afinidade[e.npc] = Math.max(0, Math.min(100, before + e.valor));
        const nome = CHARACTERS[e.npc]?.nome ?? e.npc;
        game.ui.toast(`${nome} ${e.valor >= 0 ? 'gostou disso' : 'não gostou disso'} (${e.valor > 0 ? '+' : ''}${e.valor})`, e.valor >= 0 ? 'bom' : 'ruim');
        break;
      }
      case 'flag': s.flags[e.id] = e.valor ?? true; break;
      case 'item': addItem(game, e.id, e.qtd ?? 1); break;
      case 'comprar': {
        const it = ITEMS[e.item];
        if (s.player.moedas >= it.preco) { s.player.moedas -= it.preco; addItem(game, e.item, 1); game.audio.play('item'); }
        break;
      }
      case 'moedas': s.player.moedas += e.valor; game.ui.toast(`+${e.valor} moedas`, 'bom'); break;
      case 'xp': addXP(game, e.valor, e.motivo); break;
      case 'pontos': s.player.pontos += e.valor; game.ui.toast(`+${e.valor} ponto de habilidade`, 'especial'); break;
      case 'energiaMax': game.evolution?.raiseEnergy(e.valor); break; // Atualização 7: melhoria permanente
      case 'energia': s.player.energia = Math.min(s.player.energiaMax, s.player.energia + e.valor); break;
      case 'vida': s.player.vida = Math.min(s.player.vidaMax, s.player.vida + e.valor); break;
      case 'toast': game.ui.toast(e.texto, 'info'); break;
      case 'dica': game.ui.hint(e.texto); break;
      case 'tempo': s.tempo = e.valor; game.stage.setTime(e.valor); game.onTimeChange?.(e.valor); break;
      case 'spawn': game.enemies.spawnGroup(e.grupo); break;
      case 'civis': game.npcs.spawnCivilians(e.grupo); break;
      case 'interagivel': { const it = game.world.interactables.find(i => i.id === e.id); if (it) it.ativo = e.ativo; break; }
      case 'sensores': game.setSensors(e.ativo); break;
      case 'missao': game.missions.start(e.id); break;
      case 'civisDesafio': game.evolution?.rescueGroup(e.grupo); break; // Atualização 7
      case 'despawn': game.enemies.despawnGroup(e.grupo); break;
      case 'cameras': game.props.setCameras(e.ativo); break;
      case 'treino': game.props.treino(e.modo); break;
      case 'alarme': game.audio.play('alarme'); game.ui.banner('Alarme!', 'O Véu sabe que você está aqui. Corra!'); game.state.estatisticas.alarmes++; break;
      case 'desbloquear':
        if (!s.desbloqueados.includes(e.poder)) {
          s.desbloqueados.push(e.poder);
          game.audio.play('nivel');
          game.ui.banner(`Novo poder: ${ABILITY_BY_ID[e.poder].nome}`, `${ABILITY_BY_ID[e.poder].descricao} Tecla: ${game.abilities.keyLabel(e.poder)}.`);
        }
        break;
      case 'nivelPoder': {
        const cur = s.habilidades[e.poder] || 1;
        if (e.nivel > cur) { s.habilidades[e.poder] = e.nivel; game.ui.toast(`Melhoria de poder: ${ABILITY_BY_ID[e.poder].nome} agora é nível ${e.nivel}`, 'especial'); game.progress?.sync(); }
        break;
      }
      case 'dialogo': game.queueDialogue(e.id); break;
      case 'despertar': (game.luz?.handles(e.poder) ? game.luz : game.sombras)?.awaken(e.poder); break; // Atualizações 8 e 9: poder que desperta no meio da missão
      case 'regiao': s.regiao = e.id; break; // Atualização 8
      case 'banner': game.ui.banner(e.titulo, e.texto || ''); break; // Atualização 8
      default: console.warn('Efeito desconhecido', e);
    }
  }
}

export function addItem(game, id, qtd) {
  const inv = game.state.inventario;
  inv[id] = (inv[id] || 0) + qtd;
  if (inv[id] <= 0) delete inv[id];
  if (qtd > 0) game.ui.toast(`Item: ${ITEMS[id]?.nome ?? id}${qtd > 1 ? ' ×' + qtd : ''}`, 'item');
}

// XP passa pelo sistema de progressão (níveis, pontos, animação). motivo aparece na notificação.
export function addXP(game, v, motivo = '') {
  game.progress.gain(v, motivo);
}
