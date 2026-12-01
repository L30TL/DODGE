# CHANGELOG — Dodge

O que mudou em cada versão. Bugs com número (B01…) estão detalhados em `BUGS.md`.

## 0.10.0-dev — Sessão 9: Mundo 1 "Caixa" e pronto pro CrazyGames (01/12/2026)

### Mundo 1 "Caixa" — 6 fases (antes eram 3)
As fases agora vêm em **mundos** (5 fases + 1 chefe). Cada fase do Mundo 1 brinca com a caixa de um jeito, e muitos ataques nascem das **notas da música** (a altura da nota vira a posição: grave à esquerda/embaixo, aguda à direita/em cima), como no Just Shapes & Beats. No "drop" de cada música a câmera dá um soco (zoom rápido + tremida).

| # | Fase | Dificuldade | Música | Ideia |
|---|---|---|---|---|
| 1-1 | Despertar *(refeita)* | Fácil | Despertar, 112 BPM | a caixa acorda pequenininha e abre com o arpejo; chuva nas notas, depois de lado e de baixo; na ponte a caixa cochila |
| 1-2 | **Faísca** *(nova)* | Fácil | Faísca, 110 BPM | apresenta o ANEL: faíscas estourando nos cantos no tempo forte + chuva na melodia |
| 1-3 | Correnteza *(refeita)* | Normal | Correnteza, 128 BPM | lasers nas notas (em pé no verso, deitados depois), lasers varrendo meia caixa, um laser girando devagar; a caixa balança na correnteza |
| 1-4 | **Maré** *(nova)* | Fácil (respiro) | Maré, 100 BPM | ondas de balas com um vão que segue a melodia; a caixa sobe e desce; na ponte vira uma bolha com uma espiral |
| 1-5 | Prensa *(refeita)* | Normal (era Difícil) | Prensa, 140 BPM | corredores, muros com vão e a caixa prensada no tempo forte; o arpejo da subida vira uma escada de lasers |
| 1-6 | **Guardião** *(nova, chefe)* | Normal | Guardião, 150 BPM | o chefe chega no drop e atira anéis lá de cima; 3 fases (refrão, meio, final), cores invertidas no último drop, a caixa vira círculo e encolhe |

- Mesmos ids das fases antigas: recorde, tentativas e moedas de quem já jogou continuam. A Prensa agora dá 2★ (era 3★).
- As 6 são **provadas** pelo solver e as **18 moedas secretas** são pegáveis numa corrida que vence (verificador novo, abaixo).
- Cartão da fase mostra "1-3 · MUNDO 1 · CAIXA" e um selo de **CHEFE**; nomes das fases em inglês (Awakening, Spark, Current, Tide, Press, Guardian).
- Conquista nova **MUNDO 1 COMPLETO** (derrotar o Guardião): 200 moedas e libera os **chifres** (a única peça rara que estava sem conquista).

### Músicas novas (chiptune, mesmo sequenciador)
- **Faísca** (110 BPM, Lá menor) e **Guardião** (150 BPM, Mi menor), vindas do experimento neon; **Maré** (100 BPM, Fá maior), nova, calma, com o líder em pulso 50%.
- As três também podem ser usadas no editor.

### Polimento
- Celular: o jogo preenche a tela (a escala inteira de "pixel perfeito" só é usada se aproveitar 90% do espaço) — no iPhone a tela ficou ~27% maior.
- Botões aceitam o toque um pouco fora da borda (3 px) quando se joga com o dedo.
- Troca de tela com dissolve em blocos de pixel.
- "Toque pra começar" pulsa em vez de piscar.
- O contorno tracejado de aviso da caixa só aparece quando ela **aperta** (encolher, virar círculo/triângulo) — andar pela tela ou crescer não machuca e não avisa mais.

### Editor mais fácil de achar
- Bolinha dourada no **CRIAR** enquanto o jogador (que já venceu alguma fase) não criou nenhuma.
- Minhas Fases vazia mostra como criar em 4 passos.
- Depois de vencer a última fase, o botão principal é **CRIAR** ("mais fases em breve! que tal criar a sua?").

### Pronto pro CrazyGames (`plataforma.js`)
- Só liga quando o jogo está hospedado no CrazyGames (ou com `?crazygames=1`); fora de lá não baixa nada.
- SDK v3: loadingStart/Stop, gameplayStart/Stop (morrer e recomeçar ainda é jogo; pausa, vitória e menus não), happytime na vitória, anúncio *midgame* só na volta pro menu depois de ≥ 90 s jogados e ≥ 180 s do último (nunca no restart), som mudo durante o anúncio e quando o portal pede, e o jogo não pede tela cheia sozinho (o portal tem botão próprio).

### Ferramentas
- `Solver.moedas(fase)`: prova que cada moeda dá pra pegar numa corrida que vence (ida + volta na grade, e a corrida montada é jogada na simulação de verdade). `tools/verificar-fases.js` mostra e cobra as moedas.
- Bot do debug lê o aviso do anel e da espiral (vê pra onde as balas vão antes de elas nascerem).
- `python3 tools/empacotar.py` gera `dist/dodge-<versão>.zip` só com o que o navegador precisa (24 arquivos, ~175 KB) pra subir no portal.
- Testes: 89 no Node (+4: moedas, B29, músicas novas no editor); navegador: `tools/navegador/plataforma.js` (SDK falso).

### Bugs
- B29 — entrar no editor sem fase aberta tentava salvar "nada" e dava erro.

## 01/12/2026 — De volta ao clássico
- O experimento **DODGE neon** (1.0.0, abaixo) foi jogado e o usuário preferiu o original em pixel art. O clássico voltou pra raiz do site e do repositório; o neon ficou arquivado em `neon/` (jogável em `/DODGE/neon/`, com testes próprios).
- Próximo: polimento geral, level design revisado, editor melhor, Mundo 1 com muito mais fases e o jogo pronto pro CrazyGames (feito na 0.10.0-dev, acima).

## 1.0.0 — DODGE neon (01/12/2026)

Recomeço com cara de jogo indie, pronto pra público global: **um `index.html` só** (JS puro + Canvas 2D, nenhum arquivo externo), UI em inglês, visual neon minimalista. A versão anterior (pixel art, multi-arquivo) continua jogável e intacta em `classico/`.

### Jogo
- Resolução lógica 1280×720 com letterbox, nítida em qualquer tela (devicePixelRatio, com teto de pixels pra celular não engasgar).
- O relógio do jogo é o `AudioContext.currentTime`: ataques, grade, borda e HUD seguem a música, nunca o frame.
- Quadrado ciano com brilho e rastro; movimento em 8 direções com aceleração quase instantânea e diagonal normalizada; **dash** (Espaço/Shift) curto, com 0,15 s de invencibilidade e 0,5 s de recarga; hitbox de 60% do quadrado.
- 8 ataques, todos com aviso piscando antes (mínimo de 1 batida no Easy e 0,5 no Hard): laser horizontal/vertical, chuva de blocos, parede com abertura, explosão em anel, orbe teleguiado, braço giratório, pulso que se expande do centro (com vãos) e arena que encolhe (empurra, não mata).
- Encostou, morreu: congela 80 ms, explode, treme, pisca e a música abafa; o restart leva ~25 ms (R reinicia na hora).
- Barra de % no topo com a marca do recorde, contador de tentativas, % grande na morte e "NEW BEST!".
- **Modo prática**: checkpoint automático em cada seção da música, barra verde separada, recorde da prática separado; dá pra ligar/desligar pela pausa.
- Celular: joystick virtual flutuante (polegar esquerdo), dash com o polegar direito, aviso pra virar o celular, tela cheia automática ao jogar.
- Pausa com Esc/P e sozinha ao trocar de aba; se o sistema interromper o som (ligação, Siri), o jogo pausa e avisa.

### Fases (cada uma com música chiptune procedural própria: intro, build, drop e final)
- **First Pulse** — Easy, 110 BPM, 44 s. Ensina laser, chuva e dash.
- **Neon Rain** — Normal, 128 BPM, 60 s. Anéis, paredes com abertura e o pulso.
- **Overclock** — Hard, 150 BPM, 77 s. Braço giratório, orbe teleguiado, arena encolhendo e um drop final intenso.
- As 3 são **provadas vencíveis sem dash** pelo solver (do começo e de cada checkpoint da prática), e o bot que segue o caminho do solver completa cada uma no navegador, em tempo real.

### Telas e som
- "Click to start" (libera o áudio), título DODGE animado no beat, seleção de fases em cards (nome, dificuldade, melhor %, melhor % na prática, tentativas), pausa, fase completa (tentativas e tempo), configurações (volume da música e dos efeitos, tremida, flash reduzido, tela cheia). Transições suaves, botões com hover e som de clique, navegação completa no teclado.
- Música do menu; efeitos procedurais de morte, dash, clique, checkpoint, fase completa e novo recorde.
- Save em `localStorage` (`dodge.neon.v1`, com try/catch): recordes, recordes da prática, tentativas, fases completas e configurações. Quem jogou a versão clássica traz volume e "reduzir efeitos"; o save antigo não é tocado.

### Preparado pra depois
- Fases como dados (`{ name, difficulty, bpm, song, checkpoints, events: [{ beat, type, params }] }`) com validador e esquema de cada ataque — o formato do editor.
- Solver no próprio arquivo (o editor vai usar pra verificar fases), ganchos de plataforma (SDK do CrazyGames), save versionado.

### Testes
- `node --test tests/*.test.js`: engine (cada ataque, dash, arena, validador, "pular" pra um tempo, save) e as 3 fases provadas.
- `tools/navegador/jogo.js`: menus, as 3 fases completas pelo bot em tempo real, sincronia depois de pausar/reiniciar, prática, save, celular (joystick, dash, girar) e redimensionar, sem erros no console. `tools/navegador/desempenho.js`: tempo do jogo por frame com tela de celular.

## 0.9.0-dev — Overhaul, Sessão 8: fim da Etapa 2 (17/11/2026)

### Perigos novos
- **Laser que gira** (campo GIRO), **serra** que quica nas paredes, **bloco** que cai e vira chão, **zonas PARE** (morre quem se mexe dentro) e **MOVA** (morre quem para dentro), com forma e cor bem diferentes, e **teleporte** (par de portais).
- **Labirinto vivo**: paredes de labirinto entram por um lado e andam uma casa a cada passo da música (deslizam no tempo forte e param). Cada linha tem um buraco e sempre existe caminho; o buraco nunca pula mais do que dá pra andar num passo. VARIAÇÃO sorteia outro labirinto.

### Caixa e câmera
- A caixa **anda pela tela** e vira **círculo** ou **triângulo** (a alma fica presa na forma nova; o contorno tracejado avisa antes).
- **Câmera**: zoom, tremida forte e **cores invertidas** no "drop". Com "reduzir flashes e tremida", o zoom fica bem mais leve e as cores não invertem. O mouse continua 1:1 com zoom, e o toque do escudo acha o lado certo com a caixa fora do centro.

### Chefes
- Criatura fora da caixa (em cima, à esquerda ou à direita), com o olho seguindo a alma. A **barra de vida esvazia com a música**; a cada terço ele entra numa fase nova (mais bravo, chifres maiores, vermelho no fim), solta faíscas quando um ataque começa e **explode** no fim do evento.

### Mapa musical
- Editor: **ESPALHAR NAS NOTAS** (botão de nota no inspetor ou tecla **E**) copia o ataque selecionado pra cada nota da voz do ímã — bumbo, caixa, melodia ou a grade — nos próximos 2 compassos. Na melodia, a **posição segue a altura da nota**.
- No jogo, a borda da caixa e o equalizador pulam no **bumbo e na caixa de verdade** da música (sem bateria, fica só um respiro na batida).

### Áudio (mesmo estilo, mais acabamento)
- Estéreo leve (arpejo e eco pros lados; bumbo, baixo e melodia no meio), melodia em duas camadas levemente desafinadas, clique no ataque do bumbo, arpejo e baixo "respirando" a cada bumbo e um master que corta o grave inútil e amacia o chiado no alto-falante do celular. Som próprio pro chefe derrotado.

### Editor e solver
- Eventos novos na paleta: SERRA, BLOCO, ZONA, TELEPORTE, LABIRINTO, CÂMERA e CHEFE; a CAIXA ganhou ANDA ←→ / ↑↓ e FORMA.
- O solver entende tudo isso: serra, bloco caindo e pousado, zonas (com a média de velocidade), teleporte, forma da caixa e o labirinto (varrendo o deslize inteiro de cada passo). As 3 fases oficiais continuam **PROVADAS**.

### Correções
- Parado em cima do portal de saída, a alma ficava indo e voltando (B28).

## 0.8.0-dev — Overhaul, Sessão 7: modos da alma (17/11/2026)

### Modos da alma (trocados por portais no meio da fase)
- **Gravidade**: a alma cai e pula (↑, W, Espaço ou um toque na tela; segurando, pula de novo ao cair). O dedo arrastando anda pros lados. Pode cair pra cima. **Plataformas** surgem na caixa (dá pra subir atravessando por baixo e ficar em cima).
- **Trilhos**: presa em 3 a 5 linhas; ↑/↓ ou arrastar o dedo na vertical troca de linha, deslizando.
- **Escudo**: a alma fica no centro e um escudo bloqueia o que vem do lado escolhido (setas, ou tocar no lado de onde vem o ataque).
- **Gelo**: desliza com inércia e quica nas paredes.
- **Mini**: a alma encolhe (hitbox menor) e fica mais rápida.
- Antes de trocar de modo, o ícone do modo novo pisca no alto da caixa.
- No editor: eventos **PORTAL** e **PLATAFORMA**.

### Solver
- **Busca com a física de verdade** pra provar fases com gravidade, gelo, trilhos ou escudo: vários candidatos andando juntos no tempo, os mais seguros ficam, e a sequência de comandos achada é rejogada no jogo de verdade. O editor usa ela na verificação; no debug, S assiste.

### Correções
- Um toque ou uma tecla rápidos (começando e terminando entre dois frames) se perdiam; com os modos novos isso fazia o pulo ou a troca de trilho não acontecer (B27).

## 0.7.0-dev — Overhaul, Sessão 6: fim da Etapa 1 (17/11/2026)

### Solver novo
- Passo de 1/60 s numa grade centrada; a alma precisa estar a salvo durante o passo **inteiro** (antes dava pra "escapar no último instante" entre dois passos, o que no jogo de verdade mata); cada perigo é conferido também no último instante em que está ativo.
- **Prova construtiva**: o solver refaz um caminho que sobrevive e joga a fase seguindo ele na simulação de verdade. As 3 fases oficiais estão **PROVADAS** (teste automático e `verificar-fases`).
- Debug: **S** assiste o solver jogando a fase.

### Estresse e fuzzing
- 500 restarts seguidos: +0,5 MB de memória, música×jogo ~3 ms, nenhuma nota atrasada.
- Modo infinito por 30 minutos de jogo (24 voltas, entradas malucas): nenhum erro, nenhum NaN (`tools/estresse-infinito.js`).
- Fuzzing do editor (4.500 operações aleatórias) e um "macaco" apertando tudo em todas as telas (2.000+ ações): nenhum erro.
- Sondas novas: sem internet (zero pedidos de rede depois de carregar) e armazenamento cheio (o jogo segue e avisa).

### Painel F3
- **F3** abre o painel de debug em qualquer tela (sem `?debug=1`): fps, pior frame, %, projéteis/pool, partículas, **áudio × jogo**, latência; botões e teclas de pular %, hitbox, câmera lenta, invencível, bot e solver. Fechar desliga as trapaças.

### Correções
- Paredes matavam 1 px antes de encostar no desenho (B25).
- Editor: setinha do centro das paredes virava NaN depois de trocar de modo (B26).

## 0.6.0-dev — Overhaul, Sessão 5: treino, infinito, inglês, perfil (17/11/2026)

### Modos
- **TREINO** (botão ao lado do JOGAR): C ou a bandeira marca um checkpoint (o tempo e onde a alma está); cada morte recomeça dele; V tira o último. Nada conta (recorde, tentativas, moedas, missões, mapa de mortes).
- **INFINITO**: a música (Correnteza) toca em loop e cada volta gera um trecho novo, um pouco mais difícil (nível sobe por 6 voltas). Nada cruza a virada, a alma continua de onde está. O recorde é o tempo aguentado. Os trechos são gerados por semente e o solver prova que são possíveis.
- **Demônios** só abrem com estrelas (20★); o cartão mostra o cadeado e quantas faltam.

### Perfil (só visual)
- Em VISUAL › PERFIL: **nick** (com filtro de palavrão), **efeito do nick** (cor, degradê, onda, brilho, arco-íris, faíscas), **emblema** (cada conquista vira um) e **moldura** (bronze, prata, ouro, arco-íris, fogo, liberadas por marcos).

### Inglês
- O jogo inteiro em inglês. Escolhe sozinho pelo idioma do navegador (português → PT, o resto → EN) e troca nas configurações (botão no canto).

### Técnico
- Save v4 (perfil, recorde do infinito, idioma) com migração da v3.
- `infinito.js` (gerador puro), `textos-en.js`; teste confere o inglês chave por chave e os {marcadores}.

### Correções
- Música em loop: antes da 1ª nota a posição "dava a volta" pro fim (B23).
- Rótulo "EFEITOS" das configurações tinha virado um grupo de textos (B24).

## 0.5.0-dev — Overhaul, Sessão 4: progressão (17/11/2026)

### Moedas e loja (só visual!)
- **Moedas comuns**: 1 por raspão, 1 por % novo de recorde, e pela vitória (1ª vez: 40 no Fácil até 300 no Demônio; de novo: 10). Só nas fases oficiais e sem debug (fase criada não vira fazenda de moedas).
- Quem já jogava ganha na hora as moedas do que já tinha feito (recordes, vitórias, raspões).
- **VISUAL** (guarda-roupa + loja + coleção): a alma montada em camadas — 4 corpos, 4 padrões, 4 olhos, 5 bocas, 7 coisas na cabeça, 5 extras e 4 rastros — e cor livre em cada camada (16 cores; rosa não pode no corpo porque rosa é perigo). Prova antes de comprar; o que falta aparece como silhueta com cadeado.
- A alma nova aparece no jogo, com o rastro escolhido (normal, bolhas, faíscas, arco-íris). A hitbox é a mesma pra todo mundo.

### Missões e conquistas
- **MISSÕES**: 3 do dia e 2 da semana (iguais pra todo mundo no mesmo dia, trocam sozinhas na virada), com recompensa em moedas.
- **16 conquistas** com moedas e peças raras (coroa, antena, xadrez, estrela, faíscas, arco-íris). Aviso no topo da tela quando libera; quem já tinha feito ganha na hora.

### Técnico
- Save v3 com migração da v2 (testada: nada se perde).
- `progresso.js` (economia, missões, conquistas, loja: puro, com testes) e `profile.js` (telas VISUAL e MISSÕES).

## 0.4.0-dev — Overhaul, Sessão 3: verificar, compartilhar, filtro (17/11/2026)

### Fases criadas
- **Verificar vencendo:** pra compartilhar, o criador vence a própria fase **do começo** no teste (o selo ✓/? ao lado do nome testa do começo). Depois da vitória, o **solver** confere sozinho se dá pra passar no teclado; se não der, mostra a batida do problema.
- Mexeu em algo que muda o jogo (eventos, música, dificuldade), a verificação cai e precisa vencer de novo. Mudar o nome não tira.
- **Código curto pra compartilhar** (`DG1Z.…`): a fase inteira compactada, com soma de verificação. Botão COPIAR. Uma fase pequena dá ~150 caracteres.
- **Importar código** em Minhas Fases: código cortado, de versão mais nova, estragado ou malicioso (bomba de compactação, campos absurdos) dá um aviso claro e não importa nada.
- **Filtro de palavrão** nos nomes de fase (pega P0RR4, P.U.T.A, MEEERDA...; não pega COMPUTADOR, TEMPORADA, PORTA...). Nome de código importado com palavrão vira "FASE IMPORTADA".
- **Jogar** as fases criadas direto de Minhas Fases (recorde e tentativas contam; estrela é só das oficiais). Sair ou vencer volta pra Minhas Fases.

### Técnico
- `solver.js`: o analisador saiu do `debug.js` e roda aos poucos (o editor confere sem travar a tela). Paredes andando 9× mais rápido (Prensa: 29 s → 3 s, mesmo resultado).
- `codigo.js` (código de compartilhar) e `filtro.js` (palavrão), com testes.

### Correções
- Evento com tipo "__proto__", "constructor" ou "toString" passava pelo validador (B22).

## 0.3.0-dev — Overhaul, Sessão 2: editor (17/11/2026)

### Mecânicas novas (eventos de fase)
- **Caixa que encolhe/estica** (`caixa`), **gira** (`girar`), **escurece** com luz só em volta da alma (`escuro`), **controles invertidos** (`inverter`) e **alma espelhada** (`espelho`). Cada um com aviso antes de acontecer.
- Com a caixa girada ou os controles invertidos, teclado e arrasto continuam fazendo sentido na tela.
- O analisador de fases e os bots entendem os modificadores (toda fase continua provadamente possível).
- Laboratório (`?debug=1`) ganhou um trecho com todos os modificadores; teste de navegador em `tools/navegador/modificadores.js`.

### Editor de fases
- Botão **CRIAR** na lista de fases → **Minhas fases** (nova, editar, duplicar, apagar com "trazer de volta").
- **Linha do tempo em batidas** com a faixa da música: seções (intro, verso, refrão…), bumbo, caixa e melodia desenhados, pra encaixar os ataques nas notas.
- **Ímã**: prende na grade (1/4, 1/2, batida), nas notas da música (bumbo, caixa, melodia) ou solto.
- **Paleta** com os 8 ataques e os 5 modificadores; **inspetor** com todos os campos (setinhas, opções, listas de posições); tocar na **prévia** posiciona o ataque.
- **Prévia da caixa** no ponto exato do cursor, com o mesmo motor e o mesmo desenho do jogo (avisos, giro, escuro, espelho).
- **Tocar** com a música (os sons dos ataques junto), **testar daqui** (cada morte recomeça do mesmo ponto; não mexe no save do jogo) e voltar pro editor.
- **Desfazer/refazer** (Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y), copiar/colar/duplicar (Ctrl+C, Ctrl+V, Ctrl+D), atalhos de teclado.
- **Salva sozinho** a cada mudança, numa chave própria (`dodge.criadas`) com versão, backup, cópia de segurança se estragar, mescla entre abas e lixeira.
- Propriedades: nome (caixa de texto que abre o teclado no celular), música e dificuldade sugerida.

### Correções
- Paredes com "centro" em lista ficavam invisíveis e sem colisão (B21).

## 0.2.0-dev — Overhaul, Sessão 1: fundação (17/11/2026)

### Jogando
- **Mouse:** arrastar a bolinha agora é 1:1 com o cursor e não sai mais de sincronia, mesmo em puxões rápidos ou saindo da janela (B20).
- Morrer no instante final da fase agora conta como vitória (B01).
- O % da morte é o do instante exato da colisão (B09).
- Se o som parar (ligação no iPhone, navegador bloqueando), o jogo pausa e pede um toque em vez de congelar (B02).
- Pausar na tela de morte (Esc, P ou o ícone) abre a pausa; "continuar" começa a próxima tentativa (B11).
- Fase nova não começa mais pausada depois de trocar de aba (B05).
- Trocar de dedo no meio do arrasto continua movendo a alma (B12).
- 2000 projéteis na tela a 60 fps num celular lento (antes: 32 fps) (B07).
- Nenhum ataque some em silêncio, qualquer que seja a quantidade (B06).
- Teleguiadas fazem o mesmo caminho em qualquer fps (B13).

### Save
- Save novo (v2) com migração automática do anterior: nada se perde e o save antigo fica guardado como cópia.
- Backup automático; um save corrompido é guardado à parte e o jogo recupera do backup (B03).
- Recorde e vitória gravam na hora; fechar a página grava o que estiver pendente (B04).
- Duas abas abertas: o progresso das duas é mesclado (B16).

### Erros
- Captura global de erros: qualquer erro mostra um aviso discreto e entra num registro copiável em Configurações › Registro de erros.
- Um erro no meio do desenho não deixa mais a tela torta (B19).

### Técnico
- `sim.js`: a simulação pura de uma tentativa (sem canvas), usada pelo jogo, pelos bots e pelos testes.
- `render.js`: o desenho dos ataques saiu do `patterns.js`, que ficou só com lógica.
- `erros.js`: captura global de erros.
- Validador de fases com limites (`CONFIG.limites`): fase ou código malicioso não trava o jogo (B08).
- Testes automáticos com `node --test` (24 testes) e testes de navegador em `tools/navegador/`.

## 0.1.0 — Fase 1 (16/11/2026)
- Núcleo jogável: caixa, alma, 7 padrões de ataque, raspão, moedas secretas, morte com %, restart em 0,4 s, vitória.
- 3 fases (Despertar, Correnteza, Prensa) com 3 músicas chiptune + música de menu.
- Telas: título, lista de fases, pausa, vitória, configurações, calibração do áudio.
- Modo debug (`?debug=1`), mapa de mortes, verificador de fases.
- Publicado no GitHub Pages.
