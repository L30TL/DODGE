'use strict';
// =============================================================================
// DODGE — render.js
// Desenho dos ataques (avisos, balas, lasers, paredes, moedas, hitboxes).
// Só desenha: toda a lógica fica em patterns.js e sim.js (que rodam sem tela).
// =============================================================================

const Render = (() => {
  const { BALA, LASER, PAREDE, MURO, ORBE, EMISSOR, MOEDA, PLATAFORMA, SERRA, BLOCO, ZONA, TELEPORTE, LABIRINTO } = Patterns.TIPOS;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bordaParede = Patterns.bordaParede;

  // Desenha todos os ataques vivos. ctx já está transladado pro centro da caixa e com clip.
  function ataques(ctx, at, t, batida, op) {
    const hw = at.c.hw, hh = at.c.hh, B = at.c.B;
    const pisca = ((batida * CONFIG.ataques.piscadasPorBatida) % 1) < 0.5;
    const vivos = at.vivos, n = at.n;
    // 1) avisos
    avisos(ctx, at, t, batida, op);
    // 1a) zonas PARE (quadrado laranja listrado, com "pausa") e MOVA (contorno verde tracejado, com setas)
    for (let i = 0; i < n; i++) {
      const o = vivos[i], s = o.s;
      if (s.k !== ZONA || t < s.t0 || t >= s.tF) continue;
      desenharZona(ctx, s, t, batida, false);
    }
    // 1a') portais de teleporte (dois anéis da mesma cor girando)
    for (let i = 0; i < n; i++) {
      const o = vivos[i], s = o.s;
      if (s.k !== TELEPORTE || t < s.t0 || t >= s.tF) continue;
      anelPortal(ctx, s.x, s.y, t, 1); anelPortal(ctx, s.x2, s.y2, t, -1);
    }
    // 1b) plataformas (modo gravidade): barra firme com a beirada de cima clara
    for (let i = 0; i < n; i++) {
      const o = vivos[i], s = o.s;
      if (s.k !== PLATAFORMA || t < s.t0 || t >= s.tF) continue;
      const esp = CONFIG.modos.plataforma.espessura, x0 = Math.round(s.x - s.larg / 2), y0 = Math.round(s.y);
      ctx.globalAlpha = s.tF - t < 0.25 ? (s.tF - t) / 0.25 : 1;
      ctx.fillStyle = PAL.azul; ctx.fillRect(x0, y0, Math.round(s.larg), esp);
      ctx.fillStyle = PAL.almaClara; ctx.fillRect(x0, y0, Math.round(s.larg), 1);
      ctx.globalAlpha = 1;
    }
    // 2) paredes e muros
    for (let i = 0; i < n; i++) {
      const o = vivos[i], k = o.s.k;
      if ((k === PAREDE || k === MURO) && t >= o.s.t0) desenharParede(ctx, o, t, hw, hh, at.destaque === o, op);
      else if (k === LABIRINTO && t >= o.s.t0 && t < o.s.tF) desenharLabirinto(ctx, o.s, Patterns.offLabirinto(o.s, t), at.destaque === o && op.piscaMorte);
    }
    // 2b) blocos (caindo: perigo; pousados: chão cinza)
    for (let i = 0; i < n; i++) {
      const o = vivos[i], s = o.s;
      if (s.k !== BLOCO || t < s.tQ || t >= s.tF) continue;
      const topo = Patterns.topoBloco(s, t), caindo = t < s.t0, x0 = Math.round(s.x - s.larg / 2), y0 = Math.round(topo);
      ctx.fillStyle = caindo ? PAL.perigoEscuro : PAL.fundo3; ctx.fillRect(x0, y0, Math.round(s.larg), Math.round(s.alt));
      ctx.fillStyle = caindo ? (at.destaque === o && op.piscaMorte ? PAL.branco : PAL.perigo) : PAL.cinza;
      ctx.fillRect(x0 + 1, y0 + 1, Math.round(s.larg) - 2, Math.round(s.alt) - 2);
      ctx.fillStyle = caindo ? PAL.perigoClaro : PAL.cinzaClaro; ctx.fillRect(x0 + 1, y0 + 1, Math.round(s.larg) - 2, 1);
    }
    // 2c) serras girando
    for (let i = 0; i < n; i++) {
      const o = vivos[i], s = o.s;
      if (s.k !== SERRA || t < s.t0 || t >= s.tF) continue;
      desenharSerra(ctx, o.x, o.y, s.r, t, at.destaque === o && op.piscaMorte);
    }
    // 3) lasers
    for (let i = 0; i < n; i++) {
      const o = vivos[i];
      if (o.s.k === LASER && t >= o.s.t0) desenharLaser(ctx, o, t, hw, hh, at.destaque === o, op);
    }
    // 4) balas. Poucas: um drawImage cada (sprite guardado na spec). Muitas: os pixels vão
    //    direto numa camada e ela é desenhada uma vez só (milhares de balas a 60 fps).
    let nBalas = 0;
    for (let i = 0; i < n; i++) if (vivos[i].s.k === BALA) nBalas++;
    if (nBalas > CONFIG.render.balasEmCamada) balasEmCamada(ctx, at, t, hw, hh, op);
    else {
      const limX = hw + 12, limY = hh + 12;
      for (let i = 0; i < n; i++) {
        const o = vivos[i], s = o.s;
        if (s.k !== BALA || t < s.t0 || o.morto) continue;
        if (o.x < -limX || o.x > limX || o.y < -limY || o.y > limY) continue;
        ctx.drawImage(spriteBala(s, at.destaque === o && op.piscaMorte), (o.x - s.r + 0.5) | 0, (o.y - s.r + 0.5) | 0);
      }
    }
    // 5) moedas
    for (let i = 0; i < n; i++) {
      const o = vivos[i];
      if (o.s.k !== MOEDA || o.pego) continue;
      desenharMoeda(ctx, o, t, batida);
    }
    if (op.hitbox) hitboxes(ctx, at, t, hw, hh);
  }

  // Só os avisos (o jogo redesenha por cima da escuridão: aviso sempre visível).
  function avisos(ctx, at, t, batida, op) {
    const hw = at.c.hw, hh = at.c.hh, B = at.c.B;
    const pisca = ((batida * CONFIG.ataques.piscadasPorBatida) % 1) < 0.5;
    for (let i = 0; i < at.n; i++) {
      const o = at.vivos[i];
      if (t < o.s.t0 || o.s.k === EMISSOR || o.s.k === ORBE) desenharAviso(ctx, o, t, hw, hh, B, pisca, op);
    }
  }

  // ------------------------------------------------------------ escuridão --
  // Caixa escura com luz em volta de cada alma (bw, bh = meia-largura/altura atuais).
  // cor = cor da alma: a borda da luz é uma linha pontilhada dela (dá pra ver até onde se enxerga).
  const sombra = { cv: null, c: null };
  function escuridao(ctx, est, almas, bw, bh, cor) {
    const w = Math.ceil(bw * 2), h = Math.ceil(bh * 2);
    if (!sombra.cv) { sombra.cv = document.createElement('canvas'); sombra.c = sombra.cv.getContext('2d'); }
    if (sombra.cv.width !== w || sombra.cv.height !== h) { sombra.cv.width = w; sombra.cv.height = h; }
    const c = sombra.c;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    c.globalAlpha = Math.max(0, Math.min(1, est.escuro));
    c.fillStyle = PAL.preto;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-out';
    for (const a of almas) {
      // luz em dois degraus (combina com o pixel art): miolo claro e uma borda à meia-luz
      c.globalAlpha = 0.55; c.beginPath(); c.arc(a.x + bw, a.y + bh, est.raio, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1; c.beginPath(); c.arc(a.x + bw, a.y + bh, est.raio * 0.72, 0, Math.PI * 2); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    ctx.drawImage(sombra.cv, -bw, -bh);
    // borda da luz, pontilhada (um ponto a cada ~5 px)
    ctx.fillStyle = cor;
    ctx.globalAlpha = 0.45 * Math.min(1, est.escuro);
    const n = Math.max(12, Math.round(2 * Math.PI * est.raio / 5));
    for (const a of almas) {
      for (let k = 0; k < n; k++) {
        const ang = k * 2 * Math.PI / n;
        ctx.fillRect(Math.round(a.x + Math.cos(ang) * est.raio), Math.round(a.y + Math.sin(ang) * est.raio), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  // --------------------------------------------------- avisos dos modificadores --
  // Desenhado no espaço da caixa (já girado), por cima da borda.
  function avisosMods(ctx, comp, t, est, batida, bw, bh, alma) {
    const pisca = ((batida * CONFIG.ataques.piscadasPorBatida) % 1) < 0.5;
    const tracejado = (x, y, w, h) => {
      for (let i = 0; i < w; i += 6) { ctx.fillRect(Math.round(x + i), Math.round(y), 3, 1); ctx.fillRect(Math.round(x + i), Math.round(y + h - 1), 3, 1); }
      for (let i = 0; i < h; i += 6) { ctx.fillRect(Math.round(x), Math.round(y + i), 1, 3); ctx.fillRect(Math.round(x + w - 1), Math.round(y + i), 1, 3); }
    };
    for (const a of comp.trilhas.avisosMod) {
      if (t < a.tA || t >= a.t0) continue;
      const final = (t - a.tA) / Math.max(0.001, a.t0 - a.tA) > 0.75;
      if (!pisca && !final) continue;
      ctx.fillStyle = final ? PAL.branco : PAL.perigoClaro;
      if (a.tipo === 'caixa') {
        // só avisa o que aperta: andar pela tela, crescer ou voltar a ser retângulo não machucam ninguém
        const forma = a.forma || est.forma;
        if (a.soLugar || (a.largura >= est.largura - 1e-6 && a.altura >= est.altura - 1e-6 && (forma === est.forma || forma === 'retangulo'))) continue;
        const w = comp.hw * a.largura, h = comp.hh * a.altura, f = forma;
        if (f && f !== 'retangulo') {
          // forma nova (ou a de agora com outro tamanho): contorno tracejado
          ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
          formaCaixa(ctx, f, w, h); ctx.stroke(); ctx.restore();
        } else tracejado(-w, -h, w * 2, h * 2);
      } else if (a.tipo === 'girar') {
        ctx.save(); ctx.rotate((a.angulo - est.angulo) * Math.PI / 180); tracejado(-bw, -bh, bw * 2, bh * 2); ctx.restore();
      } else if (a.tipo === 'escuro') {
        ctx.globalAlpha = 0.35; ctx.fillStyle = PAL.preto;
        ctx.fillRect(-bw, -bh, bw * 2, 6); ctx.fillRect(-bw, bh - 6, bw * 2, 6); ctx.fillRect(-bw, -bh, 6, bh * 2); ctx.fillRect(bw - 6, -bh, 6, bh * 2);
        ctx.globalAlpha = 1;
      } else if (a.tipo === 'inverter') {
        if (a.x !== est.invX) { setas(ctx, -bw + 4, 0, 1); setas(ctx, bw - 4, 0, -1); }
        if (a.y !== est.invY) { setasV(ctx, 0, -bh + 4, 1); setasV(ctx, 0, bh - 4, -1); }
      } else if (a.tipo === 'espelho' && a.eixo && alma) {
        const q = Patterns.espelhar(a.eixo, alma.x, alma.y, { x: 0, y: 0 });
        tracejado(q.x - 6, q.y - 6, 12, 12);
      } else if (a.tipo === 'modo' && a.modo !== est.modo) {
        const ic = Sprites.desenho('modo_' + a.modo, final ? PAL.branco : PAL.ouro);
        ctx.drawImage(ic, -14, Math.round(-bh + 6), 28, 28);
        tracejado(-18, Math.round(-bh + 2), 36, 36);
      }
    }
  }
  // setinhas apontando pra dentro (controles vão inverter)
  function setas(ctx, x, y, dir) {
    for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(x + dir * k), Math.round(y - 3 + k), 1, 7 - k * 2);
  }
  function setasV(ctx, x, y, dir) {
    for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(x - 3 + k), Math.round(y + dir * k), 7 - k * 2, 1);
  }

  // Caminho da forma da caixa (retângulo, círculo ou triângulo com a ponta pra cima).
  function formaCaixa(ctx, forma, bw, bh) {
    ctx.beginPath();
    if (forma === 'circulo') ctx.arc(0, 0, Math.min(bw, bh), 0, Math.PI * 2);
    else if (forma === 'triangulo') { ctx.moveTo(0, -bh); ctx.lineTo(bw, bh); ctx.lineTo(-bw, bh); ctx.closePath(); }
    else ctx.rect(-bw, -bh, bw * 2, bh * 2);
  }

  // Serra: disco com dentes girando.
  function desenharSerra(ctx, x, y, r, t, branca) {
    const dentes = 8, giro = t * 9;
    ctx.fillStyle = branca ? PAL.branco : PAL.perigoEscuro;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = branca ? PAL.branco : PAL.perigo;
    ctx.beginPath(); ctx.arc(x, y, r - 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.perigoClaro;
    for (let k = 0; k < dentes; k++) {
      const a = giro + k * Math.PI * 2 / dentes;
      ctx.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2);
    }
    ctx.fillStyle = PAL.perigoEscuro; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
  // Zona PARE: quadrado laranja listrado com "pausa"; MOVA: contorno verde tracejado com setas.
  function desenharZona(ctx, s, t, batida, aviso) {
    const x0 = Math.round(s.x - s.larg / 2), y0 = Math.round(s.y - s.alt / 2), w = Math.round(s.larg), h = Math.round(s.alt);
    if (s.pare) {
      ctx.fillStyle = PAL.laranjaEscuro;
      if (!aviso) { ctx.globalAlpha *= 0.35; ctx.fillRect(x0, y0, w, h); ctx.globalAlpha /= 0.35; }
      ctx.fillStyle = PAL.laranja;
      ctx.fillRect(x0, y0, w, 2); ctx.fillRect(x0, y0 + h - 2, w, 2); ctx.fillRect(x0, y0, 2, h); ctx.fillRect(x0 + w - 2, y0, 2, h);
      ctx.fillRect(Math.round(s.x) - 4, Math.round(s.y) - 5, 3, 10); ctx.fillRect(Math.round(s.x) + 1, Math.round(s.y) - 5, 3, 10);
    } else {
      ctx.fillStyle = PAL.verde;
      const fase = Math.floor(t * 12) % 6;
      for (let i = fase; i < w; i += 6) { ctx.fillRect(x0 + i, y0, 3, 1); ctx.fillRect(x0 + w - 1 - i, y0 + h - 1, 3, 1); }
      for (let i = fase; i < h; i += 6) { ctx.fillRect(x0, y0 + h - 1 - i, 1, 3); ctx.fillRect(x0 + w - 1, y0 + i, 1, 3); }
      for (const d of [-1, 1]) {
        const cx = Math.round(s.x + d * 6), cy = Math.round(s.y);
        for (let k = 0; k < 3; k++) ctx.fillRect(cx + d * k, cy - 2 + k, 1, 5 - k * 2);
      }
    }
  }
  function anelPortal(ctx, x, y, t, dir) {
    const R = CONFIG.perigos.portal.raio;
    for (let k = 0; k < 12; k++) {
      const a = dir * t * 3 + k * Math.PI / 6;
      ctx.fillStyle = k % 2 ? PAL.roxo : PAL.almaClara;
      ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R), 2, 2);
    }
  }

  // Desenho do modo da alma (no espaço da caixa, depois da alma). r = Sim.Corrida.
  function modoAlma(ctx, r, alma, t) {
    const m = r.modo, a = r.alma;
    if (m === 'trilhos') {
      const ys = r.trilhosY();
      for (let i = 0; i < ys.length; i++) {
        ctx.fillStyle = i === a.trilhoAlvo ? PAL.almaClara : PAL.fundo3;
        for (let x = -r.lim.x - 4; x < r.lim.x + 4; x += 6) ctx.fillRect(Math.round(x), Math.round(ys[i]), 3, 1);
      }
    } else if (m === 'escudo') {
      // arco de ~100° virado pro lado escolhido
      const S = CONFIG.modos.escudo, ang = [-90, 0, 90, 180][a.escudo | 0] * Math.PI / 180, ab = S.abertura / 2 * Math.PI / 180;
      ctx.fillStyle = PAL.branco;
      for (let k = -8; k <= 8; k++) {
        const q = ang + ab * k / 8;
        for (const rr of [S.raio, S.raio + 1]) ctx.fillRect(Math.round(alma.x + Math.cos(q) * rr), Math.round(alma.y + Math.sin(q) * rr), 1, 1);
      }
      ctx.globalAlpha = 0.25; ctx.fillStyle = PAL.almaClara;
      for (let k = 0; k < 24; k++) { const q = k * Math.PI / 12; ctx.fillRect(Math.round(alma.x + Math.cos(q) * S.raio), Math.round(alma.y + Math.sin(q) * S.raio), 1, 1); }
      ctx.globalAlpha = 1;
    } else if (m === 'gravidade') {
      // setinha pro lado da gravidade
      const g = r.est.grav || 1, y = Math.round(alma.y + g * 9);
      ctx.fillStyle = PAL.almaClara;
      ctx.fillRect(Math.round(alma.x) - 2, y, 5, 1); ctx.fillRect(Math.round(alma.x) - 1, y + g, 3, 1); ctx.fillRect(Math.round(alma.x), y + 2 * g, 1, 1);
    } else if (m === 'gelo') {
      // brilho de gelo piscando em volta
      ctx.fillStyle = '#c8f4ff';
      for (let k = 0; k < 3; k++) {
        const q = t * 2 + k * 2.1;
        if (Math.sin(t * 9 + k * 2) > 0.2) ctx.fillRect(Math.round(alma.x + Math.cos(q) * 8), Math.round(alma.y + Math.sin(q) * 8), 1, 1);
      }
    }
  }

  function spriteBala(s, branco) {
    if (branco) return s.sprB || (s.sprB = Sprites.bala(s.r * 2, PAL.branco, PAL.branco, PAL.perigoClaro));
    return s.spr || (s.spr = Sprites.bala(s.r * 2, PAL.perigo, PAL.perigoClaro, PAL.perigoEscuro));
  }

  // ----------------------------------------------------- camada de balas --
  // Os pixels de cada bala são copiados num buffer do tamanho da caixa, que vira
  // uma imagem só. Mesmo resultado visual, uma fração do custo.
  const camada = { cv: null, c: null, img: null, buf: null, w: 0, h: 0 };
  const pixelsBala = new Map();          // diâmetro -> { w, h, px: Uint32Array }

  function spritePx(s) {
    if (s.spx) return s.spx;
    const d = Math.max(3, Math.round(s.r * 2));
    let sp = pixelsBala.get(d);
    if (!sp) {
      const cv = spriteBala(s, false);
      const dados = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      sp = { w: cv.width, h: cv.height, px: new Uint32Array(dados.buffer.slice(0)) };
      pixelsBala.set(d, sp);
    }
    return (s.spx = sp);
  }

  function balasEmCamada(ctx, at, t, hw, hh, op) {
    const w = hw * 2, h = hh * 2;
    if (!camada.cv || camada.w !== w || camada.h !== h) {
      camada.cv = document.createElement('canvas');
      camada.cv.width = w; camada.cv.height = h;
      camada.c = camada.cv.getContext('2d');
      camada.img = camada.c.createImageData(w, h);
      camada.buf = new Uint32Array(camada.img.data.buffer);
      camada.w = w; camada.h = h;
    }
    const buf = camada.buf;
    buf.fill(0);
    let destaque = null;
    for (let i = 0; i < at.n; i++) {
      const o = at.vivos[i], s = o.s;
      if (s.k !== BALA || t < s.t0 || o.morto) continue;
      if (at.destaque === o && op.piscaMorte) { destaque = o; continue; }
      const sp = spritePx(s);
      const x0 = ((o.x - s.r + 0.5) | 0) + hw, y0 = ((o.y - s.r + 0.5) | 0) + hh;
      if (x0 >= w || y0 >= h || x0 + sp.w <= 0 || y0 + sp.h <= 0) continue;
      const xi = x0 < 0 ? -x0 : 0, xf = x0 + sp.w > w ? w - x0 : sp.w;
      const yi = y0 < 0 ? -y0 : 0, yf = y0 + sp.h > h ? h - y0 : sp.h;
      for (let yy = yi; yy < yf; yy++) {
        const lin = (y0 + yy) * w + x0, lsp = yy * sp.w;
        for (let xx = xi; xx < xf; xx++) {
          const p = sp.px[lsp + xx];
          if (p !== 0) buf[lin + xx] = p;
        }
      }
    }
    camada.c.putImageData(camada.img, 0, 0);
    ctx.drawImage(camada.cv, -hw, -hh);
    if (destaque) ctx.drawImage(spriteBala(destaque.s, true), (destaque.x - destaque.s.r + 0.5) | 0, (destaque.y - destaque.s.r + 0.5) | 0);
  }

  function hitboxes(ctx, at, t, hw, hh) {
    ctx.strokeStyle = '#00ff66';
    ctx.lineWidth = 1;
    for (let i = 0; i < at.n; i++) {
      const o = at.vivos[i], s = o.s;
      if (s.k === BALA && t >= s.t0) {
        ctx.beginPath(); ctx.arc(o.x, o.y, s.hr, 0, Math.PI * 2); ctx.stroke();
      } else if (s.k === LASER && t >= s.t0 && t < s.t1) {
        if (s.eixoAlinhado && s.ang === -90) ctx.strokeRect(o.p - s.hr, -hh, s.hr * 2, hh * 2);
        else if (s.eixoAlinhado) ctx.strokeRect(-hw, o.p - s.hr, hw * 2, s.hr * 2);
        else { ctx.save(); ctx.rotate(s.ang * Math.PI / 180); ctx.strokeRect(-400, o.p - s.hr, 800, s.hr * 2); ctx.restore(); }
      } else if (s.k === PAREDE && t >= s.t0) {
        const e = o.e + (s.lado < 0 ? -1 : 1) * CONFIG.ataques.folgaHitbox;
        if (s.eixo === 'h') ctx.strokeRect(s.lado < 0 ? -hw : e, -hh, s.lado < 0 ? e + hw : hw - e, hh * 2);
        else ctx.strokeRect(-hw, s.lado < 0 ? -hh : e, hw * 2, s.lado < 0 ? e + hh : hh - e);
      }
    }
  }

  // ------------------------------------------------------------ avisos -----
  function desenharAviso(ctx, o, t, hw, hh, B, pisca, op) {
    const s = o.s;
    const prog = clamp((t - s.tA) / Math.max(0.001, s.t0 - s.tA), 0, 1);  // 0 → 1 até ativar
    const final = prog > 0.75;
    const forte = final || pisca;
    const red = op.reduzido;
    switch (s.k) {
      case LABIRINTO: {
        // a primeira linha do labirinto "fantasma" na borda de entrada, com o buraco marcado
        const off = s.larg + 2;                                          // logo dentro da borda de entrada
        ctx.globalAlpha = forte ? 0.32 : 0.15;
        desenharLabirinto(ctx, s, off, false, off);
        ctx.globalAlpha = 1;
        if (forte) {
          ctx.fillStyle = final ? PAL.branco : PAL.perigoClaro;
          const L = s.larg / 2, g0 = -s.extU + s.buraco[0] * s.cel + L, g1 = g0 + s.cel - 2 * L;
          const v = Patterns.linhaLabirinto(s, off, 0);
          for (const u of [g0 - 2, g1 + 2]) { const x = s.horiz ? v : u, y = s.horiz ? u : v; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
        }
        break;
      }
      case SERRA: {
        // onde a serra nasce e pra onde ela vai
        if (!forte) break;
        ctx.globalAlpha = 0.6; desenharSerra(ctx, s.x, s.y, s.r, t, false); ctx.globalAlpha = 1;
        ctx.fillStyle = PAL.perigoClaro;
        const vv = Math.hypot(s.vx, s.vy) || 1;
        for (let k = 1; k <= 4; k++) ctx.fillRect(Math.round(s.x + s.vx / vv * (s.r + k * 5)), Math.round(s.y + s.vy / vv * (s.r + k * 5)), 2, 2);
        break;
      }
      case BLOCO: {
        // sombra no chão onde o bloco vai cair
        if (t >= s.tQ) break;
        ctx.globalAlpha = forte ? 0.35 : 0.18; ctx.fillStyle = PAL.perigo;
        ctx.fillRect(Math.round(s.x - s.larg / 2), Math.round(s.yFim), Math.round(s.larg), Math.round(s.alt));
        ctx.globalAlpha = 1;
        break;
      }
      case ZONA: {
        ctx.globalAlpha = forte ? 0.7 : 0.35;
        desenharZona(ctx, s, t, 0, true);
        ctx.globalAlpha = 1;
        break;
      }
      case TELEPORTE: {
        if (!forte) break;
        ctx.globalAlpha = 0.5; anelPortal(ctx, s.x, s.y, t, 1); anelPortal(ctx, s.x2, s.y2, t, -1); ctx.globalAlpha = 1;
        break;
      }
      case PLATAFORMA: {
        // onde a plataforma vai aparecer: contorno tracejado (não é perigo: cor da alma)
        if (!forte) break;
        ctx.fillStyle = PAL.almaClara;
        const x0 = Math.round(s.x - s.larg / 2), y0 = Math.round(s.y), esp = CONFIG.modos.plataforma.espessura;
        for (let i = 0; i < s.larg; i += 4) { ctx.fillRect(x0 + i, y0, 2, 1); ctx.fillRect(x0 + i, y0 + esp - 1, 2, 1); }
        break;
      }
      case BALA: {
        if (s.av === 'faixa') {
          const d = s.r * 2;
          ctx.globalAlpha = (forte ? 0.32 : 0.16) * (0.6 + 0.4 * prog);
          ctx.fillStyle = PAL.perigo;
          if (s.vy !== 0) ctx.fillRect(Math.round(s.x - s.r), -hh, d, hh * 2);
          else ctx.fillRect(-hw, Math.round(s.y - s.r), hw * 2, d);
          ctx.globalAlpha = 1;
          // seta na borda de entrada
          if (forte) desenharSeta(ctx, s, hw, hh, final ? PAL.branco : PAL.perigo);
        } else if (s.av === 'mira' && op.alma) {
          // linha de mira até a alma
          ctx.globalAlpha = forte ? 0.55 : 0.25;
          ctx.fillStyle = final ? PAL.branco : PAL.perigo;
          const dx = op.alma.x - s.x, dy = op.alma.y - s.y;
          const len = Math.hypot(dx, dy) || 1;
          for (let k = 0; k < len; k += 4) ctx.fillRect(Math.round(s.x + dx * k / len), Math.round(s.y + dy * k / len), 1, 1);
          ctx.globalAlpha = 1;
          const spr = Sprites.bala(s.r * 2, PAL.perigoEscuro, PAL.perigo, PAL.perigoEscuro);
          const sx = clamp(s.x, -hw + s.r, hw - s.r), sy = clamp(s.y, -hh + s.r, hh - s.r);
          if (forte) ctx.drawImage(spr, Math.round(sx - s.r), Math.round(sy - s.r));
        }
        break;
      }
      case LASER: {
        // faixa fraca com a largura real + linha central piscando
        ctx.save();
        if (!s.eixoAlinhado) ctx.rotate((s.ang) * Math.PI / 180);
        const vertical = s.eixoAlinhado && s.ang === -90;
        const w = s.w;
        const draw = (p, a) => {
          ctx.globalAlpha = a;
          if (!s.eixoAlinhado) ctx.fillRect(-400, Math.round(p - w / 2), 800, w);
          else if (vertical) ctx.fillRect(Math.round(p - w / 2), -hh, w, hh * 2);
          else ctx.fillRect(-hw, Math.round(p - w / 2), hw * 2, w);
        };
        ctx.fillStyle = PAL.perigo;
        if (s.p1 !== s.p0) {
          // laser que varre: mostra a área toda que ele vai percorrer
          const a = Math.min(s.p0, s.p1) - w / 2, b = Math.max(s.p0, s.p1) + w / 2;
          ctx.globalAlpha = 0.07;
          if (!s.eixoAlinhado) ctx.fillRect(-400, Math.round(a), 800, Math.round(b - a));
          else if (vertical) ctx.fillRect(Math.round(a), -hh, Math.round(b - a), hh * 2);
          else ctx.fillRect(-hw, Math.round(a), hw * 2, Math.round(b - a));
        }
        draw(s.p0, (forte ? 0.3 : 0.15) * (0.5 + 0.5 * prog));
        ctx.globalAlpha = 1;
        ctx.fillStyle = final ? PAL.branco : (pisca ? PAL.perigoClaro : PAL.perigo);
        if (forte || prog > 0.5) {
          if (!s.eixoAlinhado) ctx.fillRect(-400, Math.round(s.p0), 800, 1);
          else if (vertical) ctx.fillRect(Math.round(s.p0), -hh, 1, hh * 2);
          else ctx.fillRect(-hw, Math.round(s.p0), hw * 2, 1);
        }
        if (s.p1 !== s.p0 && forte && s.eixoAlinhado) {
          // setas indicando a direção da varredura
          const dir = Math.sign(s.p1 - s.p0);
          ctx.fillStyle = PAL.branco;
          for (const ao of [-0.5, 0, 0.5]) {
            const c = Math.round(ao * (vertical ? hh : hw));
            for (let k = 0; k < 3; k++) {
              const h = 1 + 2 * (2 - k);
              const q = Math.round(s.p0 + dir * (s.w / 2 + 2 + k));
              if (vertical) ctx.fillRect(q, c - (2 - k), 1, h);
              else ctx.fillRect(c - (2 - k), q, h, 1);
            }
          }
        }
        ctx.restore();
        break;
      }
      case PAREDE: {
        // área que vai ser ocupada + linha onde a parede para
        const e = s.fechada;
        ctx.globalAlpha = (forte ? 0.16 : 0.08);
        ctx.fillStyle = PAL.perigo;
        if (s.eixo === 'h') {
          if (s.lado < 0) ctx.fillRect(-hw, -hh, Math.round(e + hw), hh * 2);
          else ctx.fillRect(Math.round(e), -hh, Math.round(hw - e), hh * 2);
        } else {
          if (s.lado < 0) ctx.fillRect(-hw, -hh, hw * 2, Math.round(e + hh));
          else ctx.fillRect(-hw, Math.round(e), hw * 2, Math.round(hh - e));
        }
        ctx.globalAlpha = 1;
        if (forte) {
          ctx.fillStyle = final ? PAL.branco : PAL.perigo;
          const x = Math.round(e) - (s.lado > 0 ? 0 : 1);
          if (s.eixo === 'h') for (let y = -hh; y < hh; y += 4) ctx.fillRect(x, y, 1, 2);
          else for (let xx = -hw; xx < hw; xx += 4) ctx.fillRect(xx, x, 2, 1);
        }
        break;
      }
      case MURO: {
        // muro "fantasma" na borda de entrada, com o vão marcado
        ctx.globalAlpha = forte ? 0.3 : 0.14;
        ctx.fillStyle = PAL.perigo;
        const L = s.larg;
        const borda = -s.dir * (s.horiz ? hw : hh);
        const a0 = s.dir > 0 ? borda : borda - L;
        const g0 = s.g - s.esp / 2, g1 = s.g + s.esp / 2;
        if (s.horiz) {
          ctx.fillRect(Math.round(a0), -hh, L, Math.round(g0 + hh));
          ctx.fillRect(Math.round(a0), Math.round(g1), L, Math.round(hh - g1));
        } else {
          ctx.fillRect(-hw, Math.round(a0), Math.round(g0 + hw), L);
          ctx.fillRect(Math.round(g1), Math.round(a0), Math.round(hw - g1), L);
        }
        ctx.globalAlpha = 1;
        if (forte) {
          // colchetes brancos marcando o vão
          ctx.fillStyle = final ? PAL.branco : PAL.perigoClaro;
          if (s.horiz) { ctx.fillRect(Math.round(a0), Math.round(g0) - 1, L, 1); ctx.fillRect(Math.round(a0), Math.round(g1), L, 1); }
          else { ctx.fillRect(Math.round(g0) - 1, Math.round(a0), 1, L); ctx.fillRect(Math.round(g1), Math.round(a0), 1, L); }
        }
        break;
      }
      case ORBE: {
        if (t >= s.t0) break;
        const r = Math.max(2, s.raio * (1 - prog * 0.85));
        ctx.fillStyle = forte ? PAL.perigoClaro : PAL.perigo;
        anelPixel(ctx, s.x, s.y, r);
        // raios mostrando para onde as balas vão
        ctx.globalAlpha = forte ? 0.4 : 0.18;
        ctx.fillStyle = PAL.perigo;
        for (let i = 0; i < s.n; i++) {
          const a = s.giro + i * Math.PI * 2 / s.n;
          for (let k = r + 3; k < r + 22; k += 3) ctx.fillRect(Math.round(s.x + Math.cos(a) * k), Math.round(s.y + Math.sin(a) * k), 1, 1);
        }
        ctx.globalAlpha = 1;
        const nucleo = final ? 4 : 3;
        ctx.fillStyle = final ? PAL.branco : PAL.perigo;
        ctx.fillRect(Math.round(s.x - nucleo / 2), Math.round(s.y - nucleo / 2), nucleo, nucleo);
        break;
      }
      case EMISSOR: {
        const girando = t >= s.t0;
        const giro = girando ? s.giro * (Math.min(t, s.t1) - s.t0) / s.B : 0;
        ctx.fillStyle = girando ? PAL.perigoClaro : (forte ? PAL.perigoClaro : PAL.perigo);
        for (let a = 0; a < s.bracos; a++) {
          const ang = (s.ang0 + a * 360 / s.bracos + giro) * Math.PI / 180;
          const len = girando ? 8 : 5 + prog * 10;
          for (let k = 3; k < len; k += 2) ctx.fillRect(Math.round(s.x + Math.cos(ang) * k), Math.round(s.y + Math.sin(ang) * k), 1, 1);
        }
        ctx.fillStyle = forte || girando ? PAL.branco : PAL.perigo;
        ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y) - 2, 4, 4);
        if (!red && girando) { ctx.fillStyle = PAL.perigo; anelPixel(ctx, s.x, s.y, 5 + (pisca ? 1 : 0)); }
        break;
      }
    }
  }

  function desenharSeta(ctx, s, hw, hh, cor) {
    ctx.fillStyle = cor;
    const x = Math.round(s.x), y = Math.round(s.y);
    if (s.de === 'cima') { const yy = -hh + 1; ctx.fillRect(x - 3, yy, 7, 1); ctx.fillRect(x - 2, yy + 1, 5, 1); ctx.fillRect(x - 1, yy + 2, 3, 1); ctx.fillRect(x, yy + 3, 1, 1); }
    else if (s.de === 'baixo') { const yy = hh - 2; ctx.fillRect(x - 3, yy, 7, 1); ctx.fillRect(x - 2, yy - 1, 5, 1); ctx.fillRect(x - 1, yy - 2, 3, 1); ctx.fillRect(x, yy - 3, 1, 1); }
    else if (s.de === 'esquerda') { const xx = -hw + 1; ctx.fillRect(xx, y - 3, 1, 7); ctx.fillRect(xx + 1, y - 2, 1, 5); ctx.fillRect(xx + 2, y - 1, 1, 3); ctx.fillRect(xx + 3, y, 1, 1); }
    else if (s.de === 'direita') { const xx = hw - 2; ctx.fillRect(xx, y - 3, 1, 7); ctx.fillRect(xx - 1, y - 2, 1, 5); ctx.fillRect(xx - 2, y - 1, 1, 3); ctx.fillRect(xx - 3, y, 1, 1); }
  }

  function anelPixel(ctx, cx, cy, r) {
    const n = Math.max(12, Math.round(r * 5));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
  }

  // ------------------------------------------------------- lasers/paredes --
  function desenharLaser(ctx, o, t, hw, hh, destaque, op) {
    const s = o.s;
    let w = s.w;
    let alpha = 1;
    if (t >= s.t1) { const u = (t - s.t1) / CONFIG.ataques.sumicoLaser; w = s.w * (1 - u); alpha = 1 - u; }
    else if (t - s.t0 < 0.05) w = s.w + 4;            // estalo ao ligar
    if (w < 1) return;
    const vertical = s.eixoAlinhado && s.ang === -90;
    const flick = op.frame % 2 === 0;
    ctx.save();
    if (!s.eixoAlinhado) ctx.rotate((s.giro && o.ang !== undefined ? o.ang : s.ang) * Math.PI / 180);
    ctx.globalAlpha = alpha;
    const faixa = (p, larg, cor) => {
      ctx.fillStyle = cor;
      const a = Math.round(p - larg / 2), l = Math.max(1, Math.round(larg));
      if (!s.eixoAlinhado) ctx.fillRect(-400, a, 800, l);
      else if (vertical) ctx.fillRect(a, -hh, l, hh * 2);
      else ctx.fillRect(-hw, a, hw * 2, l);
    };
    const p = o.p;
    if (destaque && op.piscaMorte) faixa(p, w, PAL.branco);
    else {
      faixa(p, w, PAL.perigoEscuro);
      faixa(p, w - 2, PAL.perigo);
      faixa(p, Math.max(1, w * 0.4), flick ? PAL.perigoClaro : PAL.branco);
    }
    ctx.restore();
  }

  // Labirinto vivo: as linhas de parede (com o buraco) e as paredes do meio das faixas.
  // ate = só até essa distância pra dentro da caixa (o aviso mostra só a primeira linha).
  function desenharLabirinto(ctx, s, off, branco, ate) {
    const L = s.larg, ext = s.extV + L, pad = padraoListras(ctx);
    const ret = (u0, v0, du, dv) => {                                   // retângulo em (u, v) → tela
      if (s.horiz) ctx.fillRect(Math.round(v0), Math.round(u0), Math.round(dv), Math.round(du));
      else ctx.fillRect(Math.round(u0), Math.round(v0), Math.round(du), Math.round(dv));
    };
    const dentro = (v) => Math.abs(v) < ext && (ate === undefined || s.dir * (v - s.v0) <= ate);
    for (let j = 0; j < s.n; j++) {
      const v = Patterns.linhaLabirinto(s, off, j);
      const g0 = -s.extU + s.buraco[j] * s.cel + L / 2, g1 = g0 + s.cel - L;
      if (dentro(v)) {
        ctx.fillStyle = branco ? PAL.branco : pad;
        const esq = s.buraco[j] > 0, dir = s.buraco[j] < s.nc - 1;         // buraco na borda vai até ela
        if (esq) ret(-s.extU - 2, v - L / 2, g0 + s.extU + 2, L);
        if (dir) ret(g1, v - L / 2, s.extU + 2 - g1, L);
        ctx.fillStyle = branco ? PAL.branco : PAL.perigoClaro;           // beiradas do buraco brilhando
        if (esq) ret(g0 - 1, v - L / 2, 1, L);
        if (dir) ret(g1, v - L / 2, 1, L);
      }
      if (j > s.n - 2 || ate !== undefined) continue;
      const vm = Patterns.linhaLabirinto(s, off, j + 0.5);
      if (Math.abs(vm) > ext + s.cel / 2) continue;
      ctx.fillStyle = branco ? PAL.branco : pad;
      for (const e of s.paredes[j]) ret(-s.extU + e * s.cel - L / 2, vm - s.cel / 2 - L / 2, L, s.cel + L);
    }
  }

  function desenharParede(ctx, o, t, hw, hh, destaque, op) {
    const s = o.s;
    const pad = padraoListras(ctx);
    ctx.fillStyle = destaque && op.piscaMorte ? PAL.branco : pad;
    if (s.k === PAREDE) {
      const e = Math.round(o.e);
      let x, y, w, h;
      if (s.eixo === 'h') {
        if (s.lado < 0) { x = -hw - 2; w = e - x; } else { x = e; w = hw + 2 - e; }
        y = -hh - 2; h = hh * 2 + 4;
      } else {
        if (s.lado < 0) { y = -hh - 2; h = e - y; } else { y = e; h = hh + 2 - e; }
        x = -hw - 2; w = hw * 2 + 4;
      }
      if (w <= 0 || h <= 0) return;
      ctx.fillRect(x, y, w, h);
      // borda interna brilhante
      ctx.fillStyle = destaque && op.piscaMorte ? PAL.branco : PAL.perigoClaro;
      if (s.eixo === 'h') ctx.fillRect(s.lado < 0 ? e - 2 : e, y, 2, h);
      else ctx.fillRect(x, s.lado < 0 ? e - 2 : e, w, 2);
    } else {
      const m = o.m, L = s.larg;
      const g0 = Math.round(s.g - s.esp / 2), g1 = Math.round(s.g + s.esp / 2);
      const a = Math.round(m - L / 2);
      if (s.horiz) {
        ctx.fillRect(a, -hh - 2, L, g0 + hh + 2);
        ctx.fillRect(a, g1, L, hh + 2 - g1);
        ctx.fillStyle = PAL.perigoClaro;
        ctx.fillRect(a, g0 - 1, L, 1); ctx.fillRect(a, g1, L, 1);
      } else {
        ctx.fillRect(-hw - 2, a, g0 + hw + 2, L);
        ctx.fillRect(g1, a, hw + 2 - g1, L);
        ctx.fillStyle = PAL.perigoClaro;
        ctx.fillRect(g0 - 1, a, 1, L); ctx.fillRect(g1, a, 1, L);
      }
    }
  }

  let padrao = null;
  function padraoListras(ctx) {
    if (padrao) return padrao;
    const cv = document.createElement('canvas');
    cv.width = 8; cv.height = 8;
    const c = cv.getContext('2d');
    c.fillStyle = PAL.perigoEscuro; c.fillRect(0, 0, 8, 8);
    c.fillStyle = PAL.perigo;
    for (let i = 0; i < 8; i++) { c.fillRect(i, (i + 0) % 8, 1, 1); c.fillRect(i, (i + 1) % 8, 1, 1); c.fillRect(i, (i + 2) % 8, 1, 1); }
    padrao = ctx.createPattern(cv, 'repeat');
    return padrao;
  }

  function desenharMoeda(ctx, o, t, batida) {
    const s = o.s;
    const bob = Math.round(Math.sin(batida * Math.PI) * 1.5);
    const spr = Sprites.moeda(true);
    // brilho em volta
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 8);
    ctx.fillStyle = PAL.ouro;
    ctx.fillRect(Math.round(s.x) - 5, Math.round(s.y) - 5 + bob, 11, 11);
    ctx.globalAlpha = 1;
    ctx.drawImage(spr, Math.round(s.x) - 3, Math.round(s.y) - 3 + bob);
    // faísca
    const f = Math.floor(t * 6) % 4;
    ctx.fillStyle = PAL.branco;
    const sx = Math.round(s.x) + [4, -5, 3, -4][f], sy = Math.round(s.y) + [-5, -3, 4, 3][f] + bob;
    ctx.fillRect(sx, sy, 1, 1);
  }

  return { ataques, avisos, hitboxes, escuridao, avisosMods, modoAlma, formaCaixa };
})();
