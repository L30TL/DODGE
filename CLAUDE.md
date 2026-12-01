# Dodge

Jogo de ritmo neon de navegador: um quadrado ciano desvia de ataques que caem no ritmo de músicas chiptune procedurais. Encostou, morreu; barra de %, restart instantâneo, modo prática. **Tudo num `index.html` só.** Design e decisões em `DESIGN.md` (a direção atual fica no topo; o resto é histórico da versão clássica).

## Fase atual
- **DODGE neon 1.0.0 (01/12/2026)**: núcleo sólido, 3 fases (First Pulse · Easy · 110 BPM, Neon Rain · Normal · 128 BPM, Overclock · Hard · 150 BPM), polimento geral, testes. No ar em https://l30tl.github.io/DODGE/ (GitHub Pages, branch `main`).
- **Versão clássica** (pixel art, multi-arquivo; editor, solver, loja, modos da alma, perigos novos — até a Etapa 2 do overhaul, 0.9.0-dev) congelada em `classico/`: jogável em `/DODGE/classico/`, mesmos saves, todos os testes. É a referência pra portar coisas pro neon.
- Fora do escopo por enquanto (o código já tem os ganchos): contas/Dodge ID, Firebase, editor de fases, loja, skins, SDK do CrazyGames.
- **Próximo passo sugerido: o editor de fases** (usa o formato das fases, o validador `Engine.validate` e o `Solver` que já estão no `index.html`; o editor da versão clássica serve de referência).

## Estrutura do `index.html` (um `<script>`, seções nesta ordem)
| Seção | Objetos | Papel |
|---|---|---|
| 1 CONFIG | `CFG` | Todos os números de ajuste (cores, dificuldades e aviso mínimo, arena, jogador, dash, morte, áudio, toque, solver) |
| 2 ÚTEIS/TEXTOS/SAVE | `clamp`…, `TXT`, `Store` | Todo texto visível (inglês) em `TXT`; save `dodge.neon.v1` (versionado, `sane`, mescla entre abas, cópia `.corrupt`, importa configs da clássica) |
| 3 ÁUDIO | `SONGS`, `compileSong`, `getSong`, `Audio` | Músicas como dados (seções = checkpoints) compiladas em notas (puro); sequenciador com vozes persistentes no AudioContext; efeitos; `Audio.position()` é o relógio do jogo |
| 4 INPUT | `Input` | Teclado (setas/WASD, espaço/shift, R, Esc/P), fila de navegação dos menus, joystick flutuante e dash por toque |
| 5 FASES | `LEVELS` | As fases como dados `{ id, name, difficulty, bpm, song, length, checkpoints, events: [{ beat, type, params }] }` |
| 6 ENGINE | `Engine`, `Solver` | PURO (roda no Node): validador/esquema, compilação analítica, `Engine.Run` (uma tentativa: movimento, dash, colisão em sub-passos, orbe teleguiado, arena), solver (grade + região vencedora + prova no engine; busca em feixe pros orbes) |
| 7 RENDER | `View`, `Draw`, `FX`, `Scene` | Canvas 1280×720 com letterbox e DPR, texto espaçado, brilhos pré-renderizados, partículas em pool, tremida/flash/zoom, arena, avisos, ataques, jogador |
| 8 UI | `Platform`, `UI` | Ganchos de plataforma (no-op); telas boot/title/levels/settings/game, botões (hover, clique, teclado, toque), HUD, prática, morte, pausa, fase completa, aviso de girar o celular |
| 9 LOOP/BOOT | `boot`, `debug` | Eventos, loop em rAF (áudio também agendado por timer), `window.DODGE` (+ `DODGE.debug` pros testes) |

Outros arquivos: `tests/*.test.js` (Node, carregam o `<script>` via `tests/jogo.js`), `tools/provar-fases.js` (solver), `tools/navegador/*.js` (Playwright), `classico/` (versão antiga inteira).

## Como rodar
```bash
python3 -m http.server 8000
```
Abrir http://localhost:8000 (`?debug=1` mostra FPS; `?debug=2` também a hitbox). A versão clássica: http://localhost:8000/classico/

Testes (Node; nenhuma biblioteca):
```bash
node --test tests/*.test.js              # engine + as 3 fases provadas (~40 s)
node tools/provar-fases.js               # prova cada fase do começo e de cada checkpoint (DETALHE=1 mostra o aperto)
node tools/navegador/jogo.js             # ponta a ponta no navegador (~5 min; --rapido pula as fases 2 e 3)
node tools/navegador/desempenho.js       # tempo do jogo por frame em tela de celular, CPU normal e 4× mais lenta
```
Os testes de navegador precisam do servidor ligado e do Playwright (já instalado no ambiente). A versão clássica tem os dela: `cd classico && node --test`, `node classico/tools/verificar-fases.js`, `node classico/tools/navegador/*.js`.

## Regras de trabalho
- **Falar sempre em português** com o usuário (a UI do jogo é em inglês).
- Perguntar antes de instalar qualquer ferramenta.
- Registrar bugs em `BUGS.md` (os do neon começam em N01; B01–B28 são da clássica) e mudanças em `CHANGELOG.md`.
- Edições pontuais; não reescrever o `index.html` inteiro sem necessidade. Manter as seções na ordem.
- Testar num servidor local sem erros no console antes de dizer que terminou.
- Rodar `tools/provar-fases.js` (ou `node --test tests/*.test.js`) depois de mexer em fases, ataques ou no engine. **Nenhum padrão pode ser impossível**: cada fase tem que ser provada do começo e de cada checkpoint, sem dash; o centro tem que estar livre na virada de cada seção (a prática renasce ali).
- Todo ataque tem aviso (mínimo por dificuldade em `CFG.diff`); orbe teleguiado nunca atravessa um checkpoint.
- Commit a cada parte que funciona; push no fim de cada sessão.
- **Merge no `main` no fim de cada etapa: autorizado pelo usuário** (17/11/2026). PR do branch de trabalho pro `main`, merge com commit de merge (não squash), depois o branch avança pro `main`.
- Atualizar `DESIGN.md` (Decisões do neon) e este arquivo quando algo mudar.
- O tempo do jogo vem de `Audio.position()` (relógio do áudio), nunca de frames.
- Lógica de jogo nova vai pro lado PURO (ENGINE) com teste; desenho vai pro RENDER/UI.
- Mudou o formato do save? Suba `v` e trate em `Store.sane` (com teste). Nenhum save pode ser perdido.
- Nenhum número mágico de jogabilidade fora do `CFG`. Todo texto visível em `TXT`.
