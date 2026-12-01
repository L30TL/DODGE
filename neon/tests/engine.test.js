// Engine do DODGE (puro): cada ataque, dash, arena, validador, "pular" pra um tempo, save e músicas.
const test = require('node:test');
const assert = require('node:assert');
const { carregarJogo } = require('./jogo.js');
const D = carregarJogo();
const { Engine, CFG } = D;
const DT = 1 / 60;
// fase de teste: 120 BPM (1 batida = 0,5 s)
const fase = (events, extra) => Object.assign({ id: 't', name: 'T', difficulty: 'hard', bpm: 120, song: 'first_pulse', length: 64,
  checkpoints: [0], events: events.map(([beat, type, params]) => ({ beat, type, params })) }, extra || {});
const correr = (lv, x, y, t1, inp, t0) => {
  const r = new Engine.Run(Engine.compile(lv)).reset(t0 || 0, x || 0, y || 0);
  for (let t = (t0 || 0) + DT; t <= t1 + 1e-9 && !r.dead && !r.won; t += DT) r.step(t, typeof inp === 'function' ? inp(t, r) : (inp || {}));
  return r;
};

test('validador: aviso mínimo por dificuldade, parâmetros inválidos e tipos desconhecidos', () => {
  const v = Engine.validate(fase([[4, 'laser', { warn: 0.1, width: 'x' }], [4, 'nada', {}], [NaN, 'ring', {}]], { difficulty: 'easy' }));
  assert.strictEqual(v.level.events.length, 1);
  assert.strictEqual(v.level.events[0].params.warn, CFG.diff.easy.minWarn, 'Easy: pelo menos 1 batida de aviso');
  assert.strictEqual(v.level.events[0].params.width, 36, 'largura inválida vira o padrão');
  assert.ok(v.warns.length >= 3);
  const h = Engine.validate(fase([[4, 'ring', { warn: 0.2 }]]));
  assert.strictEqual(h.level.events[0].params.warn, 0.5, 'Hard: pelo menos meia batida');
  const lixo = Engine.validate(null);
  assert.strictEqual(lixo.level.events.length, 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(lixo.level.checkpoints)), [0]);
});

test('laser: mata só dentro da faixa e só enquanto está ligado (o aviso não mata)', () => {
  const lv = fase([[4, 'laser', { axis: 'v', pos: 0, width: 40, dur: 1, warn: 2 }]]);
  assert.strictEqual(correr(lv, 0, 0, 1.99).dead, false, 'durante o aviso, nada');
  const r = correr(lv, 0, 0, 2.2);
  assert.ok(r.dead && Math.abs(r.deathT - 2) < 0.02, `morreu quando ligou (${r.deathT})`);
  assert.strictEqual(correr(lv, 60, 0, 3).dead, false, 'fora da faixa: vivo');
  const borda = 20 - CFG.sim.slack + Engine.R_HIT;                  // folga: a parte letal é um pouco menor que o desenho
  assert.strictEqual(correr(lv, borda + 0.5, 0, 3).dead, false);
  assert.strictEqual(correr(lv, borda - 0.5, 0, 3).dead, true);
  assert.strictEqual(correr(lv, 0, 0, 3.2, {}, 2.6).dead, false, 'depois que desliga, nada');
});

test('chuva: o bloco entra na batida e atravessa a caixa; parede: o vão salva', () => {
  const chuva = fase([[2, 'rain', { lanes: [0], speed: 400, size: 30, warn: 1 }]]);
  const r = correr(chuva, 0, 0, 3);
  const esperado = 1 + (CFG.arena.hh + 15 - 15 - Engine.R_HIT + CFG.sim.slack) / 400;  // chega no jogador
  assert.ok(r.dead && Math.abs(r.deathT - esperado) < 0.03, `bloco pegou em ${r.deathT.toFixed(3)} (≈${esperado.toFixed(3)})`);
  const parede = fase([[2, 'wall', { from: 'left', gap: 0.5, gapSize: 140, speed: 400, warn: 1 }]]);
  assert.strictEqual(correr(parede, 0, 0, 4).dead, true, 'fora do vão: morre');
  assert.strictEqual(correr(parede, 0, 0.5 * CFG.arena.hh, 4).dead, false, 'no vão: passa');
});

test('anel: balas saem do centro na batida; dá pra ficar entre elas longe do centro', () => {
  const lv = fase([[2, 'ring', { x: 0, y: 0, count: 8, speed: 200, size: 8, warn: 1 }]]);
  assert.strictEqual(correr(lv, 0, 0, 1.2).dead, true, 'no centro da explosão');
  const a = Math.PI / 8, d = 120;                                    // no meio entre duas balas
  assert.strictEqual(correr(lv, Math.cos(a) * d, Math.sin(a) * d, 3).dead, false);
  assert.strictEqual(correr(lv, d, 0, 3).dead, true, 'na linha de uma bala');
});

test('braço giratório e pulso com vãos', () => {
  const braco = fase([[2, 'arm', { arms: 2, speed: 90, angle: 0, dur: 4, width: 20, warn: 1 }]]);   // 90°/batida = 180°/s
  assert.strictEqual(correr(braco, 150, 0, 1.1).dead, true, 'em cima do braço quando liga');
  assert.strictEqual(correr(braco, 0, 150, 1.1).dead, false, 'a 90° do braço, ainda vivo');
  const r = correr(braco, 0, 150, 1.6);
  assert.ok(r.dead && Math.abs(r.deathT - 1.5) < 0.05, `o braço girou até ele (${r.deathT})`);
  const pulso = fase([[2, 'pulse', { gaps: 1, gapSize: 60, angle: 0, speed: 200, width: 16, warn: 1 }]]);
  assert.strictEqual(correr(pulso, 150, 0, 3).dead, false, 'no vão (à direita)');
  assert.strictEqual(correr(pulso, -150, 0, 3).dead, true, 'fora do vão');
});

test('orbe teleguiado: persegue, quem fica parado morre, quem corre escapa; some no fim', () => {
  const lv = fase([[2, 'homing', { x: -1, y: 0, speed: 200, turn: 180, life: 6, size: 12, warn: 1 }]]);
  assert.strictEqual(correr(lv, 0, 0, 5).dead, true, 'parado: o orbe chega');
  const foge = correr(lv, 0, 0, 5, (t, r) => ({ x: 1, y: Math.sin(t * 3) }));          // corre pra direita e zigue-zague
  assert.strictEqual(foge.dead, false, 'correndo mais rápido que o orbe: escapa');
  const r = correr(lv, 300, 0, 4.2, (t, rr) => ({ x: Math.cos(t * 2.2), y: Math.sin(t * 2.2) }));
  assert.strictEqual(r.hs[0].on, false, 'acabou a vida: sumiu');
  assert.strictEqual(r.pops.length, 1);
});

test('arena encolhe e empurra o jogador (não mata)', () => {
  const lv = fase([[2, 'shrink', { w: 0.5, h: 0.5, dur: 2, warn: 1 }]]);
  const r = correr(lv, 300, 200, 3.5);
  assert.strictEqual(r.dead, false);
  assert.ok(Math.abs(r.p.x - (CFG.arena.hw * 0.5 - Engine.MARGIN)) < 0.5, `empurrado pra dentro (x = ${r.p.x})`);
  assert.ok(Math.abs(r.p.y - (CFG.arena.hh * 0.5 - Engine.MARGIN)) < 0.5);
});

test('movimento e dash: diagonal normalizada, dash curto com invencibilidade e recarga', () => {
  const vazio = fase([]);
  const r = correr(vazio, 0, 0, 0.5, { x: 1, y: 1 });
  assert.ok(Math.abs(Math.hypot(r.p.vx, r.p.vy) - CFG.player.speed) < 1, 'diagonal anda na mesma velocidade');
  // dash atravessa um laser fino sem morrer
  const lv = fase([[2, 'laser', { axis: 'v', pos: 0.25, width: 20, dur: 4, warn: 1 }]]);
  const x0 = 0.25 * CFG.arena.hw - 26;                               // logo antes da faixa (letal a partir de ~-14,6)
  let dashou = 0;
  const atravessa = correr(lv, x0, 0, 1.4, () => ({ x: 1, y: 0, dash: !dashou++ }), 1.1);
  assert.strictEqual(atravessa.dead, false, 'invencível durante o dash');
  assert.ok(atravessa.p.x > 0.25 * CFG.arena.hw + 20, `passou pro outro lado (x = ${atravessa.p.x.toFixed(1)})`);
  const semDash = correr(lv, x0, 0, 1.4, () => ({ x: 1, y: 0 }), 1.1);
  assert.strictEqual(semDash.dead, true, 'andando (sem dash) morre na faixa');
  // recarga: dois dashes seguidos, o segundo não sai
  const R = new Engine.Run(Engine.compile(vazio)).reset(0, 0, 0);
  const evs = [];
  for (let k = 1; k <= 20; k++) evs.push(...R.step(k * DT, { x: 1, y: 0, dash: true }));
  assert.strictEqual(evs.filter(e => e === 'dash').length, 1, 'recarga de 0,5 s');
  assert.ok(Math.abs(Engine.R_HIT - CFG.player.size * 0.3) < 1e-9, 'hitbox = 60% do quadrado');
});

test('pular pra um tempo (prática) dá o mesmo que jogar até lá', () => {
  const C = Engine.compile(D.LEVELS[1]);
  const corrido = new Engine.Run(C).reset(0, 0, 0);
  corrido.god = true;
  for (let t = DT; t <= 20; t += DT) corrido.step(t, {});
  const pulado = new Engine.Run(C).reset(20, 0, 0);
  const vivos = (r) => r.alive.filter(s => s.tEnd > 20).map(s => s.ord).sort((a, b) => a - b).join(',');
  assert.strictEqual(vivos(pulado), vivos(corrido), 'os mesmos perigos vivos');
  for (const s of pulado.alive) for (const [x, y] of [[0, 0], [100, -50], [-200, 120]]) {
    assert.strictEqual(Engine.dist(s, 20.3, x, y, pulado), Engine.dist(s, 20.3, x, y, corrido), 'mesmas posições');
  }
});

test('morrer depois do fim da fase não conta: o frame que passa do fim é vitória (B01 da versão clássica)', () => {
  const lv = fase([[63.9, 'laser', { axis: 'v', pos: 0, width: 400, dur: 4, warn: 1 }]], { length: 64 });
  const C = Engine.compile(lv), r = new Engine.Run(C).reset(C.duration - 0.03, 0, 0);
  r.step(C.duration + 0.05, {});                                 // um frame que atravessa o fim com o laser ligando
  assert.strictEqual(r.won, true);
  assert.strictEqual(r.dead, false);
});

test('duas abas: o save mescla o melhor de cada uma', () => {
  const S = D.Store;
  S.level('x').best = 40; S.level('x').attempts = 10;
  S.merge({ levels: { x: { best: 70, attempts: 3, completed: true, bestPractice: 90 } }, totals: { attempts: 99 } });
  const l = S.level('x');
  assert.deepStrictEqual([l.best, l.attempts, l.completed, l.bestPractice], [70, 10, true, 90]);
  assert.strictEqual(S.data.totals.attempts, 99);
  S.merge(null);                                                 // nada no disco: não mexe
  assert.strictEqual(S.level('x').best, 70);
});

test('save: corrige save estragado e entende o formato', () => {
  const s = D.Store.sane({ settings: { music: 7, sfx: 'x', shake: false }, levels: { a: { best: 250, attempts: -3 }, __proto__: { best: 1 } }, totals: { attempts: NaN } });
  assert.strictEqual(s.settings.music, 1);
  assert.strictEqual(s.settings.sfx, 0.85);
  assert.strictEqual(s.settings.shake, false);
  assert.strictEqual(s.levels.a.best, 100);
  assert.strictEqual(s.levels.a.attempts, 0);
  assert.strictEqual(s.totals.attempts, 0);
  assert.strictEqual(D.Store.sane('lixo').v, 1);
});

test('músicas e fases: seções = checkpoints, comprimento = música, orbe nunca atravessa checkpoint', () => {
  for (const L of D.LEVELS) {
    const song = D.getSong(L.song), C = Engine.compile(L);
    assert.strictEqual(C.warns.length, 0, `${L.id}: ${C.warns.join('; ')}`);
    assert.strictEqual(L.length, song.beats, `${L.id}: dura o mesmo que a música`);
    assert.strictEqual(L.bpm, song.bpm);
    assert.strictEqual(JSON.stringify(L.checkpoints), JSON.stringify(song.sections.map(s => s.start)), `${L.id}: um checkpoint por seção`);
    assert.ok(song.sections.some(s => /BUILD/.test(s.name)) && song.sections.some(s => /DROP|OVERDRIVE/.test(s.name)) && song.sections[0].name === 'INTRO' && song.sections[song.sections.length - 1].name === 'FINAL', 'intro, build, drop e final');
    for (let i = 1; i < song.events.length; i++) assert.ok(song.events[i].t >= song.events[i - 1].t, 'notas em ordem');
    for (const s of C.specs) if (s.k === Engine.K.HOMING) for (const cp of C.checkpoints) assert.ok(!(s.t0 < cp && s.tEnd > cp), `${L.id}: orbe atravessa o checkpoint ${cp}`);
    for (const s of C.specs) if (s.k !== Engine.K.CHARGE && s.k !== Engine.K.BULLET && s.tW < s.t0) {
      assert.ok((s.t0 - s.tW) / C.spb >= CFG.diff[L.difficulty].minWarn - 1e-9, `${L.id}: aviso curto`);
    }
  }
  assert.strictEqual(JSON.stringify(D.LEVELS.map(L => [L.name, L.difficulty, L.bpm])), JSON.stringify([['First Pulse', 'easy', 110], ['Neon Rain', 'normal', 128], ['Overclock', 'hard', 150]]));
  const durs = D.LEVELS.map(L => Math.round(Engine.compile(L).duration));
  assert.ok(durs[0] >= 40 && durs[0] <= 50 && durs[1] >= 55 && durs[1] <= 65 && durs[2] >= 70 && durs[2] <= 80, `durações ${durs}`);
});
