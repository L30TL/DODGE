'use strict';
// =============================================================================
// DODGE — config.js
// Todos os números de ajuste do jogo ficam aqui. Mexa à vontade: cada valor
// está comentado. Unidades:
//   px  = pixel lógico (a tela tem 480×270 pixels lógicos, ampliados no navegador)
//   s   = segundos      ms = milissegundos
//   batida = uma batida da música (depende do BPM de cada fase)
// =============================================================================

const CONFIG = {
  versao: '0.10.0-dev',     // versão do jogo (aparece na tela inicial e no registro de erros)

  // ---------------------------------------------------------------- tela -----
  tela: {
    largura: 480,           // px — resolução lógica (16:9). A arte é feita nessa grade.
    altura: 270,            // px
    aproveitamentoMin: 0.9, // escala inteira (pixels perfeitos) só se ela usar pelo menos 90% do espaço;
                            // senão preenche a tela (no celular o pixel do aparelho é minúsculo: nem dá pra ver)
    transicao: 0.32,        // s — troca de tela: a nova aparece num "dissolve" de blocos de pixel
  },

  // --------------------------------------------------------------- caixa -----
  caixa: {
    largura: 288,           // px — área onde a alma se move
    altura: 184,            // px
    centroY: 150,           // px — centro vertical da caixa na tela (o centro X é o meio da tela)
    borda: 2,               // px — espessura da borda branca
    pulsoBatida: 2,         // px — quanto a borda "cresce" em cada batida
    pulsoCompasso: 4,       // px — pulso mais forte no primeiro tempo de cada compasso
    pulsoDecaimento: 10,    // quão rápido o pulso volta ao normal (maior = mais rápido)
    pulsoBumbo: 4,          // px — mapa musical: a borda pula no bumbo da música...
    pulsoCaixa: 3,          // px — ...e na caixa (sem bateria, fica só metade do pulso da batida)
    decaimentoNota: 14,     // 1/s — quão rápido o pulso de uma nota some
    raioLuz: 48,            // px — raio da luz em volta da alma quando a caixa escurece (evento "escuro")
    deslocX: 80, deslocY: 24, // px — quanto a caixa anda pela tela (evento "caixa" com x/y = 1)
  },

  // ---------------------------------------------------------------- alma -----
  alma: {
    velocidade: 165,        // px/s — velocidade no teclado
    raioHitbox: 2.5,        // px — raio da área que morre. Bem menor que o desenho (11 px)!
    raioRaspao: 9,          // px — passar a menos disso de um ataque conta como "RASPOU!"
    tamanhoSprite: 11,      // px — tamanho do desenho da alma no jogo
    margemParede: 5,        // px — distância mínima entre o centro da alma e a borda da caixa
    rastro: 6,              // quantas "sombras" o rastro da alma deixa
  },

  // ------------------------------------------------------- toque (celular) ---
  toque: {
    sensibilidadePadrao: 1.25, // DEDO: 1 = a alma anda a mesma distância que o dedo na tela
    sensibilidadeMouse: 1,  // MOUSE: sempre 1:1 — a bolinha anda exatamente o que o cursor anda
    velocidadeMax: 1400,    // px/s — limite da alma seguindo o dedo/mouse (a colisão em sub-passos
                            //        garante que nada atravessa nada mesmo nessa velocidade)
    folgaBotao: 3,          // px — no toque, a área de cada botão cresce isso em volta (dedo é maior que cursor)
  },

  // --------------------------------------------------------- modos da alma ---
  // Trocados por portais no meio da fase (evento "modo"). Hitbox: a mesma pra todo mundo.
  modos: {
    mini: { escala: 0.6, vel: 1.35 },          // hitbox/desenho × escala; velocidade × vel
    gelo: { acel: 760, atrito: 1.1, velMax: 235, quique: 0.55, zonaAlvo: 3 },  // px/s², 1/s, px/s, 0–1, px
    gravidade: {
      g: 900,               // px/s² — gravidade
      pulo: 310,            // px/s — força do pulo (sobe ~53 px)
      velMaxQueda: 430,     // px/s
      velX: 165,            // px/s — andar pros lados no teclado
      coiote: 0.08,         // s — ainda dá pra pular logo depois de sair da beirada
      buffer: 0.12,         // s — apertar o pulo um pouco antes de cair no chão vale
    },
    trilhos: { linhas: 3, alcance: 0.8, velTroca: 520,   // linhas padrão, quanto da altura elas ocupam, px/s
      repetirS: 0.22,       // s — segurando ↑/↓, troca de novo a cada tanto
      arrasteTroca: 14 },   // px — arrastar o dedo isso na vertical troca de trilho
    escudo: { raio: 13, abertura: 100, velCentro: 600 },   // px, graus, px/s (a alma vai pro centro)
    plataforma: { espessura: 4 },                         // px
    portalAvisoBatidas: 2,  // batidas de aviso antes de trocar de modo (se a fase não disser)
  },

  // ------------------------------------------------------------- perigos -----
  perigos: {
    serra: { tam: 16, vel: 110 },          // px, px/s — serra que quica
    bloco: { vel: 260 },                   // px/s — bloco caindo
    zona: { limiarPare: 25, limiarMova: 35, suavizar: 0.12 },   // px/s; s (média da velocidade)
    portal: { raio: 9, recarga: 0.35 },    // px; s sem teleportar de novo
    // labirinto vivo: colunas e linhas padrão, batidas por casa, espessura (px), fração do passo
    // gasta deslizando, chance de parede no meio, e quanto do passo a alma pode gastar indo de um buraco ao outro
    labirinto: { colunas: 6, linhas: 6, passo: 2, larg: 6, deslize: 0.3, densidade: 0.45, folgaSalto: 0.55 },
  },

  // ------------------------------------------------- câmera e chefe (S8) -----
  camera: {
    zoomReduzido: 0.3,      // com "reduzir flashes e tremida", o zoom vale só essa fração (1,5× vira 1,15×)
  },
  chefe: {
    distancia: 44,          // px — quanto o chefe fica pra fora da borda da caixa
    larguraVida: 160,       // px — barra de vida do chefe
    yVida: 258,             // px — altura da barra de vida do chefe na tela (embaixo, longe da barra de %)
    yMinCima: 34,           // px — o chefe "em cima" nunca sobe mais que isso (não cobre a barra de %)
    tremidaDerrota: 6,      // px — tremida quando o chefe explode
    flashDerrota: 0.35,     // 0–1 — flash roxo quando o chefe explode
    tremidaFase: 3,         // px — tremida quando o chefe passa pra próxima fase (a cada 1/3 da vida)
    velFaisca: 220,         // px/s — faíscas saindo do chefe quando um ataque começa
  },

  // ------------------------------------------------------------ ataques ------
  ataques: {
    avisoMinimoS: 0.3,      // s — nenhum aviso (até Insane) é menor que isso, mesmo se a fase pedir
    avisoMinimoBatidas: 1,  // batidas — e também nunca menos que 1 batida (Demons podem ignorar)
    avisoPadraoBatidas: 1.5,// batidas de aviso quando a fase não especifica
    piscadasPorBatida: 2,   // o aviso pisca nesse ritmo (2 = a cada meia batida)
    folgaHitbox: 1,         // px — a hitbox dos ataques é esse tanto menor que o desenho
    tamanhoBala: 8,         // px — diâmetro padrão das balas
    velocidadeBala: 120,    // px/s — velocidade padrão das balas
    larguraLaser: 12,       // px — espessura padrão do laser
    duracaoLaser: 1,        // batidas que o laser fica ligado, se a fase não disser
    sumicoLaser: 0.12,      // s — animação do laser apagando (já não mata)
    poolMinimo: 64,         // o pool de projéteis se ajusta ao pico de cada fase; este é o mínimo
    passoGuia: 1 / 240,     // s — passo fixo da curva das teleguiadas (não depende do fps)
  },

  // ------------------------------------------------------------- raspão ------
  raspao: {
    janelaCombo: 0.6,       // s — raspões dentro dessa janela somam combo (o som sobe de tom)
    textoDuracao: 0.6,      // s — quanto tempo o "RASPOU!" fica na tela
  },

  // -------------------------------------------------------------- moedas -----
  moedas: {
    raioColeta: 9,          // px — distância pra pegar uma moeda secreta
  },

  // --------------------------------------------------------------- morte -----
  morte: {
    atrasoReinicio: 0.4,         // s — depois de morrer, a próxima tentativa começa sozinha nesse tempo
    atrasoReinicioRecorde: 0.45, // s — quase igual quando bate recorde (o texto continua visível na próxima)
    toquePulaApos: 0.12,         // s — depois disso, tocar/apertar reinicia na hora
    congelar: 0.05,              // s — "hit-stop": o jogo congela um instante na morte
    particulas: 1,               // multiplicador de partículas da explosão
    textoDuracao: 1.6,           // s — o "87%" continua visível (sumindo) no começo da tentativa seguinte
  },

  // --------------------------------------------------------------- juice -----
  juice: {
    tremidaMorte: 7,        // px — força da tremida de tela ao morrer
    tremidaLaser: 1.5,      // px — quando um laser liga
    tremidaParede: 2.5,     // px — quando paredes batem
    tremidaExplosao: 2,     // px — quando um anel explode
    tremidaDecaimento: 5,   // quão rápido a tremida acaba (maior = mais rápido)
    flashMorte: 0.7,        // 0–1 — opacidade do flash branco na morte
    flashLaser: 0.06,       // 0–1 — flash leve quando um laser liga
    reduzido: 0.15,         // com "reduzir flashes e tremida" ligado, tudo é multiplicado por isso
    maxParticulas: 600,     // limite de partículas na tela (pool)
  },

  // --------------------------------------------------------------- áudio -----
  audio: {
    antecedencia: 0.3,      // s — o sequenciador agenda notas com essa antecedência
    atrasoInicio: 0.06,     // s — margem entre apertar "jogar" e a primeira nota (precisa ser > 0)
    volumeGeral: 0.9,       // ganho do volume geral (antes do compressor de saída)
    volumeMusicaPadrao: 0.7,
    volumeEfeitosPadrao: 0.8,
    latenciaAutoMax: 0.25,  // s — limite da latência detectada automaticamente
    calibracaoBpm: 100,     // BPM do teste de calibração
    calibracaoToques: 8,    // toques válidos pra fechar a calibração
    calibracaoCompensacaoMs: 15, // ms — atraso típico do toque/tecla, descontado da calibração
    paradoMax: 0.3,         // s — se o áudio ficar parado (iPhone interrompeu) mais que isso, o jogo pausa e pede um toque
    // mixagem (mesmo estilo chiptune, mais acabamento): estéreo leve, melodia em 2 camadas, clique no bumbo,
    // arpejo/baixo "respirando" no bumbo e um master que não chia no alto-falante do celular
    mixagem: {
      panArpejo: -0.28, panEco: 0.35, panChimbal: 0.25, panPrato: -0.2, panCaixa: 0.06,   // -1 esquerda, 1 direita
      camada: 0.32,         // volume da 2ª camada da melodia
      desafinar: 9,         // cents — o quanto a 2ª camada é desafinada (som mais cheio)
      clique: 0.07,         // volume do clique no ataque do bumbo
      ducking: 0.74,        // arpejo e baixo caem pra isso no bumbo...
      duckRetorno: 0.05,    // ...e voltam com essa constante de tempo (s)
      corteGrave: 35,       // Hz — corta o grave que alto-falante nenhum toca
      agudoFreq: 7000, agudoGanho: -2.5,   // Hz, dB — amacia o chiado das ondas de pulso
    },
  },

  // ------------------------------------------------------------ progresso ----
  progresso: {
    larguraBarra: 200,      // px — barra de % no topo
  },

  // --------------------------------------------------------------- save ------
  save: {
    gravarDepoisMs: 800,    // ms — mortes comuns gravam juntas depois desse tempo (recorde/vitória gravam na hora)
    backupS: 120,           // s — de quanto em quanto tempo o backup do save é atualizado
  },

  // ------------------------------------------------------------- desenho -----
  render: {
    balasEmCamada: 120,     // com mais balas que isso na tela, elas são desenhadas numa camada de pixels
  },

  // ----------------------------------------------------------- simulação -----
  sim: {
    passoMax: 0.1,          // s — se um frame travar mais que isso, a simulação avança no máximo isso
    subpassosMax: 24,       // colisão testada em até tantos pedaços por frame (nada atravessa nada)
    distSubpasso: 2.5,      // px — um sub-passo a cada tanto de movimento (alma ou projétil mais rápido)
    dtSubpasso: 1 / 240,    // s — e pelo menos um a cada tanto de tempo (a morte cai no instante certo)
  },

  // ----------------------------------------------------------- progressão ----
  progressao: {
    avisoS: 2.6,            // s — quanto tempo o aviso de conquista/missão fica no topo
    estrelasDemon: 20,      // estrelas pra abrir as fases Demônio
  },

  // ------------------------------------------------------------ infinito -----
  infinito: {
    musica: 'correnteza',   // toca em loop; cada volta da música é um trecho novo
    nivelInicial: 0.2,      // dificuldade da 1ª volta (0 a 1)
    nivelPorVolta: 0.16,    // quanto sobe a cada volta (chega no máximo na 6ª)
    calmaInicio: 6,         // batidas sem nada no começo da partida
    folgaFim: 10,           // batidas livres antes da virada da música (nada cruza a volta)
    respiroMin: 2,          // batidas entre um ataque e o próximo, no nível máximo
    respiroMax: 5,          // ...e no começo
  },

  // ------------------------------------------------------------ economia -----
  // Moedas comuns só compram VISUAL (nada dá vantagem; nada custa dinheiro de verdade).
  // Só contam nas fases oficiais e sem debug.
  economia: {
    porPct: 1,              // moedas por % novo de recorde (de 40% pra 55% = 15 moedas)
    raspao: 1,              // moedas por raspão
    vitoria: { facil: 40, normal: 60, dificil: 90, dificilimo: 130, insano: 180, demonio: 300 }, // 1ª vitória
    vitoriaRepetida: 10,    // vencer de novo
    missoesPorDia: 3,
    missoesPorSemana: 2,
    tempoLote: 15,          // s — o tempo jogado entra nas missões de 15 em 15 s
    pecasIniciais: ['corpo.redondo', 'olhos.ponto', 'boca.nenhuma', 'cabeca.nenhuma', 'acessorio.nenhum', 'padrao.liso', 'rastro.padrao'],
  },

  // -------------------------------------------------------------- editor -----
  editor: {
    gravarDepoisMs: 600,    // ms — o editor grava sozinho esse tempo depois da última mudança
    lixeira: 10,            // fases apagadas que ficam guardadas (dá pra trazer de volta)
    historicoMax: 200,      // passos de desfazer
    zoomPadrao: 8,          // px por batida na linha do tempo
    zoomMin: 2, zoomMax: 48,
    escalaPrevia: 0.72,     // tamanho da caixa na prévia (1 = tamanho do jogo)
    passoPos: 0.05,         // quanto uma posição anda em cada toque nas setinhas
    imaDistPx: 6,           // px — distância em que o ímã puxa pra nota da música
    solverMsPorFrame: 10,
    espalharBatidas: 8,     // "espalhar nas notas": copia o evento pras notas dos próximos 2 compassos
    espalharMax: 32,        // no máximo tantas cópias de uma vez   // ms — quanto o solver trabalha por frame ao verificar (a tela não trava)
  },

  // ------------------------------------------------------------- código -----
  codigo: {
    maxTexto: 200000,       // caracteres — código maior que isso nem é lido
    maxBytes: 1000000,      // bytes depois de descompactar (proteção contra código "bomba")
  },

  // -------------------------------------------------------------- solver -----
  // ---------------------------------------------- portal (CrazyGames) -----
  // Só vale quando o jogo está hospedado no portal (veja plataforma.js); fora dele nada disso roda.
  plataforma: {
    sdk: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
    anuncioIntervalo: 180,  // s — no mínimo esse tempo entre um anúncio e outro
    jogoAntesDoAnuncio: 90, // s — e no mínimo esse tanto JOGADO desde o último (nunca no restart)
  },

  solver: {
    passo: 1 / 60,          // s — passo de tempo do solver (em cada passo a alma anda 1 célula da grade)
    margem: 0.5,            // px — o solver considera a hitbox da alma esse tanto maior (conservador)
    passadas: 3,            // provar: até quantas vezes refaz o caminho com as teleguiadas mirando nele
    antecipaPare: 0.25,     // s — numa zona PARE, a alma já tem que estar parada um pouco antes (a velocidade é suavizada)
    antecipaMova: 0.15,     // s — numa zona MOVA, já tem que estar andando um pouco antes
    passoVarredura: 2,      // px — labirinto: confere a parede a cada tanto do deslize (nada passa "por cima" da alma)
    // busca com a física de verdade (modos gravidade, gelo, trilhos, escudo...)
    busca: { quadros: 4, maxCandidatos: 200, balde: 8, baldeVel: 60 },
  },

  // ------------------------------------------------------------- limites -----
  // Proteção contra fases quebradas ou maliciosas (editor e códigos compartilhados).
  limites: {
    maxEventos: 4000,       // eventos numa fase
    maxPorEvento: 2000,     // projéteis gerados por um único evento
    maxSpecs: 20000,        // projéteis numa fase inteira
    maxPosicoes: 64,        // itens numa lista de posições
    maxTexto: 40,           // caracteres em nome/autor
    bpmMin: 40, bpmMax: 300,
    batidasMin: 4, batidasMax: 2000,
  },

  // --------------------------------------------------------------- textos ----
  idioma: 'pt',             // 'pt' por enquanto. Inglês entra na Fase 3.

  // --------------------------------------------------------------- debug -----
  debug: {
    // O modo debug só liga com ?debug=1 na URL.
    velocidades: [1, 0.5, 0.25], // opções de câmera lenta
  },
};
