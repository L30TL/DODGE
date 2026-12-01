// Perigos novos: laser que gira, serra que quica, bloco que cai e vira chão, zonas PARE/MOVA, teleporte.
const test = require('node:test');
const assert = require('node:assert');
const { carregar } = require('./carregar');

const { Patterns, Sim, CONFIG } = carregar();
const fase = (eventos) => ({ id: 'p', bpm: 120, duracaoBatidas: 32, eventos });   // 1 batida = 0,5 s
const corrida = (f) => new Sim.Corrida(Patterns.compilar(f, CONFIG.caixa));
const rodar = (r, t0, t1, ent) => { for (let t = t0; t <= t1 + 1e-9 && r.estado === 'jogando'; t += 1 / 60) r.passo(t, typeof ent === 'function' ? ent(t) : ent); };

test('laser que gira: varre a caixa e pega quem estava fora da posição inicial', () => {
  const f = fase([{ batida: 4, tipo: 'laser', pos: 0, orient: 'h', giro: 90, larg: 10, aviso: 2, dur: 2 }]);
  const parado = corrida(f); parado.reiniciar(0, 0, -60);       // em cima, fora do laser horizontal inicial
  rodar(parado, 0, 3.2, {});
  assert.strictEqual(parado.estado, 'morto', 'o laser girou e pegou');
  const semGiro = corrida(fase([{ batida: 4, tipo: 'laser', pos: 0, orient: 'h', larg: 10, aviso: 2, dur: 2 }]));
  semGiro.reiniciar(0, 0, -60); rodar(semGiro, 0, 3.2, {});
  assert.strictEqual(semGiro.estado, 'jogando');
});

test('serra: quica nas paredes sem sair da caixa (posição analítica, sem acumular erro)', () => {
  const c = Patterns.compilar(fase([{ batida: 2, tipo: 'serra', x: 0, y: 0, ang: 33, dur: 40, aviso: 1 }]), CONFIG.caixa);
  const s = c.specs.find(x => x.k === Patterns.TIPOS.SERRA);
  for (let tt = 0; tt < 60; tt += 0.37) {
    const x = Patterns.posSerra(s.x, s.vx, s.Lx, tt), y = Patterns.posSerra(s.y, s.vy, s.Ly, tt);
    assert.ok(Math.abs(x) <= s.Lx + 1e-9 && Math.abs(y) <= s.Ly + 1e-9, `t ${tt}: (${x}, ${y})`);
  }
  // depois de um quique, a velocidade inverte
  const L = 10, dx = Patterns.posSerra(0, 4, L, 3) - Patterns.posSerra(0, 4, L, 2.9);
  assert.ok(dx < 0, 'voltou depois de bater em x = 10');
});

test('bloco: mata caindo; pousado vira chão (empurra pra fora e, na gravidade, dá pra ficar em cima)', () => {
  const f = fase([{ batida: 4, tipo: 'bloco', x: 0, larg: 60, alt: 30, aviso: 2, dur: 8 }]);
  const embaixo = corrida(f); rodar(embaixo, 0, 2.2, {});
  assert.strictEqual(embaixo.estado, 'morto', 'quem fica embaixo do bloco caindo morre');
  const lado = corrida(f); lado.reiniciar(0, 80, 80); rodar(lado, 0, 2.5, {});   // ao lado, na altura do chão
  assert.strictEqual(lado.estado, 'jogando');
  rodar(lado, 2.5, 3.5, { dx: -1 });                             // anda pro bloco pousado: para nele
  assert.ok(lado.alma.x >= 30 + CONFIG.alma.margemParede - 1e-6, `parou na lateral do bloco (x = ${lado.alma.x})`);
  const g = corrida(fase([{ batida: 0, tipo: 'modo', modo: 'gravidade', aviso: 0 }, { batida: 4, tipo: 'bloco', x: 0, larg: 80, alt: 30, aviso: 2, dur: 8 }]));
  g.reiniciar(2.2, 0, -60); rodar(g, 2.2, 3.5, {});
  const topo = CONFIG.caixa.altura / 2 - 30 - CONFIG.alma.margemParede;
  assert.ok(g.alma.chao && Math.abs(g.alma.y - topo) < 1e-6, `em pé em cima do bloco (y = ${g.alma.y})`);
});

test('zona PARE mata quem se mexe; zona MOVA mata quem fica parado', () => {
  const pare = fase([{ batida: 4, tipo: 'zona', modo: 'pare', x: 0, y: 0, larg: 100, alt: 100, dur: 4, aviso: 2 }]);
  const a = corrida(pare); rodar(a, 0, 3.5, {});
  assert.strictEqual(a.estado, 'jogando', 'parado na zona PARE: vive');
  const b = corrida(pare); rodar(b, 0, 3.5, (t) => ({ dx: t > 2.4 ? Math.sign(Math.sin(t * 20)) : 0 }));
  assert.strictEqual(b.estado, 'morto', 'mexendo na zona PARE: morre');
  const mova = fase([{ batida: 4, tipo: 'zona', modo: 'mova', x: 0, y: 0, larg: 100, alt: 100, dur: 4, aviso: 2 }]);
  const c = corrida(mova); rodar(c, 0, 3.5, {});
  assert.strictEqual(c.estado, 'morto', 'parado na zona MOVA: morre');
  const d = corrida(mova); rodar(d, 0, 3.5, (t) => ({ dx: Math.sign(Math.sin(t * 8)) || 1 }));
  assert.strictEqual(d.estado, 'jogando', 'indo e voltando na zona MOVA: vive');
});

test('teleporte: entrar num portal leva pro outro, sem ficar indo e voltando', () => {
  const f = fase([{ batida: 1, tipo: 'portal', x: -0.5, y: 0, x2: 0.5, y2: 0.5, dur: 20, aviso: 0.5 }]);
  const r = corrida(f); r.reiniciar(0.6, -72 + 20, 0);
  let teleportes = 0;
  for (let t = 0.6; t < 2; t += 1 / 60) teleportes += r.passo(t, teleportes ? {} : { dx: -1 }).filter(e => e.tipo === 'teleporte').length;
  assert.strictEqual(teleportes, 1, 'não volta sozinho (recarga)');
  assert.ok(Math.abs(r.alma.x - 72) < 1e-6 && Math.abs(r.alma.y - 46) < 1e-6, `saiu do outro lado (${r.alma.x.toFixed(1)}, ${r.alma.y.toFixed(1)})`);
});

test('labirinto vivo: mesma variação = mesmo labirinto, sempre com caminho, e quem fica parado morre', () => {
  const ev = (semente, extra) => [Object.assign({ batida: 4, tipo: 'labirinto', de: 'cima', semente, linhas: 12, passo: 2, aviso: 2 }, extra || {})];
  const sp = (e) => Patterns.compilar(fase(e), CONFIG.caixa).specs.find(x => x.k === Patterns.TIPOS.LABIRINTO);
  assert.strictEqual(JSON.stringify(sp(ev(7)).buraco), JSON.stringify(sp(ev(7)).buraco), 'determinístico');
  assert.notStrictEqual(JSON.stringify(sp(ev(7)).buraco), JSON.stringify(sp(ev(8)).buraco), 'outra variação, outro labirinto');
  for (let semente = 0; semente < 40; semente++) {
    for (const extra of [{}, { colunas: 3 }, { colunas: 8, passo: 1 }, { de: 'esquerda', colunas: 5 }]) {
      const s = sp(ev(semente, extra));
      const salto = Math.max(1, Math.floor(CONFIG.alma.velocidade * s.passo * CONFIG.perigos.labirinto.folgaSalto / s.cel));
      for (let j = 0; j + 1 < s.n; j++) {
        assert.ok(Math.abs(s.buraco[j + 1] - s.buraco[j]) <= salto, `semente ${semente}: buraco pulou demais`);
        const a = Math.min(s.buraco[j], s.buraco[j + 1]), b = Math.max(s.buraco[j], s.buraco[j + 1]);
        for (const e of s.paredes[j]) assert.ok(e <= a || e > b, `semente ${semente}: parede no meio do caminho (faixa ${j}, borda ${e})`);
      }
    }
  }
  // parada no centro: a primeira linha passa por ela (a não ser que o buraco esteja bem ali)
  let mortes = 0;
  for (let semente = 0; semente < 6; semente++) {
    const r = corrida(fase(ev(semente))); rodar(r, 0, 12, {});
    if (r.estado === 'morto') mortes++;
  }
  assert.ok(mortes >= 4, `quem fica parado morre quase sempre (${mortes}/6)`);
  // dentro do buraco da linha, a parede passa sem encostar
  const s = sp(ev(3)), off = s.cel * 2;
  const v = Patterns.linhaLabirinto(s, off, 1), uBuraco = -s.extU + (s.buraco[1] + 0.5) * s.cel;
  assert.ok(Patterns.distLabirinto(s, off, uBuraco, v) > 5, 'no meio do buraco: longe da parede');
  assert.ok(Patterns.distLabirinto(s, off, uBuraco + s.cel, v) < 0 || s.buraco[1] === s.nc - 1, 'do lado do buraco: dentro da parede');
});

test('solver prova uma fase pequena de cada perigo novo', { timeout: 120000 }, () => {
  const S = carregar(['config.js', 'patterns.js', 'sim.js', 'levels.js', 'solver.js']).pegar('Solver');
  const casos = {
    gira: [{ batida: 6, tipo: 'laser', pos: 0, orient: 'h', giro: 45, larg: 10, aviso: 2, dur: 6 }],
    serras: [{ batida: 4, tipo: 'serra', x: -0.5, y: -0.5, ang: 35, dur: 12, aviso: 2 }],
    blocos: [{ batida: 6, tipo: 'bloco', x: 0, larg: 60, alt: 40, aviso: 2 }],
    zonas: [{ batida: 8, tipo: 'zona', modo: 'pare', x: 0, y: 0, larg: 288, alt: 184, dur: 4, aviso: 2 }],
    portal: [{ batida: 2, tipo: 'portal', x: -0.8, y: 0, x2: 0.8, y2: 0, dur: 20, aviso: 1 }],
    labirinto: [{ batida: 2, tipo: 'labirinto', de: 'direita', semente: 5, linhas: 8, passo: 1.5, aviso: 2 }],
  };
  for (const [nome, ev] of Object.entries(casos)) {
    const p = S.provar(fase(ev));
    assert.ok(p.ok, `${nome} não provada`);
  }
});
