// Sessão 8 no navegador: caixa andando e mudando de forma, zoom, tremida, cores invertidas e chefe.
// Tira fotos, confere que o mouse continua 1:1 com zoom e que o dedo no escudo acha o lado certo
// com a caixa fora do centro. Sem erros no console.
// Uso: node tools/navegador/camera.js [pasta das fotos]   (servidor ligado)
const { chromium } = require('playwright');
const path = require('path'), os = require('os');
const PASTA = process.argv[2] || os.tmpdir();
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, locale: 'pt-BR' });   // 2 px de tela = 1 px lógico
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await page.goto((process.env.DODGE_URL || 'http://127.0.0.1:8000/classico') + '/'); await page.waitForTimeout(300);
  await page.mouse.click(480, 270); await page.waitForTimeout(400);
  const falhas = [];
  const conferir = (ok, msg) => { console.log((ok ? 'ok   ' : 'FALHOU ') + msg); if (!ok) falhas.push(msg); };
  const foto = (n) => page.screenshot({ path: path.join(PASTA, `camera-${n}.png`) });
  // 120 BPM: 1 batida = 0,5 s
  const jogar = (eventos, extra) => page.evaluate(([ev, ex]) => {
    Debug.invencivel = true;
    Game.jogar(Object.assign({ id: 'camera-teste', nome: 'Camera', autor: '', dificuldade: 'facil', musica: 'despertar', bpm: 120, duracaoBatidas: 64, eventos: ev }, ex || {}));
  }, [eventos, extra]);
  const pular = (t) => page.evaluate((tt) => Game.pular(tt / Game.J.comp.duracao), t);      // t em segundos
  const est = () => page.evaluate(() => { const e = Game.J.corrida.est; return { ox: e.ox, oy: e.oy, zoom: e.zoom, forma: e.forma, invCor: e.invCor, x: Game.J.corrida.alma.x, y: Game.J.corrida.alma.y, modo: Game.J.corrida.modo, escudo: Game.J.corrida.alma.escudo }; });

  // 1) caixa anda pra direita e vira círculo; chuva caindo
  await jogar([
    { batida: 1, tipo: 'caixa', x: 1, y: 0.5, largura: 0.7, altura: 0.8, forma: 'circulo', dur: 2, aviso: 1 },
    { batida: 4, tipo: 'chuva', pos: [-0.6, -0.2, 0.2, 0.6], aviso: 2, intervalo: 1 },
    { batida: 12, tipo: 'caixa', x: -1, forma: 'triangulo', largura: 0.8, altura: 0.9, dur: 2, aviso: 2 },
    { batida: 20, tipo: 'camera', zoom: 1.5, tremida: 8, inverter: true, dur: 2 },
    { batida: 20, tipo: 'chefe', lado: 'direita', dur: 24 },
    { batida: 22, tipo: 'anel', x: 0, y: -0.3, quantidade: 14, aviso: 2 },
    { batida: 30, tipo: 'camera', dur: 1 },
  ]);
  await page.waitForTimeout(2600);
  let e = await est();
  conferir(e.forma === 'circulo' && e.ox > 70, `caixa andou e virou círculo (${JSON.stringify(e)})`);
  await foto('1-circulo');
  // segurando pro canto, a alma para na borda do círculo
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowDown'); await page.waitForTimeout(1200);
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('ArrowDown');
  e = await est();
  const lim = await page.evaluate(() => Game.J.corrida.lim);
  conferir(Math.hypot(e.x, e.y) <= Math.min(lim.x, lim.y) + 0.01, `alma presa no círculo (${Math.hypot(e.x, e.y).toFixed(1)} ≤ ${Math.min(lim.x, lim.y).toFixed(1)})`);
  await foto('2-circulo-borda');

  await pular(7.2); await page.waitForTimeout(400);
  e = await est();
  conferir(e.forma === 'triangulo' && e.ox < -70, `virou triângulo do outro lado (${e.forma}, ${e.ox.toFixed(0)})`);
  await foto('3-triangulo');

  await pular(10.6); await page.waitForTimeout(500);
  e = await est();
  conferir(e.zoom > 1.45 && e.invCor === true, `zoom e cores invertidas (${e.zoom.toFixed(2)}, ${e.invCor})`);
  await foto('4-zoom-chefe');

  // mouse 1:1 com zoom: cursor anda 60 px do jogo (120 da página) → a alma anda 60/zoom na caixa
  const p0 = await est();
  await page.mouse.move(400, 300); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(400 + 12 * i, 300); await page.waitForTimeout(16); }
  await page.waitForTimeout(150);
  const p1 = await est(); await page.mouse.up();
  const andou = p1.x - p0.x, esperado = 60 / p1.zoom;
  conferir(Math.abs(andou - esperado) < 2, `com zoom ${p1.zoom.toFixed(2)}, a alma andou ${andou.toFixed(1)} na caixa (esperado ${esperado.toFixed(1)}: 60 px na tela)`);

  // "reduzir efeitos": zoom bem mais leve e sem inverter as cores
  await page.evaluate(() => { Save.config.reduzirEfeitos = true; });
  await page.waitForTimeout(200);
  await foto('5-reduzido');
  await page.evaluate(() => { Save.config.reduzirEfeitos = false; });

  await pular(15.5); await page.waitForTimeout(1400);
  e = await est();
  conferir(e.zoom === 1 && e.invCor === false, `câmera voltou ao normal (${e.zoom}, ${e.invCor})`);
  await pular(20.5); await page.waitForTimeout(400);
  const fase = await page.evaluate(() => Game.J.chefeFase[0]);
  conferir(fase === 3, `chefe na fase 3 no último terço da vida (${fase})`);
  await foto('6a-chefe-fase3');
  await pular(21.6); await page.waitForTimeout(650);
  const chefe = await page.evaluate(() => { const ch = Game.J.comp.trilhas.chefes[0]; return { t: Game.J.t, t1: ch.t1 }; });
  conferir(chefe.t > chefe.t1, `chefe derrotado no fim do evento (t ${chefe.t.toFixed(2)} > ${chefe.t1})`);
  await foto('6-chefe-derrotado');

  // chefe em cima com a caixa cheia: fica abaixo da barra de %
  await jogar([{ batida: 1, tipo: 'chefe', lado: 'cima', dur: 30 }, { batida: 4, tipo: 'chuva', pos: [-0.5, 0, 0.5], aviso: 2, intervalo: 2 }]);
  await page.waitForTimeout(2500);
  await foto('6b-chefe-cima');

  // 2) escudo com a caixa fora do centro: tocar no lado de cima da caixa vira o escudo pra cima
  await jogar([
    { batida: 0.5, tipo: 'caixa', x: 1, y: 0, aviso: 0 },
    { batida: 0.5, tipo: 'modo', modo: 'escudo', aviso: 0 },
  ]);
  await page.waitForTimeout(1200);
  e = await est();
  // centro da caixa na página: (240 + 80) * 2 = 640, 150 * 2 = 300; um toque 60 px acima
  await page.mouse.move(640, 220); await page.mouse.down(); await page.waitForTimeout(150);
  e = await est(); await page.mouse.up();
  conferir(e.modo === 'escudo' && e.escudo === 0, `escudo: toque em cima da caixa (fora do centro) vira pra cima (${e.escudo})`);
  await page.mouse.move(560, 300); await page.mouse.down(); await page.waitForTimeout(150);
  e = await est(); await page.mouse.up();
  conferir(e.escudo === 3, `escudo: toque à esquerda do centro da caixa vira pra esquerda (${e.escudo})`);
  await foto('7-escudo-fora-do-centro');

  // 3) labirinto vivo: aviso, entrando e no meio (o bot do debug segue o caminho do solver)
  await jogar([{ batida: 2, tipo: 'labirinto', de: 'cima', semente: 4, linhas: 8, passo: 2, aviso: 2 }]);
  await page.waitForTimeout(500);
  await foto('8-labirinto-aviso');
  await pular(5.6); await page.waitForTimeout(500);
  await foto('9-labirinto');
  await jogar([{ batida: 2, tipo: 'labirinto', de: 'direita', colunas: 5, semente: 2, linhas: 8, passo: 1.5, aviso: 2 }]);
  await pular(6.2); await page.waitForTimeout(400);
  await foto('10-labirinto-direita');
  const temLab = await page.evaluate(() => Game.J.ataques.vivos.slice(0, Game.J.ataques.n).some(o => o.s.k === Patterns.TIPOS.LABIRINTO));
  conferir(temLab, 'labirinto vivo na tela');

  conferir(erros.length === 0, 'sem erros no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(falhas.length ? `\n${falhas.length} FALHA(S)` : '\nTUDO OK');
  await browser.close();
  process.exit(falhas.length ? 1 : 0);
})();
