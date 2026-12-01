// Ponte com o CrazyGames (plataforma.js) com um SDK FALSO no lugar do de verdade:
// fora do portal nada carrega; no portal (?crazygames=1) avisa carregando/jogando/vitória,
// pede anúncio só na volta pro menu e deixa o som mudo durante ele.
// Uso: suba o servidor (python3 -m http.server 8000) e rode: node tools/navegador/plataforma.js
const { chromium } = require('playwright');
const BASE = process.env.DODGE_URL || 'http://127.0.0.1:8000';
const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
let falhas = 0;
const conferir = (ok, txt) => { console.log((ok ? 'ok   ' : 'FALHA') + ' ' + txt); if (!ok) falhas++; };

// SDK de mentira: guarda cada chamada em window.__crazy
const FALSO = `
  window.__crazy = [];
  const reg = (n) => (...a) => { window.__crazy.push(n + (a[0] && typeof a[0] === 'string' ? ':' + a[0] : '')); };
  window.CrazyGames = { SDK: {
    init: () => { window.__crazy.push('init'); return Promise.resolve(); },
    environment: 'crazygames',
    game: { loadingStart: reg('loadingStart'), loadingStop: reg('loadingStop'), gameplayStart: reg('gameplayStart'),
      gameplayStop: reg('gameplayStop'), happytime: reg('happytime'), settings: { muteAudio: false },
      addSettingsChangeListener: (f) => { window.__crazyMudo = f; } },
    ad: { requestAd: (tipo, cb) => { window.__crazy.push('ad:' + tipo); cb.adStarted(); setTimeout(() => cb.adFinished(), 400); } },
  } };`;

async function abrir(browser, busca) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, locale: 'pt-BR' });
  const page = await ctx.newPage();
  const pedidos = [], erros = [];
  page.on('request', r => pedidos.push(r.url()));
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await page.route(SDK_URL, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FALSO }));
  await page.addInitScript(() => {
    // registra quem pede silêncio no Sound
    window.__mudo = [];
    const espera = setInterval(() => {
      if (typeof Sound !== 'undefined' && Sound.silenciar && !Sound.__esp) {   // (const do script: não fica em window)
        const orig = Sound.silenciar; Sound.__esp = true;
        Sound.silenciar = (on, m) => { window.__mudo.push((on ? '+' : '-') + m); return orig(on, m); };
        clearInterval(espera);
      }
    }, 5);
  });
  await page.goto(BASE + '/' + busca);
  await page.waitForTimeout(500);
  return { ctx, page, pedidos, erros };
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

  // 1) fora do portal: nenhum script de fora, nada muda
  {
    const { ctx, page, pedidos, erros } = await abrir(browser, '');
    await page.mouse.click(480, 270);
    await page.waitForTimeout(800);
    conferir(!pedidos.some(u => u.includes('crazygames')), 'fora do portal: o SDK nem é baixado');
    conferir(await page.evaluate(() => Plataforma.ativa === false && Plataforma.podeTelaCheia()), 'fora do portal: plataforma desligada, tela cheia liberada');
    conferir(erros.length === 0, 'sem erros no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
    await ctx.close();
  }

  // 2) no portal: eventos certos na hora certa
  {
    const { ctx, page, pedidos, erros } = await abrir(browser, '?crazygames=1');
    await page.waitForTimeout(300);
    conferir(pedidos.includes(SDK_URL), 'no portal: carrega o SDK v3');
    let ev = await page.evaluate(() => window.__crazy.slice());
    conferir(ev[0] === 'init' && ev.includes('loadingStart') && ev.includes('loadingStop'), 'init + loadingStart + loadingStop (' + ev.join(',') + ')');
    conferir(await page.evaluate(() => !Plataforma.podeTelaCheia()), 'no portal o jogo não pede tela cheia sozinho');
    // começa a 1ª fase (primeira vez: o toque no título já joga)
    await page.mouse.click(480, 270);
    await page.waitForTimeout(1200);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(ev.filter(e => e === 'gameplayStart').length === 1, 'gameplayStart ao começar a jogar (uma vez só)');
    // morrer e recomeçar na hora continua sendo jogo
    await page.evaluate(() => Game.matar && Game.matar());
    await page.waitForTimeout(1200);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(!ev.includes('gameplayStop'), 'morrer e recomeçar não para o "jogando" do portal');
    // pausa = parou de jogar
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(ev[ev.length - 1] === 'gameplayStop', 'pausa → gameplayStop');
    // ainda não jogou o bastante: voltar pro menu NÃO mostra anúncio
    await page.evaluate(() => Game.irPara('fases'));
    await page.waitForTimeout(300);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(!ev.some(e => e.startsWith('ad:')), 'pouco tempo jogado: sem anúncio na volta pro menu');
    // jogou o bastante (encurta os tempos): volta pro menu → anúncio midgame, som mudo durante
    await page.evaluate(() => { CONFIG.plataforma.jogoAntesDoAnuncio = 0.5; CONFIG.plataforma.anuncioIntervalo = 0; Game.jogar(Levels.FASES[1]); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => Game.irPara('fases'));
    await page.waitForTimeout(100);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(ev.includes('ad:midgame'), 'jogou o bastante: anúncio "midgame" na volta pro menu');
    await page.waitForTimeout(600);
    const mudo = await page.evaluate(() => window.__mudo.slice());
    conferir(mudo.join(',') === '+anuncio,-anuncio', 'som mudo durante o anúncio e de volta depois (' + mudo.join(',') + ')');
    // vitória = happytime
    await page.evaluate(() => { const f = { id: 'cg-vitoria', nome: 'CG', autor: 'x', dificuldade: 'facil', musica: 'despertar', bpm: 120, duracaoBatidas: 4, eventos: [] }; Game.jogar(f); });
    await page.waitForTimeout(2600);
    ev = await page.evaluate(() => window.__crazy.slice());
    conferir(ev.includes('happytime'), 'venceu a fase → happytime');
    // botão de mudo do portal
    await page.evaluate(() => window.__crazyMudo && window.__crazyMudo({ muteAudio: true }));
    const mudo2 = await page.evaluate(() => window.__mudo.slice());
    conferir(mudo2[mudo2.length - 1] === '+portal', 'o mudo do portal desliga o som do jogo');
    conferir(erros.length === 0, 'sem erros no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
    await ctx.close();
  }

  await browser.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\ntudo ok');
  process.exit(falhas ? 1 : 0);
})();
