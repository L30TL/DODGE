// DODGE no navegador, de ponta a ponta (servidor ligado: python3 -m http.server 8000).
//  1) menus no teclado e no mouse; 2) cada fase do início ao fim com o bot que segue o solver (tempo real, com som);
//  3) sincronia música × jogo depois de pausar e reiniciar várias vezes; 4) morte → restart em menos de 0,3 s;
//  5) prática: checkpoint, barra verde, renascer no checkpoint; 6) save; 7) celular (girar, joystick, dash) e
//  redimensionar; 8) nenhum erro no console.   Uso: node tools/navegador/jogo.js [pasta das fotos] [--rapido]
const { chromium, devices } = require('playwright');
const path = require('path'), os = require('os');
const PASTA = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : os.tmpdir();
const RAPIDO = process.argv.includes('--rapido');
const URL = (process.env.DODGE_URL || 'http://127.0.0.1:8000/neon') + '/';
const falhas = [];
const ok = (c, msg) => { console.log((c ? 'ok    ' : 'FALHOU ') + msg); if (!c) falhas.push(msg); };
const espera = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // ------------------------------------------------------------ desktop --
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  const st = () => page.evaluate(() => { const s = DODGE.debug.state(); delete s.buttons; return s; });
  const foto = (n) => page.screenshot({ path: path.join(PASTA, `jogo-${n}.png`) });
  await page.goto(URL);
  await espera(400);
  ok((await st()).screen === 'boot', 'abre na tela "click to start"');
  await page.mouse.click(640, 600); await page.mouse.move(4, 4);
  await espera(600);
  ok((await st()).screen === 'title' && (await page.evaluate(() => DODGE.Audio.running)), 'clique libera o áudio e vai pro título');
  await page.keyboard.press('Enter'); await espera(600);
  ok((await st()).screen === 'levels', 'Enter no PLAY abre as fases');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); await espera(100);
  await page.keyboard.press('Escape'); await espera(600);
  ok((await st()).screen === 'title', 'Esc volta pro título');
  // configurações com o mouse
  const btn = async (label) => page.evaluate((l) => DODGE.debug.state().buttons.find(b => b.label === l || (b.label || '').startsWith(l)), label);
  let b = await btn('SETTINGS');
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await page.mouse.move(4, 4); await espera(600);
  ok((await st()).screen === 'settings', 'clique em SETTINGS');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await espera(100);
  ok(await page.evaluate(() => DODGE.Store.settings.shake === false), 'liga/desliga a tremida pelo teclado');
  await page.keyboard.press('Enter'); await espera(50);
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft'); await espera(50);
  ok(await page.evaluate(() => Math.abs(DODGE.Store.settings.music - 0.75) < 1e-9), 'slider da música no teclado (0,8 → 0,75)');
  await foto('settings');
  await page.keyboard.press('Escape'); await espera(600);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('dodge.neon.v1')).settings.music === 0.75), 'configurações salvas no localStorage');

  // ------------------------------------------- morte, restart e sincronia --
  await page.evaluate(() => DODGE.debug.play(0)); await espera(500);
  let s = await st();
  ok(s.screen === 'game' && s.mode === 'play' && s.attempt === 1, 'PLAY na 1ª fase: tentativa 1');
  // parado no centro, o laser da batida 4 pega (≈2,2 s)
  for (let i = 0; i < 40 && !(await st()).dead; i++) await espera(100);
  s = await st();
  ok(s.dead && s.pct >= 4 && s.pct <= 6, `parado no centro morre no laser (${s.pct}%)`);
  await espera(30);
  await foto('morte');
  const t0 = Date.now();
  await page.keyboard.press('KeyR');
  let ms = 0;
  for (let i = 0; i < 60; i++) { const q = await st(); if (q.mode === 'play' && !q.dead) { ms = Date.now() - t0; break; } await espera(5); }
  ok(ms > 0 && ms < 300, `restart depois da morte em ${ms} ms (< 300)`);
  ok((await st()).attempt === 2, 'tentativa 2');
  // sincronia: pausa/continua e reinicia várias vezes; o tempo do jogo segue o relógio do áudio
  await page.evaluate(() => DODGE.debug.god(true));
  const drift = [];
  for (let k = 0; k < 6; k++) {
    await espera(350 + k * 40);
    await page.keyboard.press('Escape'); await espera(200);
    ok((await st()).mode === 'pause', k === 0 ? 'Esc pausa' : `pausa ${k + 1}`);
    await page.keyboard.press('Escape'); await espera(250);
    const q = await page.evaluate(() => { const s = DODGE.UI.game.st; return { t: s.run.t, pos: DODGE.Audio.position() }; });
    drift.push(Math.abs(q.pos - q.t));
    if (k % 2) { await page.keyboard.press('KeyR'); await espera(150); }
  }
  const dmax = Math.max(...drift);
  ok(dmax < 0.035, `jogo × música depois de pausar/reiniciar: diferença máx ${(dmax * 1000).toFixed(1)} ms`);
  const late = await page.evaluate(() => DODGE.Audio.stats.late);
  ok(late === 0, `nenhuma nota atrasada (${late})`);
  // pausa automática ao trocar de aba
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await espera(100);
  ok((await st()).mode === 'pause', 'trocar de aba pausa sozinho');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await foto('pausa');
  await page.keyboard.press('Escape'); await espera(200);
  await page.evaluate(() => DODGE.debug.god(false));

  // ------------------------------------------------------------- prática --
  await page.evaluate(() => DODGE.debug.play(1, true)); await espera(400);
  await page.evaluate(() => { DODGE.debug.god(true); DODGE.debug.seek(DODGE.UI.game.st.C.checkpoints[2] - 1.2); });
  await espera(1700);
  s = await st();
  ok(s.practice && s.cp === 2, `prática: passou do checkpoint da seção DROP (cp ${s.cp})`);
  await foto('pratica');
  await page.evaluate(() => { DODGE.debug.god(false); const r = DODGE.UI.game.st.run; r.p.x = 0; r.p.y = 0; });
  for (let i = 0; i < 80 && !(await st()).dead; i++) await page.evaluate(() => { const r = DODGE.UI.game.st.run; const s = r.alive.find(x => x.k === DODGE.Engine.K.BULLET && r.t >= x.t0); if (s) { const u = r.t - s.t0; r.p.x = s.x0 + s.vx * u; r.p.y = s.y0 + s.vy * u; } }) || await espera(30);
  await espera(900);
  s = await st();
  const cpT = await page.evaluate(() => DODGE.UI.game.st.C.checkpoints[2]);
  ok(s.mode === 'play' && s.practice && Math.abs(s.t - cpT) < 0.6 && s.cp === 2, `morreu na prática e renasceu no checkpoint (t ${s.t.toFixed(2)} ≈ ${cpT.toFixed(2)})`);
  ok(await page.evaluate(() => DODGE.Store.level('neon-rain').bestPractice > 0), 'recorde da prática salvo separado');

  // ------------------------------------------- cada fase do início ao fim --
  for (let i = 0; i < 3; i++) {
    if (RAPIDO && i > 0) break;
    await page.evaluate((l) => DODGE.debug.play(l), i); await espera(300);
    const provou = await page.evaluate(() => DODGE.debug.autoplay(true));
    ok(provou, `fase ${i + 1}: o solver achou o caminho`);
    const dur = await page.evaluate(() => DODGE.UI.game.st.C.duration);
    const fim = Date.now() + (dur + 8) * 1000;
    let mortes = 0, ultimo = null;
    while (Date.now() < fim) {
      await espera(500);
      const q = await st();
      if (q.dead) { mortes++; ultimo = q.t; break; }
      if (q.mode === 'complete') break;
      if (i === 2 && Math.abs(q.t - 44) < 0.3) await foto('overclock-bot');
    }
    s = await st();
    ok(s.mode === 'complete' && mortes === 0, `fase ${i + 1} (${s.level}) completa pelo bot em tempo real${mortes ? ` — MORREU em ${ultimo.toFixed(2)} s` : ''}`);
    await espera(900);
    if (i === 0) await foto('completa');
    ok(await page.evaluate((l) => DODGE.Store.level(DODGE.LEVELS[l].id).completed, i), `fase ${i + 1} marcada como completa no save`);
  }
  await page.evaluate(() => DODGE.UI.go('levels', 0)); await espera(600);
  await foto('fases-depois');
  ok(erros.length === 0, 'desktop sem erros no console' + (erros.length ? ': ' + erros.slice(0, 5).join(' | ') : ''));

  // ------------------------------------------------------------- celular --
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } });
  const cel = await ctx.newPage();
  const erros2 = [];
  cel.on('pageerror', e => erros2.push(e.message));
  cel.on('console', m => { if (m.type() === 'error') erros2.push(m.text()); });
  await cel.goto(URL); await espera(500);
  await cel.screenshot({ path: path.join(PASTA, 'jogo-celular-em-pe.png') });
  ok(await cel.evaluate(() => window.innerHeight > window.innerWidth), 'celular em pé');
  await cel.setViewportSize({ width: 844, height: 390 }); await espera(400);
  const dim = await cel.evaluate(() => ({ w: DODGE.UI && document.getElementById('game').width, h: document.getElementById('game').height, dpr: devicePixelRatio }));
  ok(dim.w === Math.round(844 * Math.min(dim.dpr, 3, Math.sqrt(4.2e6 / (844 * 390)))), `deitado: canvas acompanha a tela e o DPR (${dim.w}×${dim.h})`);
  await cel.evaluate(() => { DODGE.UI.game.noFullscreen = true; });      // tela cheia automática atrapalha o redimensionar do teste
  await cel.tap('canvas'); await espera(600);
  ok((await cel.evaluate(() => DODGE.debug.state().screen)) === 'title', 'toque libera o áudio (título)');
  await cel.evaluate(() => DODGE.debug.play(0)); await espera(500);
  // joystick: arrasta o dedo esquerdo pra direita
  const toLogical = async (x, y) => cel.evaluate(([a, b]) => { const sc = Math.min(innerWidth / 1280, innerHeight / 720), ox = (innerWidth - 1280 * sc) / 2, oy = (innerHeight - 720 * sc) / 2; return [a * sc + ox, b * sc + oy]; }, [x, y]);
  const cdp = await ctx.newCDPSession(cel);
  const toque = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const [ax, ay] = await toLogical(170, 560), [bx, by] = await toLogical(260, 560);
  const x0 = (await cel.evaluate(() => DODGE.debug.state().x));
  await toque('touchStart', [[ax, ay, 1]]);
  for (let k = 1; k <= 6; k++) { await toque('touchMove', [[ax + (bx - ax) * k / 6, ay, 1]]); await espera(16); }
  await espera(250);
  const x1 = (await cel.evaluate(() => DODGE.debug.state().x));
  ok(x1 - x0 > 60, `joystick à esquerda move a alma (${x0.toFixed(0)} → ${x1.toFixed(0)})`);
  await cel.screenshot({ path: path.join(PASTA, 'jogo-celular-joystick.png') });
  // dash: segundo dedo no lado direito
  const [dx, dy] = await toLogical(1100, 560);
  const antes = await cel.evaluate(() => DODGE.UI.game.st.run.p.cd);
  await toque('touchStart', [[ax + (bx - ax), ay, 1], [dx, dy, 2]]); await espera(60);
  await toque('touchEnd', [[ax + (bx - ax), ay, 1]]); await espera(60);
  await toque('touchEnd', []);
  const depois = await cel.evaluate(() => DODGE.UI.game.st.run.p.cd);
  ok(depois > antes, 'toque do lado direito dá dash (com o joystick segurado)');
  // girar o celular pausa e mostra o aviso
  await cel.setViewportSize({ width: 390, height: 844 }); await espera(300);
  ok((await cel.evaluate(() => DODGE.debug.state().mode)) === 'pause', 'virar pra retrato pausa o jogo');
  await cel.screenshot({ path: path.join(PASTA, 'jogo-celular-gire.png') });
  await cel.setViewportSize({ width: 844, height: 390 }); await espera(300);
  await cel.screenshot({ path: path.join(PASTA, 'jogo-celular-pausa.png') });
  ok(erros2.length === 0, 'celular sem erros no console' + (erros2.length ? ': ' + erros2.slice(0, 5).join(' | ') : ''));

  // ------------------------------------------------ redimensionar (desktop) --
  for (const [w, h] of [[800, 600], [1920, 1080], [500, 900], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await espera(150);
    const c = await page.evaluate(() => ({ cw: document.getElementById('game').width, iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio }));
    ok(c.cw === Math.round(c.iw * Math.min(c.dpr, 3, Math.sqrt(4.2e6 / (c.iw * c.ih)))), `redimensionar ${w}×${h}: canvas certo`);
  }
  await page.setViewportSize({ width: 800, height: 600 }); await espera(200);
  await page.screenshot({ path: path.join(PASTA, 'jogo-letterbox.png') });
  ok(erros.length === 0, 'sem erros depois de redimensionar');
  console.log(falhas.length ? `\n${falhas.length} FALHA(S)` : '\nTUDO OK');
  await browser.close();
  process.exit(falhas.length ? 1 : 0);
})();
