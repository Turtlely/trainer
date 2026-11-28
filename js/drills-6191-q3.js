// Generated drills for 6.191 Quiz 3 (L16-L22): address translation with page tables and TLBs,
// page-table sizes, MSI/MESI traces, races and semaphore orders, segmentation and exceptions,
// and the cache behavior of loops. Each generator returns { title, statement, grids, parts,
// solution } (the shape of js/drills-6191.js) and its parameters under an "_" key, which
// scripts/check-drills-6191-q3.js re-simulates with independent code.
// Load after drills-6191.js and real-6191-q3.js (it uses the MSI and MESI figures).
(function (root) {
  const D = root.Drills6191, F = root.Fig;
  const hex = (v) => "0x" + (v >>> 0).toString(16).toUpperCase();
  let figSeq = 0;
  const fig = (markup) => { const k = `q3drill-${++figSeq}`; F.def(k, markup); return `@fig ${k}`; };
  const YN = (b) => (b ? "Yes" : "No");
  const pow2 = (k) => `2^${k}`;

  // ---------------------------------------------------------------- 1. address translation
  // A page table with VPNs 0-7 (resident pages ordered by LRU; only "LRU" and "next LRU" are shown,
  // and the generator never touches those two pages, so the order of the others does not matter).
  // Optional 4-entry fully associative TLB with a full LRU order. All physical pages are in use, so
  // a page fault takes the PPN of the LRU resident page (written back to disk if it was dirty).
  function vmTrans(R) {
    const useTLB = R.chance(0.45);
    for (;;) {
      const p = R.pick([8, 10, 12, 16]), off = 1 << p;
      const vpns = [0, 1, 2, 3, 4, 5, 6, 7];
      const nonres = R.shuffle(vpns).slice(0, R.int(2, 3));
      const res = vpns.filter((v) => !nonres.includes(v));
      const ppns = R.shuffle(Array.from({ length: 200 }, (_, i) => i + 16)).slice(0, 8);
      const pt = {}; res.forEach((v, i) => { pt[v] = { ppn: ppns[i], d: R.chance(0.5) }; });
      const lruOrder = R.shuffle(res); // oldest first
      const [L1, L2] = lruOrder;
      // Program: two instructions at pc, pc+4 (maybe crossing a page), two data accesses.
      const live = res.filter((v) => v !== L1 && v !== L2);
      const codeV = R.pick([...live, ...nonres]);
      const cross = R.chance(0.25);
      const pc = codeV * off + (cross ? off - 4 : R.int(1, off / 4 - 2) * 4);
      const dataV = [R.pick([...live, ...nonres]), R.pick([...live, ...nonres])];
      const ops = [R.pick(["lw", "sw"]), R.pick(["lw", "sw"])];
      const offs = [R.int(0, 12) * 4, R.int(0, 12) * 4];
      const addrs = dataV.map((v, i) => v * off + R.int(4, off / 4 - 16) * 4 + offs[i] * 0 + (off > 256 ? R.int(0, 3) * 4 : 0));
      const bases = addrs.map((a, i) => a - offs[i]);
      const seq = [{ kind: "fetch", va: pc, st: false }, { kind: ops[0] === "lw" ? "load" : "store", va: addrs[0], st: ops[0] === "sw" },
        { kind: "fetch", va: pc + 4, st: false }, { kind: ops[1] === "lw" ? "load" : "store", va: addrs[1], st: ops[1] === "sw" }];
      // TLB: 4 entries, VPNs from resident pages (some maybe outside 0-7), LRU order given.
      let tlb = null;
      if (useTLB) {
        const pool = R.shuffle(live).slice(0, R.int(1, 2)).map((v) => ({ vpn: v, ppn: pt[v].ppn, d: pt[v].d }));
        while (pool.length < 4) { const v = R.int(9, 0x3f); if (!pool.some((e) => e.vpn === v)) pool.push({ vpn: v, ppn: R.int(16, 250), d: R.chance(0.5) }); }
        tlb = R.shuffle(pool); // index 0 = LRU
      }
      // Every accessed VPN must be in the table (0-7) and must not be one of the two LRU pages,
      // whose order is the only order shown.
      if (seq.some((s) => { const v = s.va >>> p; return v > 7 || v === L1 || v === L2; })) continue;
      const sim = simulateVM({ p, pt, lru: lruOrder, tlb, seq });
      if (sim.faults > 2 || sim.faults < 1) continue;
      const pageRows = vpns.map((v) => `| ${v} | ${pt[v] ? 1 : 0} | ${pt[v] ? (pt[v].d ? 1 : 0) : "--"} | ${pt[v] ? hex(pt[v].ppn) : "--"} | ${v === L1 ? "LRU" : v === L2 ? "next LRU" : ""} |`).join("\n");
      const tlbTable = tlb ? `\n\n**TLB** (fully associative, 4 entries, LRU replacement; rank 1 is least recently used):\n\n| rank | VPN | D | PPN |\n|---|---|---|---|\n${tlb.map((e, i) => `| ${i + 1} | ${hex(e.vpn)} | ${e.d ? 1 : 0} | ${hex(e.ppn)} |`).join("\n")}` : "";
      const cols = useTLB ? ["VPN", "TLB hit", "Page fault", "PPN", "Physical address"] : ["VPN", "Page fault", "PPN", "Physical address"];
      const answer = sim.rows.map((r) => (useTLB ? [hex(r.vpn), YN(r.tlbHit), YN(r.fault), hex(r.ppn), hex(r.pa)] : [hex(r.vpn), YN(r.fault), hex(r.ppn), hex(r.pa)]));
      const regs = ["x5", "x6"];
      return {
        title: useTLB ? "Address translation with a TLB" : "Address translation with a page table",
        statement: `**Address translation.** Pages are $2^{${p}}$ bytes. A program is halted right before these two instructions:

~~~
. = ${hex(pc)}
${ops[0]} x${ops[0] === "lw" ? 2 : 3}, ${offs[0]}(${regs[0]})   // ${regs[0]} = ${hex(bases[0])}
${ops[1]} x${ops[1] === "lw" ? 4 : 7}, ${offs[1]}(${regs[1]})   // ${regs[1]} = ${hex(bases[1])}
~~~

The first 8 entries of the page table are below. The page table uses LRU replacement, and all physical pages are in use, so a page fault takes the physical page of the least recently used resident page (and writes it back to disk if it is dirty).

| VPN | R | D | PPN | |
|---|---|---|---|---|
${pageRows}${tlbTable}

Fill in a row for each memory access in order (fetch, data, fetch, data). Write hex values like 0x1A.`,
        grids: [{ id: "vm", caption: "Accesses in order", rowLabels: seq.map((s) => `${s.kind} ${hex(s.va)}`), colLabels: cols, answer, kind: "text" }],
        parts: [{ q: "How many pages are written back to disk?", answer: String(sim.writebacks.length) }],
        solution: `Split each address into VPN = address >> ${p} and a ${p}-bit offset; the physical address is (PPN << ${p}) + offset.

${sim.rows.map((r) => `- ${r.kind} ${hex(r.va)}: VPN ${hex(r.vpn)}. ${r.note} Physical address ${hex(r.pa)}.`).join("\n")}

Written back to disk: ${sim.writebacks.length ? sim.writebacks.map((w) => `VPN ${hex(w.vpn)} (PPN ${hex(w.ppn)})`).join(", ") : "none (the evicted pages were clean)"}.`,
        _vm: { p, pt: JSON.parse(JSON.stringify(pt)), lru: lruOrder.slice(), tlb: tlb && JSON.parse(JSON.stringify(tlb)), seq },
      };
    }
  }
  function simulateVM({ p, pt: pt0, lru: lru0, tlb: tlb0, seq }) {
    const pt = JSON.parse(JSON.stringify(pt0)), lru = lru0.slice(), tlb = tlb0 ? JSON.parse(JSON.stringify(tlb0)) : null;
    const rows = [], writebacks = []; let faults = 0;
    const touch = (v) => { const i = lru.indexOf(v); if (i >= 0) lru.splice(i, 1); lru.push(v); };
    for (const s of seq) {
      const vpn = s.va >>> p, offs = s.va & ((1 << p) - 1);
      let ppn, fault = false, tlbHit = false, note = "";
      const te = tlb && tlb.find((e) => e.vpn === vpn);
      if (te) { tlbHit = true; ppn = te.ppn; tlb.splice(tlb.indexOf(te), 1); tlb.push(te); if (s.st) te.d = true; note = "TLB hit."; }
      else if (pt[vpn]) { ppn = pt[vpn].ppn; note = tlb ? "TLB miss; resident in the page table." : "Resident."; }
      else {
        fault = true; faults++;
        const victim = lru.shift(), ve = pt[victim];
        ppn = ve.ppn; if (ve.d) writebacks.push({ vpn: victim, ppn });
        delete pt[victim]; pt[vpn] = { ppn, d: false };
        if (tlb) { const i = tlb.findIndex((e) => e.vpn === victim); if (i >= 0) tlb.splice(i, 1); }
        note = `${tlb ? "TLB miss. " : ""}Page fault: the LRU page, VPN ${hex(victim)}${ve.d ? " (dirty, written back)" : " (clean)"}, gives up PPN ${hex(ppn)}.`;
      }
      if (pt[vpn] && s.st) pt[vpn].d = true;
      if (tlb && !tlbHit) { if (tlb.length >= 4) tlb.shift(); tlb.push({ vpn, ppn, d: s.st }); }
      touch(vpn);
      rows.push({ kind: s.kind, va: s.va, vpn, ppn, pa: (ppn * (1 << p) + offs) >>> 0, fault, tlbHit, note });
    }
    return { rows, writebacks, faults };
  }

  // ---------------------------------------------------------------- 2. page-table sizes
  function ptSize(R) {
    if (R.chance(0.5)) {
      const p = R.int(10, 16), v = p + R.int(8, 18), pa = p + R.int(6, 16);
      const pte = pa - p + 2, ent = v - p;
      const frac = pa >= v ? "1" : `1/${2 ** (v - pa)}`;
      return {
        title: "Flat page-table size",
        statement: `**Flat page table.** A processor has $2^{${v}}$ bytes of virtual memory, $2^{${pa}}$ bytes of physical memory, and pages of $2^{${p}}$ bytes. Each page table entry holds a PPN, a dirty bit, and a resident bit. Powers of two may be written like 2^20.`,
        grids: [],
        parts: [{ q: "Bits in a page offset", answer: String(p) }, { q: "Bits in a VPN", answer: String(ent) }, { q: "Bits in a PPN", answer: String(pa - p) },
          { q: "Size of a page table entry (bits)", answer: String(pte) }, { q: "Number of page table entries", answer: pow2(ent) },
          { q: "Total size of the page table (bits)", answer: `${pte}*2^${ent}` },
          { q: "Largest fraction of virtual memory that can be resident at once", answer: frac },
          { q: "If virtual memory doubles: change in entry width (bits)", answer: "0" }, { q: "If virtual memory doubles: factor on the number of entries", answer: "2" },
          { q: "If physical memory doubles: change in entry width (bits)", answer: "1" }],
        solution: `Offset: $${p}$ bits. VPN: $${v}-${p}=${ent}$ bits, so $2^{${ent}}$ entries. PPN: $${pa}-${p}=${pa - p}$ bits; with D and R an entry is $${pte}$ bits. Table: $${pte}\\cdot2^{${ent}}$ bits. Resident fraction: $\\min(1, 2^{${pa}}/2^{${v}})=${frac}$. Doubling virtual memory adds a VPN bit (twice the entries, same width); doubling physical memory adds a PPN bit (one more bit per entry).`,
        _pt: { kind: "flat", p, v, pa },
      };
    }
    // Two-level, Fall 2025 style.
    const p = 12, a = R.pick([6, 8, 10]), b = 32 - p - a, k = R.pick([2, 3]), pa = p + 8 * k - 2;
    const bytes = k, l1Bytes = 2 ** a * bytes, l2Bytes = 2 ** b * bytes;
    const pages = (n) => Math.ceil(n / 4096);
    const nReg = R.int(4, 7), size = R.pick([8, 16]) * 1024;
    const starts = R.shuffle(Array.from({ length: 2 ** a }, (_, i) => i)).slice(0, R.int(2, nReg));
    const regions = Array.from({ length: nReg }, (_, i) => { const l1 = starts[i % starts.length]; const slot = Math.floor(i / starts.length); return (l1 * 2 ** (32 - a) + slot * 2 ** (p + 4) + (R.chance(0.3) ? 2 ** p * R.int(1, 3) : 0)) >>> 0; });
    const l1set = new Set();
    for (const s of regions) for (let x = s; x < s + size; x += 4096) l1set.add(x >>> (32 - a));
    const nL2 = l1set.size, totalKB = (pages(l1Bytes) + nL2 * pages(l2Bytes)) * 4;
    return {
      title: "Two-level page-table size",
      statement: `**Two-level page table.** Virtual addresses are 32 bits and physical addresses are ${pa} bits. Pages are 4 KB. The level-1 table is indexed by the top ${a} bits and each level-2 table by the next ${b} bits. Entries at both levels hold a PPN, a resident bit, and a dirty bit, and take a whole number of bytes. Each table takes whole pages (left-over space on its last page is not used).

The program uses ${nReg} regions of ${size / 1024} KB each, starting at: ${regions.map(hex).join(", ")}.`,
      grids: [],
      parts: [{ q: "Entries in the L1 table", answer: String(2 ** a) }, { q: "Entries in one L2 table", answer: String(2 ** b) }, { q: "Size of one entry (bytes)", answer: String(bytes) },
        { q: "Size of the L1 table (bytes)", answer: String(l1Bytes) }, { q: "Size of one L2 table (bytes)", answer: String(l2Bytes) },
        { q: "Pages for the L1 table", answer: String(pages(l1Bytes)) }, { q: "Pages for one L2 table", answer: String(pages(l2Bytes)) },
        { q: "Number of L2 tables needed", answer: String(nL2) }, { q: "Total page-table memory (KB)", answer: String(totalKB) }],
      solution: `L1: $2^{${a}}=${2 ** a}$ entries; L2: $2^{${b}}=${2 ** b}$ entries. An entry holds a PPN of ${pa}−12 = ${pa - 12} bits plus 2 status bits = ${pa - 10} bits = ${bytes} bytes. L1: ${l1Bytes} bytes (${pages(l1Bytes)} page${pages(l1Bytes) > 1 ? "s" : ""}); L2: ${l2Bytes} bytes (${pages(l2Bytes)} page${pages(l2Bytes) > 1 ? "s" : ""}). The regions use the L1 indices ${[...l1set].sort((x, y) => x - y).map(hex).join(", ")}, so ${nL2} L2 table${nL2 > 1 ? "s are" : " is"} needed. Total: (${pages(l1Bytes)} + ${nL2}·${pages(l2Bytes)}) pages × 4 KB = ${totalKB} KB.`,
      _pt: { kind: "two", a, b, pa, regions, size },
    };
  }

  // ---------------------------------------------------------------- 3. MSI / MESI traces
  function cohSim(proto, accesses) {
    const S = { P1: { A: "I", B: "I" }, P2: { A: "I", B: "I" } }, rows = [];
    for (const [pr, op, blk] of accesses) {
      const other = pr === "P1" ? "P2" : "P1", me = S[pr][blk], oth = S[other][blk];
      let req = "none", wb = "none", next = me;
      if (op === "read") {
        if (me === "I") { req = "BusRd"; if (oth === "M") { wb = other; S[other][blk] = "S"; } else if (oth === "E") S[other][blk] = "S"; next = proto === "MESI" && S[other][blk] === "I" ? "E" : "S"; }
      } else {
        if (me === "I" || me === "S") { req = "BusRdX"; if (oth === "M") wb = other; S[other][blk] = "I"; next = "M"; }
        else next = "M"; // E or M: no bus traffic
      }
      S[pr][blk] = next;
      rows.push({ req: req === "none" ? "none" : `${pr}: ${req}`, wb, st: [S.P1.A, S.P1.B, S.P2.A, S.P2.B] });
    }
    return rows;
  }
  function coherence(R) {
    const proto = R.pick(["MSI", "MESI"]);
    const acc = Array.from({ length: 7 }, () => [R.pick(["P1", "P2"]), R.pick(["read", "read", "write"]), R.pick(["A", "B"])]);
    const rows = cohSim(proto, acc);
    return {
      title: `${proto} coherence trace`,
      statement: `**${proto} trace.** Processors P1 and P2 have private write-back caches kept coherent with the snoopy ${proto} protocol below. Blocks A and B do not conflict, and both caches start empty (all lines I).

@fig ${proto === "MSI" ? "q3-msi" : "q3-mesi"}

For each access, give the bus request (BusRd, BusRdX, or none), which cache does a BusWB (P1, P2, or none), and the state of A and B in each cache afterwards.`,
      grids: [{ id: "coh", caption: "After each access", rowLabels: acc.map(([p, o, b], i) => `I${i} ${p} ${o}s ${b}`),
        colLabels: ["Bus request", "BusWB by", "P1: A", "P1: B", "P2: A", "P2: B"],
        answer: rows.map((r) => [r.req === "none" ? "none" : r.req.split(": ")[1], r.wb, ...r.st]), kind: "text" }],
      parts: [],
      solution: `${rows.map((r, i) => `- I${i} (${acc[i].join(" ")}): ${r.req === "none" ? "no bus request" : r.req + "(" + acc[i][2] + ")"}${r.wb !== "none" ? `; ${r.wb}: BusWB(${acc[i][2]})` : ""}. States P1 A/B = ${r.st[0]}/${r.st[1]}, P2 A/B = ${r.st[2]}/${r.st[3]}.`).join("\n")}

${proto === "MESI" ? "A read miss goes to E when the other cache does not hold the block (I), else to S. A write in E goes to M with no bus request." : "Every first write to a block in I or S needs a BusRdX. A line in M answers a BusRd with a BusWB and goes to S, and answers a BusRdX with a BusWB and goes to I."}`,
      _coh: { proto, acc },
    };
  }

  // ---------------------------------------------------------------- 4. races and semaphore orders
  // Enumerate all interleavings of threads made of atomic steps.
  function racesFinal(x0, adds) {
    const out = new Set();
    const go = (pcs, regs, x) => {
      let moved = false;
      adds.forEach((r, i) => {
        if (pcs[i] === 0) { moved = true; const p2 = pcs.slice(); p2[i] = 1; const g = regs.slice(); g[i] = x; go(p2, g, x); }
        else if (pcs[i] === 1) { moved = true; const p2 = pcs.slice(); p2[i] = 2; go(p2, regs, regs[i] + r); }
      });
      if (!moved) out.add(x);
    };
    go(adds.map(() => 0), adds.map(() => 0), x0);
    return out;
  }
  function semOutputs(threads, init) {
    const outs = new Set();
    const go = (pcs, sem, s) => {
      let moved = false;
      threads.forEach((th, i) => {
        const st = th[pcs[i]]; if (!st) return;
        const [op, arg] = st;
        if (op === "wait" && sem[arg] === 0) return;
        moved = true;
        const p2 = pcs.slice(); p2[i]++;
        const s2 = { ...sem };
        if (op === "wait") s2[arg]--; else if (op === "signal") s2[arg]++;
        go(p2, s2, op === "print" ? s + arg : s);
      });
      if (!moved) { if (threads.every((th, i) => pcs[i] >= th.length)) outs.add(s); else outs.deadlock = true; }
    };
    go(threads.map(() => 0), { ...init }, "");
    return outs;
  }
  function sync(R) {
    if (R.chance(0.45)) {
      const n = R.pick([2, 3]), x0 = R.int(0, 9), adds = Array.from({ length: n }, () => R.int(1, 6));
      const fin = racesFinal(x0, adds);
      const cands = new Set([...fin]); while (cands.size < 6) cands.add(x0 + R.int(-1, adds.reduce((s, v) => s + v, 0) + 2));
      const list = R.shuffle([...cands]).slice(0, 6).sort((u, v) => u - v);
      return {
        title: "Race conditions",
        statement: `**Races.** A shared variable starts at $x = ${x0}$. ${n} threads run concurrently with no synchronization. Thread $i$ runs [[tmp = x; x = tmp + r_i]], where reading $x$ and writing $x$ are each atomic, and $r = ${adds.join(", ")}$. Which final values of $x$ are possible?`,
        grids: [{ id: "r", caption: "Final value of x", rowLabels: list.map((v) => `x = ${v}`), colLabels: ["Possible?"], answer: list.map((v) => [YN(fin.has(v))]), kind: "text" }],
        parts: [],
        solution: `Each thread's write keeps only the value it read plus its own $r_i$. The final value is the value written last: some thread $i$ read a value $v$ that already includes the updates of the threads whose writes came before its read. So the final value is $x_0+r_i+\\sum_{j\\in S}r_j$ for a thread $i$ and a set $S$ of other threads. Possible values: ${[...fin].sort((u, v) => u - v).join(", ")}.`,
        _sync: { kind: "race", x0, adds, list },
      };
    }
    // Semaphore orders: 2-3 threads that print letters, with waits and signals.
    for (;;) {
      const nT = R.pick([2, 3]), letters = "ABCDEFG".split(""), sems = ["s", "t"];
      const init = { s: R.pick([0, 0, 1]), t: R.pick([0, 1]) };
      let li = 0;
      const threads = Array.from({ length: nT }, () => {
        const th = [], len = R.int(2, 4);
        for (let k = 0; k < len; k++) {
          const r = R.next();
          if (r < 0.5 && li < letters.length) th.push(["print", letters[li++]]);
          else if (r < 0.75) th.push(["wait", R.pick(sems)]);
          else th.push(["signal", R.pick(sems)]);
        }
        return th;
      });
      if (li < 3) continue;
      const outs = semOutputs(threads, init);
      if (!outs.size || outs.size > 12 || outs.deadlock) continue;
      const all = new Set(outs);
      const used = letters.slice(0, li);
      while (all.size < Math.min(6, outs.size + 3)) all.add(R.shuffle(used).join(""));
      const list = R.shuffle([...all]).slice(0, 6);
      if (!list.some((o) => outs.has(o)) || list.every((o) => outs.has(o))) continue;
      const fmt = (th) => th.map(([op, a]) => (op === "print" ? `print("${a}")` : `${op}(${a})`)).join("\n");
      return {
        title: "Semaphore orders",
        statement: `**Semaphore orders.** Semaphores start at s = ${init.s} and t = ${init.t}. The threads below run concurrently; each one runs to its end. Which outputs are possible?

| ${threads.map((_, i) => `Thread ${i + 1}`).join(" | ")} |
|${threads.map(() => "---").join("|")}|
${Array.from({ length: Math.max(...threads.map((t) => t.length)) }, (_, r) => `| ${threads.map((th) => (th[r] ? `[[${th[r][0] === "print" ? `print("${th[r][1]}")` : `${th[r][0]}(${th[r][1]})`}]]` : "")).join(" | ")} |`).join("\n")}`,
        grids: [{ id: "o", caption: "Output", rowLabels: list, colLabels: ["Possible?"], answer: list.map((o) => [YN(outs.has(o))]), kind: "text" }],
        parts: [],
        solution: `[[wait]] blocks while the semaphore is 0, then decrements it; [[signal]] increments it. Every complete run prints one of: ${[...outs].sort().join(", ")}.${list.filter((o) => !outs.has(o)).length ? ` Not possible: ${list.filter((o) => !outs.has(o)).join(", ")}.` : ""}`,
        _sync: { kind: "sem", threads, init, list, fmt: threads.map(fmt) },
      };
    }
  }

  // ---------------------------------------------------------------- 5. segmentation and exceptions
  const EXC = [
    ["a load from a page that is not resident", "synchronous", "mepc", "the load runs again after the page is brought in"],
    ["an instruction the hardware does not implement (emulated in software)", "synchronous", "mepc+4", "the handler emulates it, so execution continues after it"],
    ["an ecall (system call)", "synchronous", "mepc+4", "the system call is done; return to the next instruction"],
    ["a timer interrupt", "asynchronous", "mepc", "the interrupted instruction did not complete, so it must run when the process resumes"],
    ["a keyboard interrupt", "asynchronous", "mepc", "the interrupted instruction did not complete"],
    ["a division by zero that the OS fixes (sets the divisor to 1)", "synchronous", "mepc", "the div runs again with the new divisor"],
    ["a segmentation fault that kills the process", "synchronous", "none", "the process is terminated, so the OS does not return to it"],
  ];
  function osDrill(R) {
    const procs = ["A", "B"].map(() => ({ base: R.int(1, 15) * 0x100, bound: R.int(1, 4) * 0x100 }));
    const accs = Array.from({ length: 6 }, () => { const pr = R.int(0, 1), b = procs[pr].bound; return { pr, va: R.chance(0.7) ? R.int(0, b / 4 - 1) * 4 : b + R.int(0, 0x40) * 4 }; });
    const ex = R.shuffle(EXC).slice(0, 4);
    return {
      title: "Segmentation and exceptions",
      statement: `**Base and bound.** Process A has base ${hex(procs[0].base)} and bound ${hex(procs[0].bound)}; process B has base ${hex(procs[1].base)} and bound ${hex(procs[1].bound)}. A virtual address is legal when it is less than the bound; the physical address is base + virtual address. For each access, give the physical address, or write fault.

**Exceptions.** For each event, say whether it is synchronous (caused by the running instruction) or asynchronous, and where the handler returns: mepc, mepc+4, or none (the process is killed).`,
      grids: [{ id: "seg", caption: "Base and bound", rowLabels: accs.map((a) => `${"AB"[a.pr]}: ${hex(a.va)}`), colLabels: ["Physical address"],
        answer: accs.map((a) => [a.va < procs[a.pr].bound ? hex(procs[a.pr].base + a.va) : "fault"]), kind: "text" },
      { id: "exc", caption: "Exceptions", rowLabels: ex.map((e) => e[0]), colLabels: ["sync or async", "return to"], answer: ex.map((e) => [e[1], e[2]]), kind: "text" }],
      parts: [],
      solution: `${accs.map((a) => `- ${"AB"[a.pr]}: ${hex(a.va)} ${a.va < procs[a.pr].bound ? `< ${hex(procs[a.pr].bound)}, so ${hex(procs[a.pr].base)} + ${hex(a.va)} = ${hex(procs[a.pr].base + a.va)}` : `≥ bound ${hex(procs[a.pr].bound)}: fault`}.`).join("\n")}

${ex.map((e) => `- ${e[0]}: ${e[1]}; return to ${e[2]} (${e[3]}).`).join("\n")}`,
      _os: { procs, accs },
    };
  }

  // ---------------------------------------------------------------- 6. loops and locality
  // Separate caches for M and V, each fully associative with LRU, nLines lines of B words.
  function cacheCount(addrs, nLines, B) {
    const lines = []; let miss = 0;
    for (const a of addrs) { const tag = Math.floor(a / B), i = lines.indexOf(tag); if (i >= 0) lines.splice(i, 1); else { miss++; if (lines.length >= nLines) lines.shift(); } lines.push(tag); }
    return miss;
  }
  function locality(R) {
    const N = R.pick([4, 6, 8, 16]), K = R.pick([4, 8]), B = R.pick([2, 4, 8]), nLines = R.pick([1, 1, 2, 4]), hit = 1, missLat = R.pick([3, 5, 10]);
    const orders = { "i outer, j inner": [], "j outer, i inner": [] };
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) orders["i outer, j inner"].push([i, j]);
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) orders["j outer, i inner"].push([i, j]);
    const res = Object.entries(orders).map(([name, seq]) => {
      const mM = cacheCount(seq.map(([i, j]) => i * K + j), nLines, B), mV = cacheCount(seq.map(([, j]) => j), nLines, B), n = seq.length;
      return { name, mM, mV, cM: (n - mM) * hit + mM * missLat, cV: (n - mV) * hit + mV * missLat, n };
    });
    return {
      title: "Loops and cache misses",
      statement: `**Loop order and locality.** The code computes $O[i] \\mathrel{+}= M[i][j]\\cdot V[j]$ for $M$ of size $${N}\\times${K}$ (row-major) and $V$ of length $${K}$, with the two loop orders below. $M$ and $V$ have **separate** caches. Each cache is fully associative with LRU replacement and has ${nLines} line${nLines > 1 ? "s" : ""} of ${B} words. $M[0][0]$ and $V[0]$ are at the start of a block, all elements are words, and the caches start empty. Ignore accesses to $O$. A hit takes ${hit} cycle and a miss takes ${missLat} cycles (including the hit time).

~~~
// order 1                                 // order 2
for (int i = 0; i < ${N}; i++)                for (int j = 0; j < ${K}; j++)
  for (int j = 0; j < ${K}; j++)                for (int i = 0; i < ${N}; i++)
    O[i] += M[i][j] * V[j];                    O[i] += M[i][j] * V[j];
~~~`,
      grids: [{ id: "loc", caption: "Misses and cycles", rowLabels: ["order 1 (i outer)", "order 2 (j outer)"], colLabels: ["misses in M", "misses in V", "cycles for M", "cycles for V"],
        answer: res.map((r) => [String(r.mM), String(r.mV), String(r.cM), String(r.cV)]), kind: "value" }],
      parts: [],
      solution: `Each loop makes $${N}\\cdot${K}=${N * K}$ accesses to each array. Cycles = hits·${hit} + misses·${missLat}.

${res.map((r) => `- ${r.name}: $M$ has ${r.mM} misses (${r.cM} cycles), $V$ has ${r.mV} misses (${r.cV} cycles).`).join("\n")}

Order 1 walks each row of $M$ in address order, so each block of ${B} words costs one miss. Order 2 walks down a column (stride ${K} words): with few lines, each block is evicted before its other words are used. $V$ (${K} words, ${Math.ceil(K / B)} block${Math.ceil(K / B) > 1 ? "s" : ""}) stays cached only if all its blocks fit in ${nLines} line${nLines > 1 ? "s" : ""}.`,
      _loc: { N, K, B, nLines, missLat },
    };
  }

  Object.assign(D.DRILLS, {
    q3vm: { name: "Q3: Address translation", blurb: "VPN, page fault, PPN, and physical address for each fetch and data access, with an LRU page table and sometimes a 4-entry TLB (Spring 2025 / Spring 2026 P2 style).", gen: vmTrans },
    q3ptsize: { name: "Q3: Page-table sizes", blurb: "PTE width, entries, total size, resident fraction; two-level tables: entries, bytes, pages, and the number of L2 tables for a memory layout (Fall 2025 P2 style).", gen: ptSize },
    q3coh: { name: "Q3: MSI and MESI traces", blurb: "Bus requests, write-backs, and cache states after each access for two processors and two blocks.", gen: coherence },
    q3sync: { name: "Q3: Races and semaphores", blurb: "Which final values a race can leave, and which print orders semaphores allow (found by trying every interleaving).", gen: sync },
    q3os: { name: "Q3: Segmentation and exceptions", blurb: "Base-and-bound translation, and whether each exception is synchronous and where its handler returns.", gen: osDrill },
    q3loc: { name: "Q3: Loops and cache misses", blurb: "Misses and cycles of a matrix-vector loop in two orders, with separate small caches (Spring 2026 P6 style).", gen: locality },
  });
  const gen0 = D.generate;
  D.generate = (type, seed) => { figSeq = 0; return gen0(type, seed); };
  D._q3 = { simulateVM, cohSim, racesFinal, semOutputs, cacheCount };
})(typeof window !== "undefined" ? window : globalThis);
