// Carrega o jogo (o <script> do index.html) no Node, sem tela nem som: devolve o objeto DODGE.
const fs = require('fs'), path = require('path'), vm = require('vm');
function carregarJogo() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('index.html sem <script>');
  const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, Float32Array, Uint8Array, Uint32Array, Error, isFinite, String, Number,
    setTimeout, clearTimeout, performance: { now: () => Number(process.hrtime.bigint() / 1000n) / 1000 } };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(m[1], ctx, { filename: 'index.html' });
  return ctx.DODGE;
}
module.exports = { carregarJogo };
