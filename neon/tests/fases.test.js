// As 3 fases são vencíveis SEM dash: do começo (fase inteira) e de cada checkpoint da prática (até o próximo),
// com o caminho do solver jogado no engine de verdade.
const test = require('node:test');
const assert = require('node:assert');
const { carregarJogo } = require('./jogo.js');
const D = carregarJogo();
for (const L of D.LEVELS) {
  test(`${L.name}: provada do começo e de cada checkpoint`, { timeout: 300000 }, () => {
    const C = D.Engine.compile(L);
    C.checkpoints.forEach((from, i) => {
      const until = i ? C.checkpoints[i + 1] || C.duration : C.duration;
      const r = D.Solver.prove(C, { from, until });
      assert.ok(r.ok, `${L.id} a partir da batida ${L.checkpoints[i]}: ${r.failT !== undefined ? 'grade falhou em ' + (r.failT / C.spb).toFixed(2) : 'morreu em ' + ((r.deathT || 0) / C.spb).toFixed(2)}`);
    });
  });
}
