'use strict';
// =============================================================================
// DODGE — levels.js
// As fases são DADOS, no mesmo formato que o editor gera:
//   { id, nome, autor, dificuldade, musica, bpm, duracaoBatidas, eventos: [{ batida, tipo, ...parametros }] }
//
// `batida` é quando o ataque fica PERIGOSO (bate com a música). O aviso aparece
// `aviso` batidas antes. Posições vão de -1 (esquerda/topo) a 1 (direita/baixo).
// Parâmetros de cada tipo: veja o topo de patterns.js.
// A vitória acontece em `duracaoBatidas` (o acorde final da música).
//
// MUNDOS: as fases oficiais vêm em mundos de 5 fases + 1 chefe. Esta versão tem o
// Mundo 1 "Caixa"; cada fase dele brinca com a caixa de um jeito (acorda, estoura
// faísca, anda na correnteza, sobe e desce com a maré, é prensada, vira arena do chefe).
//
// A coreografia usa uns ajudantes (logo abaixo) que só MONTAM a lista de eventos.
// Muitos ataques nascem das NOTAS da música (as melodias são as mesmas do audio.js):
// a altura da nota vira a posição — nota grave à esquerda (ou embaixo), aguda à direita
// (ou em cima). Assim o ataque cai exatamente no som.
// =============================================================================

const Levels = (() => {
  const ESTRELAS = { facil: 1, normal: 2, dificil: 3, dificilimo: 4, insano: 5, demonio: 10 };

  // ---------------------------------------------------------- ajudantes ---
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (v) => Math.round(v * 100) / 100;
  // n vezes, uma a cada `passo` batidas: fn(batida, i) devolve um evento, uma lista ou nada
  function cada(b0, n, passo, fn) {
    const out = [];
    for (let i = 0; i < n; i++) { const r = fn(b0 + i * passo, i); if (r) out.push(...[].concat(r)); }
    return out;
  }
  // Notas de uma melodia escrita igual ao audio.js (16 passos por compasso, "." segura, "-" pausa):
  // [{ batida, midi, dur }] — pra pôr ataque EXATAMENTE em cima de cada nota.
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function notas(b0, ...compassos) {
    const toks = compassos.join(' ').split(/\s+/).filter(Boolean);
    const out = [];
    toks.forEach((tk, i) => {
      const m = /^~?([A-G])(#|b)?(\d)$/.exec(tk);
      if (!m) return;
      let fim = i + 1;
      while (fim < toks.length && toks[fim] === '.') fim++;
      out.push({ batida: b0 + i / 4, midi: 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), dur: (fim - i) / 4 });
    });
    return out;
  }
  // altura da nota → posição de -amp (grave) a +amp (aguda)
  const naFaixa = (midi, grave, agudo, amp) => r2(lim((midi - grave) / (agudo - grave) * 2 - 1, -1, 1) * (amp || 0.85));
  // fileira de chuva com um vão: balas de -1 a 1 (a cada 0,25), menos perto do vão
  function cortina(batida, vao, extra) {
    const pos = [];
    for (let p = -1; p <= 1.001; p += 0.25) if (Math.abs(p - vao) > 0.2) pos.push(r2(p));
    return Object.assign({ batida, tipo: 'chuva', pos }, extra);
  }
  // "soco" de câmera no tempo forte (o drop): zoom rápido que volta + tremida
  const soco = (batida, zoom, tremida) => [
    { batida, tipo: 'camera', zoom, dur: 0, tremida: tremida || 0 },
    { batida, tipo: 'camera', zoom: 1, dur: 1.5 },
  ];

  // ========================================================================
  // 1-1 DESPERTAR (Fácil) — a caixa acorda. Ensina a andar e apresenta a CHUVA.
  // Música Despertar, 112 BPM: intro 0–16 · verso 16–48 · refrão 48–80 · ponte 80–88 · final 88–112 · fim 112
  // ========================================================================
  const DESPERTAR = (() => {
    const M = {
      v1: 'C5 . E5 . G5 . . . E5 . G5 . A5 . G5 .', v2: 'E5 . . . . . . . - . C5 . D5 . E5 .',
      v3: 'F5 . . . A5 . . . G5 . F5 . E5 . D5 .', v4: 'D5 . . . . . . . - . . . - . . .',
      v5: 'C5 . E5 . G5 . . . E5 . G5 . C6 . . .', v6: 'B5 . A5 . . . E5 . . . - . E5 . G5 .',
      v7: 'A5 . . . G5 . F5 . E5 . . . F5 . G5 .', v8: 'G5 . . . . . . . D5 . . . B4 . . .',
      r1: 'A5 . . . A5 . C6 . . . A5 . G5 . F5 .', r2: 'G5 . . . D5 . . . G5 . A5 . B5 . . .',
      r3: 'B5 . . . G5 . . . E5 . . . G5 . B5 .', r4: 'C6 . . . . . B5 . A5 . . . E5 . . .',
      r6: 'G5 . . . D5 . . . G5 . A5 . B5 . D6 .', r7: 'C6 . . . . . . . . . . . G5 . E5 .',
      r8: 'C5 . . . . . . . - . . . - . . .',
      p1: 'E5 . . . . . . . C5 . . . . . . .', p2: 'D5 . . . . . . . B4 . . . . . . .',
    };
    const x = (m) => naFaixa(m, 71, 86);
    const gota = (de, vel, aviso) => (n) => ({ batida: n.batida, tipo: 'chuva', pos: x(n.midi), de, vel, aviso });
    // tiros dos lados na caixa da bateria (tempos 2 e 4)
    const lados = (b0, compassos, vel, inverte) => cada(b0, compassos * 2, 2, (b, i) => {
      const esq = (i % 2 === 0) !== !!inverte;
      return { batida: b + 1, tipo: 'chuva', pos: esq ? -0.55 : 0.55, de: esq ? 'esquerda' : 'direita', vel, aviso: 1.5 };
    });
    return {
      id: 'despertar', nome: 'Despertar', autor: 'Dodge', dificuldade: 'facil', musica: 'despertar', bpm: 112, duracaoBatidas: 113,
      eventos: [
        // INTRO — a caixa começa pequenininha e abre junto com o arpejo
        { batida: 0, tipo: 'caixa', largura: 0.3, altura: 0.3, dur: 0 },
        { batida: 2, tipo: 'caixa', largura: 1, altura: 1, dur: 6, aviso: 1 },
        // a primeira gota cai bem em cima da alma (aviso longo): ensina a se mexer
        { batida: 8, tipo: 'chuva', pos: 0, vel: 80, aviso: 3 },
        { batida: 10, tipo: 'chuva', pos: -0.3, vel: 85, aviso: 2 },
        { batida: 11, tipo: 'chuva', pos: 0.3, vel: 85, aviso: 2 },
        { batida: 12, tipo: 'chuva', pos: [-0.6, 0.6], vel: 85, aviso: 2 },
        { batida: 13.5, tipo: 'chuva', pos: [-0.2, 0.2], vel: 85, aviso: 2 },
        { batida: 14.5, tipo: 'chuva', pos: [-0.85, 0, 0.85], vel: 85, aviso: 2 },
        // VERSO — cada nota da melodia vira uma gota
        ...notas(16, M.v1, M.v2, M.v3, M.v4).map(gota('cima', 90, 2)),
        { batida: 24, tipo: 'moeda', x: -0.2, y: -0.75, dur: 6, id: 0 },          // moeda 1: na trilha das gotas
        // ...e agora a melodia vem do lado (aguda em cima, grave embaixo)
        ...notas(32, M.v5, M.v6, M.v7, M.v8).map(n => ({ batida: n.batida, tipo: 'chuva', pos: -x(n.midi), de: 'esquerda', vel: 95, aviso: 2 })),
        // REFRÃO — o drop: a câmera dá um soco; gotas nas notas e tiros dos lados na caixa da bateria
        ...soco(48, 1.12, 3),
        ...notas(48, M.r1, M.r2, M.r3, M.r4).map(gota('cima', 110, 1.5)),
        ...lados(48, 4, 120),
        // ...na segunda metade a melodia sobe de baixo pra cima
        ...notas(64, M.r1, M.r6, M.r7, M.r8).map(gota('baixo', 110, 1.5)),
        ...lados(64, 4, 120, true),
        { batida: 66, tipo: 'moeda', x: 0.62, y: 0.72, dur: 6, id: 1 },           // moeda 2: embaixo, onde as gotas nascem
        // PONTE — a caixa cochila: encolhe e só caem umas gotas lentas
        { batida: 80, tipo: 'caixa', largura: 0.6, altura: 0.6, dur: 3, aviso: 1.5 },
        ...notas(80, M.p1, M.p2).map(n => ({ batida: n.batida + 1, tipo: 'chuva', pos: r2(x(n.midi) * 0.6), vel: 60, aviso: 2 })),
        { batida: 86, tipo: 'caixa', largura: 1, altura: 1, dur: 2, aviso: 1 },
        // FINAL — tudo junto e mais rápido
        ...soco(88, 1.15, 4),
        ...notas(88, M.r1, M.r2, M.r3, M.r4).map(gota('cima', 120, 1.5)),
        ...lados(88, 4, 130),
        { batida: 98, tipo: 'moeda', x: 0.5, y: -0.72, dur: 5, id: 2 },           // moeda 3: na trilha das notas agudas
        // as duas últimas frases: cortinas de chuva com o vão andando
        cortina(104, -0.5, { vel: 115, aviso: 1.5 }),
        cortina(106, 0, { vel: 115, aviso: 1.5 }),
        cortina(108, 0.5, { vel: 115, aviso: 1.5 }),
        cortina(110, 0, { vel: 115, aviso: 1.5 }),
      ],
    };
  })();

  // ========================================================================
  // 1-2 FAÍSCA (Fácil) — apresenta o ANEL: uma faísca que estoura em balas pra todo lado.
  // Música Faísca, 110 BPM: intro 0–16 · sobe 16–32 · refrão 32–64 · ponte 64–80 · final 80–112 · fim 112
  // ========================================================================
  const FAISCA = (() => {
    const M = {
      b1: 'A4 . . . . . . . . . . . E4 . . .', b2: 'F4 . . . . . . . . . . . C5 . . .',
      b3: 'E4 . . . . . . . . . . . G4 . . .', b4: 'D5 . . . . . . . B4 . . . D5 . . .',
      h1: 'E5 . . A5 . . G5 . E5 . . C5 . D5 E5 .', h2: 'F5 . . A5 . . G5 . F5 . . C5 . . A4 .',
      h3: 'G5 . . E5 . . G5 . C6 . . B5 . G5 E5 .', h4: 'D5 . . G5 . . B5 . A5 . . G5 . . . .',
      h6: 'F5 . . A5 . . C6 . A5 . . F5 . G5 A5 .', h7: 'G5 . . E5 . . C5 . E5 . . G5 . C6 . .',
      h8: 'G#5 . . B5 . . E6 . D6 . . B5 . G#5 . .',
      p1: 'A5 . . . . . . . C6 . . . . . . .', p2: 'B5 . . . . . . . D6 . . . . . . .',
      p3: 'B5 . . . . . . . G5 . . . . . . .', p4: 'A5 . . . . . . . E5 . . . - . . .',
    };
    const x = (m) => naFaixa(m, 69, 88);
    // a faísca estoura num canto diferente a cada vez (girando pela caixa)
    const CANTOS = [[-0.7, -0.6], [0.7, -0.6], [0.7, 0.6], [-0.7, 0.6]];
    const faisca = (batida, i, quantidade, vel, aviso) => ({ batida, tipo: 'anel', x: CANTOS[i % 4][0], y: CANTOS[i % 4][1],
      quantidade, vel, aviso: aviso || 2, giro: (i * 23) % 360 });
    // melodia: um compasso por vez, alternando de onde a chuva vem
    const frase = (b0, compassos, vel, alterna) => compassos.flatMap((c, i) =>
      notas(b0 + i * 4, c).map(n => ({ batida: n.batida, tipo: 'chuva', pos: x(n.midi), de: alterna && i % 2 ? 'baixo' : 'cima', vel, aviso: 1.5 })));
    return {
      id: 'faisca', nome: 'Faísca', autor: 'Dodge', dificuldade: 'facil', musica: 'faisca', bpm: 110, duracaoBatidas: 113,
      eventos: [
        // INTRO — a faísca avisa (a bolinha piscando) e estoura: fique longe e passe entre as balas
        { batida: 4, tipo: 'anel', x: -0.6, y: -0.5, quantidade: 6, vel: 55, aviso: 3 },
        { batida: 8, tipo: 'anel', x: 0.6, y: 0.5, quantidade: 6, vel: 55, aviso: 2.5, giro: 30 },
        { batida: 12, tipo: 'anel', x: -0.6, y: 0.5, quantidade: 8, vel: 60, aviso: 2 },
        { batida: 14, tipo: 'anel', x: 0.6, y: -0.5, quantidade: 8, vel: 60, aviso: 2, giro: 22 },
        // SOBE — uma faísca por compasso + gotas nas notas longas
        ...cada(16, 4, 4, (b, i) => faisca(b, i, 10, 65)),
        ...notas(16, M.b1, M.b2, M.b3, M.b4).map(n => ({ batida: n.batida + 0.5, tipo: 'chuva', pos: naFaixa(n.midi, 62, 76), vel: 80, aviso: 2 })),
        { batida: 22, tipo: 'moeda', x: -0.85, y: 0.75, dur: 6, id: 0 },           // moeda 1: no canto onde a faísca estoura
        // o rufo da caixa: uma fileira de gotas varrendo da esquerda pra direita
        { batida: 30, tipo: 'chuva', pos: [-0.88, -0.63, -0.38, -0.13, 0.13, 0.38, 0.63, 0.88], intervalo: 0.25, vel: 90, aviso: 1.5 },
        // REFRÃO — o drop: faísca no tempo forte de cada compasso + chuva na melodia
        ...soco(32, 1.15, 4),
        ...cada(32, 8, 4, (b, i) => faisca(b, i + 1, 10, 75)),
        ...frase(32, [M.h1, M.h2, M.h3, M.h4, M.h1, M.h6, M.h7, M.h8], 100),
        { batida: 44, tipo: 'moeda', x: 0.15, y: -0.8, dur: 5, id: 1 },            // moeda 2: lá em cima, no meio da chuva
        // PONTE — respiro: tiros dos lados nas notas longas (aguda em cima)
        ...notas(64, M.p1, M.p2, M.p3, M.p4).map((n, i) => ({ batida: n.batida, tipo: 'chuva', pos: r2(-x(n.midi) * 0.8),
          de: i % 2 ? 'direita' : 'esquerda', vel: 75, aviso: 2 })),
        { batida: 78, tipo: 'anel', x: 0, y: -0.9, quantidade: 16, vel: 55, aviso: 2 },
        // FINAL — faíscas maiores, a chuva alterna entre cima e baixo; no fim, faísca a cada 2 batidas
        ...soco(80, 1.18, 5),
        ...cada(80, 6, 4, (b, i) => faisca(b, i + 2, 12, 80)),
        ...cada(104, 4, 2, (b, i) => faisca(b, i, 10, 85)),
        ...frase(80, [M.h1, M.h2, M.h3, M.h4, M.h1, M.h6, M.h7, M.h8], 105, true),
        { batida: 94, tipo: 'moeda', x: 0.72, y: 0.6, dur: 4, id: 2 },             // moeda 3: no canto da próxima faísca
      ],
    };
  })();

  // ========================================================================
  // 1-3 CORRENTEZA (Normal) — apresenta o LASER; a caixa é levada pela correnteza.
  // Música Correnteza, 128 BPM: intro 0–16 · verso 16–48 · pré 48–64 · refrão 64–96 · ponte 96–112 · final 112–152 · fim 152
  // ========================================================================
  const CORRENTEZA = (() => {
    const M = {
      v1: 'A4 . . . C5 . E5 . . . D5 . C5 . B4 .', v2: 'C5 . . . . . A4 . . . . . F4 . A4 .',
      v3: 'G4 . . . C5 . E5 . . . G5 . E5 . C5 .', v4: 'D5 . . . . . . . B4 . . . G4 . . .',
      v5: 'A4 . . . C5 . E5 . . . A5 . G5 . E5 .', v6: 'F5 . . . E5 . C5 . . . A4 . C5 . F5 .',
      v7: 'E5 . . . D5 . C5 . . . E5 . G5 . . .', v8: 'G#5 . . . . . . . E5 . . . B4 . . .',
      c1: 'A5 . . . C6 . . . E6 . . . D6 . C6 .', c2: 'C6 . . . A5 . . . . . . . F5 . A5 .',
      c3: 'G5 . . . C6 . . . E6 . . . D6 . C6 .', c4: 'D6 . . . . . . . B5 . . . G5 . . .',
      c5: 'A5 . . . C6 . . . E6 . . . G6 . E6 .', c6: 'F6 . . . E6 . C6 . . . A5 . C6 . . .',
      c7: 'E6 . . . D6 . C6 . . . G5 . C6 . D6 .', c8: 'B5 . . . . . . . G5 . . . D5 . . .',
      b4: '- . . . . . . . E5 . A5 . C6 . E6 .',
      f9: 'F6 . . . E6 . . . C6 . . . A5 . . .', f10: 'G#5 . . . B5 . . . E6 . . . G#6 . . .',
    };
    const xv = (m) => naFaixa(m, 64, 82);          // verso (grave)
    const xr = (m) => naFaixa(m, 76, 92);          // refrão (agudo)
    const laserV = (pos, aviso, dur) => (n) => ({ batida: n.batida, tipo: 'laser', pos: pos(n.midi), orient: 'v', larg: 10, dur: dur || 0.5, aviso });
    const laserH = (pos, aviso, dur) => (n) => ({ batida: n.batida, tipo: 'laser', pos: r2(-pos(n.midi) * 0.9), orient: 'h', larg: 10, dur: dur || 0.5, aviso });
    // a correnteza: a caixa vai e volta de lado (só visual: os ataques andam junto)
    const correnteza = (b0, n, amp) => cada(b0, n, 4, (b, i) => ({ batida: b, tipo: 'caixa', x: i % 2 ? -amp : amp, dur: 4 }));
    return {
      id: 'correnteza', nome: 'Correnteza', autor: 'Dodge', dificuldade: 'normal', musica: 'correnteza', bpm: 128, duracaoBatidas: 153,
      eventos: [
        // INTRO — o LASER chega devagar: o primeiro passa bem em cima da alma
        { batida: 4, tipo: 'laser', pos: 0, orient: 'v', aviso: 3, dur: 1 },
        { batida: 8, tipo: 'laser', pos: -0.5, orient: 'v', aviso: 2, dur: 1 },
        { batida: 10, tipo: 'laser', pos: 0.5, orient: 'v', aviso: 2, dur: 1 },
        { batida: 12, tipo: 'laser', pos: 0, orient: 'h', aviso: 2, dur: 1 },
        { batida: 14, tipo: 'laser', pos: [-0.6, 0.6], orient: 'v', aviso: 2, dur: 1 },
        // VERSO — cada nota da melodia acende um laser (grave à esquerda)
        ...notas(16, M.v1, M.v2, M.v3, M.v4).map(laserV(xv, 1.5)),
        { batida: 26, tipo: 'moeda', x: 0.3, y: 0.75, dur: 6, id: 0 },             // moeda 1: no meio das notas agudas
        // ...depois deitado (agudo em cima) com gotas na caixa da bateria
        ...notas(32, M.v5, M.v6, M.v7, M.v8).map(laserH(xv, 1.5)),
        ...cada(32, 8, 2, (b, i) => ({ batida: b + 1, tipo: 'chuva', pos: i % 2 ? 0.75 : -0.75, vel: 120, aviso: 1.5 })),
        // PRÉ-REFRÃO — a correnteza começa a levar a caixa; lasers varrendo metade da caixa
        { batida: 48, tipo: 'caixa', x: 0.3, dur: 8 },
        { batida: 48, tipo: 'laser', pos: -1, ate: -0.25, orient: 'v', aviso: 1.5, dur: 2 },
        { batida: 50, tipo: 'laser', pos: 1, ate: 0.25, orient: 'v', aviso: 1.5, dur: 2 },
        { batida: 52, tipo: 'laser', pos: -1, ate: -0.2, orient: 'h', aviso: 1.5, dur: 2 },
        { batida: 54, tipo: 'laser', pos: 1, ate: 0.2, orient: 'h', aviso: 1.5, dur: 2 },
        { batida: 56, tipo: 'caixa', x: -0.3, dur: 8 },
        { batida: 56, tipo: 'laser', pos: [-1, 1], ate: [-0.35, 0.35], orient: 'v', aviso: 1.5, dur: 3 },
        { batida: 60, tipo: 'laser', pos: [-1, 1], ate: [-0.3, 0.3], orient: 'h', aviso: 1.5, dur: 3 },
        // REFRÃO — o drop: lasers nas notas, a caixa balançando na correnteza
        ...soco(64, 1.15, 4),
        ...correnteza(64, 8, 0.2),
        ...notas(64, M.c1, M.c2, M.c3, M.c4).map(laserV(xr, 1)),
        ...notas(80, M.c5, M.c6, M.c7, M.c8).map(laserH(xr, 1)),
        ...cada(80, 8, 2, (b, i) => ({ batida: b + 1, tipo: 'laser', pos: i % 2 ? 0.85 : -0.85, orient: 'v', larg: 10, dur: 0.5, aviso: 1 })),
        { batida: 84, tipo: 'moeda', x: -0.6, y: -0.75, dur: 6, id: 1 },           // moeda 2: em cima, onde os lasers agudos passam
        // PONTE — respiro: um laser que gira devagar em volta do centro (ande em círculo junto com ele)
        { batida: 96, tipo: 'caixa', x: 0, dur: 2 },
        { batida: 100, tipo: 'laser', pos: 0, orient: 0, giro: 22.5, larg: 10, aviso: 2, dur: 8 },
        ...notas(108, M.b4).map(n => ({ batida: n.batida + 1, tipo: 'chuva', pos: xr(n.midi), vel: 150, aviso: 1 })),
        // FINAL — tudo mais rápido: lasers nas notas + um deitado no tempo forte
        ...soco(112, 1.18, 5),
        ...correnteza(112, 8, 0.25),
        ...notas(112, M.c1, M.c2, M.c3, M.c4).map(laserV(xr, 1)),
        ...cada(112, 4, 4, (b, i) => ({ batida: b, tipo: 'laser', pos: i % 2 ? 0.6 : -0.6, orient: 'h', larg: 10, dur: 1, aviso: 1.5 })),
        ...notas(128, M.c5, M.c6, M.c7, M.c8).map(laserH(xr, 1)),
        ...cada(128, 8, 2, (b, i) => ({ batida: b + 1, tipo: 'chuva', pos: i % 2 ? 0.7 : -0.7, vel: 140, aviso: 1.5 })),
        { batida: 136, tipo: 'moeda', x: 0.75, y: 0.7, dur: 6, id: 2 },            // moeda 3: no canto, entre as gotas
        // a correnteza aperta: lasers fechando dos dois lados (sobra o meio)
        { batida: 144, tipo: 'caixa', x: 0, dur: 2 },
        { batida: 144, tipo: 'laser', pos: [-1, 1], ate: [-0.4, 0.4], orient: 'v', aviso: 1.5, dur: 3 },
        { batida: 148, tipo: 'laser', pos: [-1, 1], ate: [-0.35, 0.35], orient: 'h', aviso: 1.5, dur: 3 },
        ...notas(148, M.f10).map(n => ({ batida: n.batida, tipo: 'chuva', pos: r2(xr(n.midi) * 0.3), vel: 150, aviso: 1 })),
      ],
    };
  })();

  // ========================================================================
  // 1-4 MARÉ (Fácil, respiro) — a caixa sobe e desce com a maré; ONDAS de balas com um vão.
  // Música Maré, 100 BPM: intro 0–16 · verso 16–48 · refrão 48–80 · ponte 80–96 · final 96–112 · fim 112
  // ========================================================================
  const MARE = (() => {
    const M = {
      v1: 'A4 . . . C5 . . . F5 . . . E5 . C5 .', v2: 'E5 . . . . . . . D5 . C5 . G4 . . .',
      v3: 'F5 . . . A5 . . . G5 . F5 . E5 . D5 .', v4: 'D5 . . . . . . . - . . . F4 . A4 .',
      v5: 'D5 . . . F5 . . . Bb5 . . . A5 . F5 .', v6: 'G5 . . . . . . . E5 . . . C5 . . .',
      r1: 'A5 . . . . . . . D6 . . . C6 . A5 .', r2: 'Bb5 . . . . . . . F5 . . . D5 . F5 .',
      r3: 'A5 . . . C6 . . . F6 . . . E6 . C6 .', r4: 'G5 . . . . . . . E5 . . . - . . .',
      r5: 'E6 . . . D6 . . . C6 . . . G5 . . .', r6: 'G5 . . . . . . . . . . . - . . .',
      r7: 'E5 . . . G5 . . . C6 . . . E6 . . .',
    };
    const xr = (m) => naFaixa(m, 72, 90);
    // a primeira nota de cada compasso diz onde fica o vão da onda (aguda = vão em cima)
    const vaoDe = (compasso) => r2(-naFaixa(notas(0, compasso)[0].midi, 64, 90, 0.75));
    const onda = (batida, de, compasso, vel) => cortina(batida, vaoDe(compasso), { de, vel, aviso: 2 });
    // a maré: a caixa sobe e desce devagar (só visual)
    const mare = (b0, n) => cada(b0, n, 8, (b, i) => ({ batida: b, tipo: 'caixa', y: i % 2 ? -0.8 : 0.8, dur: 8 }));
    const verso = [M.v1, M.v2, M.v3, M.v4, M.v1, M.v2, M.v5, M.v6];
    const refrao = [M.r1, M.r2, M.r3, M.r4, M.r1, M.r2, M.r5, M.r6];
    return {
      id: 'mare', nome: 'Maré', autor: 'Dodge', dificuldade: 'facil', musica: 'mare', bpm: 100, duracaoBatidas: 113,
      eventos: [
        ...mare(0, 10),
        // INTRO — a primeira onda: uma parede de balas com um vão bem no meio
        cortina(8, 0, { de: 'esquerda', vel: 60, aviso: 3 }),
        cortina(12, 0.25, { de: 'direita', vel: 60, aviso: 2 }),
        // VERSO — uma onda a cada compasso, de um lado e do outro; o vão segue a melodia
        ...verso.map((c, i) => onda(16 + i * 4, i % 2 ? 'direita' : 'esquerda', c, 65)),
        { batida: 28, tipo: 'moeda', x: 0.85, y: -0.8, dur: 6, id: 0 },             // moeda 1: no canto, longe do vão
        // REFRÃO — ondas + gotas nas notas longas
        ...soco(48, 1.08, 2),
        ...refrao.map((c, i) => onda(48 + i * 4, i % 2 ? 'direita' : 'esquerda', c, 70)),
        ...notas(48, ...refrao).filter(n => n.dur >= 1).map(n => ({ batida: n.batida, tipo: 'chuva', pos: xr(n.midi), vel: 70, aviso: 2 })),
        { batida: 60, tipo: 'moeda', x: -0.8, y: 0.8, dur: 6, id: 1 },              // moeda 2: embaixo à esquerda
        // PONTE — a caixa vira uma bolha; uma espiral lenta gira no meio
        { batida: 80, tipo: 'caixa', y: 0, forma: 'circulo', dur: 2, aviso: 2 },
        { batida: 84, tipo: 'espiral', x: 0, y: 0, bracos: 3, giro: 30, dur: 8, cadencia: 1, vel: 50, aviso: 2 },
        { batida: 94, tipo: 'caixa', dur: 2, aviso: 1.5 },
        // FINAL — ondas dos dois lados ao mesmo tempo (os vãos em alturas diferentes)
        ...soco(96, 1.1, 3),
        ...[M.r1, M.r2, M.r5, M.r7].flatMap((c, i) => [
          onda(96 + i * 4, 'esquerda', c, 70),
          cortina(96 + i * 4 + 2, r2(-vaoDe(c) * 0.8), { de: 'direita', vel: 70, aviso: 2 }),
        ]),
        { batida: 100, tipo: 'moeda', x: 0.6, y: 0.75, dur: 5, id: 2 },             // moeda 3: entre as duas ondas
      ],
    };
  })();

  // ========================================================================
  // 1-5 PRENSA (Normal) — apresenta as PAREDES; a própria caixa é prensada no bumbo.
  // Música Prensa, 140 BPM: intro 0–16 · verso 16–48 · refrão 48–80 · quebra 80–96 · verso2 96–128 ·
  // sobe 128–140 · final 140–188 · fim 188
  // ========================================================================
  const PRENSA = (() => {
    const M = {
      c5: 'B5 . . . . . G5 . E5 . . . G5 . B5 .', c6: 'C6 . . . B5 . . . G5 . . . C6 . E6 .',
      u1: 'C5 . E5 . G5 . C6 . E5 . G5 . C6 . E6 .', u2: 'D5 . F#5 . A5 . D6 . F#5 . A5 . D6 . F#6 .',
      u3: 'B5 . . . D#6 . . . F#6 . . . B6 . . .',
    };
    // a prensa: a caixa achata no tempo forte e volta (empurra, não mata)
    const prensa = (b0, n, altura) => cada(b0, n, 4, (b) => [
      { batida: b, tipo: 'caixa', altura, dur: 0.25, aviso: 1 },
      { batida: b + 0.5, tipo: 'caixa', altura: 1, dur: 1.5 },
    ]);
    const corredor = (batida, eixo, centro, espaco, extra) => Object.assign({ batida, tipo: 'paredes', eixo, centro, espaco,
      aviso: 1.5, fechar: 1, segurar: 1, abrir: 1 }, extra);
    return {
      id: 'prensa', nome: 'Prensa', autor: 'Dodge', dificuldade: 'normal', musica: 'prensa', bpm: 140, duracaoBatidas: 189,
      eventos: [
        // INTRO — as PAREDES chegam: o primeiro corredor é largo e fica bem onde a alma está
        corredor(8, 'h', 0, 80, { aviso: 3, fechar: 1.5, segurar: 2 }),
        corredor(13, 'v', 0, 70, { aviso: 2 }),
        // VERSO — corredores que mudam de lugar e muros com vão
        corredor(16, 'h', -0.5, 64, { aviso: 2 }),
        corredor(20, 'h', 0.5, 64, { aviso: 2 }),
        { batida: 24, tipo: 'paredes', modo: 'buraco', de: 'esquerda', centro: 0, espaco: 56, vel: 110, aviso: 2 },
        { batida: 26, tipo: 'paredes', modo: 'buraco', de: 'direita', centro: 0.5, espaco: 56, vel: 110, aviso: 2 },
        corredor(32, 'v', -0.4, 60, { aviso: 2 }),
        corredor(36, 'h', 0, 60, { aviso: 2, segurar: 2 }),
        { batida: 37.5, tipo: 'chuva', pos: -0.1, vel: 120, aviso: 1.5 },          // gotas dentro do corredor
        { batida: 38.5, tipo: 'chuva', pos: 0.1, vel: 120, aviso: 1.5 },
        { batida: 40, tipo: 'paredes', modo: 'buraco', de: 'cima', centro: [-0.4, 0.4], espaco: 60, vel: 120, intervalo: 4, aviso: 1.5 },
        { batida: 46.5, tipo: 'laser', pos: 0, orient: 'h', aviso: 1.5 },
        // REFRÃO — o drop: a caixa é prensada em todo tempo forte
        ...soco(48, 1.15, 4),
        ...prensa(48, 8, 0.7),
        corredor(48, 'h', 0, 56, { segurar: 2 }),
        { batida: 50, tipo: 'chuva', pos: [-0.08, 0.08], intervalo: 1, vel: 130, aviso: 1.5 },
        { batida: 53, tipo: 'paredes', modo: 'buraco', de: 'cima', centro: -0.5, espaco: 56, vel: 120, aviso: 1.5 },
        { batida: 56, tipo: 'paredes', modo: 'buraco', de: 'cima', centro: 0.5, espaco: 56, vel: 120, aviso: 1.5 },
        { batida: 60, tipo: 'laser', pos: [-0.75, -0.25, 0.25, 0.75], orient: 'v', aviso: 1.5 },
        { batida: 62, tipo: 'moeda', x: -0.65, y: -0.8, dur: 4, id: 0 },            // moeda 1: no primeiro degrau da escada
        // escada: o corredor anda pra direita a cada 2 batidas
        corredor(64, 'h', -0.5, 64),
        corredor(66, 'h', 0, 64),
        corredor(68, 'h', 0.5, 64),
        ...notas(70, M.c5).map(n => ({ batida: n.batida, tipo: 'laser', pos: naFaixa(n.midi, 76, 90, 0.8), orient: 'v', larg: 10, dur: 0.5, aviso: 1 })),
        { batida: 74, tipo: 'paredes', modo: 'buraco', de: 'esquerda', centro: [0.45, -0.45], espaco: 56, vel: 140, intervalo: 2, aviso: 1.5 },
        // QUEBRA — respiro: a prensa desce devagar e sobe de novo
        { batida: 80, tipo: 'caixa', altura: 0.5, dur: 4, aviso: 2 },
        { batida: 82, tipo: 'paredes', modo: 'buraco', de: 'direita', centro: 0, espaco: 70, vel: 70, aviso: 2 },
        { batida: 84, tipo: 'moeda', x: 0.85, y: -0.4, dur: 6, id: 1 },             // moeda 2: no canto da caixa achatada
        { batida: 88, tipo: 'caixa', altura: 1, dur: 4, aviso: 1 },
        { batida: 92, tipo: 'laser', pos: -1, ate: -0.3, orient: 'v', aviso: 2, dur: 3 },
        // VERSO 2 — corredores com gotas e lasers
        corredor(96, 'h', 0.5, 58, { segurar: 2 }),
        { batida: 97, tipo: 'chuva', pos: 0.5, vel: 130, aviso: 1.5 },
        corredor(100, 'h', -0.5, 58, { segurar: 2 }),
        { batida: 101, tipo: 'chuva', pos: -0.5, vel: 130, aviso: 1.5 },
        { batida: 104, tipo: 'laser', pos: [-0.75, -0.25, 0.25, 0.75], orient: 'v', aviso: 1.5 },
        { batida: 105.5, tipo: 'laser', pos: [-0.5, 0.5], orient: 'h', aviso: 1.5 },
        { batida: 106.5, tipo: 'paredes', modo: 'buraco', de: 'baixo', centro: [-0.5, 0.4], espaco: 56, vel: 130, intervalo: 2, aviso: 1.5 },
        ...prensa(112, 4, 0.75),
        corredor(112, 'v', -0.5, 56, { segurar: 2 }),
        { batida: 113, tipo: 'laser', pos: [-0.6, 0, 0.6], orient: 'v', aviso: 1.5 },
        corredor(117, 'h', 0, 56, { segurar: 2 }),
        { batida: 118, tipo: 'chuva', pos: -0.05, vel: 140, aviso: 1.5 },
        { batida: 120, tipo: 'chuva', pos: 0.05, vel: 140, aviso: 1.5 },
        { batida: 122, tipo: 'paredes', modo: 'buraco', de: 'esquerda', centro: [-0.5, 0.5], espaco: 54, vel: 140, intervalo: 2, aviso: 1.5 },
        // SOBE — o arpejo vira uma escada de lasers (cada nota, um laser)
        ...notas(128, M.u1, M.u2, M.u3).map(n => ({ batida: n.batida, tipo: 'laser', pos: naFaixa(n.midi, 72, 95, 0.85), orient: 'v', larg: 10, dur: 0.25, aviso: 1 })),
        // FINAL — o trecho mais difícil: prensa + corredores + muros
        ...soco(140, 1.18, 5),
        ...prensa(140, 10, 0.7),
        corredor(140, 'h', 0, 60),
        { batida: 140, tipo: 'laser', pos: 0, orient: 'h', aviso: 1.5, dur: 2 },
        corredor(142, 'h', 0.5, 60),
        corredor(144, 'h', 0, 60),
        { batida: 146, tipo: 'paredes', modo: 'buraco', de: 'cima', centro: [-0.5, 0.2, -0.3], espaco: 56, vel: 130, intervalo: 2, aviso: 1.5 },
        { batida: 153, tipo: 'laser', pos: [-0.8, -0.4, 0, 0.4, 0.8], orient: 'v', aviso: 1.5 },
        { batida: 154.5, tipo: 'laser', pos: [-0.66, 0, 0.66], orient: 'h', aviso: 1.5 },
        corredor(156, 'v', 0, 56, { segurar: 3 }),
        { batida: 158, tipo: 'chuva', pos: 0, de: 'esquerda', vel: 160, aviso: 1.5 },
        { batida: 159, tipo: 'chuva', pos: 0, de: 'direita', vel: 160, aviso: 1.5 },
        { batida: 161, tipo: 'laser', pos: [-0.5, 0.5], orient: 'v', aviso: 1.5 },
        corredor(162, 'h', 0.6, 56, { segurar: 2 }),
        { batida: 163, tipo: 'chuva', pos: 0.6, vel: 150, aviso: 1.5 },
        corredor(167, 'h', -0.6, 56),
        { batida: 168, tipo: 'chuva', pos: -0.6, vel: 150, aviso: 1 },
        { batida: 168, tipo: 'moeda', x: 0.45, y: 0.6, dur: 3.5, id: 2 },           // moeda 3: onde os lasers vão se fechar
        { batida: 170, tipo: 'laser', pos: -1, ate: 0, orient: 'v', aviso: 1.5, dur: 2 },
        { batida: 170, tipo: 'laser', pos: 1, ate: 0.4, orient: 'v', aviso: 1.5, dur: 2 },
        { batida: 174, tipo: 'paredes', modo: 'buraco', de: 'esquerda', centro: [0.4, -0.4, 0.4], espaco: 56, vel: 140, intervalo: 2, aviso: 1.5 },
        { batida: 180.5, tipo: 'laser', pos: [-0.75, -0.25, 0.25, 0.75], orient: 'v', aviso: 1.5 },
        { batida: 182, tipo: 'laser', pos: [-0.5, 0.5], orient: 'h', aviso: 1.5 },
        // FIM — respiro
        corredor(184, 'h', 0, 80, { aviso: 2, segurar: 2 }),
      ],
    };
  })();

  // ========================================================================
  // 1-6 GUARDIÃO (chefe, Normal) — o guardião da caixa ataca de cima. Usa tudo do Mundo 1.
  // A vida dele acaba junto com a música; ele muda de fase a cada terço (refrão · meio · final).
  // Música Guardião, 150 BPM: intro 0–16 · sobe 16–32 · refrão 32–80 · quebra 80–96 · sobe 96–112 · final 112–176 · fim 176
  // ========================================================================
  const GUARDIAO = (() => {
    const M = {
      o1: 'E5 . G5 . B5 . E6 . D6 . B5 . G5 . A5 B5', o2: 'C6 . . . G5 . . . E5 . G5 . C6 . B5 .',
      o3: 'D6 . . . A5 . . . F#5 . A5 . D6 . E6 .', o4: 'D#6 . . . B5 . . . F#5 . . . B5 . . .',
      o5: 'E6 . E6 . D6 . B5 . E6 . E6 . G6 . F#6 .', o6: 'E6 . . . C6 . . . G5 . . . C6 . D6 .',
      o7: 'F#6 . . . D6 . . . A5 . . . D6 . E6 .', o8: 'F#6 . . . . . . . D#6 . . . B5 . . .',
      o9: 'B5 . D#6 . F#6 . B6 . A6 . F#6 . D#6 . B5 .',
      q1: 'G5 . . . . . . . E5 . . . . . . .', q2: 'A5 . . . . . . . F#5 . . . . . . .',
      q3: 'B5 . . . . . . . . . . . . . . .', q4: '- . . . . . . . E5 . G5 . B5 . D6 .',
    };
    const x = (m) => naFaixa(m, 76, 95);
    // o chefe atira lá de cima: o anel nasce na borda de cima (cada vez num lugar)
    const TIROS = [0, -0.55, 0.55, -0.25, 0.25];
    const tiro = (batida, i, quantidade, vel) => ({ batida, tipo: 'anel', x: TIROS[i % TIROS.length], y: -0.85, quantidade, vel, aviso: 1.5, giro: (i * 13) % 360 });
    const chuvaNas = (b0, compassos, vel, filtro) => notas(b0, ...compassos).filter(filtro || (() => true))
      .map(n => ({ batida: n.batida, tipo: 'chuva', pos: x(n.midi), vel, aviso: 1.5 }));
    const parte1 = [M.o1, M.o2, M.o3, M.o4, M.o5, M.o6, M.o7, M.o8, M.o1, M.o2, M.o3, M.o4];
    return {
      id: 'guardiao', nome: 'Guardião', autor: 'Dodge', dificuldade: 'normal', musica: 'guardiao', bpm: 150, duracaoBatidas: 177,
      eventos: [
        // INTRO — escuro: alguma coisa vem lá de cima
        { batida: 0, tipo: 'escuro', nivel: 0.55, raio: 90, dur: 0 },
        ...cada(4, 6, 2, (b, i) => ({ batida: b, tipo: 'chuva', pos: [-0.6, 0.4, -0.2, 0.7, -0.8, 0.1][i], vel: 75, aviso: 2 })),
        // SOBE — gotas no bumbo, descendo da esquerda pra direita e voltando
        ...cada(16, 12, 1, (b, i) => ({ batida: b, tipo: 'chuva', pos: r2([-0.8, -0.5, -0.2, 0.1, 0.4, 0.7][i % 6] * (i >= 6 ? -1 : 1)), vel: 100, aviso: 1.5 })),
        { batida: 28, tipo: 'escuro', nivel: 0, dur: 4 },
        { batida: 28, tipo: 'anel', x: -0.7, y: -0.7, quantidade: 10, vel: 70, aviso: 2 },
        { batida: 30, tipo: 'anel', x: 0.7, y: -0.7, quantidade: 10, vel: 70, aviso: 2 },
        // O CHEFE CHEGA no drop. 1º terço (refrão): anéis lá de cima + chuva nas notas
        { batida: 32, tipo: 'chefe', lado: 'cima', dur: 144 },
        ...soco(32, 1.2, 6),
        ...cada(32, 12, 4, (b, i) => tiro(b, i, 12, 80)),
        ...chuvaNas(32, parte1, 115, (n) => Math.round(n.batida * 4) % 2 === 0),
        { batida: 50, tipo: 'moeda', x: -0.8, y: -0.75, dur: 6, id: 0 },             // moeda 1: lá em cima, perto do chefe
        ...cada(48, 2, 16, (b) => ({ batida: b + 2, tipo: 'laser', pos: [-0.5, 0.5], orient: 'v', larg: 12, aviso: 1.5, dur: 2 })),
        // QUEBRA — o chefe recua: a caixa vira um círculo e ele atira devagar
        { batida: 80, tipo: 'caixa', forma: 'circulo', dur: 1, aviso: 2 },
        ...cada(84, 3, 3, (b, i) => ({ batida: b, tipo: 'anel', x: 0, y: -0.9, quantidade: 10, vel: 60, aviso: 2, giro: i * 18 })),
        ...notas(80, M.q1, M.q2, M.q3, M.q4).filter(n => n.batida >= 92).map(n => ({ batida: n.batida + 1, tipo: 'chuva', pos: x(n.midi), vel: 90, aviso: 1.5 })),
        { batida: 94, tipo: 'caixa', dur: 1, aviso: 1.5 },
        // SOBE 2 — o chefe bate na caixa: lasers deitados descendo de cima pra baixo
        ...cada(96, 8, 1, (b, i) => ({ batida: b, tipo: 'laser', pos: r2(-0.8 + i * 0.2286), orient: 'h', larg: 10, dur: 0.5, aviso: 1 })),
        ...cada(104, 8, 1, (b, i) => ({ batida: b, tipo: 'laser', pos: r2(0.8 - i * 0.2286), orient: 'v', larg: 10, dur: 0.5, aviso: 1 })),
        { batida: 104, tipo: 'moeda', x: 0.8, y: 0.75, dur: 4, id: 1 },              // moeda 2: no canto antes da escada de lasers
        // FINAL — o chefe fica bravo: cores invertidas no drop, anéis maiores, tiros dos lados
        { batida: 112, tipo: 'camera', zoom: 1.25, inverter: true, dur: 0, tremida: 6 },
        { batida: 112, tipo: 'camera', zoom: 1, inverter: true, dur: 2 },
        { batida: 116, tipo: 'camera', zoom: 1, inverter: false, dur: 0 },
        ...cada(112, 16, 4, (b, i) => tiro(b, i + 2, 14, 85)),
        ...chuvaNas(112, [M.o1, M.o2, M.o3, M.o4, M.o5, M.o6, M.o7, M.o8], 125, (n) => Math.round(n.batida * 4) % 2 === 0),
        ...cada(112, 16, 2, (b, i) => ({ batida: b + 1, tipo: 'chuva', pos: i % 2 ? 0.55 : -0.55, de: i % 2 ? 'direita' : 'esquerda', vel: 130, aviso: 1.5 })),
        // último terço: a caixa encolhe (o chefe aperta) e os lasers voltam
        { batida: 128, tipo: 'caixa', largura: 0.8, dur: 2, aviso: 2 },
        ...cada(144, 4, 4, (b, i) => ({ batida: b + 2, tipo: 'laser', pos: i % 2 ? [-0.6, 0.2] : [-0.2, 0.6], orient: 'v', larg: 12, aviso: 1.5, dur: 1 })),
        ...chuvaNas(144, [M.o1, M.o2, M.o3, M.o4, M.o5, M.o6, M.o7, M.o9], 125, (n) => Math.round(n.batida * 4) % 2 === 0),
        { batida: 150, tipo: 'moeda', x: -0.6, y: 0.7, dur: 5, id: 2 },              // moeda 3: embaixo, entre os tiros dos lados
        { batida: 172, tipo: 'caixa', dur: 2, aviso: 1 },
      ],
    };
  })();

  // ------------------------------------------------------------------------
  // LABORATÓRIO (só no debug): todos os padrões em sequência, pra testar.
  // ------------------------------------------------------------------------
  const LABORATORIO = {
    id: 'laboratorio',
    nome: 'Laboratório',
    autor: 'Dodge',
    dificuldade: 'normal',
    musica: 'correnteza',
    bpm: 128,
    duracaoBatidas: 153,
    debug: true,
    eventos: [
      { batida: 8, tipo: 'chuva', pos: [-0.6, -0.2, 0.2, 0.6], intervalo: 1, aviso: 2 },
      { batida: 14, tipo: 'chuva', pos: [-0.5, 0.5], de: 'esquerda', aviso: 2 },
      { batida: 20, tipo: 'laser', pos: 0, orient: 'v', aviso: 2, dur: 1 },
      { batida: 24, tipo: 'laser', pos: -0.5, orient: 'h', aviso: 2, dur: 1 },
      { batida: 28, tipo: 'laser', pos: -0.8, ate: 0.8, orient: 'v', aviso: 2, dur: 4 },
      { batida: 28, tipo: 'laser', pos: 0, orient: 30, aviso: 2, dur: 1 },
      { batida: 36, tipo: 'paredes', eixo: 'h', centro: 0.3, espaco: 50, aviso: 2 },
      { batida: 42, tipo: 'paredes', eixo: 'v', centro: -0.2, espaco: 50, aviso: 2 },
      { batida: 48, tipo: 'paredes', modo: 'buraco', de: 'esquerda', centro: [0.4, -0.4], espaco: 46, vel: 110, intervalo: 2, aviso: 2 },
      { batida: 56, tipo: 'espiral', x: 0, y: -0.3, bracos: 3, giro: 25, dur: 6, cadencia: 2, vel: 90, aviso: 2 },
      { batida: 66, tipo: 'fogo', pos: [-0.6, -0.2, 0.2, 0.6], eixo: 'h', intervalo: 0.5, vel: 140, aviso: 2 },
      { batida: 72, tipo: 'teleguiada', de: 'cima', pos: [-0.5, 0, 0.5], quantidade: 3, intervalo: 1, vel: 150, aviso: 1.5 },
      { batida: 78, tipo: 'teleguiada', de: 'direita', quantidade: 2, intervalo: 2, vel: 110, guia: 60, aviso: 1.5 },
      { batida: 86, tipo: 'anel', x: 0, y: 0, quantidade: 12, vel: 100, aviso: 2 },
      { batida: 92, tipo: 'anel', x: -0.5, y: -0.4, quantidade: 10, vel: 110, giro: 18, aviso: 2 },
      { batida: 92, tipo: 'anel', x: 0.5, y: 0.4, quantidade: 10, vel: 110, aviso: 2 },
      { batida: 100, tipo: 'moeda', x: 0.8, y: -0.7, dur: 6, id: 0 },
      // modificadores da caixa
      { batida: 104, tipo: 'caixa', largura: 0.6, altura: 0.7, dur: 2, aviso: 2 },
      { batida: 108, tipo: 'chuva', pos: [-0.3, 0, 0.3], intervalo: 1, aviso: 2 },
      { batida: 112, tipo: 'girar', angulo: 20, dur: 4, aviso: 2 },
      { batida: 116, tipo: 'inverter', x: true, aviso: 2 },
      { batida: 118, tipo: 'fogo', pos: [-0.3, 0.3], eixo: 'h', intervalo: 1, vel: 120, aviso: 2 },
      { batida: 122, tipo: 'inverter', x: false, aviso: 1 },
      { batida: 124, tipo: 'escuro', nivel: 0.92, dur: 2, aviso: 2 },
      { batida: 127, tipo: 'chuva', pos: [-0.4, 0, 0.4], de: 'cima', intervalo: 1, aviso: 2 },
      { batida: 132, tipo: 'escuro', nivel: 0, dur: 2 },
      { batida: 134, tipo: 'espelho', eixo: 'x', aviso: 2 },
      { batida: 138, tipo: 'laser', pos: 0.5, orient: 'v', larg: 16, aviso: 2, dur: 1 },
      { batida: 142, tipo: 'espelho', ativo: false, aviso: 1 },
      { batida: 144, tipo: 'girar', angulo: 0, dur: 2, aviso: 1 },
      { batida: 144, tipo: 'caixa', largura: 1, altura: 1, dur: 2, aviso: 1 },
    ],
  };

  // ------------------------------------------------------------------ MUNDOS ---
  // Cada mundo: 5 fases + 1 chefe. A ordem das fases é a ordem do jogo.
  const MUNDOS = [
    { id: 'caixa', num: 1, fases: [DESPERTAR, FAISCA, CORRENTEZA, MARE, PRENSA, GUARDIAO], chefe: 'guardiao' },
  ];
  const FASES = MUNDOS.flatMap(m => m.fases);
  const mundoDe = (id) => MUNDOS.find(m => m.fases.some(f => f.id === id)) || null;

  return {
    FASES,
    MUNDOS,
    LABORATORIO,
    estrelasDe(dif) { return ESTRELAS[dif] || 0; },
    porId(id) { return FASES.find(f => f.id === id) || (id === LABORATORIO.id ? LABORATORIO : null); },
    proxima(id) { const i = FASES.findIndex(f => f.id === id); return i >= 0 && i + 1 < FASES.length ? FASES[i + 1] : null; },
    indice(id) { return FASES.findIndex(f => f.id === id); },
    mundoDe,
    // "1-3": número do mundo e posição da fase dentro dele
    numero(id) { const m = mundoDe(id); return m ? m.num + '-' + (m.fases.findIndex(f => f.id === id) + 1) : ''; },
    ehChefe(id) { const m = mundoDe(id); return !!m && m.chefe === id; },
  };
})();
