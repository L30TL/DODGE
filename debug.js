'use strict';
// =============================================================================
// DODGE — debug.js
// Só liga com ?debug=1 na URL. Ferramentas:
//   - pular pra qualquer % (teclas 0–9 = 0%–90%, [ e ] = ±5%)
//   - H: hitboxes · I: invencível · L: câmera lenta · B: bot (piloto automático) · K: morrer
//   - mapa de mortes da fase (histograma por %)
//   - "Analisar": prova que a fase é vencível (alcançabilidade) e mostra os
//     trechos mais apertados. Também roda no Node: tools/verificar-fases.js
// =============================================================================

const Debug = (() => {
  const ativo = typeof location !== 'undefined' && /[?&]debug=1/.test(location.search);   // ?debug=1, ou F3 a qualquer hora
  let painel = null, el = {};
  let fpsAcum = 0, fpsN = 0, fpsMax = 0, ultimoPainel = 0;
  let ultimoErro = null;
  let analise = null;

  const D = {
    ativo,
    invencivel: false,
    hitbox: false,
    vel: 1,
    bot: false,

    init() {
      // F3 abre/fecha o painel de debug em qualquer tela (usar o debug não conta recorde nem vitória)
      window.addEventListener('keydown', (ev) => { if (ev.code === 'F3') { ev.preventDefault(); D.alternar(); } });
      if (!ativo) return;
      criarPainel();
    },

    alternar() {
      if (!painel) { criarPainel(); D.ativo = true; return; }
      const aberto = painel.style.display !== 'none';
      painel.style.display = aberto ? 'none' : '';
      D.ativo = !aberto;
      if (aberto) { D.invencivel = false; D.bot = false; D.caminho = null; D.hitbox = false; if (D.vel !== 1) { D.vel = 1; Sound.velocidade(1); } }
    },

    frame(dt, ms) {
      fpsAcum += dt; fpsN++; fpsMax = Math.max(fpsMax, dt);
      if (ms - ultimoPainel < 250 || !painel) return;
      ultimoPainel = ms;
      const fps = fpsN / Math.max(1e-6, fpsAcum);
      const J = Game.J;
      const linhas = [
        `fps ${fps.toFixed(0)} · pior frame ${(fpsMax * 1000).toFixed(0)} ms`,
      ];
      if (Game.nomeTela === 'jogo' && J.fase) {
        linhas.push(`t ${J.t.toFixed(2)}s · batida ${J.batida.toFixed(1)} · ${(J.prog * 100).toFixed(1)}%`);
        linhas.push(`projéteis ${J.ataques.n}/${J.ataques.pool.length} (estouros ${J.ataques.estourou}) · partículas ${Game.Particulas.ativas()}`);
        if (J.estado === 'jogando' && Sound.tocando()) linhas.push(`áudio × jogo: ${((Sound.posicao() - J.t) * 1000).toFixed(1)} ms`);
        if (D.caminho) linhas.push('assistindo o solver (S desliga)');
      }
      linhas.push(`áudio: atrasadas ${Sound.stats.atrasadas} · sfx ${Sound.stats.sfxAtivos} · latência ${(Sound.latencia() * 1000).toFixed(0)} ms`);
      if (ultimoErro) linhas.push('ERRO: ' + ultimoErro);
      el.stats.textContent = linhas.join('\n');
      el.hit.classList.toggle('on', D.hitbox);
      el.inv.classList.toggle('on', D.invencivel);
      el.bot.classList.toggle('on', D.bot);
      el.vel.textContent = 'vel ' + D.vel + '×';
      desenharMapa();
      fpsAcum = 0; fpsN = 0; fpsMax = 0;
    },

    tecla(e) {
      if (e.repetida) return false;
      const c = e.code;
      if (c === 'KeyH') { D.hitbox = !D.hitbox; return true; }
      if (c === 'KeyI') { D.invencivel = !D.invencivel; marcarTrapaca(); return true; }
      if (c === 'KeyL') { trocarVel(); return true; }
      if (c === 'KeyB') { D.bot = !D.bot; marcarTrapaca(); return true; }
      if (c === 'KeyS' && Game.nomeTela === 'jogo') {
        // assistir o solver: segue o caminho provado desde o começo da fase
        if (D.caminho) { D.caminho = null; return true; }
        D.assistirSolver(Game.J.fase);
        marcarTrapaca();
        if (D.caminho) Game.comecarTentativa(0);
        return true;
      }
      if (c === 'KeyK') { Game.matar(); return true; }
      if (Game.nomeTela === 'jogo') {
        const m = /^Digit(\d)$/.exec(c);
        if (m) { Game.pular(+m[1] / 10); return true; }
        if (c === 'BracketLeft') { Game.pular(Game.J.prog - 0.05); return true; }
        if (c === 'BracketRight') { Game.pular(Game.J.prog + 0.05); return true; }
      }
      return false;
    },

    aoMorrer() { /* o mapa é redesenhado no painel */ },
    erro(err) { ultimoErro = String(err && err.message || err); },

    // ------------------------------------------------------------ BOT ------
    // Piloto automático: testa 9 direções olhando ~0,6 s pra frente e escolhe a
    // mais segura. Só enxerga o que já está na tela (avisos), como um jogador.
    // Bot que segue o caminho do solver (tecla S no debug): devolve o alvo pra entrada, ou null.
    caminho: null,

    assistirSolver(fase) {
      const p = Solver.provar(fase);
      D.caminho = p.caminho || (p.entradas ? { entradas: p.entradas } : null);
      D.bot = false;
      return p;
    },
    // entrada do solver no tempo t: segue o caminho (modo livre) ou repete as entradas da busca (outros modos)
    entradaSolver(t, ent) {
      const c = D.caminho;
      if (!c) return false;
      if (c.entradas) {
        const q = CONFIG.solver.busca.quadros, i = Math.floor(t * 60 / q), e = c.entradas[Math.min(c.entradas.length - 1, i)] || {};
        ent.dx = e.dx || 0; ent.dy = e.dy || 0; ent.local = true; ent.temAlvo = false;
        ent.pulo = !!e.pulo; ent.escudo = e.escudo !== undefined ? e.escudo : -1;
        ent.trilho = i !== D._ultimaDecisao ? (e.trilho || 0) : 0;
        D._ultimaDecisao = i;
        return true;
      }
      Solver.noCaminho(c, t, D._alvo);
      ent.dx = 0; ent.dy = 0; ent.local = true; ent.temAlvo = true; ent.alvoX = D._alvo.x; ent.alvoY = D._alvo.y;
      ent.pulo = false; ent.trilho = 0; ent.escudo = -1;
      return true;
    },
    _alvo: { x: 0, y: 0 }, _ultimaDecisao: -1,
    direcaoBot(corrida) {
      return bot(corrida.alma, corrida.at, corrida.t, corrida.lim, 0, corrida.est.espelho);
    },

    // Joga a fase sem tela, com um "tempo de reação" (s): o bot só enxerga avisos
    // que apareceram há pelo menos `atraso` segundos. Usa a MESMA simulação do jogo.
    simularBot(fase, atraso) {
      const comp = Patterns.compilar(fase, CONFIG.caixa);
      const r = new Sim.Corrida(comp);
      const ent = { dx: 0, dy: 0, local: true };   // o bot já pensa nas coordenadas da caixa
      const dt = 1 / 60;
      for (let tt = dt; r.estado === 'jogando' && tt < comp.duracao + 1; tt += dt) {
        const d = bot(r.alma, r.at, r.t, r.lim, atraso, r.est.espelho);
        ent.dx = d.x; ent.dy = d.y;
        r.passo(tt, ent);
      }
      if (r.estado !== 'morto') return { venceu: true, pct: 100, raspoes: r.raspoes, moedas: r.moedas.filter(Boolean).length };
      const m = r.morte;
      return { venceu: false, t: m.t, pct: m.pct, batida: m.t / comp.B, raspoes: r.raspoes,
        ev: m.o && m.o.s && comp.fase.eventos[m.o.s.ev], x: m.x, y: m.y };
    },

    // Prova que a fase é vencível (o analisador mora no solver.js).
    analisar(fase, op) {
      analise = Solver.analisar(fase, op);
      return analise;
    },
  };

  // Política do bot: planos do tipo "espera w segundos, anda na direção d por m segundos
  // e para", olhando ~0,7 s pra frente. Escolhe o plano com mais folga e executa o 1º passo.
  const HORIZ = [0.017, 0.035, 0.06, 0.13, 0.22, 0.32, 0.44, 0.58, 0.72, 0.9, 1.1, 1.4, 1.8];
  const DURS = [0.05, 0.15, 0.3, 0.45, 0.6, 0.8, 1.0];
  const ESPERAS = [0, 0.2, 0.4];
  function bot(alma, at, tt, lim, atraso, espelho) {
    const q = { x: 0, y: 0 };
    const v = CONFIG.alma.velocidade;
    let melhor = { x: 0, y: 0 }, melhorNota = -Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const n = dx && dy ? Math.SQRT1_2 : 1;
      const parado = !dx && !dy;
      for (const w of (parado ? [0] : ESPERAS)) for (const m of (parado ? [0] : DURS)) {
        let folga = 60;
        for (const h of HORIZ) {
          const k = Math.max(0, Math.min(h - w, m));
          const px = Math.max(-lim.x, Math.min(lim.x, alma.x + dx * n * v * k));
          const py = Math.max(-lim.y, Math.min(lim.y, alma.y + dy * n * v * k));
          // perto no tempo = precisa de folga de verdade; longe = só uma tendência
          const exige = h <= 0.25 ? 3 : h * 3;
          for (let i = 0; i < at.n; i++) {
            const o = at.vivos[i];
            if (o.s.k === Patterns.TIPOS.MOEDA || o.s.tA > tt - atraso) continue;
            let d = o.s.balas ? balasFuturas(o.s.balas, tt + h, px, py) : at.distancia(o, tt + h, px, py);
            if (espelho) { Patterns.espelhar(espelho, px, py, q); d = Math.min(d, at.distancia(o, tt + h, q.x, q.y)); }
            d -= CONFIG.alma.raioHitbox + exige;
            if (h <= 0.25 && d < 0) d *= 4;
            if (d < folga) folga = d;
          }
          if (folga < -50) break;
        }
        const fx = alma.x + dx * n * v * m, fy = alma.y + dy * n * v * m;
        const nota = Math.min(folga, 18) - 0.02 * Math.hypot(fx, fy) - m * 2 + (w > 0 ? 0.05 : 0);
        if (nota > melhorNota) {
          melhorNota = nota;
          // esperar = ficar parado agora
          melhor = w > 0 ? { x: 0, y: 0 } : { x: dx * n, y: dy * n };
        }
      }
    }
    return melhor;
  }

  // Anel e espiral: o jogador vê a bolinha/o emissor e já sabe pra onde as balas vão.
  // Distância até as balas que ainda vão nascer (movimento reto), no instante T.
  function balasFuturas(balas, T, px, py) {
    let d = Infinity;
    for (let k = 0; k < balas.length; k++) {
      const b = balas[k];
      if (T < b.t0 || T > b.tF) continue;
      const u = T - b.t0, e = Math.hypot(px - b.x - b.vx * u, py - b.y - b.vy * u) - b.hr;
      if (e < d) d = e;
    }
    return d;
  }

  D._bot = (alma, at, tt, lim, atraso, espelho) => bot(alma, at, tt, lim, atraso, espelho);

  function marcarTrapaca() { if (Game.J) Game.J.trapaca = true; }

  function trocarVel() {
    const vs = CONFIG.debug.velocidades;
    D.vel = vs[(vs.indexOf(D.vel) + 1) % vs.length];
    Sound.velocidade(D.vel);
    marcarTrapaca();
  }

  // --------------------------------------------------------------- painel --
  function criarPainel() {
    const css = document.createElement('style');
    css.textContent = `
      .debug-painel { position: fixed; top: 4px; left: 4px; z-index: 10; width: 300px; font: 11px/1.35 monospace;
        color: #e8e8ff; background: rgba(10,10,25,0.86); border: 1px solid #55557e; padding: 6px; border-radius: 4px; }
      .debug-painel pre { margin: 0 0 6px; white-space: pre-wrap; }
      .debug-painel button, .debug-painel select { font: 11px monospace; background: #24244a; color: #fff; border: 1px solid #55557e;
        margin: 1px; padding: 2px 5px; cursor: pointer; }
      .debug-painel button.on { background: #1b7a42; }
      .debug-painel canvas { display: block; margin-top: 4px; background: #07070f; image-rendering: pixelated; }
      .debug-painel .min { cursor: pointer; float: right; }
      .debug-painel.fechado > :not(.min) { display: none; }
      .debug-painel input[type=range] { width: 170px; vertical-align: middle; }`;
    document.head.appendChild(css);
    painel = document.createElement('div');
    painel.className = 'debug-painel';
    painel.innerHTML = `
      <span class="min" title="minimizar">[–]</span><b>DEBUG</b>
      <pre id="dbg-stats"></pre>
      <div>
        <button id="dbg-hit">hitbox (H)</button><button id="dbg-inv">invencível (I)</button>
        <button id="dbg-vel">vel 1×</button><button id="dbg-bot">bot (B)</button>
      </div>
      <div>% <input id="dbg-pct" type="range" min="0" max="99" value="0"><button id="dbg-ir">ir</button></div>
      <div><select id="dbg-fase"></select><button id="dbg-jogar">jogar</button></div>
      <div>mapa de mortes <button id="dbg-zerar">zerar</button></div>
      <canvas id="dbg-mapa" width="290" height="50"></canvas>
      <div><button id="dbg-analisar">analisar fase</button> <span id="dbg-res"></span></div>
      <canvas id="dbg-graf" width="290" height="50"></canvas>`;
    document.body.appendChild(painel);
    const $ = (id) => painel.querySelector('#' + id);
    el = { stats: $('dbg-stats'), hit: $('dbg-hit'), inv: $('dbg-inv'), vel: $('dbg-vel'), bot: $('dbg-bot'),
      pct: $('dbg-pct'), mapa: $('dbg-mapa'), graf: $('dbg-graf'), res: $('dbg-res'), fase: $('dbg-fase') };
    painel.querySelector('.min').onclick = () => painel.classList.toggle('fechado');
    el.hit.onclick = () => { D.hitbox = !D.hitbox; };
    el.inv.onclick = () => { D.invencivel = !D.invencivel; marcarTrapaca(); };
    el.vel.onclick = trocarVel;
    el.bot.onclick = () => { D.bot = !D.bot; marcarTrapaca(); };
    $('dbg-ir').onclick = () => { if (Game.nomeTela === 'jogo') Game.pular(+el.pct.value / 100); };
    for (const f of Levels.FASES.concat([Levels.LABORATORIO])) {
      const o = document.createElement('option'); o.value = f.id; o.textContent = f.nome; el.fase.appendChild(o);
    }
    $('dbg-jogar').onclick = () => { Sound.iniciar(); Game.jogar(Levels.porId(el.fase.value)); };
    $('dbg-zerar').onclick = () => {
      const f = Game.J.fase || Levels.porId(el.fase.value);
      if (f) { Save.fase(f.id).mortes.fill(0); Save.gravar(); }
    };
    $('dbg-analisar').onclick = () => {
      const f = (Game.nomeTela === 'jogo' && Game.J.fase) || Levels.porId(el.fase.value);
      el.res.textContent = 'analisando...';
      setTimeout(() => {
        const t0 = performance.now();
        const a = D.analisar(f);
        el.res.textContent = (a.ok ? 'VENCÍVEL' : 'IMPOSSÍVEL em ' + a.morreuEm.toFixed(2) + 's') +
          ` · aperto máx ${(100 - a.minFrac * 100).toFixed(0)}% em ${a.pctMin.toFixed(0)}% · ${(performance.now() - t0).toFixed(0)} ms`;
        desenharGrafico(a);
      }, 30);
    };
  }

  function desenharMapa() {
    const c = el.mapa.getContext('2d');
    c.fillStyle = '#07070f'; c.fillRect(0, 0, 290, 50);
    const f = Game.J.fase;
    if (!f) return;
    const m = Save.fase(f.id).mortes;
    const max = Math.max(1, ...m);
    c.fillStyle = '#ff2e63';
    for (let i = 0; i < 100; i++) {
      const h = Math.round(m[i] / max * 46);
      c.fillRect(Math.round(i * 2.9), 50 - h, 2, h);
    }
    c.fillStyle = '#9c9cc4';
    c.font = '10px monospace';
    const total = m.reduce((a, b) => a + b, 0);
    c.fillText(f.nome + ' · ' + total + ' mortes' + (total ? ' · pico em ' + m.indexOf(max) + '%' : ''), 4, 10);
  }

  function desenharGrafico(a) {
    const c = el.graf.getContext('2d');
    c.fillStyle = '#07070f'; c.fillRect(0, 0, 290, 50);
    const n = a.porBatida.length;
    for (let i = 0; i < n; i++) {
      const fr = a.porBatida[i] || 0;
      const h = Math.round(fr * 48);
      c.fillStyle = fr < 0.08 ? '#ff2e63' : fr < 0.2 ? '#ff9a2e' : '#45e07a';
      c.fillRect(Math.floor(i / n * 290), 50 - h, Math.max(1, Math.ceil(290 / n)), h);
    }
  }

  return D;
})();
