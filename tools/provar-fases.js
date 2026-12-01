// Prova que cada fase é vencível SEM dash: do começo e de cada checkpoint da prática (saindo do centro).
// Mostra o aperto (menor área alcançável) por batida.  Uso: node tools/provar-fases.js [id da fase]
const { carregarJogo } = require('../tests/jogo.js');
const D = carregarJogo();
const so = process.argv[2];
let falhas = 0;
for (const L of D.LEVELS) {
  if (so && L.id !== so) continue;
  const C = D.Engine.compile(L), t0 = Date.now();
  console.log(`\n${L.name} (${L.difficulty}) — ${L.bpm} BPM, ${C.duration.toFixed(1)} s, ${C.specs.length} perigos${C.warns.length ? ', AVISOS: ' + C.warns.join('; ') : ''}`);
  for (let i = 0; i < C.checkpoints.length; i++) {
    // do começo: a fase inteira; de cada checkpoint: até o próximo (dali a prática renasce no seguinte)
    const from = C.checkpoints[i], until = i ? C.checkpoints[i + 1] || C.duration : C.duration, r = D.Solver.prove(C, { from, until });
    const g = r.grid, onde = from ? `checkpoint ${i} (batidas ${L.checkpoints[i]}–${L.checkpoints[i + 1] || L.length})` : 'começo (fase inteira)';
    if (r.ok) console.log(`  ${onde.padEnd(34)} PROVADA (${r.method})  área mínima ${(g.minArea * 100).toFixed(0)}% na batida ${(g.tMin / C.spb).toFixed(1)}`);
    else { falhas++; console.log(`  ${onde.padEnd(34)} FALHOU ${r.failT !== undefined ? 'na grade em ' + (r.failT / C.spb).toFixed(2) : 'no engine em ' + ((r.deathT || 0) / C.spb).toFixed(2)} (batida)`); }
    if (i === 0 && g && g.perBeat && process.env.DETALHE) {
      let linha = '';
      for (let b = 0; b < L.length; b++) linha += ' ░▒▓█'[Math.min(4, Math.floor((1 - g.perBeat[b]) * 5))];
      console.log('  aperto por batida (espaço = folgado, █ = apertado):\n  ' + linha);
    }
  }
  console.log(`  ${Date.now() - t0} ms`);
}
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTODAS PROVADAS');
process.exit(falhas ? 1 : 0);
