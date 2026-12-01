// Sessão 8: caixa que anda e muda de forma, câmera (zoom, tremida, cores) e chefe.
const test = require('node:test');
const assert = require('node:assert');
const { carregar } = require('./carregar');

const { Patterns, Sim, CONFIG } = carregar();
const fase = (eventos, dur) => ({ id: 'c', bpm: 120, duracaoBatidas: dur || 32, eventos });   // 1 batida = 0,5 s
const compilar = (ev, dur) => Patterns.compilar(fase(ev, dur), CONFIG.caixa);
const est = (comp, t) => Patterns.estadoCaixa(comp, t, {});
const json = (v) => JSON.stringify(v);                 // objetos do vm têm outro "realm": compara por texto
const rodar = (r, t0, t1, ent) => { for (let t = t0; t <= t1 + 1e-9 && r.estado === 'jogando'; t += 1 / 60) r.passo(t, typeof ent === 'function' ? ent(t) : ent); };

test('caixa anda pela tela (só visual: a física continua relativa à caixa)', () => {
  const c = compilar([{ batida: 4, tipo: 'caixa', x: 1, y: -0.5, dur: 2 }]);
  assert.strictEqual(est(c, 0).ox, 0);
  const meio = est(c, 2.5);
  assert.ok(meio.ox > 0 && meio.ox < CONFIG.caixa.deslocX, `no meio da transição (${meio.ox})`);
  const fim = est(c, 4);
  assert.strictEqual(fim.ox, CONFIG.caixa.deslocX);
  assert.strictEqual(fim.oy, -0.5 * CONFIG.caixa.deslocY);
  assert.strictEqual(fim.largura, 1, 'andar não mexe no tamanho');
  // o evento "caixa" sem nada volta tudo ao normal (tamanho, lugar e forma)
  const volta = compilar([{ batida: 2, tipo: 'caixa', x: 0.5, forma: 'circulo', largura: 0.5 }, { batida: 8, tipo: 'caixa' }]);
  const e = est(volta, 5);
  assert.deepStrictEqual([e.ox, e.largura, e.forma], [0, 1, 'retangulo']);
  assert.strictEqual(est(volta, 2).forma, 'circulo');
});

test('forma: círculo e triângulo prendem a alma dentro (e o retângulo continua igual)', () => {
  const p = { x: 200, y: 0 };
  assert.ok(Patterns.prenderNaForma('circulo', 100, 80, p));
  assert.ok(Math.abs(Math.hypot(p.x, p.y) - 80) < 1e-9, 'círculo com o raio do lado menor');
  const q = { x: 0, y: -79 };                                   // perto da ponta do triângulo, mas fora dele? (dentro)
  assert.strictEqual(Patterns.prenderNaForma('triangulo', 100, 80, q), false);
  const fora = { x: 90, y: -70 };                               // canto de cima: fora do triângulo
  assert.ok(Patterns.prenderNaForma('triangulo', 100, 80, fora));
  // o ponto preso fica na borda (lado direito: de (0,-80) a (100,80))
  const cruz = (100 - 0) * (fora.y + 80) - (80 + 80) * (fora.x - 0);
  assert.ok(Math.abs(cruz) < 1e-6, 'em cima do lado inclinado');
  assert.strictEqual(Patterns.prenderNaForma('retangulo', 100, 80, { x: 500, y: 500 }), false);
  // na simulação: segurando pro canto, a alma não sai do círculo
  const r = new Sim.Corrida(compilar([{ batida: 1, tipo: 'caixa', forma: 'circulo', aviso: 0.5 }]));
  r.reiniciar(0, 0, 0);
  rodar(r, 0, 4, { dx: 1, dy: 1 });
  const R = Math.min(r.lim.x, r.lim.y);
  assert.ok(Math.hypot(r.alma.x, r.alma.y) <= R + 1e-6, `ficou dentro (${Math.hypot(r.alma.x, r.alma.y).toFixed(2)} ≤ ${R})`);
  assert.ok(Math.hypot(r.alma.x, r.alma.y) > R - 1, 'e foi até a borda');
});

test('câmera: zoom suave, cores invertidas em degrau, tremidas no tempo certo', () => {
  const c = compilar([
    { batida: 4, tipo: 'camera', zoom: 1.5, tremida: 6, inverter: true, dur: 2 },
    { batida: 12, tipo: 'camera' },                                // volta ao normal
  ]);
  assert.strictEqual(est(c, 1).zoom, 1);
  assert.ok(est(c, 2.5).zoom > 1 && est(c, 2.5).zoom < 1.5);
  assert.strictEqual(est(c, 3.5).zoom, 1.5);
  assert.strictEqual(est(c, 2.01).invCor, true);
  assert.strictEqual(est(c, 6.01).invCor, false);
  assert.strictEqual(est(c, 6.01).zoom, 1);
  assert.strictEqual(json(c.trilhas.tremidas.map(x => [x.t, x.forca])), json([[2, 6]]));
  // a câmera não muda nada na física: a mesma entrada dá o mesmo resultado com e sem câmera
  const sem = new Sim.Corrida(compilar([{ batida: 6, tipo: 'chuva', pos: [-0.5, 0, 0.5], aviso: 2 }]));
  const com = new Sim.Corrida(compilar([{ batida: 6, tipo: 'chuva', pos: [-0.5, 0, 0.5], aviso: 2 },
    { batida: 2, tipo: 'camera', zoom: 2, tremida: 20, inverter: true, dur: 1 }]));
  for (const r of [sem, com]) rodar(r, 0, 6, (t) => ({ dx: Math.sin(t * 3), dy: Math.cos(t * 2) }));
  assert.deepStrictEqual([com.estado, com.alma.x, com.alma.y], [sem.estado, sem.alma.x, sem.alma.y]);
});

test('chefe: vira trilha com começo e fim; o validador aceita e recusa lado errado', () => {
  const c = compilar([{ batida: 8, tipo: 'chefe', lado: 'esquerda', dur: 16 }], 64);
  assert.strictEqual(json(c.trilhas.chefes.map(x => [x.t0, x.t1, x.lado])), json([[4, 12, 'esquerda']]));
  assert.strictEqual(c.specs.length, 0, 'chefe sozinho não cria ataque');
  const ok = Patterns.validar(fase([{ batida: 8, tipo: 'chefe', lado: 'direita', dur: 16 }], 64));
  assert.strictEqual(ok.fase.eventos.length, 1, json(ok.avisos));
  const ruim = Patterns.validar(fase([{ batida: 8, tipo: 'chefe', lado: 'baixo', dur: 16 }], 64));
  assert.notStrictEqual(ruim.fase.eventos[0].lado, 'baixo', 'lado "baixo" não existe: o validador corrige');
  assert.ok(ruim.avisos.length > 0, 'e avisa');
  const cam = Patterns.validar(fase([{ batida: 1, tipo: 'camera', zoom: 9 }]));
  assert.ok(cam.fase.eventos[0].zoom === undefined || cam.fase.eventos[0].zoom <= 2, 'zoom fora da faixa não passa');
});

test('solver: prova fases com círculo e triângulo e recusa a impossível', { timeout: 120000 }, () => {
  const S = carregar(['config.js', 'patterns.js', 'sim.js', 'levels.js', 'solver.js']).pegar('Solver');
  const circulo = fase([{ batida: 2, tipo: 'caixa', forma: 'circulo', aviso: 1 },
    { batida: 8, tipo: 'chuva', pos: [-0.8, -0.4, 0, 0.4, 0.8], aviso: 2, vel: 120 }]);
  assert.ok(S.provar(circulo).ok, 'círculo');
  const tri = fase([{ batida: 2, tipo: 'caixa', forma: 'triangulo', aviso: 1 },
    { batida: 8, tipo: 'laser', pos: 0, orient: 'v', larg: 30, aviso: 2, dur: 2 }]);
  assert.ok(S.provar(tri).ok, 'triângulo');
  // laser vertical no meio + horizontal embaixo: no retângulo sobram os cantos de cima; no triângulo, não
  const cruz = (forma) => fase([...(forma ? [{ batida: 2, tipo: 'caixa', forma, aviso: 1 }] : []),
    { batida: 8, tipo: 'laser', pos: 0, orient: 'v', larg: 120, aviso: 2, dur: 2 },
    { batida: 8, tipo: 'laser', pos: 0.424, orient: 'h', larg: 120, aviso: 2, dur: 2 }]);
  assert.strictEqual(S.analisar(cruz()).ok, true, 'retângulo: foge pros cantos de cima');
  assert.strictEqual(S.analisar(cruz('triangulo')).ok, false, 'triângulo: os cantos não existem');
  assert.strictEqual(S.provar(cruz('triangulo')).ok, false);
});
