// Desempenho: os trechos mais cheios do Overclock, com tela de celular (DPR 3) e CPU normal e 4× mais lenta.
// Mede o tempo do código do jogo por frame (update + desenho). O raster do canvas fica fora: no navegador
// de teste ele é por software (sem GPU); em aparelho de verdade é na GPU.
// Uso: node tools/navegador/desempenho.js (servidor ligado)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let pior = 0;
  for (const thr of [1, 4]) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3 });
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.goto((process.env.DODGE_URL || 'http://127.0.0.1:8000/neon') + '/');
    await page.waitForTimeout(300);
    await page.mouse.click(400, 300); await page.waitForTimeout(500);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: thr });
    for (const t of [13.4, 44.8, 50.2, 57.4]) {
      await page.evaluate((tt) => { if (DODGE.UI.name !== 'game') DODGE.debug.play(2); DODGE.debug.god(true); DODGE.debug.seek(tt); }, t);
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => new Promise((ok) => {
        const U = DODGE.UI, up = U.update, dr = U.draw, js = [];
        let a = 0, vivos = 0;
        U.update = function (dt) { a = performance.now(); return up.call(this, dt); };
        U.draw = function (g) { const x = dr.call(this, g); js.push(performance.now() - a); vivos = Math.max(vivos, DODGE.UI.game.st.run.alive.length); return x; };
        setTimeout(() => { U.update = up; U.draw = dr; js.sort((p, q) => p - q); ok({ med: js[js.length >> 1], p95: js[Math.floor(js.length * 0.95)], vivos }); }, 1500);
      }));
      pior = Math.max(pior, r.p95);
      console.log(`CPU ${thr}×, t=${t}s: ${r.vivos} perigos vivos — jogo por frame: mediana ${r.med.toFixed(2)} ms, p95 ${r.p95.toFixed(2)} ms`);
    }
    if (erros.length) console.log('erros:', erros);
    await page.close();
  }
  console.log(`pior p95: ${pior.toFixed(2)} ms de ${(1000 / 60).toFixed(1)} ms por frame (60 fps)`);
  await browser.close();
  process.exit(pior < 1000 / 60 ? 0 : 1);
})();
