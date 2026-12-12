// Code tasks for 6.191 problems: write C (kernel handlers, loops) or semaphore code in the browser and
// run tests on it with the C interpreter in cinterp.js. Each problem has one or more tasks; each task
// has a template, hidden setup code (prelude, #defines, host functions), and tests. A test returns
// null when it passes or a message that explains the failure. Load after cinterp.js.
(function (root) {
  "use strict";
  const CI = root.CInterp;
  const hex = (v) => "0x" + (v >>> 0).toString(16);
  const STEP = { step: true };

  // ---------------------------------------------------------------- shared helpers
  const PS31 = "typedef struct {\n  int pc;\n  int regs[31];\n} ProcState;";
  const REG_DEFS = { "REG_idx(i)": "(i - 1)" };
  for (let r = 0; r < 8; r++) REG_DEFS[`REG_a${r}`] = `REG_idx(${10 + r})`;
  // function-like macro keys "NAME(args)" become "#define NAME(args) body" lines in the prelude
  const defLines = (defs) => Object.entries(defs).map(([k, v]) => `#define ${k} ${v}`).join("\n");

  function compileTask(task, src, extra = {}) {
    const defs = { ...(task.defines || {}), ...(extra.defines || {}) };
    const prelude = defLines(defs) + "\n" + (task.prelude || "");
    return CI.compile(src, { prelude, hosts: extra.hosts, mmio: extra.mmio, maxSteps: extra.maxSteps || task.maxSteps || 2e6 });
  }
  const regAddr = (vm, ps, r, ofs = 1) => ps + 4 + 4 * (r - ofs); // ProcState regs[] start after pc
  const rtype = (f7, rs2, rs1, f3, rd, op) => ((f7 << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | op) >>> 0;
  const itype = (imm, rs1, f3, rd, op) => (((imm & 0xfff) << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | op) >>> 0;

  // Busy host function: marks the calling thread inside `name` for a few scheduler steps.
  function busy(state, name, k, onEnter) {
    return function* (args, vm) {
      const set = (state.inside[name] ||= new Set());
      set.add(vm.current);
      if (onEnter) onEnter(set, vm);
      for (let i = 0; i < k; i++) yield STEP;
      set.delete(vm.current);
    };
  }
  class Violation extends Error {}
  const violate = (msg) => { throw new Violation(msg); };

  // Run a thread scenario over many seeds; returns null or a failure message.
  function threadTest(task, src, { spec, seeds = 30, maxSteps = 6000, setup, after, allowDeadlock = false, stopWhen }) {
    for (let seed = 1; seed <= seeds; seed++) {
      const state = { inside: {}, seed, R: CI.rng(seed * 7919) };
      const hosts = setup(state);
      const vm = compileTask(task, src, { hosts, maxSteps: 1e9 });
      state.vm = vm;
      let res;
      try { res = CI.runThreads(vm, spec, { seed, maxSteps, stopWhen: stopWhen && (() => stopWhen(state, vm)) }); }
      catch (e) {
        if (e instanceof Violation) return `${e.message} (schedule #${seed})`;
        throw e;
      }
      if (res.deadlock && !allowDeadlock) {
        const blocked = res.threads.map((t) => `${t.name} waits on ${semName(vm, t.blocked)}`).join(", ");
        return `Deadlock (schedule #${seed}): every thread is blocked. ${blocked}.`;
      }
      if (after) { const m = after(state, vm, res); if (m) return `${m} (schedule #${seed})`; }
    }
    return null;
  }
  const semName = (vm, addr) => { for (const [n, g] of vm.globals) if (g.addr === addr) return n; return "?"; };
  const semLimit = (vm, k) => { const s = vm.semaphores(); return s.length > k ? `You declared ${s.length} semaphores (${s.map((x) => x.name).join(", ")}); the problem allows at most ${k}.` : null; };

  // Cache model: fully associative LRU (or 1 line), counts misses for addresses in [lo, hi).
  function cacheSim(lines, lineBytes) {
    const tags = []; let misses = 0, hits = 0;
    return {
      access(addr) { const tag = Math.floor(addr / lineBytes); const i = tags.indexOf(tag); if (i >= 0) { hits++; tags.splice(i, 1); tags.push(tag); } else { misses++; tags.push(tag); if (tags.length > lines) tags.shift(); } },
      get misses() { return misses; }, get hits() { return hits; },
    };
  }
  // Fill an array global with values; returns the JS copy.
  function fillArr(vm, name, n, f) { const g = vm.global(name); const vals = []; for (let i = 0; i < n; i++) { const v = f(i); vals.push(v); vm.writeInt(g.addr + 4 * i, v); } return vals; }
  function readArr(vm, name, n) { const g = vm.global(name); return Array.from({ length: n }, (_, i) => vm.readInt(g.addr + 4 * i)); }

  const P = {};

  // ================================================================ 1751 (L16 worksheet P1)
  P[1751] = { tasks: [{
    id: "ab", title: "eh_dispatcher and interrupt_timer",
    note: "Given: ProcState (pc, regs[31]), the global array procTbl[numProcs], and the constants numProcs and TIMER_INTERRUPT.",
    defines: { TIMER_INTERRUPT: 7, numProcs: 4 },
    prelude: `${PS31}\nProcState procTbl[numProcs];\nProcState* interrupt_timer(ProcState* curProc);\nProcState* eh_dispatcher(ProcState* curProc, int cause);`,
    template: `// (A) Dispatch on the cause. On TIMER_INTERRUPT, return the next process's state.
ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  // your code
  return curProc;
}

// (B) Return the address of the next process's ProcState (wrap around at numProcs).
ProcState* interrupt_timer(ProcState* curProc) {
  // your code
  return curProc;
}
`,
    tests: [
      { name: "Timer interrupt switches to the next process (numProcs = 4)", run(src) {
        const vm = compileTask(this.task, src, { defines: { numProcs: 4 } }), base = vm.global("procTbl").addr, sz = 128;
        for (let i = 0; i < 4; i++) { const r = vm.callFunc("eh_dispatcher", [base + i * sz, 7]); const want = base + ((i + 1) % 4) * sz;
          if (r !== want) return `From procTbl[${i}] the dispatcher returned ${r >= base && r < base + 4 * sz && (r - base) % sz === 0 ? `&procTbl[${(r - base) / sz}]` : hex(r)}; expected &procTbl[${(i + 1) % 4}].`; }
        return null; } },
      { name: "Wraps around for numProcs = 3", run(src) {
        const vm = compileTask(this.task, src, { defines: { numProcs: 3 } }), base = vm.global("procTbl").addr, sz = 128;
        const r = vm.callFunc("eh_dispatcher", [base + 2 * sz, 7]);
        return r === base ? null : `From procTbl[2] (the last process) expected &procTbl[0], got ${(r - base) / sz >= 0 && (r - base) % sz === 0 ? `&procTbl[${(r - base) / sz}]` : hex(r)}. Use % numProcs, not a fixed number.`; } },
      { name: "interrupt_timer works on its own", run(src) {
        const vm = compileTask(this.task, src, { defines: { numProcs: 5 } }), base = vm.global("procTbl").addr, sz = 128;
        const r = vm.callFunc("interrupt_timer", [base + 1 * sz]);
        return r === base + 2 * sz ? null : `interrupt_timer(&procTbl[1]) returned ${hex(r)}, expected &procTbl[2] (${hex(base + 2 * sz)}).`; } },
    ],
  }] };

  // ================================================================ 1752 (L16 worksheet P2)
  function display() {
    const st = { out: "", ready: true, wait: 0, reads: 0 };
    return {
      st,
      mmio: {
        read(addr, size) { if (addr !== 0x40000000) return undefined; st.reads++; if (!st.ready && ++st.wait >= 3) st.ready = true; return (st.ready ? 0x80000000 : 0) | (st.last || 0); },
        write(addr, size, v) {
          if (addr !== 0x40000000) return false;
          if (!st.ready) violate(`print_char wrote '${String.fromCharCode(v & 0xff)}' while the display was busy (ready bit 0): wait until bit 31 is 1 before writing.`);
          st.out += String.fromCharCode(v & 0xff); st.last = v & 0xff; st.ready = false; st.wait = 0; return true;
        },
      },
    };
  }
  function syscallTest(task, src, str, va) {
    const d = display();
    const vm = compileTask(task, src, { mmio: d.mmio, hosts: { va_to_pa: { fn: ([, a]) => (a + 0x20000) >>> 0 } } });
    vm.set("display_mmio", 0x40000000);
    const base = vm.global("procTbl").addr, cur = base + 128;
    vm.writeInt(cur, 0x1000);
    for (let r = 1; r <= 31; r++) vm.writeInt(regAddr(vm, cur, r), 1000 + r);
    vm.writeInt(regAddr(vm, cur, 17), 0x13); vm.writeInt(regAddr(vm, cur, 10), va);
    vm.writeBytes(va + 0x20000, [...str].map((c) => c.charCodeAt(0)).concat([0]));
    let ret;
    try { ret = vm.callFunc("eh_dispatcher", [cur, 8]); }
    catch (e) { if (e instanceof Violation) return e.message; throw e; }
    if (d.st.out !== str) return `The display printed ${JSON.stringify(d.st.out)}; expected ${JSON.stringify(str)}.${d.st.out === "" ? " Did syscall_eh call print_string with the physical address (va_to_pa)?" : ""}`;
    if (ret !== cur) return `eh_dispatcher returned ${hex(ret)}; it should return curProc (the same process continues).`;
    const pc = vm.readInt(cur);
    if (pc !== 0x1004) return `After the ecall the saved pc is ${hex(pc)}; it should be ${hex(0x1004)} (the instruction after the ecall), or the process runs the ecall again.`;
    for (let r = 1; r <= 31; r++) { const want = r === 17 ? 0x13 : r === 10 ? va : 1000 + r; if (vm.readInt(regAddr(vm, cur, r)) !== want) return `Register x${r} changed; a system call must preserve all registers.`; }
    return null;
  }
  P[1752] = { tasks: [{
    id: "abcd", title: "SYS_print: dispatcher, syscall_eh, print_string, print_char",
    note: "Given: ProcState, procTbl[], the int* global display_mmio (address of the display register), SYSCALL (cause of an ecall), SYS_print = 0x13, REG_a0 … REG_a7, and int va_to_pa(ProcState* curProc, int va).",
    defines: { SYSCALL: 8, SYS_print: "0x13", ...REG_DEFS },
    prelude: `${PS31}\nProcState procTbl[4];\nint* display_mmio;\nint va_to_pa(ProcState* curProc, int va);\nProcState* syscall_eh(ProcState* curProc);\nvoid print_string(char* s);\nvoid print_char(char x);`,
    template: `// (A) Handle SYSCALL here. Does the pc need to change?
ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == SYSCALL) {
    // your code
  }
  return curProc;
}

// (B) Check the syscall number (in a7) and print the string whose virtual address is in a0.
ProcState* syscall_eh(ProcState* curProc) {
  // your code
  return curProc;
}

// (C) Print a C string (it ends with the character 0).
void print_string(char* s) {
  // your code
}

// (D) Bit 31 of *display_mmio is the ready bit; bits 7-0 hold the character.
void print_char(char x) {
  // your code
}
`,
    tests: [
      { name: "An ecall prints the string and returns after the ecall", run(src) { return syscallTest(this.task, src, "Hello from process!\n", 0x250); } },
      { name: "Another string at another address", run(src) { return syscallTest(this.task, src, "6.191 rocks", 0x7c0); } },
      { name: "An empty string prints nothing", run(src) { return syscallTest(this.task, src, "", 0x300); } },
    ],
  }] };

  // ================================================================ 1753 (L16 worksheet P3)
  const MUL = (rd, rs1, rs2) => rtype(1, rs2, rs1, 0, rd, 0x33);
  function mulTest(task, src, inst, regs, check, viaDispatcher = true) {
    const vm = compileTask(task, src, { hosts: { load_mem: { fn: ([a]) => (a === 0x400 ? inst | 0 : 0) }, multiply: { fn: ([a, b]) => Math.imul(a, b) } } });
    const cur = vm.global("procTbl").addr + 128;
    vm.writeInt(cur, 0x400);
    for (let r = 1; r <= 31; r++) vm.writeInt(regAddr(vm, cur, r), regs[r] ?? r * 3);
    const ret = viaDispatcher ? vm.callFunc("eh_dispatcher", [cur, 2]) : vm.callFunc("illegal_eh", [cur]);
    if (ret !== cur) return `The handler returned ${hex(ret)}; it should return curProc.`;
    return check((r) => vm.readInt(regAddr(vm, cur, r)), vm.readInt(cur));
  }
  P[1753] = { tasks: [{
    id: "ab", title: "Emulate mul in illegal_eh",
    note: "Given: ProcState (regs[i] holds x(i+1): use REG_idx(i)), int load_mem(int addr), int multiply(int a, int b), MASK_MUL, MATCH_MUL. The cause for an illegal instruction is 0x02.",
    defines: { MASK_MUL: "0xfe00707f", MATCH_MUL: "0x02000033", "REG_idx(i)": "(i - 1)" },
    prelude: `${PS31}\nProcState procTbl[4];\nint load_mem(int addr);\nint multiply(int a, int b);\nProcState* illegal_eh(ProcState* curProc);`,
    template: `// (A)
ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  // your code: call illegal_eh for cause 0x02
  return curProc;
}

// (B) Decode the instruction at curProc->pc; if it is mul, do it and skip the instruction.
ProcState* illegal_eh(ProcState* curProc) {
  // your code
  return curProc;
}
`,
    tests: [
      { name: "mul x1, x2, x3 through the dispatcher", run(src) { return mulTest(this.task, src, MUL(1, 2, 3), { 2: 6, 3: 7 }, (reg, pc) => reg(1) !== 42 ? `x1 = ${reg(1)}; expected 6 × 7 = 42.` : pc !== 0x404 ? `pc = ${hex(pc)}; expected 0x404 (skip the emulated instruction).` : null); } },
      { name: "mul a3, a1, a2 with negative numbers", run(src) { return mulTest(this.task, src, MUL(13, 11, 12), { 11: -12, 12: 34 }, (reg) => reg(13) === -408 ? null : `a3 (x13) = ${reg(13)}; expected -408. Check the rd, rs1, rs2 bit fields.`); } },
      { name: "mul x5, x5, x9 (destination is also a source)", run(src) { return mulTest(this.task, src, MUL(5, 5, 9), { 5: 11, 9: 3 }, (reg) => reg(5) === 33 ? null : `x5 = ${reg(5)}; expected 33.`); } },
      { name: "Another illegal instruction (div) is not treated as mul", run(src) { const div = rtype(1, 3, 2, 4, 1, 0x33); return mulTest(this.task, src, div, { 2: 50, 3: 5 }, (reg) => reg(1) !== 1 * 3 ? `x1 changed to ${reg(1)} for a div instruction: check (inst & MASK_MUL) == MATCH_MUL before multiplying.` : null); } },
    ],
  }] };

  // ================================================================ 1723 (Spring 2026 Quiz 3 P3)
  const LWT = `int va_to_pa(ProcState* curProc, int va);
ProcState* misaligned_lw_eh(ProcState* curProc) {
   int pa = va_to_pa(curProc, curProc->pc);   // physical address of instr
   int inst = *((int *) pa);                  // instruction
   int rd  = /* ? */ 0;
   int rs1 = /* ? */ 0;
   int imm = inst >> 20;
   int virtual_addr = /* ? */ 0;
   char* phys_addr = /* ? */ 0;
   // Get 4 bytes of data using byte-level loads
   uint8_t byte0 = /* ? */ 0;   uint8_t byte1 = /* ? */ 0;
   uint8_t byte2 = /* ? */ 0;   uint8_t byte3 = /* ? */ 0;
   // Combine the 4 bytes into a 32-bit data value
   int data = (int) byte0 + (int) /* ? */ 0 + (int) /* ? */ 0 + (int) /* ? */ 0;
   curProc->regs[rd] = data;
   curProc->pc = /* ? */ 0;
   return curProc;
}
`;
  function lwTest(task, src, { rd, rs1, imm, base, bytes, pageSize }) {
    const vm = compileTask(task, src, { defines: pageSize ? { PAGE_SIZE: pageSize } : {}, hosts: { va_to_pa: { fn: ([, va]) => (va + 0x30000) >>> 0 } } });
    const cur = vm.global("proc").addr;
    vm.writeInt(cur, 0x200);
    for (let r = 0; r < 32; r++) vm.writeInt(cur + 4 + 4 * r, r ? 7000 + r : 0);
    vm.writeInt(cur + 4 + 4 * rs1, base);
    vm.writeInt(0x30200, itype(imm, rs1, 2, rd, 0x03) | 0);
    const ea = (base + imm) >>> 0;
    for (let i = -4; i < 8; i++) vm.mem.setUint8(ea + 0x30000 + i, 0xEE); // neighbours
    bytes.forEach((b, i) => vm.mem.setUint8(ea + 0x30000 + i, b));
    vm.callFunc("misaligned_lw_eh", [cur]);
    const got = vm.readInt(cur + 4 + 4 * rd), pc = vm.readInt(cur);
    const crosses = pageSize && ((ea + 0x30000) % pageSize) + 3 >= pageSize;
    const want = bytes.reduce((s, b, i) => s + (crosses && ((ea + 0x30000) % pageSize) + i >= pageSize ? 0 : b) * 2 ** (8 * i), 0) | 0;
    if (got !== want) return `lw x${rd}, ${imm}(x${rs1}) with x${rs1} = ${hex(base)} (address ${hex(ea)}) loaded ${hex(got)}; expected ${hex(want)}.${!crosses && (got >>> 0) === (bytes.reduce((s, b) => s * 256 + b, 0) >>> 0) ? " The bytes are in the wrong order: RISC-V is little-endian (byte0 is the least significant)." : ""}`;
    if (pc !== 0x204) return `pc = ${hex(pc)}; expected 0x204 (resume after the lw).`;
    return null;
  }
  const PS32 = "typedef struct {\n  int pc;\n  int regs[32];\n} ProcState;\nProcState proc;";
  P[1723] = { tasks: [
    { id: "b", title: "(B) misaligned_lw_eh: emulate a misaligned lw",
      note: "Given: ProcState with regs[0..31] (regs[r] is register r, including x0), and int va_to_pa(ProcState* curProc, int va). Fill in every /* ? */ 0.",
      prelude: PS32, template: LWT,
      tests: [
        { name: "lw x5, 1(x6): an address 1 byte past alignment", run(src) { return lwTest(this.task, src, { rd: 5, rs1: 6, imm: 1, base: 0x1000, bytes: [0x67, 0x45, 0x23, 0x01] }); } },
        { name: "lw x10, 6(x11): bytes with the top bit set", run(src) { return lwTest(this.task, src, { rd: 10, rs1: 11, imm: 6, base: 0x1000, bytes: [0x89, 0x67, 0x45, 0xA3] }); } },
        { name: "lw x7, -3(x8): a negative offset", run(src) { return lwTest(this.task, src, { rd: 7, rs1: 8, imm: -3, base: 0x1010, bytes: [0xF0, 0x0D, 0xBE, 0xBA] }); } },
        { name: "lw x9, 3(x9): the destination is also the base register", run(src) { return lwTest(this.task, src, { rd: 9, rs1: 9, imm: 3, base: 0x1100, bytes: [0x11, 0x22, 0x33, 0x44] }); } },
      ] },
    { id: "c", title: "(C) Treat bytes on the next page as zero",
      note: "Same handler, but bytes of the word that fall on the next page are 0 (do not load them). PAGE_SIZE is a #define (the tests use a small page). Write page_offset and the four byte loads.",
      prelude: PS32, defines: { PAGE_SIZE: 64, VIRTUAL_ADDR_SPACE_SIZE: "0x100000", PHYS_ADDR_SPACE_SIZE: "0x100000" },
      template: LWT.replace("   // Get 4 bytes of data using byte-level loads\n", "   int page_offset = /* ? */ 0;\n   // Get 4 bytes; bytes on the next page are 0\n"),
      tests: [
        { name: "A misaligned word inside one page", run(src) { return lwTest(this.task, src, { rd: 5, rs1: 6, imm: 5, base: 0x1000, bytes: [0x78, 0x56, 0x34, 0x12], pageSize: 64 }); } },
        { name: "Starts 2 bytes before the page end: the last 2 bytes are 0", run(src) { return lwTest(this.task, src, { rd: 5, rs1: 6, imm: 62, base: 0x1000, bytes: [0xAA, 0xBB, 0xCC, 0xDD], pageSize: 64 }); } },
        { name: "Starts 1 byte before the page end: only byte0 is loaded", run(src) { return lwTest(this.task, src, { rd: 12, rs1: 13, imm: 63, base: 0x1000, bytes: [0x9A, 0xBB, 0xCC, 0xDD], pageSize: 64 }); } },
        { name: "Starts 3 bytes before the page end", run(src) { return lwTest(this.task, src, { rd: 3, rs1: 4, imm: 1, base: 0x103C, bytes: [0x01, 0x02, 0x03, 0x04], pageSize: 64 }); } },
      ] },
  ] };

  // ================================================================ 1704 (Spring 2025 Quiz 3 P4)
  function mercato(state) {
    state.created = 0; state.uninspected = 0; state.inspected = 0; state.stored = 0; state.sold = 0;
    return {
      create_product: { fn: function* () {
        yield STEP; yield STEP;
        state.created++; state.uninspected++; state.stored++;
        if (state.stored > 500) violate(`The warehouse holds ${state.stored} products: more than 500.`);
        yield STEP;
      } },
      inspect_10: { fn: function* () {
        if (state.uninspected < 10) violate(`QA inspected a batch while only ${state.uninspected} new product(s) were waiting: QA must wait for 10.`);
        state.uninspected -= 10; yield STEP; yield STEP; state.inspected += 10;
      } },
      buy_product: { fn: function* () {
        if (state.inspected < 1) violate(state.stored - state.uninspected > 0 ? "A customer bought a product before QA finished inspecting it." : "A customer bought a product that had not been inspected (or did not exist).");
        state.inspected--; yield STEP; state.stored--; state.sold++;
      } },
    };
  }
  P[1704] = { tasks: [{
    id: "b", title: "(B) Producer, QA, and Sales with semaphores",
    note: "Write the shared declarations and the three threads. Each thread block repeats forever (the \"goto\" at the end is implicit). Use \"semaphore name = K;\", wait(name), signal(name); \"wait(s) x 10;\" repeats a call. At most 4 semaphores.",
    template: `// Shared memory
int count = 0;     // total number of products created
// declare your semaphores here, e.g.  semaphore lock = 1;

thread Producer {
  count = count + 1;
  create_product();
}

thread QA {
  inspect_10();
}

thread Sales {
  buy_product();
}
`,
    tests: [
      { name: "At most 4 semaphores", run(src) { return semLimit(compileTask(this.task, src, { hosts: mercato({}) }), 4); } },
      { name: "3 producers, 1 QA, 2 sales threads: no bad sale, no overfull warehouse, no deadlock", run(src) {
        return threadTest(this.task, src, { spec: [{ thread: "Producer", count: 3 }, { thread: "QA", count: 1 }, { thread: "Sales", count: 2 }], seeds: 25, maxSteps: 5000, setup: mercato,
          after: (s, vm) => {
            const c = vm.get("count");
            if (c < s.created) return `count = ${c} but ${s.created} products were created: the update of count is not atomic (two producers can lose an increment).`;
            if (s.sold === 0) return "No product was ever sold: customers never get to buy.";
            return null;
          } });
      } },
      { name: "With no customers, the warehouse fills to exactly 500 and producers stop", run(src) {
        return threadTest(this.task, src, { spec: [{ thread: "Producer", count: 2 }, { thread: "QA", count: 1 }], seeds: 4, maxSteps: 30000, allowDeadlock: true, setup: mercato,
          after: (s) => s.stored === 500 ? null : `The warehouse reached only ${s.stored} products: producers should be able to fill all 500 spaces even when nothing is sold.` });
      } },
      { name: "Many sales threads, one producer: customers wait for inspected products", run(src) {
        return threadTest(this.task, src, { spec: [{ thread: "Producer", count: 1 }, { thread: "QA", count: 1 }, { thread: "Sales", count: 5 }], seeds: 20, maxSteps: 5000, setup: mercato });
      } },
    ],
  }] };

  // ================================================================ 1713 (Fall 2025 Quiz 3 P3)
  function cafe(state) {
    state.counter = 0; state.added = 0; state.rating = new Map(); state.served = 0; state.overlap = false;
    const excl = (name, what) => busy(state, name, 3, (set) => { if (set.size > 1) violate(`Two baristas used the ${what} at the same time.`); if (state.inside.espresso && state.inside.espresso.size && state.inside.milk && state.inside.milk.size) state.overlap = true; });
    return {
      pull_espresso_shot: { fn: excl("espresso", "espresso machine") },
      steam_milk: { fn: excl("milk", "milk steamer") },
      pour_latte_art: { fn: busy(state, "art", 2) },
      score_art: { fn: (args, vm) => { const r = 1 + Math.floor(state.R() * 5); state.rating.set(vm.current, r); return r; } },
      place_on_counter: { fn: function* (args, vm) {
        state.counter++;
        if (state.counter > 12) violate(`The counter holds ${state.counter} drinks: more than 12.`);
        state.added += state.rating.get(vm.current) || 0; state.rating.delete(vm.current);
        const tot = vm.get("total_art_score");
        if (tot < state.added) violate(`total_art_score is ${tot} but the ratings of the drinks placed so far add up to at least ${state.added}: an update was lost (the read-modify-write of total_art_score is not atomic).`);
        yield STEP;
      } },
      take_from_counter: { fn: function* () { if (state.counter <= 0) violate("The server took a drink from an empty counter."); state.counter--; yield STEP; } },
      serve_to_customer: { fn: function* () { state.served++; yield STEP; } },
    };
  }
  P[1713] = { tasks: [{
    id: "b", title: "(B) Baristas and the server with semaphores",
    note: "Add semaphore declarations and wait/signal calls. One espresso machine and one milk steamer; at most 12 drinks on the counter; the server never takes from an empty counter; total_art_score must equal the sum of all ratings. Locks should cover the shortest reasonable regions.",
    template: `// Shared memory
int total_art_score = 0;
// declare your semaphores here

thread barista {
  pull_espresso_shot();
  steam_milk();
  pour_latte_art();
  int drink_rating = score_art();
  int total = total_art_score + drink_rating;
  total_art_score = total;
  place_on_counter();
}

thread serve_loop {
  take_from_counter();
  serve_to_customer();
}
`,
    tests: [
      { name: "3 baristas, 1 server: machines used one at a time, counter limits, score never loses an update, no deadlock", run(src) {
        let overlap = false;
        const m = threadTest(this.task, src, { spec: [{ thread: "barista", count: 3 }, { thread: "serve_loop", count: 1 }], seeds: 25, maxSteps: 5000, setup: cafe,
          after: (s) => { overlap ||= s.overlap; return s.served === 0 ? "No drink was ever served." : null; } });
        if (m) return m;
        return overlap ? null : "No schedule ever let one barista steam milk while another pulled a shot: the locks cover too much (use a separate lock for each machine and release it right after use).";
      } },
      { name: "With no server, baristas fill the counter to exactly 12 and then wait", run(src) {
        return threadTest(this.task, src, { spec: [{ thread: "barista", count: 3 }], seeds: 5, maxSteps: 4000, allowDeadlock: true, setup: cafe,
          after: (s) => s.counter === 12 ? null : `The counter has ${s.counter} drinks; with no server the baristas should fill all 12 places.` });
      } },
    ],
  }] };

  // ================================================================ 1724 (Spring 2026 Quiz 3 P4)
  function coaster(state) {
    state.platform = null; state.cars = new Map(); state.rides = 0;
    const car = (vm) => { if (!state.cars.has(vm.current)) state.cars.set(vm.current, { phase: "load", boarded: 0, exited: 0, on: false }); return state.cars.get(vm.current); };
    return {
      arrive_at_platform: { fn: function* (args, vm) { const c = car(vm); if (state.platform) violate("Two cars are on the platform at the same time."); state.platform = c; c.on = true; yield STEP; } },
      leave_platform: { fn: function* (args, vm) {
        const c = car(vm);
        if (c.phase === "load") { if (c.boarded !== 4) violate(`A car left the platform for the ride with ${c.boarded} passenger(s); it must have exactly 4.`); c.phase = "ride"; }
        else { if (c.exited !== 4) violate(`A car left for storage after only ${c.exited} of its 4 riders exited.`); c.phase = "load"; c.boarded = 0; c.exited = 0; }
        state.platform = null; c.on = false; yield STEP;
      } },
      go_to_tracks: { fn: function* () { yield STEP; } },
      run_ride: { fn: function* (args, vm) { const c = car(vm); yield STEP; yield STEP; c.phase = "unload"; state.rides++; } },
      go_to_storage: { fn: function* () { yield STEP; } },
      board_car: { fn: function* () {
        const c = state.platform;
        if (!c || c.phase !== "load") violate("A passenger boarded when no car was loading at the platform.");
        if (c.boarded >= 4) violate("A fifth passenger boarded a car.");
        c.boarded++; yield STEP;
      } },
      ride: { fn: function* () { yield STEP; } },
      exit_car: { fn: function* () {
        const c = state.platform;
        if (!c || c.phase !== "unload") violate("A passenger exited when no car was unloading at the platform (during the ride, or before the car came back).");
        if (c.exited >= 4) violate("More than 4 passengers exited one car.");
        c.exited++; yield STEP;
      } },
    };
  }
  function safety(state) {
    state.done = [0, 0];
    const chk = (i) => ({ fn: function* () { const set = (state.inside.check ||= new Set()); set.add(i); if (set.size > 1) violate("Both safety checks used the control panel and the gate at the same time."); yield STEP; yield STEP; set.delete(i); state.done[i]++; } });
    return { complete_safety_check_1: chk(0), complete_safety_check_2: chk(1) };
  }
  P[1724] = { tasks: [
    { id: "b", title: "(B) Fix the two safety checks",
      note: "Change exactly two lines of safety_check_2 so that the checks cannot deadlock.",
      template: `semaphore control_panel = 1;
semaphore gate = 1;

thread safety_check_1 {
  wait(control_panel);
  wait(gate);
  complete_safety_check_1();
  signal(gate);
  signal(control_panel);
}

thread safety_check_2 {
  wait(gate);
  wait(control_panel);
  complete_safety_check_2();
  signal(control_panel);
  signal(gate);
}
`,
      tests: [
        { name: "No deadlock; both checks keep running; never both at once", run(src) {
          return threadTest(this.task, src, { spec: [{ thread: "safety_check_1", count: 1 }, { thread: "safety_check_2", count: 1 }], seeds: 40, maxSteps: 2000, setup: safety,
            after: (s) => s.done[0] < 3 || s.done[1] < 3 ? `The checks ran only ${s.done[0]} and ${s.done[1]} times: one of them is starved.` : null });
        } },
      ] },
    { id: "c", title: "(C) The Kernel Coaster",
      note: "Add at most 5 semaphores (none negative) and wait/signal calls only. One car on the platform at a time; a car leaves for the ride with exactly 4 passengers and for storage after all 4 exited; passengers board and exit only at the platform.",
      template: `// declare your semaphores here

thread kernelCoasterCar {
  arrive_at_platform();
  leave_platform();
  go_to_tracks();
  run_ride();
  arrive_at_platform();
  leave_platform();
  go_to_storage();
}

thread passenger {
  board_car();
  ride();
  exit_car();
}
`,
      tests: [
        { name: "At most 5 semaphores", run(src) { return semLimit(compileTask(this.task, src, { hosts: coaster({}) }), 5); } },
        { name: "1 car, 4 passengers", run(src) { return threadTest(this.task, src, { spec: [{ thread: "kernelCoasterCar", count: 1 }, { thread: "passenger", count: 4 }], seeds: 20, maxSteps: 3000, setup: coaster, after: (s) => s.rides < 2 ? `Only ${s.rides} ride(s) happened.` : null }); } },
        { name: "2 cars, 8 passengers", run(src) { return threadTest(this.task, src, { spec: [{ thread: "kernelCoasterCar", count: 2 }, { thread: "passenger", count: 8 }], seeds: 25, maxSteps: 5000, setup: coaster, after: (s) => s.rides < 2 ? `Only ${s.rides} ride(s) happened.` : null }); } },
        { name: "3 cars, 12 passengers", run(src) { return threadTest(this.task, src, { spec: [{ thread: "kernelCoasterCar", count: 3 }, { thread: "passenger", count: 12 }], seeds: 15, maxSteps: 6000, setup: coaster, after: (s) => s.rides < 2 ? `Only ${s.rides} ride(s) happened.` : null }); } },
      ] },
  ] };

  // ================================================================ loop problems: helpers
  // Runs fn in vm with a trace; returns {result, accesses: [{name, idx}]}.
  function traced(vm, fname, arrays) {
    const ranges = arrays.map((a) => { const g = vm.global(a); return { a, lo: g.addr, hi: g.addr + g.type.size }; });
    const acc = [];
    vm.trace = (addr) => { for (const r of ranges) if (addr >= r.lo && addr < r.hi) { acc.push({ a: r.a, i: (addr - r.lo) >> 2, addr }); break; } };
    vm.callFunc(fname);
    vm.trace = null;
    return acc;
  }
  function missesPerArray(acc, arrays, lines, lineWords) {
    const caches = Object.fromEntries(arrays.map((a) => [a, cacheSim(lines, lineWords * 4)]));
    acc.forEach((x) => caches[x.a].access(x.addr));
    return Object.fromEntries(arrays.map((a) => [a, caches[a].misses]));
  }
  const sum = (o) => Object.values(o).reduce((s, v) => s + v, 0);

  // ================================================================ 1715 (Fall 2025 Quiz 3 P5 B)
  P[1715] = { tasks: [{
    id: "b", title: "(B) Tile both dimensions of B",
    note: "Given: #defines n and t, and globals int A[n], B[n][n], C[n]. Work on one t × t tile of B (and the matching parts of A and C) before moving to the next: outer loops i_t, j_t, then i, j.",
    defines: { n: 16, t: 4 }, prelude: "int A[n];\nint B[n][n];\nint C[n];",
    template: `void tiled() {
  // Version 1, untiled. Rewrite it with tiles of size t.
  for (int i = 0; i < n; ++i)
    for (int j = 0; j < n; ++j)
      C[j] += A[i] * B[i][j];
}
`,
    tests: [
      { name: "Computes C = A·B", run(src) {
        const vm = compileTask(this.task, src); const n = 16;
        const A = fillArr(vm, "A", n, (i) => i + 1), B = fillArr(vm, "B", n * n, (k) => ((k * 7) % 11) - 5);
        vm.callFunc("tiled");
        const C = readArr(vm, "C", n);
        for (let j = 0; j < n; j++) { let w = 0; for (let i = 0; i < n; i++) w += A[i] * B[i * n + j]; if (C[j] !== w) return `C[${j}] = ${C[j]}; expected ${w}. Check that every (i, j) pair is visited exactly once.`; }
        return null;
      } },
      { name: "Visits B one t × t tile at a time", run(src) {
        const vm = compileTask(this.task, src), n = 16, t = 4;
        const acc = traced(vm, "tiled", ["B"]).map((x) => x.i);
        if (acc.length !== n * n) return `B was read ${acc.length} times; expected ${n * n}.`;
        for (let c = 0; c < acc.length; c += t * t) {
          const tile = acc.slice(c, c + t * t).map((k) => `${Math.floor(Math.floor(k / n) / t)},${Math.floor((k % n) / t)}`);
          if (new Set(tile).size !== 1) { const k = acc[c]; return `Accesses ${c + 1}–${c + t * t} of B touch more than one tile (the first is B[${Math.floor(k / n)}][${k % n}]): finish a whole t × t tile before moving on.`; }
        }
        return null;
      } },
    ],
  }] };

  // ================================================================ 1726 (Spring 2026 Quiz 3 P6 B.iii)
  function mvCycles(vm) {
    const acc = traced(vm, "compute", ["M", "V"]);
    const cyc = { M: 0, V: 0 };
    const caches = { M: cacheSim(1, 8), V: cacheSim(1, 8) };
    acc.forEach((x) => { const before = caches[x.a].misses; caches[x.a].access(x.addr); cyc[x.a] += caches[x.a].misses > before ? 3 : 1; });
    return cyc;
  }
  P[1726] = { tasks: [{
    id: "b", title: "(B.iii) At most 12N + 4 cycles on M and V",
    note: "Given: #define N, and globals int M[N][4], V[4], O[N] (O starts at 0). M and V each have a cache with one line of 2 words; a hit costs 1 cycle and a miss 3. Accesses to O are not counted.",
    defines: { N: 6 }, prelude: "int M[N][4];\nint V[4];\nint O[N];",
    template: `void compute() {
  // Version (ii). Change it so that M and V together cost at most 12N + 4 cycles.
  for (int i = 0; i < N; i++)
    for (int j = 0; j < 4; j++)
      O[i] += M[i][j] * V[j];
}
`,
    tests: [5, 6, 9].map((N) => ({ name: `N = ${N}: correct result and at most ${12 * N + 4} cycles`, run(src) {
      const vm = compileTask(this.task, src, { defines: { N } });
      const Mv = fillArr(vm, "M", 4 * N, (k) => (k % 7) - 3), Vv = fillArr(vm, "V", 4, (j) => j + 2);
      const cyc = mvCycles(vm);
      const O = readArr(vm, "O", N);
      for (let i = 0; i < N; i++) { let w = 0; for (let j = 0; j < 4; j++) w += Mv[i * 4 + j] * Vv[j]; if (O[i] !== w) return `O[${i}] = ${O[i]}; expected ${w}.`; }
      const tot = cyc.M + cyc.V;
      return tot <= 12 * N + 4 ? null : `M costs ${cyc.M} cycles and V costs ${cyc.V}: ${tot} in total, more than 12N + 4 = ${12 * N + 4}.`;
    } })),
  }] };

  // ================================================================ 1786 (L22 worksheet P1)
  const reorderTask = (id, title, defs, prelude, original, ref, arrays, sizes, compute) => ({
    id, title, defines: defs, prelude, template: original,
    note: "Reorder the loops for the best data locality (arrays are row-major). The tests check the result and count cache misses (each array has its own small LRU cache with 4-word lines) against the best order.",
    tests: [{ name: "Same result as the original loops", run(src) {
      const vm = compileTask(this.task, src); const init = arrays.map((a, ai) => fillArr(vm, a, sizes[a], (k) => ((k * (ai + 3)) % 13) - 6));
      vm.callFunc("kernel");
      const want = compute(Object.fromEntries(arrays.map((a, ai) => [a, init[ai].slice()])));
      for (const a of arrays) { const got = readArr(vm, a, sizes[a]); const k = got.findIndex((v, i) => v !== want[a][i]); if (k >= 0) return `${a}[flat index ${k}] = ${got[k]}; expected ${want[a][k]}. Keep the loop body the same and visit every index exactly once.`; }
      return null;
    } }, { name: "Locality: no more cache misses than the best order", run(src) {
      const run = (code) => { const vm = compileTask(this.task, code); arrays.forEach((a) => fillArr(vm, a, sizes[a], () => 1)); return missesPerArray(traced(vm, "kernel", arrays), arrays, 2, 4); };
      const mine = run(src), best = run(ref);
      const fmt = (o) => arrays.map((a) => `${a}: ${o[a]}`).join(", ");
      return sum(mine) <= sum(best) ? null : `Your order has ${sum(mine)} misses (${fmt(mine)}); the best order has ${sum(best)} (${fmt(best)}). Put the loop that indexes the last subscript of the most arrays innermost.`;
    } }],
  });
  P[1786] = { tasks: [
    reorderTask("a", "(A) C[k][i] += A[k][j] * B[j][i]", { N: 8 }, "int A[N][N];\nint B[N][N];\nint C[N][N];",
      `void kernel() {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++)
      for (int k = 0; k < N; k++)
        C[k][i] += A[k][j] * B[j][i];
}
`, `void kernel() { for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) C[k][i] += A[k][j] * B[j][i]; }`,
      ["A", "B", "C"], { A: 64, B: 64, C: 64 },
      (s) => { const N = 8; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) s.C[k * N + i] = (s.C[k * N + i] + s.A[k * N + j] * s.B[j * N + i]) | 0; return s; }),
    reorderTask("b", "(B) C[j][i] = A[i][j] + B[j][i]", { N: 8, M: 6 }, "int A[N][M];\nint B[M][N];\nint C[M][N];",
      `void kernel() {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < M; j++)
      C[j][i] = A[i][j] + B[j][i];
}
`, `void kernel() { for (int j = 0; j < M; j++) for (int i = 0; i < N; i++) C[j][i] = A[i][j] + B[j][i]; }`,
      ["A", "B", "C"], { A: 48, B: 48, C: 48 },
      (s) => { const N = 8, M = 6; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) s.C[j * N + i] = (s.A[i * M + j] + s.B[j * N + i]) | 0; return s; }),
    reorderTask("c", "(C) A[i][j][m] += B[m][i][k] * C[j][m][i]", { N: 5 }, "int A[N][N][N];\nint B[N][N][N];\nint C[N][N][N];",
      `void kernel() {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++)
      for (int k = 0; k < N; k++)
        for (int m = 0; m < N; m++)
          A[i][j][m] += B[m][i][k] * C[j][m][i];
}
`, `void kernel() { for (int j = 0; j < N; j++) for (int m = 0; m < N; m++) for (int i = 0; i < N; i++) for (int k = 0; k < N; k++) A[i][j][m] += B[m][i][k] * C[j][m][i]; }`,
      ["A", "B", "C"], { A: 125, B: 125, C: 125 },
      (s) => { const N = 5, x = (a, b, c) => (a * N + b) * N + c; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) for (let m = 0; m < N; m++) s.A[x(i, j, m)] = (s.A[x(i, j, m)] + s.B[x(m, i, k)] * s.C[x(j, m, i)]) | 0; return s; }),
  ] };

  // ================================================================ 1788 (L22 worksheet P3 A)
  P[1788] = { tasks: [{
    id: "a", title: "(A) Tile the four loops with tile size T",
    note: "Given: #defines N and T, globals int A[N][N], B[N][N], C[N][N], D[N][N]. Tile all four loops with tile size T. The tests check the result and the cache misses in one shared cache that holds 4T² words.",
    defines: { N: 8, T: 2 }, prelude: "int A[N][N];\nint B[N][N];\nint C[N][N];\nint D[N][N];",
    template: `void kernel() {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++)
      for (int k = 0; k < N; k++)
        for (int m = 0; m < N; m++)
          A[i][m] += B[i][j] * C[j][k] * D[k][m];
}
`,
    tests: [
      { name: "Same result as the untiled loops", run(src) {
        const vm = compileTask(this.task, src), N = 8;
        const B = fillArr(vm, "B", 64, (k) => (k % 5) - 2), Cm = fillArr(vm, "C", 64, (k) => (k % 3) - 1), D = fillArr(vm, "D", 64, (k) => (k % 7) - 3);
        vm.callFunc("kernel");
        const A = readArr(vm, "A", 64);
        for (let i = 0; i < N; i++) for (let m = 0; m < N; m++) { let w = 0; for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) w += B[i * N + j] * Cm[j * N + k] * D[k * N + m]; if (A[i * N + m] !== w) return `A[${i}][${m}] = ${A[i * N + m]}; expected ${w}.`; }
        return null;
      } },
      { name: "Tiled: far fewer misses than the untiled loops", run(src) {
        const run = (code) => { const vm = compileTask(this.task, code); ["A", "B", "C", "D"].forEach((a) => fillArr(vm, a, 64, () => 1)); const acc = traced(vm, "kernel", ["A", "B", "C", "D"]); const c = cacheSim(16, 4); acc.forEach((x) => c.access(x.addr)); return c.misses; };
        const mine = run(src), untiled = run(this.task.template);
        const ref = run(`void kernel() { for (int i = 0; i < N; i += T) for (int j = 0; j < N; j += T) for (int k = 0; k < N; k += T) for (int m = 0; m < N; m += T) for (int ii = i; ii < i + T; ii++) for (int jj = j; jj < j + T; jj++) for (int kk = k; kk < k + T; kk++) for (int mm = m; mm < m + T; mm++) A[ii][mm] += B[ii][jj] * C[jj][kk] * D[kk][mm]; }`);
        const limit = Math.round(ref * 1.25);
        return mine <= limit ? null : `${mine} misses (untiled: ${untiled}; the reference tiling: ${ref}). Tile every loop: four tile loops outside, four loops of length T inside.`;
      } },
    ],
  }] };

  // ================================================================ RISC-V assembly tasks (rvsim.js)
  const RV = root.RVSim;
  const asmOrg = { given: 0x100, user: 0x1000 };
  // Assemble the hidden code (task.given) and the student's code together.
  function asmBuild(task, src, extra = {}) {
    const parts = [{ src: task.given || "", org: asmOrg.given, given: true }, { src, org: asmOrg.user }];
    return RV.assemble(parts, { symbols: task.symbols, builtins: extra.builtins || task.builtins, hosts: extra.hosts || task.hosts });
  }
  const regList = (c, regs) => regs.map((r) => `${RV.REG_NAME[r]} = ${c.x[r]}`).join(", ");

  // ---------------- 1703 D: the handler that never moves past the mul
  const CUR = 0x3000, PS = 0x3100, ARGS = 0x3400;
  const mulBuiltins = {
    // stands for the elided "save regs to curProc using mscratch": a1's user value is in mscratch
    save_regs(c, m) { const ps = m.read(CUR); for (let r = 1; r < 32; r++) m.write(ps + 4 * r, r === 11 ? c.csr.mscratch : c.x[r]); },
    restore_regs(c, m) { const ps = m.read(CUR); for (let r = 1; r < 32; r++) c.x[r] = m.read(ps + 4 * r); },
  };
  function mulHosts(log) {
    return {
      emulate_mul(c, m) {
        const w = c.x[10] >>> 0, ps = c.x[11];
        if (ps !== m.read(CUR)) violate(`emulate_mul got a1 = ${hex(ps)}; it needs the curProc pointer (${hex(m.read(CUR))}).`);
        const op = w & 0x7f, f3 = (w >>> 12) & 7, f7 = w >>> 25;
        if (op !== 0x33 || f3 !== 0 || f7 !== 1) violate(w === (m.read(c.csr.mepc + 4) >>> 0) ? `emulate_mul got a0 = ${hex(w)}: the instruction after the mul, not the mul. a2 was already mepc + 4 when lw a0, 0(a2) read the instruction. Add 4 after the instruction is read.` : `emulate_mul got a0 = ${hex(w)}, which is not a mul instruction. a0 must hold the word of the faulting instruction, loaded from the address in mepc.`);
        const rd = (w >>> 7) & 31, rs1 = (w >>> 15) & 31, rs2 = (w >>> 20) & 31;
        const rv = (r) => (r ? m.read(ps + 4 * r) : 0);
        if (rd) m.write(ps + 4 * rd, Math.imul(rv(rs1), rv(rs2)));
        log.push(rd);
        // a called function may change every caller-saved register
        for (const r of [5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 28, 29, 30, 31]) c.x[r] = 0x0bad0000 + r;
      },
      exit(c) { c.halted = true; },
    };
  }
  function runVolume(task, src, [a, b, cc]) {
    const log = [];
    const prog = asmBuild(task, src, { hosts: mulHosts(log) });
    if (!("ex_handler" in prog.symbols)) return { msg: 'Keep the label "ex_handler": the processor jumps there on an exception.' };
    const m = RV.machine(prog, { trapOps: ["mul"], mtvec: prog.symbols.ex_handler });
    const c = m.cores[0];
    m.write(CUR, PS); [a, b, cc].forEach((v, i) => m.write(ARGS + 4 * i, v));
    const R = RV.rng(a * 31 + b);
    const init = Array.from({ length: 32 }, (_, r) => (r === 0 ? 0 : (0x1000 * r + Math.floor(R() * 0x1000)) | 0));
    init[2] = 0x8000; init[1] = prog.symbols.exit; init[10] = ARGS;
    c.x.set(init); c.pc = prog.symbols.calc_volume;
    let done;
    try { done = RV.run(m, c, 3000); }
    catch (e) { if (e instanceof RV.RunError && c.mode === "user") e.message += " calc_volume got a wrong register value back from ex_handler: the handler must restore every user register."; throw e; }
    return { m, c, init, done, log, prog };
  }
  const traps1703 = (m) => [...new Set(m.traps.map((t) => hex(t.pc)))].join(" and ");
  const sig = (I) => [I.op, I.rd, I.rs1, I.rs2, I.imm, I.csr, I.name].join(",");

  P[1703] = { tasks: [{
    id: "d", lang: "asm", title: "(D) Add one instruction to fix ex_handler",
    note: "Given (hidden): calc_volume at 0x100, the word curProc (a pointer to the ProcState), and emulate_mul. The lines save_regs and restore_regs stand for the elided code that saves and restores the user registers. The test runs calc_volume on a processor without mul, so each mul traps to ex_handler. emulate_mul follows the calling convention: it can change a0–a7 and t0–t6.",
    symbols: { curProc: CUR },
    builtins: mulBuiltins, hosts: mulHosts([]),
    given: `calc_volume:
    lw a1, 0x0(a0)
    lw a2, 0x4(a0)
    mul a3, a1, a2
    lw a4, 0x8(a0)
    mul a0, a3, a4
    ret`,
    template: `# Add exactly one instruction to fix this handler.
ex_handler:
    csrw mscratch, a1     # Reg[mscratch] = a1
    save_regs             # save regs to curProc using mscratch
    csrr a2, mepc         # save pc to curProc
    lw a1, curProc
    sw a2, 0(a1)
    lw a0, 0(a2)          # read mul inst. from memory
    call emulate_mul
    lw a1, curProc        # restore pc from curProc
    lw a2, 0(a1)
    csrw mepc, a2
    restore_regs          # restore regs from curProc
    mret                  # return to the user process
`,
    tests: [
      { name: "calc_volume returns (no endless exception loop)", run(src) {
        const r = runVolume(this.task, src, [3, 5, 7]);
        if (r.msg) return r.msg;
        if (!r.done) return `calc_volume never returned: the handler ran ${r.m.traps.length} times for the mul at ${traps1703(r.m)}. The handler returns to the faulting mul, which traps again. The saved pc must point to the instruction after the mul.`;
        return null;
      } },
      { name: "Correct product, and every other register unchanged", run(src) {
        for (const v of [[3, 5, 7], [-4, 6, 9], [70000, 70000, 3], [0, 12, -1]]) {
          const r = runVolume(this.task, src, v);
          if (r.msg) return r.msg;
          if (!r.done) return `calc_volume(${v.join(", ")}) never returned.`;
          const [a, b, cc] = v, want = { 10: Math.imul(Math.imul(a, b), cc), 11: a, 12: b, 13: Math.imul(a, b), 14: cc };
          const x = r.c.x;
          if (x[10] !== want[10]) return `calc_volume(${v.join(", ")}) returned a0 = ${x[10]}; expected ${want[10]}. Registers: ${regList(r.c, [11, 12, 13, 14])}.`;
          for (let reg = 1; reg < 32; reg++) {
            const w = reg in want ? want[reg] : r.init[reg];
            if (x[reg] !== w) return `After calc_volume(${v.join(", ")}), ${RV.REG_NAME[reg]} = ${hex(x[reg])}; expected ${hex(w)}. The handler must give the user program back all of its registers.`;
          }
        }
        return null;
      } },
      { name: "The handler runs once for each mul", run(src) {
        const r = runVolume(this.task, src, [2, 3, 4]);
        if (r.msg) return r.msg;
        return r.m.traps.length === 2 ? null : `The handler ran ${r.m.traps.length} times (for ${traps1703(r.m)}); calc_volume has two mul instructions.`;
      } },
      { name: "Exactly one instruction added to the handler", run(src) {
        const mine = asmBuild(this.task, src).list.filter((I) => !I.given), orig = asmBuild(this.task, this.task.template).list.filter((I) => !I.given);
        const diff = mine.length - orig.length;
        if (diff !== 1) return `Your handler has ${mine.length} instructions; the original has ${orig.length}. Add exactly one, and keep the others.`;
        let k = 0;
        for (const I of mine) if (k < orig.length && sig(I) === sig(orig[k])) k++;
        return k === orig.length ? null : `You changed or removed "${orig[k].text}". Keep the original instructions and add one new instruction.`;
      } },
    ],
  }] };

  // ---------------- 1784: Wait and Signal from swap
  const LOCK = 0x2000, SEM = 0x2100, COUNTER = 0x2200;
  const SYNC_GIVEN = `# hidden test threads; a0 = address of the semaphore, s0 = loop count
mutex_thread:
m_loop:
    la a0, sem0
    call Wait
cs_start:
    lw s1, counter
    addi s1, s1, 1
    sw s1, counter
cs_end:
    la a0, sem0
    call Signal
    addi s0, s0, -1
    bnez s0, m_loop
    j exit
producer:
p_loop:
    la a0, sem1
p_sig:
    call Signal
    addi s0, s0, -1
    bnez s0, p_loop
    j exit
consumer:
c_loop:
    la a0, sem1
    call Wait
c_got:
    addi s0, s0, -1
    bnez s0, c_loop
    j exit`;
  // threads: [[label, loops], ...]; sems: initial values of sem0 and sem1
  function syncRun(task, src, { threads, sems, seed, maxSteps = 60000, onStep }) {
    const prog = asmBuild(task, src);
    for (const n of ["Wait", "Signal"]) if (!(n in prog.symbols) || prog.symbols[n] < asmOrg.user) return { msg: `Define the label "${n}".` };
    const m = RV.machine(prog, { cores: threads.length });
    m.write(LOCK, 1); m.write(SEM, sems[0]); m.write(SEM + 4, sems[1]);
    threads.forEach(([label, n], i) => { const c = m.cores[i]; c.pc = prog.symbols[label]; c.x[8] = n; c.x[2] = 0x9000 - 0x400 * i; c.label = label; });
    const res = RV.runCores(m, { seed, maxSteps, onStep: onStep && ((c, pc, I) => onStep(m, c, pc, I)) });
    return { m, prog, res };
  }
  const where1784 = (m) => m.cores.filter((c) => !c.halted).map((c) => { const I = m.prog.code.get(c.pc); return `core ${c.id} (${c.label}) at ${I ? (I.given ? `"${I.text}" in the test thread` : `line ${I.line} ("${I.text}")`) : hex(c.pc)}`; }).join("; ");
  const stuck1784 = (r, what) => `${what} did not finish after ${r.res.steps} instructions: ${where1784(r.m)}. A lock is never released, or a thread holds the lock while it waits.`;
  function syncTest(task, src, opts, check, seeds = 25) {
    for (let seed = 1; seed <= seeds; seed++) {
      let r;
      try { r = syncRun(task, src, Object.assign({ seed }, opts(seed))); }
      catch (e) { if (e instanceof Violation) return `${e.message} (schedule #${seed})`; throw e; }
      if (r.msg) return r.msg;
      const msg = check(r);
      if (msg) return `${msg} (schedule #${seed})`;
    }
    return null;
  }

  P[1784] = { tasks: [{
    id: "ws", lang: "asm", title: "Wait(s) and Signal(s) with swap",
    note: "Write Wait and Signal as functions: the test threads call them with \"call\", and a0 holds the address of the semaphore s. Use t0–t6 as scratch registers and keep ra, sp, and s0–s11 unchanged. The word lock (given) is 1 when free and 0 when held. swap rs1, literal, rd atomically swaps Mem[Reg[rs1] + literal] and Reg[rd]. Several cores run Wait and Signal at the same time, one instruction at a time in a random order.",
    symbols: { lock: LOCK, sem0: SEM, sem1: SEM + 4, counter: COUNTER },
    hosts: { exit(c) { c.halted = true; } },
    given: SYNC_GIVEN,
    template: `# a0 = address of the semaphore s.  lock: 1 = free, 0 = held.
Wait:
    # your code
    ret

Signal:
    # your code
    ret
`,
    tests: [
      { name: "Mutual exclusion: s = 1, four cores increment a shared counter", run(src) {
        let inside = 0;
        return syncTest(this.task, src, () => ({ sems: [1, 0], threads: [["mutex_thread", 6], ["mutex_thread", 6], ["mutex_thread", 6], ["mutex_thread", 6]],
          onStep(m) { const n = m.cores.filter((c) => !c.halted && c.pc >= m.sym("cs_start") && c.pc < m.sym("cs_end")).length; if (n > 1) violate(`${n} cores are in the critical section at the same time: Wait(s) let a core in while s was 0.`); inside = Math.max(inside, n); } }),
        (r) => {
          if (!r.res.done) return stuck1784(r, "The cores");
          const cnt = r.m.read(COUNTER), s = r.m.read(SEM), l = r.m.read(LOCK);
          if (cnt !== 24) return `counter = ${cnt}; expected 24.`;
          if (s !== 1) return `At the end s = ${s}; expected 1 (each Wait takes 1, each Signal gives 1 back).`;
          if (l !== 1) return `At the end lock = ${l}: the lock is still held (1 means free).`;
          return null;
        });
      } },
      { name: "Counting: s = 2 lets at most two cores in, and two can be in together", run(src) {
        let best = 0;
        const msg = syncTest(this.task, src, () => ({ sems: [2, 0], threads: [["mutex_thread", 4], ["mutex_thread", 4], ["mutex_thread", 4], ["mutex_thread", 4]],
          onStep(m) { const n = m.cores.filter((c) => !c.halted && c.pc >= m.sym("cs_start") && c.pc < m.sym("cs_end")).length; if (n > 2) violate(`${n} cores passed Wait on a semaphore with value 2.`); best = Math.max(best, n); } }),
        (r) => (!r.res.done ? stuck1784(r, "The cores") : r.m.read(SEM) !== 2 ? `At the end s = ${r.m.read(SEM)}; expected 2.` : null));
        if (msg) return msg;
        return best === 2 ? null : "Two cores were never in the section together, but s = 2 should let two in.";
      } },
      { name: "Wait blocks while s = 0, and Signal wakes it", run(src) {
        // a lone consumer must not get past Wait
        for (let seed = 1; seed <= 3; seed++) {
          const r = syncRun(this.task, src, { seed, sems: [0, 0], threads: [["consumer", 1]], maxSteps: 3000 });
          if (r.msg) return r.msg;
          if (r.m.cores[0].halted) return "Wait(s) returned while s = 0. It must wait until s > 0.";
          if (r.m.read(SEM + 4) !== 0) return `While Wait waits, s changed to ${r.m.read(SEM + 4)}. Do not decrement s below 0.`;
        }
        // producers and consumers: no consumer passes Wait more often than Signal was called
        return syncTest(this.task, src, () => {
          const st = { started: 0, got: 0 };
          return { sems: [0, 0], threads: [["producer", 3], ["producer", 3], ["consumer", 2], ["consumer", 2], ["consumer", 2]],
            onStep(m, c, pc) { if (pc === m.sym("p_sig")) st.started++; if (c.pc === m.sym("c_got")) { st.got++; if (st.got > st.started) violate(`A consumer passed Wait ${st.got} times, but Signal was called only ${st.started} times.`); } } };
        }, (r) => (!r.res.done ? stuck1784(r, "The producers and consumers") : r.m.read(SEM + 4) !== 0 ? `At the end s = ${r.m.read(SEM + 4)}; expected 0 (6 signals, 6 waits).` : r.m.read(LOCK) !== 1 ? "At the end the lock is still held." : null));
      } },
    ],
  }] };

  // ---------------------------------------------------------------- runner
  function runTask(id, taskIndex, src) {
    const task = P[id].tasks[taskIndex];
    const results = [];
    // compile (or assemble) once first to report syntax errors clearly
    try { if (task.lang === "asm") asmBuild(task, src); else compileTask(task, src, { hosts: {} }); }
    catch (e) { if (!(e instanceof CI.CError) && !(e instanceof RV.AsmError)) throw e; return [{ name: task.lang === "asm" ? "Assembles" : "Compiles", ok: false, msg: e.message }]; }
    for (const t of task.tests) {
      const tt = Object.assign({}, t, { task });
      let msg;
      try { msg = tt.run.call(tt, src); }
      catch (e) { msg = e instanceof CI.CError || e instanceof Violation || e instanceof RV.AsmError || e instanceof RV.RunError ? e.message : `Internal error: ${e.message}`; }
      results.push({ name: t.name, ok: !msg, msg: msg || "" });
    }
    return results;
  }

  root.CODE_6191 = P;
  root.CodeTasks = { runTask, all: P };
})(typeof window !== "undefined" ? window : globalThis);
