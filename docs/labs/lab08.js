/* ===== Lab 08 interactivity ===== */

const SVG_NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
  if (parent) parent.appendChild(e);
  return e;
}
function txt(parent, x, y, s, cls = 'tick', anchor = 'start', extra = {}) {
  const t = el('text', { x, y, class: cls, 'text-anchor': anchor, ...extra }, parent);
  t.textContent = s;
  return t;
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f3 = (v) => v.toFixed(3), f4 = (v) => v.toFixed(4);
function pills(box, items, cur, onPick) {
  box.innerHTML = '';
  items.forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'strat-btn' + (k === cur ? ' active' : ''); b.textContent = label; b.dataset.k = k;
    b.addEventListener('click', () => { box.querySelectorAll('.strat-btn').forEach(x => x.classList.toggle('active', x === b)); onPick(k); });
    box.appendChild(b);
  });
}
function mathIn(node) { if (typeof window !== 'undefined' && window.renderMathInElement) renderMathInElement(node, { delimiters: [{ left: '\\(', right: '\\)', display: false }], throwOnError: false }); }
function frac(n, d) { const g = (a, b) => (b ? g(b, a % b) : a), k = g(n, d) || 1; return d / k === 1 ? String(n / k) : `${n / k}/${d / k}`; }


/* ====================== n-gram models (pure) ====================== */
function bigramModel(lines) {
  const S = lines.map(l => l.trim()).filter(Boolean).map(l => ['[s]', ...l.split(/\s+/).filter(w => w !== '[s]' && w !== '[/s]'), '[/s]']);
  const bi = new Map(), hist = new Map(), next = new Set(), H = new Set();
  S.forEach(s => { for (let i = 0; i + 1 < s.length; i++) { const k = s[i] + '\u0001' + s[i + 1]; bi.set(k, (bi.get(k) || 0) + 1); hist.set(s[i], (hist.get(s[i]) || 0) + 1); next.add(s[i + 1]); H.add(s[i]); } });
  const order = (a, b) => (a === '[s]' ? -1 : b === '[s]' ? 1 : a === '[/s]' ? 1 : b === '[/s]' ? -1 : 0);
  const firstSeen = []; S.forEach(s => s.forEach(w => { if (!firstSeen.includes(w)) firstSeen.push(w); }));
  const V = firstSeen.filter(w => next.has(w)).sort(order), rows = firstSeen.filter(w => H.has(w)).sort(order);
  return { S, bi, hist, V, rows, count: (a, b) => bi.get(a + '\u0001' + b) || 0 };
}
// returns [numerator, denominator] so fractions can be shown exactly
function bigramProb(M, a, b, mode, beta = 0.5) {
  const c = M.count(a, b), h = M.hist.get(a) || 0, V = M.V.length;
  if (mode === 'mle') return [c, h];
  if (mode === 'lap') return [c + 1, h + V];
  return [c + beta, h + beta * V];
}
function goodTuring(counts) {
  const N = counts.reduce((s, [, c]) => s + c, 0), Nc = new Map();
  counts.forEach(([, c]) => Nc.set(c, (Nc.get(c) || 0) + 1));
  return { N, Nc, unseen: (Nc.get(1) || 0) / N, rows: counts.map(([n, c]) => { const cs = (c + 1) * (Nc.get(c + 1) || 0) / Nc.get(c); return { n, c, nc: Nc.get(c), nc1: Nc.get(c + 1) || 0, cs, p: cs / N }; }) };
}

if (typeof module !== 'undefined') module.exports = { bigramModel, bigramProb, goodTuring };
if (typeof document !== 'undefined') {

/* ---------- math ---------- */
function initMath() {
  if (!window.renderMathInElement) return;
  renderMathInElement(document.body, {
    delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
    throwOnError: false,
  });
}

/* ---------- hero: words drawn at the size of their probability ---------- */
function initHero() {
  const svg = document.getElementById('lm-hero-bg'), r = rng(7);
  const W = ['P(w|d)', 'P(q|d)', 'λ', 'the', 'of', 'I', 'want', 'sugar', 'coffee', 'Sam', 'am', 'bigram', 'perplexity', 'smoothing', 'trout', 'carp', 'wing', 'drag', 'flow', 'n-gram'];
  for (let i = 0; i < 34; i++) {
    const w = W[i % W.length], s = 14 + Math.pow(r(), 2.2) * 46;
    txt(svg, r() * 1200, 25 + r() * 270, w, 'hw' + (r() < 0.3 ? ' b' : r() < 0.5 ? ' c' : ''), 'middle', { 'font-size': s.toFixed(0) });
  }
}

/* ---------- Part II: bigram playground ---------- */
function initBigram() {
  const T = document.getElementById('bg-train'), X = document.getElementById('bg-test'), mat = document.getElementById('bg-mat'), out = document.getElementById('bg-out'), Bs = document.getElementById('bg-beta');
  T.value = 'I am Sam\nSam I am\nSam I like\nSam I do like\ndo I like Sam';
  X.value = 'I do like Sam';
  let mode = 'mle', row = 'Sam';
  pills(document.getElementById('bg-sm'), [['mle', 'MLE'], ['lap', 'Laplace (add-1)'], ['beta', 'add-β']], mode, (k) => { mode = k; document.getElementById('bg-beta-row').classList.toggle('show', k === 'beta'); render(); });
  const fmt = (p) => mode === 'beta' ? (p[1] ? f3(p[0] / p[1]) : '–') : (p[1] ? frac(p[0], p[1]) : '–');
  function render() {
    const M = bigramModel(T.value.split('\n')), beta = +Bs.value;
    document.getElementById('bg-beta-val').textContent = beta;
    if (!M.rows.includes(row)) row = M.rows[1] || M.rows[0];
    mat.innerHTML = `<thead><tr><th>after ↓ · next →</th>${M.V.map(w => `<th>${esc(w)}</th>`).join('')}<th>c(prev)</th></tr></thead><tbody>` +
      M.rows.map(a => `<tr class="${a === row ? 'sel' : ''}" data-r="${esc(a)}"><th>${esc(a)}</th>${M.V.map(b => { const c = M.count(a, b); return `<td class="${c ? 'nz' : ''}" title="P(${esc(b)}|${esc(a)}) = ${fmt(bigramProb(M, a, b, mode, beta))}">${c}</td>`; }).join('')}<td class="h">${M.hist.get(a)}</td></tr>`).join('') + '</tbody>';
    mat.querySelectorAll('tbody tr').forEach(tr => tr.addEventListener('click', () => { row = tr.dataset.r; render(); }));
    const dist = M.V.map(b => { const p = bigramProb(M, row, b, mode, beta); return [b, p, p[0] / p[1]]; }).sort((x, y) => y[2] - x[2]);
    const best = dist.filter(d => Math.abs(d[2] - dist[0][2]) < 1e-12).map(d => d[0]);
    let toks = X.value.trim().split(/\s+/).filter(Boolean); if (toks[0] !== '[s]') toks = ['[s]', ...toks];
    let lp = 0, zero = false; const fac = [];
    for (let i = 1; i < toks.length; i++) { const p = bigramProb(M, toks[i - 1], toks[i], mode, beta); const v = p[1] ? p[0] / p[1] : 0; fac.push(`P(${esc(toks[i])}|${esc(toks[i - 1])}) = ${fmt(p)}`); if (v <= 0) zero = true; else lp += Math.log(v); }
    const n = toks.length - 1;
    out.innerHTML = `<p class="al-h">Next word after <b>${esc(row)}</b> <span>${{ mle: 'MLE', lap: 'Laplace', beta: 'add-β = ' + beta }[mode]}</span></p><p>${dist.map(([b, p]) => `<span class="chip${best.includes(b) ? ' cur' : ''}">${esc(b)} ${fmt(p)}</span>`).join(' ')}</p>` +
      `<p class="note">Click a row of the table to change the word. Most probable: <b>${best.map(esc).join(' or ')}</b>.</p>` +
      `<p class="al-h" style="margin-top:0.8rem;">Score: <code>${esc(toks.join(' '))}</code></p><p>${fac.join(' · ')}</p>` +
      (zero ? `<p class="big">P = <b>0</b>: an unseen bigram. Try Laplace.</p>` : `<p class="big">P = <b>${Math.exp(lp).toPrecision(4)}</b>, log P = ${f4(lp)}, perplexity \\(= P^{-1/${n}} =\\) <b>${Math.exp(-lp / n).toFixed(3)}</b></p>`);
    mathIn(out);
  }
  [T, X].forEach(e => e.addEventListener('input', render));
  Bs.addEventListener('input', render);
  render();
}

/* ---------- Part II: perplexity slider ---------- */
function initPerplexity() {
  const P = document.getElementById('pp-p'); if (!P) return;
  function render() {
    const p = +P.value / 100, pp = 1 / p, t = pp.toFixed(2).replace(/\.?0+$/, '');
    document.getElementById('pp-p-val').textContent = P.value + '%';
    document.getElementById('pp-val').textContent = t;
    document.getElementById('pp-say').textContent = pp === 1 ? 'A perfect prediction: no uncertainty at all.' : `Equivalent to choosing between ${t} equally likely options.`;
  }
  P.addEventListener('input', render); render();
}

/* ---------- Part III: Good–Turing ---------- */
function initGoodTuring() {
  const inp = document.getElementById('gt-in'), out = document.getElementById('gt-out');
  const P = { fish: ['Fishing', 'carp:10, perch:3, whitefish:2, trout:1, salmon:1, eel:1'], afterI: ['After "I"', 'am:2, like:2, do:1'] };
  pills(document.getElementById('gt-pre'), Object.entries(P).map(([k, v]) => [k, v[0]]), 'fish', (k) => { inp.value = P[k][1]; render(); });
  inp.value = P.fish[1];
  function render() {
    const counts = inp.value.split(',').map(s => s.trim().split(':')).filter(p => p.length === 2 && +p[1] > 0).map(([n, c]) => [n.trim(), Math.round(+c)]);
    if (!counts.length) { out.innerHTML = '<p class="note">Type counts as name:count, separated by commas.</p>'; return; }
    const G = goodTuring(counts);
    out.innerHTML = `<p class="big">\\(N = ${G.N}\\), \\(N_1 = ${G.Nc.get(1) || 0}\\): \\(P(\\text{unseen}) = N_1 / N = ${frac(G.Nc.get(1) || 0, G.N)} \\approx ${f3(G.unseen)}\\)</p>` +
      `<div class="table-wrap"><table class="summary sc-small rr-num"><thead><tr><th>item</th><th>\\(c\\)</th><th>MLE \\(c/N\\)</th><th>\\(N_c\\)</th><th>\\(N_{c+1}\\)</th><th>\\(c^* = (c+1)N_{c+1}/N_c\\)</th><th>\\(P^* = c^*/N\\)</th></tr></thead><tbody>` +
      G.rows.map(r => `<tr><td><b>${esc(r.n)}</b></td><td>${r.c}</td><td>${frac(r.c, G.N)}</td><td>${r.nc}</td><td>${r.nc1}</td><td class="${r.cs === 0 ? 'gt-bad' : r.cs > r.c ? 'gt-bad' : ''}">${+r.cs.toFixed(3)}</td><td>${f3(r.p)}</td></tr>`).join('') + '</tbody></table></div>' +
      (G.rows.some(r => r.cs === 0) ? `<p class="note">❗ \\(c^* = 0\\) where no item occurs \\(c + 1\\) times: the "no word occurs \\(c+1\\) times" problem.</p>` : '') +
      (G.rows.some(r => r.cs > r.c) ? `<p class="note">❗ \\(c^* > c\\): with so little data the estimate is unreliable.</p>` : '');
    mathIn(out);
  }
  inp.addEventListener('input', render);
  render();
}

/* ---------- Part V: query likelihood on a toy collection ---------- */
function initQlToy() {
  const Q = document.getElementById('ql-q'), L = document.getElementById('ql-l'), box = document.getElementById('ql-docs'), out = document.getElementById('ql-out');
  const D = ['wing wing drag flow', 'wing wing flow', 'boundary layer flow over a flat plate', 'drag of a heated cylinder'];
  Q.value = 'wing drag';
  box.innerHTML = D.map((t, i) => `<label class="ql-d"><span>d${i + 1}</span><input class="ii-input" value="${esc(t)}" spellcheck="false" autocomplete="off" data-i="${i}"></label>`).join('');
  const inputs = [...box.querySelectorAll('input')];
  function render() {
    const lam = +L.value; document.getElementById('ql-l-val').textContent = lam.toFixed(2);
    const docs = inputs.map(x => x.value.toLowerCase().split(/\s+/).filter(Boolean)), all = docs.flat(), CL = all.length;
    const cc = new Map(); all.forEach(w => cc.set(w, (cc.get(w) || 0) + 1));
    const q = Q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = docs.map((d, i) => {
      const tf = new Map(); d.forEach(w => tf.set(w, (tf.get(w) || 0) + 1));
      let lp = 0; const cells = q.map(w => { const pd = d.length ? (tf.get(w) || 0) / d.length : 0, pc = (cc.get(w) || 0) / CL, p = (1 - lam) * pd + lam * pc; lp += Math.log(p); return { w, tf: tf.get(w) || 0, n: d.length, pd, pc, p }; });
      return { i, cells, lp };
    });
    const order = rows.slice().sort((a, b) => b.lp - a.lp || a.i - b.i), rank = new Map(order.map((r, k) => [r.i, k + 1]));
    out.innerHTML = `<div class="table-wrap"><table class="summary sc-small rr-num ql-table"><thead><tr><th>doc</th>${q.map(w => `<th>P(${esc(w)} | d)</th>`).join('')}<th>\\(\\log P(q \\mid d)\\)</th><th>\\(P(q \\mid d)\\)</th><th>rank</th></tr></thead><tbody>` +
      rows.map(r => `<tr class="${rank.get(r.i) === 1 && isFinite(r.lp) ? 'top' : ''}"><td><b>d${r.i + 1}</b></td>${r.cells.map(c => `<td class="${c.p === 0 ? 'z' : ''}"><span class="ql-f">${lam < 1 ? `${+(1 - lam).toFixed(2)}·${c.tf}/${c.n}` : ''}${lam > 0 && lam < 1 ? ' + ' : ''}${lam > 0 ? `${+lam.toFixed(2)}·${cc.get(c.w) || 0}/${CL}` : ''}</span> = ${f4(c.p)}</td>`).join('')}<td>${isFinite(r.lp) ? f3(r.lp) : '−∞'}</td><td>${isFinite(r.lp) ? Math.exp(r.lp).toPrecision(3) : '0'}</td><td>${isFinite(r.lp) ? rank.get(r.i) : '–'}</td></tr>`).join('') + '</tbody></table></div>' +
      `<p class="note">Each cell: \\((1-\\lambda)\\cdot tf/|d| + \\lambda \\cdot tf_C/|C|\\), with \\(|C| = ${CL}\\) tokens. ${lam === 0 ? '❗ At \\(\\lambda = 0\\) this is plain maximum likelihood: a document missing any query word gets probability 0.' : q.some(w => !cc.get(w)) ? '❗ A query word that occurs in no document still gets probability 0 everywhere: smoothing with the collection cannot help.' : 'Every document now has a non-zero probability.'}</p>`;
    mathIn(out);
  }
  [Q, ...inputs].forEach(x => x.addEventListener('input', render));
  L.addEventListener('input', render);
  render();
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initMath();
  initHero();
  initBigram();
  initPerplexity();
  initGoodTuring();
  initQlToy();
});

}
