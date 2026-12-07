/* ===== Lab 07 interactivity ===== */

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


/* ====================== toy collection (Part III, invented) ====================== */
const TOY = [
  ['D1', 'automobile maintenance manual'],
  ['D2', 'how to fix car brakes: a maintenance guide'],
  ['D3', 'vehicle servicing and engine maintenance'],
  ['D4', 'car prices drop this summer'],
  ['D5', 'therapy for myocardial infarction'],
  ['D6', 'emergency care after a heart attack'],
  ['D7', 'panic attack treatment options'],
  ['D8', 'jaguar cars: engine power and top speed'],
  ['D9', 'how fast can a jaguar run? big cat hunting speed'],
  ['D10', 'the jaguar: speed and strength of a big cat'],
  ['D11', 'python memory management and garbage collection'],
  ['D12', 'the reticulated python is the longest snake'],
  ['D13', 'computer memory upgrade guide'],
];
const words = (s) => s.toLowerCase().match(/[a-z]+/g) || [];
const TOY_STOP = new Set(['a', 'after', 'and', 'can', 'for', 'how', 'is', 'of', 'the', 'this', 'to']);


if (typeof module !== 'undefined') module.exports = { TOY, words };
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
  const W = ['jaguar', 'car', 'animal', 'automobile', 'repair', 'maintenance', 'Rocchio', 'α', 'β', 'γ', 'drift', 'wing', 'drag', 'airfoil', 'query', 'relevant', 'feedback', 'synonym', 'BM25', 'Elasticsearch'];
  for (let i = 0; i < 34; i++) {
    const w = W[i % W.length], s = 14 + Math.pow(r(), 2.2) * 46;
    txt(svg, r() * 1200, 25 + r() * 270, w, 'hw' + (r() < 0.3 ? ' b' : r() < 0.5 ? ' c' : ''), 'middle', { 'font-size': s.toFixed(0) });
  }
}

/* ---------- Part III: Rocchio in two dimensions ---------- */
function initRocchio2D() {
  const D = [['R1', 0.5, 0.8, 'r'], ['R2', 0.7, 0.8, 'r'], ['N1', 0.0, 0.95, 'n'], ['N2', 0.2, 0.85, 'n'], ['d5', 0.9, 0.3, ''], ['d6', 0.85, 0.6, ''], ['d7', 0.35, 0.3, ''], ['d8', 0.95, 0.1, ''], ['d9', 0.55, 0.45, ''], ['d10', 0.4, 1.0, '']];
  const lab = D.map(d => d[3]);
  const q0 = [1, 0], svg = document.getElementById('ro-svg'), out = document.getElementById('ro-out');
  const S = ['a', 'b', 'g'].map(k => document.getElementById('ro-' + k));
  function centroid(k) { const xs = D.filter((_, i) => lab[i] === k); return xs.length ? [xs.reduce((s, d) => s + d[1], 0) / xs.length, xs.reduce((s, d) => s + d[2], 0) / xs.length] : null; }
  const cos = (a, b) => { const n = Math.hypot(...a) * Math.hypot(...b); return n ? (a[0] * b[0] + a[1] * b[1]) / n : 0; };
  function render() {
    const [a, b, g] = S.map(s => +s.value);
    ['a', 'b', 'g'].forEach((k, i) => { document.getElementById(`ro-${k}-val`).textContent = +S[i].value; });
    const cr = centroid('r'), cn = centroid('n');
    const raw = [0, 1].map(j => a * q0[j] + (cr ? b * cr[j] : 0) - (cn ? g * cn[j] : 0)), qn = raw.map(v => Math.max(0, v));
    svg.innerHTML = '';
    const L = 42, T = 14, P = 290, sc = P / 1.5, X = (v) => L + v * sc, Y = (v) => T + P - v * sc;
    const defs = el('defs', {}, svg);
    [['ro-ah', 'ro-ahf'], ['ro-ah2', 'ro-ahf2']].forEach(([id, c]) => { const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs); el('path', { d: 'M0,0 L10,5 L0,10 z', class: c }, m); });
    [0, 0.5, 1, 1.5].forEach(v => { el('line', { x1: X(0), x2: X(1.5), y1: Y(v), y2: Y(v), class: 'grid-line' }, svg); el('line', { x1: X(v), x2: X(v), y1: Y(0), y2: Y(1.5), class: 'grid-line' }, svg); txt(svg, X(v), Y(0) + 16, v, 'tick', 'middle'); txt(svg, X(0) - 6, Y(v) + 4, v, 'tick', 'end'); });
    txt(svg, X(1.5), Y(0) + 32, 'term 1 →', 'tick', 'end'); txt(svg, X(0) + 4, Y(1.5) - 2, '↑ term 2', 'tick');
    if (cr) { el('path', { d: `M${X(cr[0]) - 6},${Y(cr[1])} h12 M${X(cr[0])},${Y(cr[1]) - 6} v12`, class: 'ro-c r' }, svg); txt(svg, X(cr[0]) + 4, Y(cr[1]) + 20, 'relevant centroid', 'ro-cl r'); }
    if (cn) { el('path', { d: `M${X(cn[0]) - 6},${Y(cn[1])} h12 M${X(cn[0])},${Y(cn[1]) - 6} v12`, class: 'ro-c n' }, svg); txt(svg, X(cn[0]) - 4, Y(1.2), 'non-relevant centroid', 'ro-cl n'); }
    el('line', { x1: X(0), y1: Y(0), x2: X(q0[0]), y2: Y(q0[1]), class: 'ro-q', 'marker-end': 'url(#ro-ah)' }, svg);
    txt(svg, X(0.62), Y(0) - 7, 'q old', 'ro-ql', 'middle');
    const nq = Math.hypot(...qn), s1 = nq > 1.45 ? 1.45 / nq : 1;
    el('line', { x1: X(0), y1: Y(0), x2: X(qn[0] * s1), y2: Y(qn[1] * s1), class: 'ro-qn', 'marker-end': 'url(#ro-ah2)' }, svg);
    txt(svg, X(qn[0] * s1) + 6, Y(qn[1] * s1) - 4, 'q new', 'ro-ql n');
    D.forEach(([n, x, y], i) => {
      const g2 = el('g', { class: 'ro-d ' + (lab[i] || 'u'), tabindex: 0, role: 'button', 'aria-label': n }, svg);
      el('circle', { cx: X(x), cy: Y(y), r: 9 }, g2); txt(g2, X(x), Y(y) - 13, n, 'ro-dl', 'middle');
      const cyc = () => { lab[i] = lab[i] === 'r' ? 'n' : lab[i] === 'n' ? '' : 'r'; render(); };
      g2.addEventListener('click', cyc); g2.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cyc(); } });
    });
    const v = (p) => `[${p.map(x => +x.toFixed(3)).join(', ')}]`;
    const before = D.map(d => [d[0], cos(q0, [d[1], d[2]])]).sort((x, y) => y[1] - x[1]).map(x => x[0]);
    const after = D.map(d => [d[0], cos(qn, [d[1], d[2]])]).sort((x, y) => y[1] - x[1]);
    const tag = (n) => { const i = D.findIndex(d => d[0] === n); return `<span class="ro-tag ${lab[i] || 'u'}">${n}</span>`; };
    out.innerHTML = `<p class="big">\\(\\vec q_{new} = ${a}\\cdot[1, 0]${cr ? ` + ${b}\\cdot${v(cr)}` : ''}${cn ? ` - ${g}\\cdot${v(cn)}` : ''} = ${v(raw)}\\)</p>` +
      (raw.some(x => x < 0) ? `<p class="note">Negative weights set to 0: \\(${v(qn)}\\).</p>` : '') +
      `<p>${qn[1] > 0 ? `❗ Term 2 had weight 0 in the original query; now it has ${+qn[1].toFixed(3)}: <b>the expansion effect</b>.` : 'Term 2 still has weight 0: mark some relevant documents.'}</p>` +
      `<p class="note">Cosine ranking before: ${before.map(tag).join(' ')}</p><p class="note">after: ${after.map(x => tag(x[0])).join(' ')}</p>`;
    mathIn(out);
  }
  S.forEach(s => s.addEventListener('input', render));
  render();
}

/* ---------- Part III: Rocchio on words ---------- */
function initRocchioWords() {
  const box = document.getElementById('rf-docs'), out = document.getElementById('rf-out');
  const vec = (s) => { const m = new Map(); words(s).filter(w => !TOY_STOP.has(w)).forEach(w => m.set(w, (m.get(w) || 0) + 1)); const n = Math.sqrt([...m.values()].reduce((a, b) => a + b * b, 0)); m.forEach((v, w) => m.set(w, v / n)); return m; };
  const V = TOY.map(([id, t]) => [id, t, vec(t)]), q0 = vec('car repair');
  const lab = {}; lab.D2 = 'r'; lab.D4 = 'n';
  const A = 1, B = 0.75, G = 0.15;
  const cos = (a, b) => { let s = 0; a.forEach((x, w) => { s += x * (b.get(w) || 0); }); const n = Math.sqrt([...a.values()].reduce((p, x) => p + x * x, 0)) * Math.sqrt([...b.values()].reduce((p, x) => p + x * x, 0)); return n ? s / n : 0; };
  function render() {
    const rank0 = V.map(([id, t, v], i) => ({ id, t, i, s: cos(q0, v) })).sort((a, b) => b.s - a.s || a.i - b.i);
    box.innerHTML = `<p class="qe-query">query: <b>car repair</b> · click R / N to judge</p><ol class="qe-res rf-res">` + rank0.map(r => `<li class="${lab[r.id] === 'r' ? 'rel' : lab[r.id] === 'n' ? 'nrel' : ''}"><span class="qe-id">${r.id}</span><span class="qe-txt">${esc(r.t)}</span><span class="rf-btns"><button type="button" data-id="${r.id}" data-l="r" class="${lab[r.id] === 'r' ? 'on' : ''}" aria-label="relevant">R</button><button type="button" data-id="${r.id}" data-l="n" class="${lab[r.id] === 'n' ? 'on' : ''}" aria-label="non-relevant">N</button></span><span class="qe-s">${f3(r.s)}</span></li>`).join('') + '</ol>';
    box.querySelectorAll('.rf-btns button').forEach(b => b.addEventListener('click', () => { lab[b.dataset.id] = lab[b.dataset.id] === b.dataset.l ? undefined : b.dataset.l; render(); }));
    const R = V.filter(([id]) => lab[id] === 'r'), NR = V.filter(([id]) => lab[id] === 'n');
    const qn = new Map(); q0.forEach((x, w) => qn.set(w, A * x));
    R.forEach(([, , v]) => v.forEach((x, w) => qn.set(w, (qn.get(w) || 0) + B * x / R.length)));
    NR.forEach(([, , v]) => v.forEach((x, w) => qn.set(w, (qn.get(w) || 0) - G * x / NR.length)));
    const terms = [...qn].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const qc = new Map(terms.filter(([, x]) => x > 0));
    const rank1 = V.map(([id, t, v], i) => ({ id, t, i, s: cos(qc, v) })).filter(r => r.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
    out.innerHTML = `<p class="al-h">New query</p><p class="note" style="margin-top:-0.4rem;">\\(\\alpha = 1\\), \\(\\beta = 0.75\\), \\(\\gamma = 0.15\\)</p><div class="rf-terms">` + terms.map(([w, x]) => `<span class="chip rf-t${q0.has(w) ? '' : ' new'}${x <= 0 ? ' neg' : ''}">${esc(w)} <small>${x > 0 ? f3(x) : '0 (' + f3(x) + ')'}</small></span>`).join('') + `</div>` +
      `<p class="note" style="margin-top:0.5rem;">Highlighted: terms that were not in the query. ${R.length ? '' : 'No relevant document marked yet.'}</p>` +
      `<p class="al-h" style="margin-top:0.8rem;">Ranking with the new query</p><ol class="qe-res">` + rank1.slice(0, 8).map(r => `<li class="${['D1', 'D2', 'D3'].includes(r.id) ? 'rel' : ''}"><span class="qe-id">${r.id}</span><span class="qe-txt">${esc(r.t)}</span><span class="qe-s">${f3(r.s)}</span></li>`).join('') + '</ol>' +
      `<p class="note">Green: the documents about repairing a car (D1–D3). The original query finds only D2 of them; after marking D2, the shared word <i>maintenance</i> brings in D1 and D3. Mark D3 too and <i>engine</i> pulls in the jaguar car D8: drift.</p>`;
    mathIn(out);
  }
  render();
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initMath();
  initHero();
  initRocchio2D();
  initRocchioWords();
});

}
