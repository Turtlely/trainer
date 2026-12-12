// Transcribed text and redrawn figures for the 6.191 past Quiz 3 exams (Spring 2025, Fall 2025,
// Spring 2026). Keys match the "img" keys in problems-6191-q3.js, which holds the graded parts.
(function (root) {
  const t = String.raw;
  const R = (root.REAL_6191 = root.REAL_6191 || {});
  const F = root.Fig, { svg, def, pipe } = F;
  const r1 = (v) => Math.round(v * 10) / 10;

  // ---------------------------------------------------------------- figure helpers
  // State diagram with explicit label positions. states: { name: [x, y] }.
  // edges: { a, b, bend, lab, at: [x, y], dash, hl } or loops { a, loop: "top"|"bottom"|"left"|"right", lab, at }.
  function diag(states, edges, W, H, o = {}) {
    const R0 = 22, out = [];
    for (const e of edges) {
      const cls = `ln${e.hl ? " bad" : ""}`, dash = e.dash ? ` stroke-dasharray="5 4"` : "";
      const [x1, y1] = states[e.a];
      if (e.loop) {
        const d = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[e.loop], px = -d[1], py = d[0];
        const p0 = [x1 + d[0] * R0 + px * 9, y1 + d[1] * R0 + py * 9], p1 = [x1 + d[0] * R0 - px * 9, y1 + d[1] * R0 - py * 9];
        out.push(`<path class="${cls}"${dash} d="M${r1(p0[0])},${r1(p0[1])} C${r1(p0[0] + d[0] * 32 + px * 14)},${r1(p0[1] + d[1] * 32 + py * 14)} ${r1(p1[0] + d[0] * 32 - px * 14)},${r1(p1[1] + d[1] * 32 - py * 14)} ${r1(p1[0])},${r1(p1[1])}"/>`);
        out.push(`<g class="${e.hl ? "bad" : ""}">${F.head(p1[0], p1[1], -px, -py)}</g>`);
      } else {
        const [x2, y2] = states[e.b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L, b = e.bend || 0;
        const qx = (x1 + x2) / 2 + nx * b, qy = (y1 + y2) / 2 + ny * b;
        const u = (px, py, x, y) => { const l = Math.hypot(x - px, y - py); return [px + ((x - px) / l) * R0, py + ((y - py) / l) * R0]; };
        const p0 = u(x1, y1, qx, qy), p1 = u(x2, y2, qx, qy);
        out.push(`<path class="${cls}"${dash} d="M${r1(p0[0])},${r1(p0[1])} Q${r1(qx)},${r1(qy)} ${r1(p1[0])},${r1(p1[1])}"/>`);
        out.push(`<g class="${e.hl ? "bad" : ""}">${F.head(p1[0], p1[1], p1[0] - qx, p1[1] - qy)}</g>`);
      }
      out.push(F.t(e.at[0], e.at[1], e.lab, { s: 11, c: e.hl ? "bad" : e.dash ? "acc" : "" }).replace("<text ", `<text style="paint-order:stroke;stroke:var(--panel);stroke-width:4px;stroke-linejoin:round" `));
    }
    for (const [n, [x, y]] of Object.entries(states)) out.push(`<circle class="bx" cx="${x}" cy="${y}" r="${R0}"/>`, F.t(x, y, n, { s: 14, b: true }));
    if (o.legend !== false) out.push(F.t(W - 8, H - 26, "solid: processor-initiated", { s: 10, a: "end", c: "mut" }), F.t(W - 8, H - 12, "dashed: bus-initiated", { s: 10, a: "end", c: "acc" }));
    return svg(W, H, out);
  }
  // MSI with optional bugs: "IwriteBusRd" (Fall 2025 A) or "MreadToI" (Fall 2025 B).
  function msi(bug) {
    const st = { I: [90, 150], S: [270, 150], M: [450, 150] };
    const e = [
      { a: "I", b: "S", bend: 50, lab: "PrRd / BusRd", at: [180, 106] },
      { a: "S", b: "M", bend: 50, lab: "PrWr / BusRdX", at: [360, 106] },
      { a: "I", b: "M", bend: 230, lab: bug === "IwriteBusRd" ? "PrWr / BusRd  (bug)" : "PrWr / BusRdX", at: [270, 26], hl: bug === "IwriteBusRd" },
      { a: "M", loop: "right", lab: "PrRd / --\nPrWr / --", at: [535, 150] },
      { a: "S", loop: "top", lab: "PrRd / --", at: [270, 82] },
      { a: "S", loop: "bottom", lab: "BusRd / --", at: [270, 220], dash: true },
      { a: "S", b: "I", bend: 50, lab: "BusRdX / --", at: [180, 196], dash: true },
    ];
    if (bug === "MreadToI") e.push({ a: "M", b: "I", bend: 230, lab: "BusRd / BusWB  (bug)\nBusRdX / BusWB", at: [270, 290], dash: true, hl: true });
    else e.push({ a: "M", b: "S", bend: 50, lab: "BusRd / BusWB", at: [360, 196], dash: true }, { a: "M", b: "I", bend: 230, lab: "BusRdX / BusWB", at: [270, 290], dash: true });
    return diag(st, e, 590, 340);
  }
  def("q3-msi", msi());
  def("q3-msi-bugA", msi("IwriteBusRd"));
  def("q3-msi-bugB", msi("MreadToI"));
  def("q3-mesi", diag({ M: [120, 90], E: [420, 90], S: [120, 290], I: [420, 290] }, [
    { a: "M", loop: "left", lab: "PrRd / --\nPrWr / --", at: [42, 90] },
    { a: "E", loop: "right", lab: "PrRd / --", at: [500, 90] },
    { a: "S", loop: "left", lab: "PrRd / --\nBusRd / --", at: [40, 290] },
    { a: "E", b: "M", bend: -1, lab: "PrWr / --", at: [270, 78] },
    { a: "I", b: "E", bend: -30, lab: "PrRd / BusRd\n(no other sharers)", at: [500, 190] },
    { a: "I", b: "S", bend: 34, lab: "PrRd / BusRd (other sharers)", at: [270, 330] },
    { a: "S", b: "I", bend: 22, lab: "BusRdX / --", at: [270, 262], dash: true },
    { a: "S", b: "M", bend: 30, lab: "PrWr /\nBusRdX", at: [72, 190] },
    { a: "M", b: "S", bend: 30, lab: "BusRd /\nBusWB", at: [168, 190], dash: true },
    { a: "E", b: "I", bend: -28, lab: "BusRdX / --", at: [372, 190], dash: true },
    { a: "E", b: "S", bend: 14, lab: "BusRd / --", at: [318, 150], dash: true },
    { a: "M", b: "I", bend: 14, lab: "BusRdX / BusWB", at: [222, 150], dash: true },
    { a: "I", b: "M", bend: 18, lab: "PrWr / BusRdX", at: [300, 236] },
  ], 560, 360));

  // Mode timeline (Spring 2025 P1E). seq: list of [event, from, to]; levels A, K (kernel), B.
  function timeline(events, seq) {
    const Y = { A: 40, K: 92, B: 144 }, x0 = 120, dx = 64, W = x0 + dx * events.length + 30, out = [];
    out.push(F.t(52, Y.A, "Process A\nuser mode", { s: 11 }), F.t(52, Y.K, "Supervisor\nmode", { s: 11 }), F.t(52, Y.B, "Process B\nuser mode", { s: 11 }));
    out.push(`<rect class="bx nofill" x="100" y="16" width="${W - 110}" height="152"/>`);
    out.push(`<line class="grid" x1="100" y1="66" x2="${W - 10}" y2="66"/>`, `<line class="grid" x1="100" y1="118" x2="${W - 10}" y2="118"/>`);
    events.forEach((ev, i) => { const x = x0 + dx * i; out.push(`<line class="ln mut" stroke-dasharray="4 4" x1="${x}" y1="16" x2="${x}" y2="168"/>`, F.t(x, 186, ev, { s: 10 })); });
    let pts = [[104, Y[seq[0][1]]]];
    seq.forEach(([i, from, to]) => { const x = x0 + dx * i; pts.push([x, Y[from]], [x + 6, Y.K], [x + 26, Y.K], [x + 32, Y[to]]); });
    pts.push([seq.length === events.length ? W - 14 : x0 + dx * seq[seq.length - 1][0] + 50, pts[pts.length - 1][1]]);
    out.push(F.line(pts, { c: "acc", w: 2 }));
    return svg(W, 206, out);
  }
  const EV = ["Timer\nInterrupt", "Unsupported\nInstruction", "Timer\nInterrupt", "Timer\nInterrupt", "Division\nBy Zero", "Timer\nInterrupt", "Keyboard\nInterrupt", "Page\nFault"];
  def("q3sp25-time-blank", timeline(EV, [[0, "B", "A"]]));
  def("q3sp25-time", timeline(EV, [[0, "B", "A"], [1, "A", "A"], [2, "A", "B"], [3, "B", "A"], [4, "A", "A"], [5, "A", "B"], [6, "B", "B"], [7, "B", "B"]]));

  const rows = (s) => Object.fromEntries(s.trim().split("\n").map((l) => { const [k, ...v] = l.trim().split(/\s+/); return [k, v.map((c) => (c === "." ? "" : c))]; }));
  const blank = (first, n) => ({ IF: [first, ...Array(n - 1).fill("")], DEC: ["#", ...Array(n - 1).fill("")], EXE: ["#", "#", ...Array(n - 2).fill("")], MEM: ["#", "#", "#", ...Array(n - 3).fill("")], WB: ["#", "#", "#", "#", ...Array(n - 4).fill("")] });
  def("q3fa25-p1e-blank", pipe({ start: 100, rows: blank("ecall", 10) }));
  def("q3fa25-p1e", pipe({ start: 100, rows: rows(`
    IF  ecall bneq ret ? csrw csrr mret and slli bneq
    DEC # ecall bneq ret NOP csrw csrr mret and NOP
    EXE # # ecall bneq NOP NOP csrw csrr mret NOP
    MEM # # # ecall NOP NOP NOP csrw csrr mret
    WB  # # # # NOP NOP NOP NOP csrw csrr`) }));
  def("q3sp25-p3a-blank", pipe({ start: 100, rows: blank("lw", 11) }));
  def("q3sp25-p3a", pipe({ start: 100, n: 11, rows: rows(`
    IF  lw lw mul lw mul ret csrw
    DEC # lw lw mul lw mul --
    EXE # # lw lw mul lw --
    MEM # # # lw lw mul --
    WB  # # # # lw lw --`) }));
  def("q3sp25-p3c-blank", pipe({ start: 200, rows: blank("mret", 11) }));
  def("q3sp25-p3c", pipe({ start: 200, n: 11, rows: rows(`
    IF  mret addi xori mul lw mul ret csrw
    DEC # mret addi -- mul lw mul --
    EXE # # mret -- -- mul lw --
    MEM # # # mret -- -- mul --
    WB  # # # # mret -- -- --`) }));

  // Two-level page table (Spring 2026 P2E).
  {
    const out = [];
    out.push(F.t(55, 52, "bits 20–18", { s: 9, c: "mut" }), F.t(120, 52, "17–16", { s: 9, c: "mut" }), F.t(205, 52, "15–0", { s: 9, c: "mut" }));
    out.push(F.box(20, 62, 70, 30, "1st idx", { s: 10 }), F.box(90, 62, 60, 30, "2nd idx", { s: 10 }), F.box(150, 62, 110, 30, "page offset", { s: 10 }));
    out.push(F.t(140, 104, "Virtual address (21 bits)", { s: 11 }));
    out.push(F.box(30, 150, 130, 40, "Level 1 Page\nTable Pointer", { s: 12, b: true }));
    const L1x = 240, L1y = 170, rh = 26;
    for (let i = 0; i < 8; i++) { out.push(`<rect class="bx nofill" x="${L1x}" y="${L1y + i * rh}" width="80" height="${rh}"/>`, F.t(L1x - 10, L1y + i * rh + rh / 2, String(i), { s: 11, a: "end" })); }
    out.push(F.t(L1x + 40, L1y + 8 * rh + 18, "Level 1 Page Table", { s: 12, b: true }), F.t(L1x - 30, L1y - 12, "Index", { s: 11 }));
    out.push(F.w([[160, 170], [L1x, L1y + 4]]));
    const tables = [[1, 40, [["1", "0", "0xB"], ["0", "1", "0x4"], ["1", "0", "0xC"], ["1", "0", "0x8"]]],
      [4, 190, [["0", "0", "0x1"], ["0", "0", "0x6"], ["1", "1", "0x9"], ["1", "0", "0xA"]]],
      [5, 340, [["1", "1", "0x3"], ["1", "0", "0x2"], ["1", "0", "0x7"], ["1", "0", "0xF"]]]];
    const T2x = 470, cw = [26, 26, 50];
    for (const [idx, y, ents] of tables) {
      ["R", "D", "PPN"].forEach((h, j) => out.push(F.t(T2x + cw.slice(0, j).reduce((s, v) => s + v, 0) + cw[j] / 2, y + 10, h, { s: 11, b: true })));
      ents.forEach((r, i) => { let x = T2x; r.forEach((c, j) => { out.push(`<rect class="bx nofill" x="${x}" y="${y + 20 + i * 24}" width="${cw[j]}" height="24"/>`, F.t(x + cw[j] / 2, y + 32 + i * 24, c, { s: 11, m: true })); x += cw[j]; }); });
      out.push(F.t(T2x - 8, y + 32, "Index: 0", { s: 11, a: "end" }));
      out.push(F.w([[L1x + 80, L1y + idx * rh + rh / 2], [T2x - 60, y + 30]]));
    }
    out.push(F.t(T2x + 50, 490, "Level 2 Page Tables", { s: 12, b: true }));
    def("q3sp26-pt2", svg(600, 505, out));
  }

  // ================================================================ Spring 2025
  R["q3sp25-p1"] = {
    statement: t`**Problem 1. Operating Systems (22 points).** Two processes, A and B, run the RISC-V programs shown below. Code listings use virtual addresses. All pseudoinstructions in these programs translate into a single RISC-V instruction. Assume all registers and memory start with a default value of zero.

| Program for process A | Program for process B |
|---|---|
| [[. = 0x0]] | [[. = 0x0]] |
| [[li t0, 0x100]] | [[li t0, 0x50]] |
| [[lw a0, 0(t0)]] | [[li t1, 0x300]] |
| [[lw a1, 0x150(t0)]] | [[loop: addi t0, t0, 0x100]] |
| [[muli t1, t0, 2]] | [[lw a1, 0(t0)]] |
| [[div t1, t0, a0]] | [[add a0, a0, a1]] |
| [[addi a1, a1, 4]] | [[blt t0, t1, loop]] |
| [[sw t1, 0(t0)]] | [[end: sw t0, 0x700(x0)]] |
| [[sw a1, 0x190(x0)]] | [[unimp]] |
| [[unimp]] | |

**(A) (4 points)** These processes run on a custom OS that supports segmentation-based (base and bound) virtual memory. Process A's virtual memory base is at physical address 0x200 and its bound is 0x200 (exclusive). Process B's base is at physical address 0x400 and its bound is 0x300 (exclusive). Which instructions cause a segmentation fault, assuming program execution continues past segmentation faults?

For the following parts, the OS uses paging-based virtual memory rather than segmentation. For both processes, the page size is $2^{10}$ bytes and only the virtual page with VPN = 0 is resident in main memory. All other VPNs raise a Page Fault exception on the first access. The OS uses timer interrupts to switch between processes A and B; if a timer interrupt occurs while one process is executing, the other process begins executing after the exception is handled. The processor has hardware for [[div rd, rs1, rs2]] (rs1 / rs2 into rd). The [[muli rd, rs1, imm]] instruction (rs1 × imm into rd) is unsupported in hardware and must be emulated in software by the OS.

**(B) (5 points)** The OS schedules process B first but sends a timer interrupt while process B is executing its [[addi]] instruction in the first iteration of its loop. What are the values of registers t0, t1, a0, a1, and pc (virtual address) in processes A and B after the timer interrupt? Which process does the OS return control to after the timer interrupt?

**(C) (3 points)** Process A begins executing. What is the address of the first instruction that raises an exception in process A, and what is its cause (Page Fault / Unsupported Instruction / Division By Zero)?

**(D) (5 points)** Process A continues executing and eventually raises a Division By Zero exception because of the [[div]] instruction. The OS handles Division By Zero exceptions in a unique way: it changes the divisor from 0 to 1 and returns control to the same process, so that the processor re-executes the [[div]] instruction. What are the values of t0, t1, a0, a1, and pc (virtual address) after the OS returns control to process A?

**(E) (5 points)** Below is a list of all exceptions raised during the execution of processes A and B, in order. The Page Fault exception is raised in process B by the [[sw t0, 0x700(x0)]] instruction. Fill in the rest of the diagram to show when the processor runs in user mode for process A, user mode for process B, or supervisor mode. The first timer interrupt is drawn as an example. Assume that no other exceptions occur, and that timer interrupts always switch control to the other process.

@fig q3sp25-time-blank`,
    solution: t`**(A)** Process A may use virtual addresses 0 to 0x1FF. [[lw a1, 0x150(t0)]] reads 0x100 + 0x150 = 0x250, outside the bound. Process B may use 0 to 0x2FF. Its loop reads 0x150, 0x250, and then 0x350, so [[lw a1, 0(t0)]] faults on the third iteration. [[sw t0, 0x700(x0)]] writes 0x700. The faulting instructions: A: [[lw a1, 0x150(t0)]]; B: [[lw a1, 0(t0)]]; B: [[sw t0, 0x700(x0)]].

**(B)** No instruction of process A has run yet, so all its registers and pc are 0. The [[addi]] in process B did not finish before the interrupt, so t0 is still 0x50.

| | t0 | t1 | a0 | a1 | pc |
|---|---|---|---|---|---|
| Process A | 0 | 0 | 0 | 0 | 0 |
| Process B | 0x50 | 0x300 | 0 | 0 | 0x8 |

The OS returns control to **A**. When it switches back to B, execution starts again at the [[addi]].

**(C)** [[lw a0, 0(t0)]] reads 0x100 (VPN 0, resident). [[lw a1, 0x150(t0)]] reads 0x250, also in VPN 0 (pages are 0x400 bytes). The first exception is the [[muli]] at **0xC**: **Unsupported Instruction**.

**(D)** t0 = 0x100, t1 = 0x200 (from the emulated [[muli]]), a0 = 1 (the OS changed the divisor register from 0 to 1), a1 = 0, pc = 0x10 (the [[div]] runs again).

**(E)**

@fig q3sp25-time

After each exception the processor goes to supervisor mode. An unsupported instruction and a division by zero return to the same process (A). Each timer interrupt switches to the other process. The keyboard interrupt and the page fault both return to process B.`,
  };

  R["q3sp25-p2"] = {
    statement: t`**Problem 2. Virtual Memory (22 points).** Ben Bitdiddle analyzes the page table of his RISC-V processor. It has $2^{23}$ bytes of virtual memory, 24-bit physical addresses, and pages of 4096 ($2^{12}$) bytes.

**(A) (2 points)** For a single-level (flat) page table where each entry has a dirty bit and a resident bit, find the size of a page table entry (in bits) and the number of entries in the page table. Your answer can be a product or exponent.

**(B) (1 point)** Assuming the page table is not in physical memory, what is the largest fraction of virtual memory that can be resident in physical memory at one time?

**(C) (2 points)** If we double the size of virtual memory but keep the same page size and physical memory size, how do the width of each page table entry and the number of entries change? Use (a) doubled, (b) increased by 1, (c) stays the same, (d) decreased by 1, (e) halved.

For the rest of the problem, keep the virtual memory at $2^{23}$ bytes (not doubled).

**(D) (8 points)** A program is halted right before executing these instructions at virtual address 0x2FC:

~~~
. = 0x2FC
lw x2, 0(x6)   // x6 = 0x1C5C
sw x3, 4(x7)   // x7 = 0x6954
~~~

The first 8 entries of the page table are shown below. The page table uses LRU replacement, and all physical pages are in use.

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 0 | -- | --- | |
| 1 | 1 | 0 | 0xDC | |
| 2 | 1 | 0 | 0x43 | |
| 3 | 1 | 0 | 0xE5 | next LRU |
| 4 | 0 | -- | --- | |
| 5 | 1 | 1 | 0xA2 | LRU |
| 6 | 0 | -- | --- | |
| 7 | 1 | 1 | 0x10 | |

For each virtual address accessed by these instructions, in order, give the VPN, whether the access causes a page fault, the PPN, and the physical address (in hex; write N/A if not enough information).

**(E) (2 points)** Which virtual page(s), if any, must be written back to disk as a result of these two instructions? Give the VPN(s) and PPN(s), or None.

**(F) (2 points)** For each page size, how many unique VPNs does this code access? $2^8$ bytes per page; $2^{16}$ bytes per page.

For the rest of the problem, the page size is $2^{12}$ bytes again.

**(G) (5 points)** We add a 4-element, fully associative TLB with LRU replacement. A program is halted right before this instruction at address 0xF0A0:

~~~
. = 0xF0A0
lw x1, 0x20(x7)   // x7 = 0x2FE8
~~~

The TLB and the first 8 entries of the page table are below (both use LRU replacement; all physical pages are in use).

| TLB VPN | R | D | PPN | |
|---|---|---|---|---|
| 0x70 | 1 | 0 | 0xA2 | LRU |
| 0x2 | 1 | 1 | 0x52 | |
| 0xD3 | 1 | 1 | 0x65 | |
| 0xF | 1 | 0 | 0x10 | |

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 0 | 0xB9 | LRU |
| 1 | 0 | 0 | ---- | |
| 2 | 1 | 1 | 0x52 | |
| 3 | 0 | 0 | ---- | |
| 4 | 1 | 0 | 0x19 | |
| 5 | 1 | 1 | 0x89 | |
| 6 | 1 | 0 | 0xA7 | next LRU |
| 7 | 0 | 0 | ---- | |

For each virtual address accessed, give the VPN, TLB hit (Yes/No), page fault (Yes/No), PPN, and physical address (in hex).`,
    solution: t`**(A)** A PTE holds a PPN of 24 − 12 = 12 bits plus the dirty and resident bits: **14 bits**. There are $2^{23}/2^{12}=$ **$2^{11}$** entries.

**(B)** 1 (100%): physical memory ($2^{24}$ bytes) is larger than virtual memory, so all of it can be resident.

**(C)** Width: **c** (stays the same; the PPN width does not change). Number of entries: **a** (doubled).

**(D)**

| Virtual address | VPN | Page fault | PPN | Physical address |
|---|---|---|---|---|
| 0x2FC (fetch [[lw]]) | 0x0 | Yes | 0xA2 | 0xA22FC |
| 0x1C5C (load) | 0x1 | No | 0xDC | 0xDCC5C |
| 0x300 (fetch [[sw]]) | 0x0 | No | 0xA2 | 0xA2300 |
| 0x6958 (store) | 0x6 | Yes | 0xE5 | 0xE5958 |

VPN 0 is not resident, so it takes the LRU page, VPN 5 (PPN 0xA2). VPN 6 faults next and takes the next LRU page, VPN 3 (PPN 0xE5).

**(E)** VPN **0x5**, PPN **0xA2**: it was dirty. VPN 3 was clean, so it is not written back.

**(F)** $2^8$-byte pages: 0x2FC, 0x300 → VPNs 0x2 and 0x3; 0x1C5C → 0x1C; 0x6958 → 0x69: **4** VPNs. $2^{16}$-byte pages: all addresses are in VPN 0: **1**.

**(G)**

| Virtual address | VPN | TLB hit | Page fault | PPN | Physical address |
|---|---|---|---|---|---|
| 0xF0A0 | 0xF | Yes | No | 0x10 | 0x100A0 |
| 0x3008 | 0x3 | No | Yes | 0xB9 | 0xB9008 |

0x2FE8 + 0x20 = 0x3008 is in VPN 3, which is not in the TLB and not resident. The page fault takes the LRU physical page, VPN 0's PPN 0xB9.`,
  };

  R["q3sp25-p3"] = {
    statement: t`**Problem 3. Exception (mis)handler (20 points).** Mr. Chet G. Peaty writes RISC-V exception handlers. Your clients use cheap RV32I processors, so they need a handler that emulates multiply instructions. A colleague already wrote the multiply emulator [[emulate_mul]]: it takes the instruction word in a0 and a pointer to the [[curProc]] struct in a1, reads the source registers from [[curProc]], multiplies, and stores the result in the destination register in [[curProc]] (no other values change). The handler supports no other exceptions. His possibly faulty [[ex_handler]] saves the user registers and the exception PC to [[curProc]], reads the faulting instruction and calls the emulator, restores the registers and PC, and returns to user space.

~~~
/* USER SPACE (client code) */
calc_volume:
    lw a1, 0x0(a0)
    lw a2, 0x4(a0)
    mul a3, a1, a2
    lw a4, 0x8(a0)
    mul a0, a3, a4
    ret

/* KERNEL SPACE (Mr. Chet G. Peaty) */
ex_handler:
    csrw mscratch, a1     // Reg[mscratch] = a1
    // save regs to curProc using mscratch ...
    csrr a2, mepc         // save pc to curProc
    lw a1, curProc
    sw a2, 0(a1)
    lw a0, 0(a2)          // read mul inst. from memory
    call emulate_mul
    lw a1, curProc        // restore pc from curProc
    lw a2, 0(a1)
    csrw mepc, a2
    // restore regs from curProc ...
    mret                  // return to the user process
    // other unrelated instructions
    addi a4, a5, 4
    xori a2, a3, -1

typedef struct { int pc; int regs[31]; } ProcState;
ProcState* curProc;
~~~

[[csrr]] reads a CSR and [[csrw]] writes one. [[mret]] returns from the handler to user mode and behaves like a branch: it is resolved in the EXE stage.

**(A) (6 points)** The code runs on a standard 5-stage pipelined processor with full bypassing and annulment, lazy exception handling (just before the commit point), branches predicted not taken and resolved in EXE. Fill in the pipeline diagram until the cycle in which the handler's [[csrw]] enters IF. Write -- for a nop.

@fig q3sp25-p3a-blank

**(B) (2 points)** A client reports that their program never returns from [[calc_volume]]. Explain why.

**(C) (5 points)** With lazy exception handling, fill in the pipeline diagram from when the handler first returns to user code until the handler's [[csrw]] enters IF again. The handler's [[mret]] is shown.

@fig q3sp25-p3c-blank

**(D) (2 points)** Add exactly one instruction to the handler to fix it. Where does it go, and what is it?

**(E) (5 points)** Now assume a single-cycle processor with one memory for data and instructions, and no virtual memory (all code shares one address space). The simplified handler below replaces the faulting instruction:

~~~
calc_volume:            // same code as above
    ...
// unrelated instructions
addi t6, t9, 4
xor s1, s2, s3

ex_handler:
    csrr a0, mepc
    lw a1, nop_slide
    sw a1, 0(a0)
    mret
nop_slide:
    sll x0, x1, x2
    add x0, x3, x4
    xor x0, x5, x6
~~~

The client calls [[calc_volume]] a hundred times in a loop. How many times is the handler called: still an infinite loop, once, twice, a hundred times, or two hundred times?`,
    solution: t`**(A)** The first [[mul]] reaches the commit point (end of MEM) in cycle 105. It is annulled with the two instructions behind it, and the handler's [[csrw]] is fetched in cycle 106.

@fig q3sp25-p3a

**(B)** The handler never adds 4 to the saved pc. It returns to the faulting [[mul]], which faults again: an infinite loop.

**(C)** [[mret]] resolves in EXE in cycle 202 and annuls [[addi]] and [[xori]]. The [[mul]] is fetched in 203, faults at its commit point, and [[csrw]] is fetched in 207.

@fig q3sp25-p3c

**(D)** [[addi a2, a2, 4]], right before [[csrw mepc, a2]].

The official key also accepts the place right after [[csrr a2, mepc]]. That place does not work: [[lw a0, 0(a2)]] then reads the instruction after the [[mul]], so [[emulate_mul]] gets the wrong instruction. The code editor's RISC-V simulator shows this.

**(E)** **Twice.** Each call replaces the faulting instruction with [[sll x0, x1, x2]] (a nop). After both [[mul]] instructions are replaced, the handler is never called again (the program gives wrong results, but it does not trap).`,
  };

  R["q3sp25-p4"] = {
    statement: t`**Problem 4. E-Commerce Synchronization (18 points).** 6191 Mercato has two kinds of threads, with any number of each. Producers create products; the warehouse holds at most 500 products, and more are wasted. Sales threads let a customer buy a finished product; [[buy_product()]] removes a product from the warehouse and ships it.

~~~
Shared Memory:   int stored = 0

Producer:                          Sales:
if stored < 500 {                  if stored > 0 {
   stored = stored + 1                buy_product()
   create_product()                   stored = stored - 1
}                                  }
~~~

**(A) (4 points)** With this code, is each condition possible? 1. You exceed the capacity of 500 products. 2. A customer tries to buy a product that does not exist.

**(B) (14 points)** Customers complain about faulty products, so you add a single Quality Assurance (QA) thread. After a product is created and stored, QA must inspect it before a customer can buy it. Inspection is costly, so QA works on batches of ten products. The code must:

- never store more than 500 products in the warehouse;
- allow many producer and sales threads, but only one QA thread;
- inspect products in batches of 10;
- let a customer buy only a product that has been created and has passed inspection;
- keep track of the total number of products created ([[count]]);
- use at most 4 semaphores, none initialized to a negative value;
- have no deadlocks and no extra precedence constraints.

Add semaphore declarations and initial values in shared memory, and [[wait(sem)]] and [[signal(sem)]] calls in the code. "wait(sem) x n" means n calls in a row.

~~~
Shared Memory:
int count = 0     // total number of products created

Producer:               QA:                    Sales:
count = count + 1       inspect_10()           buy_product()
create_product()        goto QA                goto Sales
goto Producer
~~~`,
    solution: t`**(A)** 1. **Possible**: two producers can both see [[stored < 500]] (or both run [[stored = stored + 1]] at once and lose an update), so more than 500 products are created. 2. **Possible**: two sales threads can both see [[stored > 0]] when one product is left (or lose a decrement), so a customer tries to buy a product that is not there.

**(B)** Semaphores: [[lock = 1]], [[capacity = 500]], [[inspect = 0]], [[finished = 0]].

~~~
Producer:                 QA:                        Sales:
wait(capacity)            wait(inspect) x 10         wait(finished)
wait(lock)                inspect_10()               buy_product()
count = count + 1         signal(finished) x 10      signal(capacity)
signal(lock)              goto QA                    goto Sales
create_product()
signal(inspect)
goto Producer
~~~

[[capacity]] counts free warehouse spaces; a space is freed only when a product is sold. [[inspect]] counts products waiting for QA, so QA waits for 10 of them. [[finished]] counts inspected products ready to sell. [[lock]] makes the update of [[count]] atomic.`,
  };

  const coh = (rows, inv) => `| Access | Shared bus transactions | P1: A | P1: B | P2: A | P2: B${inv ? " | P1 inv. buffer | P2 inv. buffer" : ""} |
|---|---|---|---|---|---|${inv ? "---|---|" : ""}
${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}`;

  R["q3sp25-p5"] = {
    statement: t`**Problem 5. Cache Coherence (18 points).** Ben Bitdiddle designs a snoopy, write-invalidate MSI protocol for write-back caches. Processors P1 and P2 have private snoopy caches, both initially empty. The access sequence is:

~~~
I0 P1: read A
I1 P2: read B
I2 P1: write A
I3 P1: write B
I4 P2: write B
I5 P1: read B
I6 P2: read A
~~~

**(A) (9 points)** Blocks A and B do not conflict in the cache. Using the MSI protocol below, give the cache line states for A and B after each access, and each bus transaction with the processor that starts it and the address (for example P1: BusRd(A)).

@fig q3-msi

**(B) (9 points)** Repeat part A with the MESI protocol below.

@fig q3-mesi`,
    solution: t`**(A) MSI**

${coh([["After P1 reads A", "P1: BusRd(A)", "S", "I", "I", "I"], ["After P2 reads B", "P2: BusRd(B)", "S", "I", "I", "S"], ["After P1 writes A", "P1: BusRdX(A)", "M", "I", "I", "S"], ["After P1 writes B", "P1: BusRdX(B)", "M", "M", "I", "I"], ["After P2 writes B", "P2: BusRdX(B); P1: BusWB(B)", "M", "I", "I", "M"], ["After P1 reads B", "P1: BusRd(B); P2: BusWB(B)", "M", "S", "I", "S"], ["After P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S", "S", "S", "S"]])}

**(B) MESI**

${coh([["After P1 reads A", "P1: BusRd(A)", "E", "I", "I", "I"], ["After P2 reads B", "P2: BusRd(B)", "E", "I", "I", "E"], ["After P1 writes A", "none", "M", "I", "I", "E"], ["After P1 writes B", "P1: BusRdX(B)", "M", "M", "I", "I"], ["After P2 writes B", "P2: BusRdX(B); P1: BusWB(B)", "M", "I", "I", "M"], ["After P1 reads B", "P1: BusRd(B); P2: BusWB(B)", "M", "S", "I", "S"], ["After P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S", "S", "S", "S"]])}

A read miss with no other sharer goes to E, so the first write to A (E → M) needs no bus transaction.`,
  };

  // ================================================================ Fall 2025
  R["q3fa25-p1"] = {
    statement: t`**Problem 1. Operating Systems (24 points).** Two processes, A and B, run the RISC-V programs below. Code listings use virtual addresses. All pseudoinstructions translate into a single RV32I instruction.

~~~
Process A                          Process B
.= 0x0                             .= 0x0
li a0, 0                           li t0, 0x500
li a1, 0x50                        loopB:
li a7, 0                             addi t1, t1, 1
loopA:                               li a0, 0x50
  slli a3, a0, 2                     li a7, 0x1B
  lw a3, 0x50(a3)                    ecall
  add a7, a7, a3                     bneq t0, t1, loopB
  lw a3, 0x50(zero)                ret
  mv t0, a0
  mv t1, a1                        .= 0x50
  div a7, a3, a1                     .ascii "Hello from Process B\n"
  mv a0, t0
  mv a1, t1
  bge a7, a1, end
  mv a3, a0
  addi a0, a0, 1
  blt a3, a1, loopA
end:
  ret
~~~

The OS supports segmentation-based virtual memory. Process A: base register = 0x100, bound register = 0x100. Process B: base register = 0x200, bound register = 0x100. The [[print_string]] system call has syscall number 0x1B and takes the address of a string to print as its argument. System calls do not modify any registers. Instructions that are not in RV32I are illegal, and illegal instructions can be emulated in software. All registers and unspecified memory start at zero.

**(A) (2 points)** What is the physical address of the [[slli]] instruction, and of the start of the string "Hello from Process B\n"?

**(B) (4 points)** For each instruction, give the exception it causes (Division by zero / Illegal instruction / System call / Memory fault), or None: [[lw a3, 0x50(a3)]] in A; [[lw a3, 0x50(zero)]] in A; [[div a7, a3, a1]] in A; [[addi a0, a0, 1]] in A.

For parts (C) and (D): instructions run on a single-cycle processor, system calls do not change registers, illegal instructions are emulated in software, and registers and unspecified memory start at zero.

**(C) (9 points)** Every 20 ms a timer interrupt makes the kernel switch between processes A and B. Only user-space time counts (time in the kernel does not). Process A starts first, and each user instruction takes 2 ms, even if it causes an exception. At 0 ms the first instruction of A is about to begin; at 2 ms it has finished. At 26 ms, 30 ms, and 50 ms, which process is running, which instruction has just completed, and what are a0 and a7? Write CAN'T TELL if you cannot tell.

**(D) (3 points)** We never see a memory fault, and "Hello from Process B" is printed 6,191 times. This is due to an error in the kernel. Which errors are possible? (a) on return to user space the handler sets pc to mepc − 4; (b) it sets pc to mepc; (c) it sets pc to mepc + 4; (d) the handler does not save or restore registers correctly; (e) none of the above.

**(E) (6 points)** The exception handler [[toy_handler]] below always returns to the instruction right after the one that caused the exception. There are no timer interrupts now. The processor is a standard 5-stage pipeline with full bypassing and branch annulment; branches are predicted not taken, and [[mret]] behaves like a branch resolved in EXE. Exceptions are handled lazily (at the commit point).

~~~
toy_handler:
  csrw mscratch, a1
  csrr a2, mepc
  mret
  and a2, a2, a1
  slli a2, a2, 1
~~~

Process B has just entered the loop. Fill in the pipeline diagram starting with the [[ecall]], fetched in cycle 100. Write ? if you cannot tell which instruction is in a stage.

@fig q3fa25-p1e-blank`,
    solution: t`**(A)** [[slli]] is at virtual address 0xC in A: 0x100 + 0xC = **0x10C**. The string is at virtual 0x50 in B: 0x200 + 0x50 = **0x250**.

**(B)** [[lw a3, 0x50(a3)]]: **Memory fault** (a3 = 4·a0 grows until 0x50 + a3 passes the bound 0x100). [[lw a3, 0x50(zero)]]: **None**. [[div a7, a3, a1]]: **Illegal instruction** ([[div]] is not in RV32I). [[addi a0, a0, 1]]: **None**.

**(C)**

| | 26 ms | 30 ms | 50 ms |
|---|---|---|---|
| Current process | B | B | A |
| Completed instruction | [[li a0, 0x50]] | [[ecall]] | [[addi a0, a0, 1]] |
| a0 | 0x50 | 0x50 | 1 |
| a7 | 0 | 0x1B | 0 |

A runs 10 instructions (0–20 ms), then B runs from 20 ms: [[li t0]] (22), [[addi t1]] (24), [[li a0]] (26), [[li a7]] (28), [[ecall]] (30). At 40 ms A resumes with its 11th instruction.

**(D)** (a), (b), and (d). Returning to mepc or mepc − 4 re-executes the [[ecall]] (or the instruction before it) forever, and corrupted registers can keep the loop counter from reaching 0x500. Returning to mepc + 4 is correct.

**(E)**

@fig q3fa25-p1e

The [[ecall]] reaches the commit point in cycle 103; the instructions behind it are annulled and [[csrw]] is fetched in 104. [[mret]] resolves in EXE in cycle 108, annuls [[and]] and [[slli]], and [[bneq]] (the instruction after the [[ecall]]) is fetched in 109. A version where [[ecall]] continues to WB in 104 is also accepted, because [[ecall]] writes no registers or memory.`,
  };

  R["q3fa25-p2"] = {
    statement: t`**Problem 2. Virtual Memory (20 points).** You write a simple web server that serves lab handouts. It runs on a RISC-V processor with 32-bit virtual addresses, 26-bit physical addresses, and a two-level page table: the level-1 (L1) table uses 8 bits for indexing, the level-2 (L2) tables use 12 bits, and pages are 4 KB.

| bits 31–24 | bits 23–12 | bits 11–0 |
|---|---|---|
| L1 index | L2 index | Page offset |

**(A) (6 points)** Entries at both levels hold two status bits (resident and dirty) and the PPN. Find the number of entries in one L1 table, the number of entries in one L2 table, the size of one entry (bytes), and the total size of one L1 table and of one L2 table (bytes).

Page tables live in main memory. When a table is created, the OS allocates $n$ free pages for it; space left on the last page is not used for anything else.

**(B) (2 points)** How many pages does one L1 table need? One L2 table? (Round up.)

The server code takes 8 KB (including its local variables) and each lab handout takes 8 KB. The virtual layout (inclusive ranges) is: server code 0x00000000–0x00001FFF; Lab k handout 0x0k000000–0x0k001FFF for k = 1 to 7. Code and handouts total 64 KB, and you set the server's memory limit to 128 KB. The server soon runs out of memory.

**(C) (3 points)** How many L2 page tables are needed to map all the lab files and the server code in this layout?

**(D) (3 points)** How much memory (KB) do the page tables use?

**(E) (6 points)** Propose a new layout for the handouts (a start address for each file; files must not overlap) that minimizes page-table memory. How many L2 tables does it need, and how much memory (KB) do the page tables use?`,
    solution: t`**(A)** L1: $2^8=$ **256** entries. L2: $2^{12}=$ **4096** entries. An entry holds a 14-bit PPN (26 − 12) plus 2 status bits = 16 bits = **2 bytes**. L1 table: 256 × 2 = **512** bytes. L2 table: 4096 × 2 = **8192** bytes.

**(B)** L1: **1** page. L2: 8192 / 4096 = **2** pages.

**(C)** The eight regions have eight different L1 indices (0x00 to 0x07), so they need **8** L2 tables.

**(D)** One page (4 KB) for the L1 table plus 2 pages for each of 8 L2 tables (16 pages = 64 KB): **68 KB**.

**(E)** Put everything under one L1 index, for example code at 0x00000000 and Lab k at 0x00002000·k (0x2000, 0x4000, …, 0xE000). The top 8 bits must be the same, and the files need different L2 indices (steps of at least 0x2000, because each file is 2 pages). Then **1** L2 table is needed: 4 KB + 8 KB = **12 KB**.`,
  };

  R["q3fa25-p3"] = {
    statement: t`**Problem 3. Coffee Shop Synchronization (18 points).** A café runs several barista threads and one server thread. There is one espresso machine (used only by [[pull_espresso_shot()]]) and one milk steamer (used only by [[steam_milk()]]); two baristas using the same machine at once ruin both drinks. The pickup counter holds at most 12 finished drinks; several baristas and the server may use it at the same time. The server takes drinks one at a time and cannot take from an empty counter. The café tracks a total latte-art score.

~~~
Shared Memory:   int total_art_score = 0;

barista:                                   serve_loop:
  pull_espresso_shot();                      take_from_counter();
  steam_milk();                              serve_to_customer();
  pour_latte_art();                          goto serve_loop;
  int drink_rating = score_art();
  int total = total_art_score + drink_rating;
  total_art_score = total;
  place_on_counter();
  goto barista;
~~~

**(A) (6 points)** Three baristas (Bean, Crema, Foam) run this code with no synchronization. Is each scenario possible?

1. Initially [[total_art_score == 5]]; Bean's rating is 1 and Crema's is 3. After both finish their updates, [[total_art_score == 5]].
2. Initially [[total_art_score == 0]]; Bean 2, Crema 4, Foam 1. After all three finish, [[total_art_score == 4]].
3. Bean and Crema use the espresso machine at the same time and ruin both drinks.

**(B) (12 points)** Add semaphores so that: at most one barista is in [[pull_espresso_shot()]] and at most one in [[steam_milk()]]; the counter never holds more than 12 drinks and the server never takes from an empty counter; baristas block only at [[place_on_counter()]] when the counter is full; [[total_art_score]] always equals the sum of all ratings so far; locks cover the shortest reasonable region; there are no deadlocks and no extra precedence constraints. Use at most 5 semaphores, none initialized to a negative value, and only add declarations and [[wait]]/[[signal]] calls.`,
    solution: t`**(A)** 1. **Not possible**: each update writes 5 + 1, 5 + 3, or 9; no interleaving leaves 5 after a write. 2. **Possible**: Crema reads 0 first, Bean and Foam do their updates, and Crema writes 0 + 4 last. 3. **Possible**: nothing stops two baristas from entering [[pull_espresso_shot()]] together.

**(B)**

~~~
semaphore espresso_sem = 1;    semaphore milk_sem = 1;
semaphore counter_slots = 12;  semaphore drinks_ready = 0;
semaphore score_lock = 1;

barista:                                   serve_loop:
  wait(espresso_sem);                        wait(drinks_ready);
  pull_espresso_shot();                      take_from_counter();
  signal(espresso_sem);                      signal(counter_slots);
  wait(milk_sem);                            serve_to_customer();
  steam_milk();                              goto serve_loop;
  signal(milk_sem);
  pour_latte_art();
  int drink_rating = score_art();
  wait(score_lock);
  int total = total_art_score + drink_rating;
  total_art_score = total;
  signal(score_lock);
  wait(counter_slots);
  place_on_counter();
  signal(drinks_ready);
  goto barista;
~~~

[[counter_slots]] and [[drinks_ready]] form a bounded buffer of 12. [[score_lock]] protects only the read-modify-write of the score. No semaphores are held while waiting for another, so there is no deadlock.`,
  };

  R["q3fa25-p4"] = {
    statement: t`**Problem 4. Cache Coherence (20 points).** Ben Bitdiddle designs a 2-core system; each core (P1, P2) has a private cache kept coherent by a snoopy, write-invalidate MSI protocol. The correct MSI protocol is:

@fig q3-msi

**(A) (10 points)** Ben's bug: on a processor write in state I, the cache issues a **BusRd** instead of a BusRdX (red edge below). All other transitions are correct.

@fig q3-msi-bugA

Using Ben's protocol, give the state of line A in each cache after each access, and the bus transactions with the processor that starts each one (or NONE). The accesses are: I0 P1 writes A; I1 P2 reads A; I2 P2 writes A; I3 P1 writes A; I4 P2 reads A; I5 P1 reads A. Then: do some loads return stale data, and which? Is the hit ratio lower, higher, or the same as with correct MSI, and which accesses changed between hit and miss?

**(B) (10 points)** Ben fixes that bug but adds another: a BusRd seen in state M moves the line to **I** instead of S (red edge below). Repeat part A for the same accesses.

@fig q3-msi-bugB`,
    solution: t`**(A)**

| Access | Shared bus transactions | P1: A | P2: A |
|---|---|---|---|
| I0: P1 writes A | P1: BusRd(A) | M | I |
| I1: P2 reads A | P2: BusRd(A); P1: BusWB(A) | S | S |
| I2: P2 writes A | P2: BusRdX(A) | I | M |
| I3: P1 writes A | P1: BusRd(A); P2: BusWB(A) | M | S |
| I4: P2 reads A | NONE | M | S |
| I5: P1 reads A | NONE | M | S |

At I3, P1 writes after only a BusRd, so P2 keeps a shared copy. I4 then hits in P2 and reads the old value: **stale data: Yes, I4**. With correct MSI, I4 would miss; with the bug it hits: **hit ratio higher; changed: I4**.

**(B)**

| Access | Shared bus transactions | P1: A | P2: A |
|---|---|---|---|
| I0: P1 writes A | P1: BusRdX(A) | M | I |
| I1: P2 reads A | P2: BusRd(A); P1: BusWB(A) | I | S |
| I2: P2 writes A | P2: BusRdX(A) | I | M |
| I3: P1 writes A | P1: BusRdX(A); P2: BusWB(A) | M | I |
| I4: P2 reads A | P2: BusRd(A); P1: BusWB(A) | I | S |
| I5: P1 reads A | P1: BusRd(A) | S | S |

Giving up a copy too early never returns stale data: **stale data: No, NONE**. P1 loses its copy at I4, so I5 misses where correct MSI (P1 in S) would hit: **hit ratio lower; changed: I5**.`,
  };

  R["q3fa25-p5"] = {
    statement: t`**Problem 5. Performance Engineering and Loops (18 points).** A kernel computes the vector-matrix product $C = A\cdot B$: $A[0..n-1]$ is a vector, $B[0..n-1][0..n-1]$ an $n\times n$ matrix stored in row-major order, and $C[0..n-1]$ the output vector. Each element is one 4-byte word, and vector elements are stored consecutively. The cache has 4-word blocks, 4 sets, and 4 ways (64 words).

~~~
// Version 1 (outer loop over rows of B)      // Version 2 (outer loop over columns of B)
for (int i = 0; i < n; ++i)                   for (int j = 0; j < n; ++j)
  for (int j = 0; j < n; ++j)                   for (int i = 0; i < n; ++i)
    C[j] += A[i] * B[i][j];                       C[j] += A[i] * B[i][j];
~~~

**(A) (2 points)** For parts A and B, each array has its own cache (no interference), and $n = 2048$. Which version has better cache performance? Why?

**(B) (8 points)** Now tile both dimensions of $B$ with the same tile size $t$: work on a $t\times t$ tile of $B$ and the matching parts of $A$ and $C$ before moving on. Pick $t$ so that one tile of each array fits in its own cache ($n = 2048$). Write the outer tile loops ($i_t$, $j_t$) in the order that maximizes reuse of $B$'s tile. If the row and column tile sizes of $B$ may differ, should the tile have the same number of rows and columns, more columns, or more rows?

**(C) (2 points)** In practice all three arrays share one cache. Consider only capacity misses, with a 64-word fully associative cache (4-word blocks). What is the largest tile size $t$ such that all elements of all three arrays used by the two innermost loops fit in the cache? ($t$ need not be a power of 2.)

**(D) (6 points)** With $t = 4$ and the original 4-set, 4-way cache, the arrays $A$, $B$, $C$ all start at addresses ending in 0x0000, $n = 2048$. For the tile with $i_t = 0$, $j_t = 8$, which arrays map to each cache set, and which sets likely have conflict misses? Does the conflict pattern change for different tiles: no change, change for different $i_t$, change for different $j_t$?`,
    solution: t`**(A)** **Version 1**: it streams rows of $B$ and $C$ sequentially (good spatial locality). Version 2 walks down columns of $B$ with a stride of $n$ words, so almost every access to $B$ misses.

**(B)** **$t = 4$**: each row of a 4×4 tile of $B$ is one block, and with a row length of 2048 words all tile rows map to the same set, so at most 4 rows fit (4 ways). A fifth row would evict one. Loop order:

~~~
for (int i_t = 0; i_t < n; i_t += t)
  for (int j_t = 0; j_t < n; j_t += t)
    for (int i = i_t; i < i_t + t; i++)
      for (int j = j_t; j < j_t + t; j++)
        C[j] += A[i] * B[i][j];
~~~

With different sizes: **more columns in a tile** (a longer row spans more blocks, which go to different sets).

**(C)** **6**: with $t = 6$, $A$ uses 2 blocks, $B$ uses 6 rows × 2 blocks = 12, and $C$ uses 2: 16 blocks = 64 words.

**(D)** Set 0: A (no conflict). Set 1: none. Set 2: B and C (likely conflicts: the four rows of $B$'s tile plus $C[8..11]$ need 5 blocks in a 4-way set). Set 3: none. The pattern **changes for different $i_t$ and for different $j_t$**, because the sets used by $A$ depend on $i_t$ and the sets used by $B$ and $C$ depend on $j_t$.`,
  };

  // ================================================================ Spring 2026
  R["q3sp26-p1"] = {
    statement: t`**Problem 1. Operating Systems & Virtual Memory (18 points).** Two processes run on a RISC-V processor with virtual memory: a 1-level page table per process, and a 2-entry fully associative TLB with LRU replacement. Pages are 256 ($2^8$) bytes, virtual addresses are 16 bits, and physical addresses are 12 bits. The TLB is flushed on every context switch. For each part, give the answer or write CAN'T TELL. All memory accesses are legal, and neither process has run yet. The TLB starts empty.

| Process A VPN | R | D | PPN |
|---|---|---|---|
| 0x10 | 1 | 0 | 0x3 |
| 0x11 | 1 | 0 | 0x7 |
| 0x20 | 1 | 0 | 0x5 |

| Process B VPN | R | D | PPN |
|---|---|---|---|
| 0x10 | 1 | 0 | 0x9 |
| 0x12 | 1 | 0 | 0x4 |
| 0x20 | 1 | 0 | 0x6 |

| Physical address | Data |
|---|---|
| 0x0340 | 111 |
| 0x0440 | 555 |
| 0x0540 | 333 |
| 0x0640 | 666 |
| 0x0750 | 222 |
| 0x0940 | 444 |
| all others | unknown |

Both processes start with x1 = 0x1040, x2 = 0x2040, and PC = 0x1000. Instructions and data may share a page.

~~~
Process A                 Process B
. = 0x1000                . = 0x1000
lw x3, 0(x1)              lw x3, 0(x1)
lw x4, 0(x2)              sw x3, 0(x2)
sw x3, 0x10(x2)           lw x4, 0(x2)
lw x5, 0x10(x2)           lw x5, 0x240(x1)
ret                       ret
~~~

**(A) (4 points)** After process A executes its first 3 instructions, what are x3 and x4, and what does the TLB hold (VPN → PPN, ignoring status bits) before any context switch?

**(B) (3 points)** The OS then switches to process B, which executes its first 2 instructions. What is x3, and what does the TLB hold just before the switch back to A?

**(C) (2 points)** Which state must be saved for the old process on a context switch? 1. Virtual PC; 2. Physical PC; 3. Register values; 4. Physical pages used by the old process; 5. Processor pipeline state.

**(D) (4 points)** The OS then runs A to completion, then runs B to completion. What are B's x4 and x5, and what are the final TLB contents?

**(E) (3 points)** Suppose the TLB is NOT flushed on a context switch and stores only VPN → PPN (no process ID), with the same execution as in A–D. Which translation is the first one that is wrong? Give the virtual address, the wrong physical address, and the correct one.

**(F) (2 points)** Now each TLB entry also stores a process ID, (PID, VPN) → PPN, and the TLB is not flushed. Is execution still correct? How many misses of the original execution become hits?`,
    solution: t`**(A)** Fetch 0x1000 → VPN 0x10 → PPN 0x3. [[lw x3, 0(x1)]] reads 0x1040 → 0x340: **x3 = 111**. [[lw x4, 0(x2)]] reads 0x2040 → VPN 0x20 → 0x540: **x4 = 333**. [[sw x3, 0x10(x2)]] writes 111 to 0x550. TLB: **0x10 → 0x3, 0x20 → 0x5**.

**(B)** TLB flushed. B: 0x1040 → PPN 0x9 → 0x940: **x3 = 444**. [[sw x3, 0(x2)]] writes 444 to 0x640 (VPN 0x20 → 0x6). TLB: **0x10 → 0x9, 0x20 → 0x6**.

**(C)** **1 and 3**: the virtual PC and the register values. The page tables already record the physical pages, and the pipeline is drained.

**(D)** B's [[lw x4, 0(x2)]] reads 0x640, which holds 444: **x4 = 444**. [[lw x5, 0x240(x1)]] reads 0x1280 → VPN 0x12 → PPN 0x4 → 0x480, whose value is unknown: **x5 = CAN'T TELL**. Final TLB: **0x10 → 0x9, 0x12 → 0x4** (0x12 replaced the LRU entry 0x20).

**(E)** When A runs again, its fetch of **0x1000** hits B's stale entry 0x10 → 0x9: it uses **0x900** instead of the correct **0x300**.

**(F)** **Yes**, it is correct. **0** misses become hits: each process's entries are evicted by the other process before they are reused.`,
  };

  R["q3sp26-p2"] = {
    statement: t`**Problem 2. Virtual Memory (18 points).** A RISC-V processor has $2^{32}$ bytes of virtual memory, $2^{26}$ bytes of physical memory, and pages of $2^{16}$ bytes.

**(A) (2 points)** For a flat page table whose entries hold a dirty bit and a resident bit, give the size of a page table entry (bits) and the number of entries.

**(B) (5 points)** A program is halted right before this code, which starts at virtual address 0x10000:

~~~
. = 0x10000
j label1

. = 0x3FFA0
label1:
sw x4, 0(x5)   // x5 = 0x5303C
lw x3, 8(x7)   // x7 = 0x67890
~~~

The first 8 page table entries are below. The page table uses LRU replacement, and all physical pages are in use.

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 0 | 0x17 | LRU |
| 1 | 1 | 0 | 0x9A | |
| 2 | 1 | 1 | 0x41 | |
| 3 | 0 | --- | --- | |
| 4 | 1 | 1 | 0x10 | next LRU |
| 5 | 0 | --- | --- | |
| 6 | 1 | 1 | 0x27 | |
| 7 | 1 | 0 | 0x5 | |

List all virtual addresses accessed, in order. For each, give the VPN, page fault (Yes/No), PPN, and physical address (hex).

**(C) (2 points)** Which virtual pages are evicted as a result? For each, give the PPN that must be written back to disk, or None.

**(D) (5 points)** Same processor, now with a 4-entry direct-mapped TLB indexed by the 2 low bits of the VPN. Just before the code runs, the TLB and page table are as below. Update every row that changes after the same code runs. A dirty bit set in the TLB is copied to the page table only when the translation is evicted from the TLB.

| TLB index | VPN | V | R | D | PPN |
|---|---|---|---|---|---|
| 0 | 0x10 | 1 | 1 | 0 | 0x19 |
| 1 | 0x19 | 1 | 1 | 1 | 0x60 |
| 2 | 0x6 | 1 | 1 | 1 | 0x27 |
| 3 | 0x33 | 1 | 1 | 0 | 0x70 |

(The page table is the same as in part B.)

**(E) (4 points)** A new processor has a 5-bit VPN translated by the two-level page table below: the top 3 VPN bits index the first level, the bottom 2 bits index the second level, and the low 16 bits of the address are the page offset. The level-2 entries hold PPNs. Translate 0x124400, 0x55374, and 0x73899 (or write PAGE FAULT).

@fig q3sp26-pt2`,
    solution: t`**(A)** PPN: 26 − 16 = 10 bits, plus 2 status bits: **12 bits**. Entries: $2^{32}/2^{16}=$ **$2^{16}$**.

**(B)**

| Virtual address | VPN | Page fault | PPN | Physical address |
|---|---|---|---|---|
| 0x10000 | 0x1 | No | 0x9A | 0x9A0000 |
| 0x3FFA0 | 0x3 | Yes | 0x17 | 0x17FFA0 |
| 0x5303C | 0x5 | Yes | 0x10 | 0x10303C |
| 0x3FFA4 | 0x3 | No | 0x17 | 0x17FFA4 |
| 0x67898 | 0x6 | No | 0x27 | 0x277898 |

VPN 3 takes the LRU page (VPN 0's PPN 0x17); VPN 5 takes the next LRU page (VPN 4's PPN 0x10).

**(C)** VPN **0x0**: clean, **None**. VPN **0x4**: dirty, PPN **0x10** is written back.

**(D)** Changed rows. Page table: VPN 0: R = 0; VPN 3: R = 1, D = 0, PPN 0x17; VPN 4: R = 0; VPN 5: R = 1, D = 0, PPN 0x10 (the store's dirty bit is still only in the TLB). TLB: index 1: VPN 0x5, V = 1, R = 1, D = 1, PPN 0x10; index 3: VPN 0x3, V = 1, R = 1, D = 0, PPN 0x17. (Index 2 hits for VPN 6 and does not change.)

**(E)** 0x124400: VPN 0x12 = 100 10 → L1 index 4, L2 index 2 → PPN 0x9 → **0x94400**. 0x55374: VPN 0x5 = 001 01 → L1 index 1, L2 index 1 → R = 0 → **PAGE FAULT**. 0x73899: VPN 0x7 = 001 11 → L1 index 1, L2 index 3 → PPN 0x8 → **0x83899**.`,
  };

  R["q3sp26-p3"] = {
    statement: t`**Problem 3. Exceptions (16 points).** Ben sends messages with run-length encoding: "AABBCDDEEE" becomes (A, 2), (B, 2), (C, 1), (D, 2), (E, 3). His C code:

~~~
typedef struct {
    char letter;
    int freq;
} Message;

Message messages[3] = {{'A',0x01234567}, {'B',0x23456789}, {'C',0x3456789A}};
~~~

Struct data is stored contiguously, with no padding. The array is at 0x1000 ('A' = 0x41, 'B' = 0x42, 'C' = 0x43):

| Address | 0x1009 | 0x1008 | 0x1007 | 0x1006 | 0x1005 | 0x1004 | 0x1003 | 0x1002 | 0x1001 | 0x1000 |
|---|---|---|---|---|---|---|---|---|---|---|
| Data | 0x23 | 0x45 | 0x67 | 0x89 | 0x42 | 0x01 | 0x23 | 0x45 | 0x67 | 0x41 |

| Address | 0x1013 | 0x1012 | 0x1011 | 0x1010 | 0x100F | 0x100E | 0x100D | 0x100C | 0x100B | 0x100A |
|---|---|---|---|---|---|---|---|---|---|---|
| Data | | | | | | 0x34 | 0x56 | 0x78 | 0x9A | 0x43 |

**(A) (2 points)** The processors support only aligned loads: a word load needs an address that is a multiple of 4, and misaligned loads cause exceptions. Alice says Ben's array causes runtime errors from misaligned loads. Is she correct? Explain.

**(B) (9 points)** The OS can emulate unsupported instructions. Fill in this helper, which emulates a misaligned [[lw]]. The instruction at the current PC is a valid [[lw]]; [[curProc->regs[r]]] holds register r (all 32 registers, including x0), and [[va_to_pa]] translates virtual to physical addresses.

~~~
int va_to_pa(ProcState* curProc, int va);

ProcState* misaligned_lw_eh(ProcState* curProc) {
   int pa = va_to_pa(curProc, curProc->pc);   // physical address of instr
   int inst = *((int *) pa);                  // instruction
   int rd  = ________;
   int rs1 = ________;
   int imm = inst >> 20;
   int virtual_addr = ________;
   char* phys_addr = ________;
   // Get 4 bytes of data using byte-level loads
   uint8_t byte0 = ________;   uint8_t byte1 = ________;
   uint8_t byte2 = ________;   uint8_t byte3 = ________;
   // Combine the 4 bytes into a 32-bit data value
   int data = (int) byte0 + (int) ________ + (int) ________ + (int) ________;
   curProc->regs[rd] = data;
   curProc->pc = ________;
   return curProc;
}
~~~

**(C) (5 points)** A misaligned load can cross a page boundary and cause two page faults. Alice decides to treat the bytes on the second page as zero and not read them. Change the byte loads to do this. PAGE_SIZE, VIRTUAL_ADDR_SPACE_SIZE, and PHYS_ADDR_SPACE_SIZE (bytes) are available.

~~~
   int page_offset = ________;
   uint8_t byte0 = ________;
   uint8_t byte1 = ________;
   uint8_t byte2 = ________;
   uint8_t byte3 = ________;
~~~`,
    solution: t`**(A)** **Yes.** Each struct is 5 bytes, so the [[freq]] fields start at 0x1001, 0x1006, and 0x100B: none is a multiple of 4.

**(B)**

~~~
int rd  = (inst >> 7) & 0x1F;
int rs1 = (inst >> 15) & 0x1F;
int virtual_addr = curProc->regs[rs1] + imm;
char* phys_addr = (char*) va_to_pa(curProc, virtual_addr);
uint8_t byte0 = *phys_addr;        uint8_t byte1 = *(phys_addr + 1);
uint8_t byte2 = *(phys_addr + 2);  uint8_t byte3 = *(phys_addr + 3);
int data = (int) byte0 + (int) (byte1 << 8) + (int) (byte2 << 16) + (int) (byte3 << 24);
curProc->pc = curProc->pc + 4;
~~~

RISC-V is little-endian, so byte0 is the least significant byte.

**(C)**

~~~
int page_offset = ((int) phys_addr) % PAGE_SIZE;
uint8_t byte0 = *phys_addr;
uint8_t byte1 = (page_offset + 1 < PAGE_SIZE) ? *(phys_addr + 1) : 0;
uint8_t byte2 = (page_offset + 2 < PAGE_SIZE) ? *(phys_addr + 2) : 0;
uint8_t byte3 = (page_offset + 3 < PAGE_SIZE) ? *(phys_addr + 3) : 0;
~~~`,
  };

  R["q3sp26-p4"] = {
    statement: t`**Problem 4. Synchronization (16 points).** The TAs open an amusement park whose main ride is the Kernel Coaster. Two safety checks need the ride's control panel and gate; the checks should be able to run concurrently.

~~~
Shared Memory:
semaphore control_panel = 1
semaphore gate = 1

safety_check_1:                    safety_check_2:
1  wait(control_panel)             1  wait(gate)
2  wait(gate)                      2  wait(control_panel)
3  complete_safety_check_1()       3  complete_safety_check_2()
4  signal(gate)                    4  signal(control_panel)
5  signal(control_panel)           5  signal(gate)
6  goto safety_check_1             6  goto safety_check_2
~~~

**(A) (2 points)** In at most one sentence, what is wrong with this code?

**(B) (2 points)** The problem can be fixed by changing exactly two lines of safety_check_2. Which lines, and what are the corrected lines?

The Kernel Coaster runs several coaster cars at once:

1. **Loading/unloading platform.** Only one car may be on the platform at a time. Passengers board and exit only while the car is on the platform. A car leaves for the ride only with exactly 4 passengers, and leaves for storage only after all 4 riders have exited. Passengers may board or exit concurrently.
2. **Tracks.** Several cars may be on the track at once. A passenger's [[ride()]] and the car's [[run_ride()]] finish at the same time, so passengers cannot [[exit_car()]] during the ride.
3. **Storage.** After all passengers exit, a car must go to storage (it cannot load new passengers right away).

**(C) (12 points)** Use at most 5 semaphores (none initialized to a negative value). Add only semaphore declarations and [[wait]]/[[signal]] calls; "wait(sem) 3x" means three calls in a row.

~~~
kernelCoasterCar:              passenger:
  arrive_at_platform()           board_car()
  leave_platform()               ride()
  go_to_tracks()                 exit_car()
  run_ride()                     goto passenger
  arrive_at_platform()
  leave_platform()
  go_to_storage()
  goto kernelCoasterCar
~~~`,
    solution: t`**(A)** It can **deadlock**: check 1 takes [[control_panel]] while check 2 takes [[gate]], and each then waits forever for the other.

**(B)** **Lines 1 and 2** of safety_check_2 become [[wait(control_panel)]] then [[wait(gate)]], so both checks take the semaphores in the same order.

**(C)**

~~~
semaphore platform_available = 1
semaphore can_board = 0
semaphore boarded = 0
semaphore can_exit = 0
semaphore exited = 0

kernelCoasterCar:                  passenger:
  wait(platform_available)           wait(can_board)
  arrive_at_platform()               board_car()
  signal(can_board) 4x               signal(boarded)
  wait(boarded) 4x                   ride()
  leave_platform()                   wait(can_exit)
  signal(platform_available)         exit_car()
  go_to_tracks()                     signal(exited)
  run_ride()                         goto passenger
  wait(platform_available)
  arrive_at_platform()
  signal(can_exit) 4x
  wait(exited) 4x
  leave_platform()
  signal(platform_available)
  go_to_storage()
  goto kernelCoasterCar
~~~

[[platform_available]] lets one car on the platform. [[can_board]] lets exactly 4 passengers board a car that is on the platform, and [[boarded]] makes the car wait for all 4. [[can_exit]] and [[exited]] do the same for unloading.`,
  };

  R["q3sp26-p5"] = {
    statement: t`**Problem 5. Cache Coherence (16 points).** Processors P1 and P2 have private write-back caches kept coherent by the snoopy MESI protocol below. Both caches have two lines and are initially empty.

@fig q3-mesi

The access sequence is: I0 P1 reads A; I1 P2 reads B; I2 P2 writes A; I3 P1 reads A; I4 P1 writes B; I5 P2 reads B; I6 P1 reads A.

**(A) (6 points)** Blocks A and B do not conflict. Give the states of A and B in each cache after each access, and the bus transactions with the processor and address (for example P1: BusRd(A)).

Ben adds **delayed invalidations**: when a line is invalidated, the cache may keep read-only permission until its next cache miss. An invalidation buffer tracks them:

- On a BusRdX for a line in S, the cache keeps the line in S and records the address in its invalidation buffer.
- On a BusRdX for a line in M or E, the line goes to S (with a BusWB if it was in M), and the address is recorded in the buffer.
- When the cache next issues a BusRd or BusRdX for any address (that is, on any miss), it invalidates every line in its buffer and clears the buffer.

**(B) (6 points)** Repeat part A with delayed invalidations, and also list each cache's invalidation buffer.

In coherent memory, all loads and stores to one address can be put in a global order that is the same for all processes. The logical order need not match physical time: within a process, accesses keep their order, but accesses of different processes may interleave differently. For example, if P1 reads A, then P2 writes A, then P1 reads A again and gets the old value, the logical order is (1), (3), (2).

**(C) (4 points)** Does the delayed-invalidation protocol keep the accesses of part B coherent? If so, give a valid global logical order of accesses 1–7 (1: P1 reads A; 2: P2 reads B; 3: P2 writes A; 4: P1 reads A; 5: P1 writes B; 6: P2 reads B; 7: P1 reads A). If not, explain why.`,
    solution: t`**(A)**

${coh([["After P1 reads A", "P1: BusRd(A)", "E", "I", "I", "I"], ["After P2 reads B", "P2: BusRd(B)", "E", "I", "I", "E"], ["After P2 writes A", "P2: BusRdX(A)", "I", "I", "M", "E"], ["After P1 reads A", "P1: BusRd(A); P2: BusWB(A)", "S", "I", "S", "E"], ["After P1 writes B", "P1: BusRdX(B)", "S", "M", "S", "I"], ["After P2 reads B", "P2: BusRd(B); P1: BusWB(B)", "S", "S", "S", "S"], ["After P1 reads A", "none", "S", "S", "S", "S"]])}

**(B)**

${coh([["After P1 reads A", "P1: BusRd(A)", "E", "I", "I", "I", "--", "--"], ["After P2 reads B", "P2: BusRd(B)", "E", "I", "I", "E", "--", "--"], ["After P2 writes A", "P2: BusRdX(A)", "S", "I", "M", "E", "A", "--"], ["After P1 reads A", "none", "S", "I", "M", "E", "A", "--"], ["After P1 writes B", "P1: BusRdX(B)", "I", "M", "M", "S", "--", "B"], ["After P2 reads B", "none", "I", "M", "M", "S", "--", "B"], ["After P1 reads A", "P1: BusRd(A); P2: BusWB(A)", "S", "M", "S", "S", "--", "B"]], true)}

P1's miss on B (access 5) applies its delayed invalidation of A.

**(C)** **Yes.** P1's order (1, 4, 5, 7) and P2's order (2, 3, 6) are fixed. Access 4 read the old A, so 4 precedes 3; access 6 read the old B, so 6 precedes 5; and 2 precedes 3. Valid orders: 2, 1, 4, 3, 6, 5, 7; 1, 2, 4, 3, 6, 5, 7; or 1, 4, 2, 3, 6, 5, 7.`,
  };

  R["q3sp26-p6"] = {
    statement: t`**Problem 6. Data Locality (16 points).** Compute $O[i]=\sum_j M[i][j]\times V[j]$. Matrix $M$ and vector $V$ have separate caches, each with **one line** of **2 words**. All data are 32-bit words; $M[0][0]$ and $V[0]$ go in word 0 of a block; $M$ is stored in row-major order. Ignore accesses to $O$.

**(A) (4 points)** Hits take 1 cycle and misses 3 cycles (including the hit time). Give answers in terms of $N$ ($N>2$).

~~~
// (i)                                   // (ii)
int M[N][4], V[4], O[N];                 int M[N][4], V[4], O[N];
for (int j = 0; j < 4; j++)              for (int i = 0; i < N; i++)
  for (int i = 0; i < N; i++)              for (int j = 0; j < 4; j++)
    O[i] += M[i][j] * V[j];                  O[i] += M[i][j] * V[j];
~~~

For (i) and for (ii): how many cycles go to accessing $M$, and how many to accessing $V$?

**(B) (6 points)** Someone says a version can spend only $12N+4$ cycles on $M$ and $V$ together. i. Starting from (ii), can the cycles for $M$ be reduced? Why? ii. Can the cycles for $V$ be reduced? Why? iii. Write a version that spends at most $12N+4$ cycles, and explain its cache behavior.

**(C) (6 points)** A new machine has caches with one line of **8 words** each (same separate caches, alignment, and latencies). For implementation (A.i), (A.ii), and your implementation from (B), how many cycles go to $M$ and to $V$?`,
    solution: t`**(A)** (i) $M$ is read column by column, so every access misses: $4N\times3=$ **$12N$**. $V[j]$: for $i=0$, $V[0]$ and $V[2]$ miss (3 each) and $V[1]$, $V[3]$ hit (1 each), 8 cycles; the other $4(N-1)$ accesses hit: **$4N+4$**.

(ii) $M$ row by row: $M[i][0]$ misses, $M[i][1]$ hits, $M[i][2]$ misses, $M[i][3]$ hits: **$8N$**. $V$: each row, $V[0]$ misses, $V[1]$ hits, $V[2]$ misses, $V[3]$ hits: **$8N$**.

**(B)** i. **No**: each element of $M$ is used once, so only the 2-word block helps. ii. **Yes**: $V$ is reused and can stay in the cache. iii.

~~~
for (int j = 0; j < 4; j += 2)
  for (int i = 0; i < N; i++)
    for (int jj = j; jj < j + 2; jj++)
      O[i] += M[i][jj] * V[jj];
~~~

$V$ behaves as in (A.i) ($4N+4$), and $M[i][j]$ misses while $M[i][j+1]$ hits ($8N$): $12N+4$ in total.

**(C)** $V$ (4 words) fits in one 8-word line: one miss, then hits: $3+4N-1=$ **$4N+2$** in all three cases.

- (A.i): one miss brings two rows of $M$, so the next access ($M[i+1][j]$) hits: **$8N$**.
- (A.ii): 1 miss and 7 hits per 8 accesses: $\frac{10}{8}\cdot4N=$ **$5N$**.
- (B): $M[i][j]$ misses and brings rows $i$ and $i+1$; $M[i][j+1]$, $M[i+1][j]$, $M[i+1][j+1]$ hit: $\frac{6}{4}\cdot4N=$ **$6N$**.`,
  };
})(typeof window !== "undefined" ? window : globalThis);
