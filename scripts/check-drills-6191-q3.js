// Tests js/drills-6191-q3.js (6.191 Quiz 3 drills).
// 1. Shape: every type over 300 seeds; no exceptions, no "undefined"/"NaN", balanced $, answers evaluate.
// 2. Independent checks: each drill's answers are recomputed here with separately written code
//    (table-driven coherence, a page-by-page VM model, brute-force interleavings, a cache model).
// Run: node scripts/check-drills-6191-q3.js
const path = require("path");
for (const f of ["expr.js", "fig.js", "real-6191-q3.js", "sim-6191.js", "drills-6191.js", "drills-6191-q3.js"]) require(path.join(__dirname, "..", "js", f));
const D = globalThis.Drills6191, Expr = globalThis.Expr;
let fails = 0;
const report = (name, bad, n) => { if (bad) fails++; console.log(bad ? `FAIL ${name} (${bad}/${n})` : `ok   ${name} (${n} seeds)`); };
const hex = (v) => "0x" + (v >>> 0).toString(16).toUpperCase();
const TYPES = ["q3vm", "q3ptsize", "q3coh", "q3sync", "q3os", "q3loc"];

// ---- 1. shape
for (const type of TYPES) {
  let bad = 0;
  for (let seed = 1; seed <= 300; seed++) {
    try {
      const p = D.generate(type, seed);
      const texts = [p.title, p.statement, p.solution, ...p.parts.map((q) => q.q)];
      if (/undefined|NaN|\[object/.test(texts.join("\n"))) throw new Error("bad text");
      for (const t of texts) if ((t.replace(/\\\$/g, "").match(/\$/g) || []).length % 2) throw new Error("unbalanced $");
      for (const q of p.parts) if (!q.accept && !Number.isFinite(Expr.evaluate(q.answer))) throw new Error("answer");
      for (const g of p.grids) if (g.answer.length !== g.rowLabels.length || g.answer.some((r) => r.length !== g.colLabels.length)) throw new Error("grid shape");
    } catch (e) { if (bad++ < 3) console.log(`  ${type} seed ${seed}: ${e.message}`); }
  }
  report(`${type} shape`, bad, 300);
}

const run = (type, n, fn) => { let bad = 0; for (let seed = 1; seed <= n; seed++) { const p = D.generate(type, seed); const err = fn(p); if (err) { if (bad++ < 4) console.log(`  FAIL ${type} seed ${seed}: ${err}`); } } report(`${type} (independent check)`, bad, n); };

// ---- 2a. VM: a model that keeps a timestamp per page and evicts the oldest.
run("q3vm", 400, (p) => {
  const { p: pb, pt: pt0, lru, tlb: tlb0, seq } = p._vm;
  const page = {}; let clock = 0;
  for (const [v, e] of Object.entries(pt0)) page[v] = { ppn: e.ppn, d: e.d, t: lru.indexOf(+v) - 100 };
  const tlb = tlb0 ? tlb0.map((e, i) => ({ ...e, t: i - 100 })) : null;
  const rows = [], wb = [];
  for (const s of seq) {
    clock++;
    const vpn = Math.floor(s.va / 2 ** pb), off = s.va % 2 ** pb;
    let hit = false, fault = false, ppn;
    const te = tlb && tlb.find((e) => e.vpn === vpn);
    if (te) { hit = true; ppn = te.ppn; te.t = clock; }
    else if (page[vpn]) ppn = page[vpn].ppn;
    else {
      fault = true;
      const [vv] = Object.entries(page).sort((a, b) => a[1].t - b[1].t)[0];
      ppn = page[vv].ppn; if (page[vv].d) wb.push(+vv);
      delete page[vv];
      if (tlb) { const i = tlb.findIndex((e) => e.vpn === +vv); if (i >= 0) tlb.splice(i, 1); }
      page[vpn] = { ppn, d: false };
    }
    page[vpn].t = clock; if (s.st) page[vpn].d = true;
    if (tlb && !hit) { if (tlb.length >= 4) tlb.splice(tlb.indexOf(tlb.slice().sort((a, b) => a.t - b.t)[0]), 1); tlb.push({ vpn, ppn, t: clock }); }
    const pa = ppn * 2 ** pb + off;
    rows.push(tlb ? [hex(vpn), hit ? "Yes" : "No", fault ? "Yes" : "No", hex(ppn), hex(pa)] : [hex(vpn), fault ? "Yes" : "No", hex(ppn), hex(pa)]);
  }
  const got = p.grids[0].answer;
  if (JSON.stringify(rows) !== JSON.stringify(got)) return `rows ${JSON.stringify(rows)} vs ${JSON.stringify(got)}`;
  if (+p.parts[0].answer !== wb.length) return "write-backs";
});

// ---- 2b. page-table sizes: count by enumeration where possible.
run("q3ptsize", 300, (p) => {
  const a = Object.fromEntries(p.parts.map((q) => [q.q, Expr.evaluate(q.answer)]));
  const x = p._pt;
  if (x.kind === "flat") {
    const ppnBits = Math.ceil(Math.log2(2 ** x.pa / 2 ** x.p));
    if (a["Size of a page table entry (bits)"] !== ppnBits + 2) return "pte";
    if (a["Number of page table entries"] !== 2 ** x.v / 2 ** x.p) return "entries";
    if (a["Total size of the page table (bits)"] !== (ppnBits + 2) * 2 ** (x.v - x.p)) return "total";
    if (Math.abs(a["Largest fraction of virtual memory that can be resident at once"] - Math.min(1, 2 ** (x.pa - x.v))) > 1e-12) return "fraction";
    return "";
  }
  const entryBytes = Math.ceil((x.pa - 12 + 2) / 8);
  if (a["Size of one entry (bytes)"] !== entryBytes) return "entry bytes";
  const l1 = 2 ** x.a * entryBytes, l2 = 2 ** x.b * entryBytes;
  const pg = (n) => Math.ceil(n / 4096);
  const used = new Set(); for (const s of x.regions) for (let v = s; v < s + x.size; v += 4096) used.add(Math.floor(v / 2 ** (32 - x.a)));
  if (a["Number of L2 tables needed"] !== used.size) return "L2 count";
  if (a["Total page-table memory (KB)"] !== 4 * (pg(l1) + used.size * pg(l2))) return "total KB";
  // Regions must not overlap.
  const r = x.regions.slice().sort((u, v) => u - v); for (let i = 1; i < r.length; i++) if (r[i] < r[i - 1] + x.size) return "regions overlap";
});

// ---- 2c. coherence: table-driven state machines written from the lecture diagrams.
const NEXT = {
  MSI: { I: { PrRd: ["S", "BusRd"], PrWr: ["M", "BusRdX"] }, S: { PrRd: ["S", null], PrWr: ["M", "BusRdX"] }, M: { PrRd: ["M", null], PrWr: ["M", null] } },
  MESI: { I: { PrRd: ["?", "BusRd"], PrWr: ["M", "BusRdX"] }, S: { PrRd: ["S", null], PrWr: ["M", "BusRdX"] }, E: { PrRd: ["E", null], PrWr: ["M", null] }, M: { PrRd: ["M", null], PrWr: ["M", null] } },
};
const SNOOP = { BusRd: { I: ["I", false], S: ["S", false], E: ["S", false], M: ["S", true] }, BusRdX: { I: ["I", false], S: ["I", false], E: ["I", false], M: ["I", true] } };
run("q3coh", 400, (p) => {
  const { proto, acc } = p._coh;
  const c = { P1: { A: "I", B: "I" }, P2: { A: "I", B: "I" } };
  const rows = acc.map(([pr, op, b]) => {
    const o = pr === "P1" ? "P2" : "P1";
    let [nx, req] = NEXT[proto][c[pr][b]][op === "read" ? "PrRd" : "PrWr"];
    let wb = "none";
    if (req) { const [os, w] = SNOOP[req][c[o][b]]; if (w) wb = o; if (nx === "?") nx = c[o][b] === "I" ? "E" : "S"; c[o][b] = os; }
    c[pr][b] = nx;
    return [req || "none", wb, c.P1.A, c.P1.B, c.P2.A, c.P2.B];
  });
  if (JSON.stringify(rows) !== JSON.stringify(p.grids[0].answer)) return `${JSON.stringify(rows)} vs ${JSON.stringify(p.grids[0].answer)}`;
});

// ---- 2d. races and semaphores: enumerate schedules as sequences of thread choices.
run("q3sync", 300, (p) => {
  const s = p._sync;
  if (s.kind === "race") {
    // Each thread: R then W. Enumerate all orderings of the 2n events that keep R before W.
    const n = s.adds.length, finals = new Set();
    const ev = []; for (let i = 0; i < n; i++) ev.push([i, "R"], [i, "W"]);
    const perm = (rest, done) => {
      if (!rest.length) { let x = s.x0; const tmp = []; for (const [i, k] of done) { if (k === "R") tmp[i] = x; else x = tmp[i] + s.adds[i]; } finals.add(x); return; }
      rest.forEach((e, j) => { if (e[1] === "W" && !done.some((d) => d[0] === e[0] && d[1] === "R")) return; perm(rest.filter((_, k) => k !== j), [...done, e]); });
    };
    perm(ev, []);
    const want = s.list.map((v) => [finals.has(v) ? "Yes" : "No"]);
    if (JSON.stringify(want) !== JSON.stringify(p.grids[0].answer)) return "race answers";
    return "";
  }
  // Semaphores: random-free BFS over (pcs, sems) states, collecting outputs at full completion.
  const outs = new Set(); let dead = false;
  const q = [[s.threads.map(() => 0), { ...s.init }, ""]];
  while (q.length) {
    const [pcs, sem, out] = q.pop();
    const moves = [];
    s.threads.forEach((th, i) => { const st = th[pcs[i]]; if (st && !(st[0] === "wait" && sem[st[1]] <= 0)) moves.push(i); });
    if (!moves.length) { if (s.threads.every((th, i) => pcs[i] === th.length)) outs.add(out); else dead = true; continue; }
    for (const i of moves) {
      const [op, a] = s.threads[i][pcs[i]], p2 = pcs.slice(), s2 = { ...sem }; p2[i]++;
      if (op === "wait") s2[a]--; if (op === "signal") s2[a]++;
      q.push([p2, s2, op === "print" ? out + a : out]);
    }
  }
  if (dead) return "deadlock possible";
  const want = s.list.map((o) => [outs.has(o) ? "Yes" : "No"]);
  if (JSON.stringify(want) !== JSON.stringify(p.grids[0].answer)) return "sem answers";
  if (!want.some((w) => w[0] === "Yes") || !want.some((w) => w[0] === "No")) return "all same";
});

// ---- 2e. segmentation.
run("q3os", 300, (p) => {
  const { procs, accs } = p._os;
  const want = accs.map((a) => [a.va >= 0 && a.va < procs[a.pr].bound ? hex(procs[a.pr].base + a.va) : "fault"]);
  if (JSON.stringify(want) !== JSON.stringify(p.grids[0].answer)) return "seg";
});

// ---- 2f. loops: a set-of-blocks cache model with explicit last-use times.
run("q3loc", 300, (p) => {
  const { N, K, B, nLines, missLat } = p._loc;
  const count = (addrs) => { const m = new Map(); let miss = 0, t = 0; for (const a of addrs) { t++; const blk = Math.floor(a / B); if (!m.has(blk)) { miss++; if (m.size === nLines) { let old = null; for (const [k, v] of m) if (old === null || v < m.get(old)) old = k; m.delete(old); } } m.set(blk, t); } return miss; };
  const o1 = [], o2 = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) o1.push([i, j]);
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) o2.push([i, j]);
  const rows = [o1, o2].map((o) => { const mM = count(o.map(([i, j]) => i * K + j)), mV = count(o.map(([, j]) => j)), n = o.length; return [mM, mV, n - mM + mM * missLat, n - mV + mV * missLat].map(String); });
  if (JSON.stringify(rows) !== JSON.stringify(p.grids[0].answer)) return `${JSON.stringify(rows)} vs ${JSON.stringify(p.grids[0].answer)}`;
});

// ---- 2g. the coherence model against the official Quiz 3 tables (Spring 2025 P5).
{
  const acc = [["P1", "read", "A"], ["P2", "read", "B"], ["P1", "write", "A"], ["P1", "write", "B"], ["P2", "write", "B"], ["P1", "read", "B"], ["P2", "read", "A"]];
  const msi = D._q3.cohSim("MSI", acc).map((r) => r.st.join(" ")), mesi = D._q3.cohSim("MESI", acc).map((r) => r.st.join(" "));
  const wantMSI = ["S I I I", "S I I S", "M I I S", "M M I I", "M I I M", "M S I S", "S S S S"], wantMESI = ["E I I I", "E I I E", "M I I E", "M M I I", "M I I M", "M S I S", "S S S S"];
  report("coherence model vs Spring 2025 Quiz 3 P5 tables", JSON.stringify(msi) !== JSON.stringify(wantMSI) || JSON.stringify(mesi) !== JSON.stringify(wantMESI) ? 1 : 0, 1);
  const acc2 = [["P1", "read", "A"], ["P2", "read", "B"], ["P2", "write", "A"], ["P1", "read", "A"], ["P1", "write", "B"], ["P2", "read", "B"], ["P1", "read", "A"]];
  const got2 = D._q3.cohSim("MESI", acc2).map((r) => `${r.req} ${r.wb} ${r.st.join(" ")}`);
  const want2 = ["P1: BusRd none E I I I", "P2: BusRd none E I I E", "P2: BusRdX none I I M E", "P1: BusRd P2 S I S E", "P1: BusRdX none S M S I", "P2: BusRd P1 S S S S", "none none S S S S"];
  report("coherence model vs Spring 2026 Quiz 3 P5(A) table", JSON.stringify(got2) !== JSON.stringify(want2) ? 1 : 0, 1);
}
process.exit(fails ? 1 : 0);
