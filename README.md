# DODGE

**Dodge everything. On the beat.** A neon rhythm-dodge game: every attack lands on the music. One hit and you're out — restart is instant.

▶ **Jogar:** https://l30tl.github.io/DODGE/ (PC e celular)

## Como jogar
- **PC:** setas ou WASD movem (8 direções). **Espaço/Shift** = dash (rápido e invencível por um instante). **R** reinicia, **Esc/P** pausa.
- **Celular (deitado):** polegar esquerdo em qualquer lugar = joystick; polegar direito = dash.
- Todo ataque pisca antes de acontecer. A barra no topo mostra o % e a marca amarela do seu recorde.
- **Prática:** checkpoint automático em cada parte da música (barra verde). Pra completar a fase de verdade, vença no modo normal.

## Fases
| Fase | Dificuldade | BPM | Novidade |
|---|---|---|---|
| First Pulse | Easy | 110 | laser, chuva de blocos, dash |
| Neon Rain | Normal | 128 | anéis, paredes com abertura, pulso |
| Overclock | Hard | 150 | braço giratório, orbe teleguiado, arena encolhendo |

Todas provadas vencíveis (sem dash) por um solver, do começo e de cada checkpoint.

## Rodar localmente
```bash
python3 -m http.server 8000
```
Abra http://localhost:8000. O jogo inteiro é o `index.html` (JavaScript puro + Canvas 2D + Web Audio, nenhum arquivo externo).

A versão clássica (pixel art, com editor de fases) continua em [`classico/`](classico/).

Detalhes em [DESIGN.md](DESIGN.md), [CHANGELOG.md](CHANGELOG.md) e [CLAUDE.md](CLAUDE.md).
