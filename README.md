# DODGE

Você é uma alma presa numa caixa. Os ataques caem **no ritmo da música**. Um toque e já era — mas o restart é instantâneo.

▶ **Jogar:** https://l30tl.github.io/DODGE/ (funciona no PC e no celular)

## Como jogar
- **PC:** setas ou WASD. `Esc`/`P` pausa, `R` reinicia.
- **Celular:** arraste o dedo em qualquer lugar da tela — a alma copia o movimento. Jogue com o celular deitado.
- Todo ataque avisa antes de acontecer. Passar raspando conta como **RASPOU!**
- Cada fase tem 3 moedas secretas em lugares perigosos (só valem se você vencer).

## Mundo 1 — Caixa
| # | Fase | Dificuldade | Novidade |
|---|---|---|---|
| 1-1 | Despertar | Fácil ★ | chuva (a caixa acorda) |
| 1-2 | Faísca | Fácil ★ | anéis que estouram |
| 1-3 | Correnteza | Normal ★★ | lasers (a caixa balança na correnteza) |
| 1-4 | Maré | Fácil ★ (respiro) | ondas; a caixa vira bolha |
| 1-5 | Prensa | Normal ★★ | paredes (a caixa é prensada) |
| 1-6 | Guardião | Normal ★★ — **chefe** | tudo junto, contra o chefe |

Cada fase tem música chiptune própria e os ataques caem nas notas dela. Todas são provadas vencíveis por um solver, e as moedas secretas também.

## Crie as suas
Toque em **CRIAR** na tela de fases: linha do tempo com a música, ataques que grudam nas batidas e nas notas, teste de qualquer ponto, e um código curto pra compartilhar depois de vencer a sua fase do começo.

## Rodar localmente
```bash
python3 -m http.server 8000
```
Abra http://localhost:8000 — ou http://localhost:8000/?debug=1 para o modo debug.

Feito em HTML5 Canvas + JavaScript puro, com músicas chiptune geradas pela Web Audio API. Detalhes do projeto em [DESIGN.md](DESIGN.md) e [CLAUDE.md](CLAUDE.md).
