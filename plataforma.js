'use strict';
// =============================================================================
// DODGE — plataforma.js
// Ponte com o portal onde o jogo está publicado (CrazyGames). Fora do portal NÃO
// FAZ NADA: não carrega script de fora, não mostra anúncio, não muda o jogo.
//
// No CrazyGames (hospedado no domínio deles, ou com ?crazygames=1 pra testar) carrega
// o SDK v3 e avisa o portal do que está acontecendo:
//   carregando → loadingStart/Stop · jogando → gameplayStart/Stop (dedupe por quadro)
//   vitória → happytime · voltar pro menu depois de jogar um tempo → anúncio "midgame"
// Durante o anúncio o som fica mudo (o jogo já está no menu, nada corre).
// O portal tem o próprio botão de tela cheia: lá o jogo não pede tela cheia sozinho.
// Moedas e visual não têm nada a ver com anúncio (regra do jogo: nada se compra).
// =============================================================================

const Plataforma = (() => {
  const host = (typeof location !== 'undefined' && location.hostname) || '';
  const busca = (typeof location !== 'undefined' && location.search) || '';
  const ativa = /(^|\.)crazygames\.[a-z.]+$/i.test(host) || /[?&]crazygames=1\b/.test(busca);

  let sdk = null;             // window.CrazyGames.SDK depois do init
  let jogando = false;        // o que o portal acha que está acontecendo
  let segundosJogo = 0;       // tempo jogado desde o último anúncio
  let ultimoAnuncio = -1e9;   // performance.now() / 1000 do último anúncio
  let carregou = false;
  const chamar = (fn) => { try { if (sdk) fn(sdk); } catch (e) { /* o portal falhou: o jogo segue */ } };

  function iniciar() {
    if (!ativa || typeof document === 'undefined') return;
    const s = document.createElement('script');
    s.src = CONFIG.plataforma.sdk;
    s.async = true;
    s.onload = () => {
      const SDK = window.CrazyGames && window.CrazyGames.SDK;
      if (!SDK || !SDK.init) return;
      Promise.resolve(SDK.init()).then(() => {
        sdk = SDK;
        chamar(k => k.game.loadingStart());
        if (carregou) chamar(k => k.game.loadingStop());
        if (jogando) chamar(k => k.game.gameplayStart());
        // o portal pode pedir som desligado (botão dele)
        chamar(k => {
          const aplicar = (st) => { if (st && typeof st.muteAudio === 'boolean' && typeof Sound !== 'undefined') Sound.silenciar(st.muteAudio, 'portal'); };
          aplicar(k.game.settings);
          if (k.game.addSettingsChangeListener) k.game.addSettingsChangeListener(aplicar);
        });
      }).catch(() => { sdk = null; });
    };
    s.onerror = () => { sdk = null; };
    document.head.appendChild(s);
  }

  return {
    ativa,
    // o jogo terminou de carregar (tela inicial pronta)
    pronto() {
      carregou = true;
      chamar(k => k.game.loadingStop());
    },
    // chamado a cada quadro: está jogando agora? (só avisa o portal quando muda)
    quadro(estaJogando, dt) {
      if (estaJogando) segundosJogo += dt;
      if (estaJogando === jogando) return;
      jogando = estaJogando;
      chamar(k => (jogando ? k.game.gameplayStart() : k.game.gameplayStop()));
    },
    // momento feliz (venceu uma fase, derrotou o chefe)
    feliz() { chamar(k => k.game.happytime()); },
    // Intervalo natural (saiu de uma fase pro menu): anúncio, se já jogou o bastante desde o último.
    // Nunca no meio de uma tentativa e nunca no restart.
    intervalo() {
      if (!sdk || !sdk.ad || !sdk.ad.requestAd) return false;
      const agora = performance.now() / 1000, P = CONFIG.plataforma;
      if (segundosJogo < P.jogoAntesDoAnuncio || agora - ultimoAnuncio < P.anuncioIntervalo) return false;
      ultimoAnuncio = agora;
      segundosJogo = 0;
      const fim = () => { if (typeof Sound !== 'undefined') Sound.silenciar(false, 'anuncio'); };
      chamar(k => k.ad.requestAd('midgame', {
        adStarted: () => { if (typeof Sound !== 'undefined') Sound.silenciar(true, 'anuncio'); },
        adFinished: fim,
        adError: fim,
      }));
      return true;
    },
    // o portal tem botão próprio de tela cheia
    podeTelaCheia() { return !ativa; },
    iniciar,
  };
})();

Plataforma.iniciar();
