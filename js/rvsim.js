// A small RISC-V (RV32IM + CSRs + swap) assembler and simulator for the 6.191 assembly code tasks.
// One source line holds at most one instruction, and every instruction (pseudo-instructions too)
// takes one 4-byte slot. Loads and stores accept an absolute label ("lw a1, curProc",
// "sw x1, lock(x0)"). Several cores share one memory; runCores interleaves them one instruction at
// a time in a random order. Tasks add "builtins" (one-word instructions run by JS) and "hosts"
// (labels whose code is a JS function that returns to ra).
(function (root) {
  "use strict";
  class AsmError extends Error {}
  const MEM_SIZE = 0x10000, HOST_BASE = 0xf000;
  const hex = (v) => "0x" + (v >>> 0).toString(16);

  const REG = { zero: 0, ra: 1, sp: 2, gp: 3, tp: 4, t0: 5, t1: 6, t2: 7, s0: 8, fp: 8, s1: 9 };
  for (let i = 0; i < 8; i++) REG["a" + i] = 10 + i;
  for (let i = 2; i < 12; i++) REG["s" + i] = 16 + i;
  for (let i = 3; i < 7; i++) REG["t" + i] = 25 + i;
  for (let i = 0; i < 32; i++) REG["x" + i] = i;
  const REG_NAME = ["zero", "ra", "sp", "gp", "tp", "t0", "t1", "t2", "s0", "s1", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "t3", "t4", "t5", "t6"];
  const CSR = { mstatus: 0x300, mtvec: 0x305, mscratch: 0x340, mepc: 0x341, mcause: 0x342, mtval: 0x343 };

  const R_OPS = { add: [0, 0], sub: [0x20, 0], sll: [0, 1], slt: [0, 2], sltu: [0, 3], xor: [0, 4], srl: [0, 5], sra: [0x20, 5], or: [0, 6], and: [0, 7],
    mul: [1, 0], mulh: [1, 1], mulhsu: [1, 2], mulhu: [1, 3], div: [1, 4], divu: [1, 5], rem: [1, 6], remu: [1, 7] };
  const I_OPS = { addi: 0, slti: 2, sltiu: 3, xori: 4, ori: 6, andi: 7, slli: 1, srli: 5, srai: 5 };
  const LOADS = { lb: 1, lh: 2, lw: 4, lbu: 1, lhu: 2 };
  const STORES = { sb: 1, sh: 2, sw: 4 };
  const BRANCHES = ["beq", "bne", "blt", "bge", "bltu", "bgeu"];

  // ---------------------------------------------------------------- assembler
  // parts: [{ src, org, given }] (given: hidden code supplied by the task; errors there are "in the given code")
  function assemble(parts, opts = {}) {
    const builtins = opts.builtins || {}, hosts = opts.hosts || {};
    const symbols = Object.assign({}, opts.symbols || {});
    const symLine = {};
    Object.keys(hosts).forEach((name, i) => { symbols[name] = HOST_BASE + 4 * i; });
    const items = [];
    // pass 1: labels and addresses
    for (const part of parts) {
      let addr = part.org;
      part.src.split("\n").forEach((raw, k) => {
        const line = k + 1;
        const where = part.given ? "in the given code" : `line ${line}`;
        let s = raw.replace(/(\/\/|#).*$/, "").trim();
        let m;
        while ((m = /^([A-Za-z_.$][\w.$]*)\s*:/.exec(s))) {
          const name = m[1];
          if (name in symbols && !(name in symLine)) throw new AsmError(`${where}: the label "${name}" is a name the task already uses; choose another name.`);
          if (name in symLine) throw new AsmError(`${where}: the label "${name}" is defined twice (also ${symLine[name]}). Labels must be unique.`);
          symbols[name] = addr; symLine[name] = part.given ? "in the given code" : `on line ${line}`;
          s = s.slice(m[0].length).trim();
        }
        if (!s) return;
        const sp = s.search(/\s/);
        const mn = (sp < 0 ? s : s.slice(0, sp)).toLowerCase(), rest = sp < 0 ? "" : s.slice(sp + 1).trim();
        if (mn === ".globl" || mn === ".global" || mn === ".text" || mn === ".data" || mn === ".section") return;
        if (mn === ".word") { const vals = splitOps(rest); items.push({ kind: "word", vals, addr, line, where, given: !!part.given, text: s }); addr += 4 * vals.length; return; }
        items.push({ kind: "ins", mn, ops: splitOps(rest), addr, line, where, given: !!part.given, text: s });
        addr += 4;
      });
    }
    // pass 2: decode
    const code = new Map(), words = [], list = [];
    for (const it of items) {
      if (it.kind === "word") { it.vals.forEach((v, i) => words.push([it.addr + 4 * i, evalExpr(v, symbols, it.where)])); continue; }
      const I = decode(it, symbols, builtins);
      I.addr = it.addr; I.line = it.line; I.where = it.where; I.given = it.given; I.text = it.text;
      code.set(it.addr, I); list.push(I);
      words.push([it.addr, encode(I)]);
    }
    return { code, words, symbols, list, hosts, builtins };
  }

  function splitOps(s) { return s ? s.split(",").map((x) => x.trim()) : []; }
  function evalExpr(e, symbols, where) {
    const s = e.replace(/\s+/g, "");
    if (!s) throw new AsmError(`${where}: missing a number or label.`);
    const toks = s.match(/[+-]|[^+-]+/g);
    let v = 0, sign = 1, want = true;
    for (const t of toks) {
      if (t === "+" || t === "-") { if (t === "-") sign = -sign; want = true; continue; }
      let x;
      if (/^0x[0-9a-f]+$/i.test(t)) x = parseInt(t, 16);
      else if (/^0b[01]+$/i.test(t)) x = parseInt(t.slice(2), 2);
      else if (/^\d+$/.test(t)) x = parseInt(t, 10);
      else if (/^'.'$/.test(t)) x = t.charCodeAt(1);
      else if (/^[A-Za-z_.$][\w.$]*$/.test(t)) { if (!(t in symbols)) throw new AsmError(`${where}: unknown label "${t}".`); x = symbols[t]; }
      else throw new AsmError(`${where}: "${e}" is not a number or a label.`);
      v += sign * x; sign = 1; want = false;
    }
    if (want) throw new AsmError(`${where}: "${e}" is not a complete expression.`);
    return v | 0;
  }
  const isNumeric = (e) => /^[+-]?\s*(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(e.trim());

  function decode(it, symbols, builtins) {
    const { mn, ops, where } = it;
    const need = (n, form) => { if (ops.length !== n) throw new AsmError(`${where}: ${mn} takes ${n} operand${n === 1 ? "" : "s"}: ${form}.`); };
    const reg = (s) => { const r = REG[String(s).toLowerCase()]; if (r === undefined) throw new AsmError(`${where}: "${s}" is not a register.`); return r; };
    const imm = (s) => evalExpr(s, symbols, where);
    const imm12 = (s, lo = -2048, hi = 2047) => { const v = imm(s); if (isNumeric(s) && (v < lo || v > hi)) throw new AsmError(`${where}: the immediate ${s} does not fit in ${mn} (range ${lo} to ${hi}). Use li to load a large constant.`); return v; };
    const csr = (s) => { const k = String(s).toLowerCase(); if (k in CSR) return k; throw new AsmError(`${where}: "${s}" is not a CSR this machine has (${Object.keys(CSR).join(", ")}).`); };
    // memory operand: "off(reg)", "(reg)", or an absolute label/number
    const memop = (s) => { const m = /^(.*)\(\s*([\w]+)\s*\)$/.exec(s); if (m) return { rs1: reg(m[2]), imm: m[1].trim() ? imm(m[1]) : 0 }; return { rs1: 0, imm: imm(s) }; };
    const R = (op, rd, rs1, rs2) => ({ op, rd, rs1, rs2 });
    const Ii = (op, rd, rs1, v) => ({ op, rd, rs1, imm: v });
    const B = (op, rs1, rs2, target) => ({ op, rs1, rs2, imm: target });

    if (mn in builtins) { need(0, mn); return { op: "builtin", name: mn }; }
    if (mn in R_OPS) { need(3, `${mn} rd, rs1, rs2`); return R(mn, reg(ops[0]), reg(ops[1]), reg(ops[2])); }
    if (mn in I_OPS) { need(3, `${mn} rd, rs1, imm`); const shift = /^s[lr][la]i$/.test(mn); return Ii(mn, reg(ops[0]), reg(ops[1]), shift ? imm12(ops[2], 0, 31) : imm12(ops[2])); }
    if (mn in LOADS) { need(2, `${mn} rd, offset(rs1)`); const m = memop(ops[1]); return Ii(mn, reg(ops[0]), m.rs1, m.imm); }
    if (mn in STORES) { need(2, `${mn} rs2, offset(rs1)`); const m = memop(ops[1]); return { op: mn, rs2: reg(ops[0]), rs1: m.rs1, imm: m.imm }; }
    if (BRANCHES.includes(mn)) { need(3, `${mn} rs1, rs2, label`); return B(mn, reg(ops[0]), reg(ops[1]), imm(ops[2])); }
    switch (mn) {
      case "lui": need(2, "lui rd, imm"); return Ii("li", reg(ops[0]), 0, imm(ops[1]) << 12);
      case "auipc": need(2, "auipc rd, imm"); return Ii("li", reg(ops[0]), 0, (it.addr + (imm(ops[1]) << 12)) | 0);
      case "li": need(2, "li rd, imm"); return Ii("li", reg(ops[0]), 0, imm(ops[1]));
      case "la": need(2, "la rd, label"); return Ii("li", reg(ops[0]), 0, imm(ops[1]));
      case "nop": need(0, "nop"); return Ii("addi", 0, 0, 0);
      case "mv": need(2, "mv rd, rs"); return Ii("addi", reg(ops[0]), reg(ops[1]), 0);
      case "not": need(2, "not rd, rs"); return Ii("xori", reg(ops[0]), reg(ops[1]), -1);
      case "neg": need(2, "neg rd, rs"); return R("sub", reg(ops[0]), 0, reg(ops[1]));
      case "seqz": need(2, "seqz rd, rs"); return Ii("sltiu", reg(ops[0]), reg(ops[1]), 1);
      case "snez": need(2, "snez rd, rs"); return R("sltu", reg(ops[0]), 0, reg(ops[1]));
      case "beqz": need(2, "beqz rs, label"); return B("beq", reg(ops[0]), 0, imm(ops[1]));
      case "bnez": need(2, "bnez rs, label"); return B("bne", reg(ops[0]), 0, imm(ops[1]));
      case "bltz": need(2, "bltz rs, label"); return B("blt", reg(ops[0]), 0, imm(ops[1]));
      case "bgez": need(2, "bgez rs, label"); return B("bge", reg(ops[0]), 0, imm(ops[1]));
      case "blez": need(2, "blez rs, label"); return B("bge", 0, reg(ops[0]), imm(ops[1]));
      case "bgtz": need(2, "bgtz rs, label"); return B("blt", 0, reg(ops[0]), imm(ops[1]));
      case "bgt": need(3, "bgt rs1, rs2, label"); return B("blt", reg(ops[1]), reg(ops[0]), imm(ops[2]));
      case "ble": need(3, "ble rs1, rs2, label"); return B("bge", reg(ops[1]), reg(ops[0]), imm(ops[2]));
      case "bgtu": need(3, "bgtu rs1, rs2, label"); return B("bltu", reg(ops[1]), reg(ops[0]), imm(ops[2]));
      case "bleu": need(3, "bleu rs1, rs2, label"); return B("bgeu", reg(ops[1]), reg(ops[0]), imm(ops[2]));
      case "j": need(1, "j label"); return Ii("jal", 0, 0, imm(ops[0]));
      case "tail": need(1, "tail label"); return Ii("jal", 0, 0, imm(ops[0]));
      case "call": need(1, "call label"); return Ii("jal", 1, 0, imm(ops[0]));
      case "jal": if (ops.length === 1) return Ii("jal", 1, 0, imm(ops[0])); need(2, "jal rd, label"); return Ii("jal", reg(ops[0]), 0, imm(ops[1]));
      case "jr": need(1, "jr rs"); return Ii("jalr", 0, reg(ops[0]), 0);
      case "ret": need(0, "ret"); return Ii("jalr", 0, 1, 0);
      case "jalr": {
        if (ops.length === 1) return Ii("jalr", 1, reg(ops[0]), 0);
        if (ops.length === 2) { const m = memop(ops[1]); return Ii("jalr", reg(ops[0]), m.rs1, m.imm); }
        need(3, "jalr rd, rs1, imm"); return Ii("jalr", reg(ops[0]), reg(ops[1]), imm(ops[2]));
      }
      case "csrr": need(2, "csrr rd, csr"); return { op: "csrrs", rd: reg(ops[0]), csr: csr(ops[1]), rs1: 0 };
      case "csrw": need(2, "csrw csr, rs"); return { op: "csrrw", rd: 0, csr: csr(ops[0]), rs1: reg(ops[1]) };
      case "csrrw": case "csrrs": case "csrrc": need(3, `${mn} rd, csr, rs1`); return { op: mn, rd: reg(ops[0]), csr: csr(ops[1]), rs1: reg(ops[2]) };
      case "mret": need(0, "mret"); return { op: "mret" };
      case "ecall": need(0, "ecall"); return { op: "ecall" };
      case "swap": need(3, "swap rs1, literal, rd"); return { op: "swap", rs1: reg(ops[0]), imm: imm(ops[1]), rd: reg(ops[2]) };
      case "amoswap.w": { need(3, "amoswap.w rd, rs2, (rs1)"); const m = memop(ops[2]); return { op: "amoswap", rd: reg(ops[0]), rs2: reg(ops[1]), rs1: m.rs1, imm: m.imm }; }
    }
    throw new AsmError(`${where}: unknown instruction "${mn}".`);
  }

  // Real encodings for R-type and I-type ALU instructions (enough for an emulator to decode them).
  function encode(I) {
    if (I.op in R_OPS) { const [f7, f3] = R_OPS[I.op]; return ((f7 << 25) | (I.rs2 << 20) | (I.rs1 << 15) | (f3 << 12) | (I.rd << 7) | 0x33) >>> 0; }
    if (I.op in I_OPS) { const f3 = I_OPS[I.op]; let im = I.imm & 0xfff; if (I.op === "srai") im |= 0x400; return ((im << 20) | (I.rs1 << 15) | (f3 << 12) | (I.rd << 7) | 0x13) >>> 0; }
    const f3L = { lb: 0, lh: 1, lw: 2, lbu: 4, lhu: 5 }, f3S = { sb: 0, sh: 1, sw: 2 };
    if (I.op in f3L) return ((((I.imm & 0xfff) << 20) | (I.rs1 << 15) | (f3L[I.op] << 12) | (I.rd << 7) | 0x03) >>> 0);
    if (I.op in f3S) return (((((I.imm >> 5) & 0x7f) << 25) | (I.rs2 << 20) | (I.rs1 << 15) | (f3S[I.op] << 12) | ((I.imm & 31) << 7) | 0x23) >>> 0);
    if (I.op === "jalr") return ((((I.imm & 0xfff) << 20) | (I.rs1 << 15) | (I.rd << 7) | 0x67) >>> 0);
    return 0x00000013;
  }

  // ---------------------------------------------------------------- machine
  class RunError extends Error {}
  function machine(prog, { cores = 1, trapOps = [], mtvec } = {}) {
    const buf = new ArrayBuffer(MEM_SIZE), dv = new DataView(buf);
    for (const [a, v] of prog.words) dv.setUint32(a, v >>> 0, true);
    const hostAt = new Map();
    Object.entries(prog.hosts).forEach(([name, fn]) => hostAt.set(prog.symbols[name], { name, fn }));
    const m = {
      prog, dv, hostAt, trapOps: new Set(trapOps), mtvec, steps: 0, traps: [],
      cores: Array.from({ length: cores }, (_, id) => ({ id, x: new Int32Array(32), pc: 0, mode: "user", csr: { mstatus: 0, mtvec: mtvec || 0, mscratch: 0, mepc: 0, mcause: 0, mtval: 0 }, halted: false, last: null })),
      sym: (n) => prog.symbols[n],
      check(addr, n, I) {
        addr >>>= 0;
        if (addr + n > MEM_SIZE) throw new RunError(`${at(I)}: address ${hex(addr)} is outside memory (0 to ${hex(MEM_SIZE - 1)}).`);
        if (addr % n) throw new RunError(`${at(I)}: ${n === 4 ? "word" : "halfword"} access at the unaligned address ${hex(addr)}.`);
        return addr;
      },
      read(addr, n = 4, I) { addr = m.check(addr, n, I); return n === 4 ? dv.getInt32(addr, true) : n === 2 ? dv.getInt16(addr, true) : dv.getInt8(addr); },
      write(addr, v, n = 4, I) { addr = m.check(addr, n, I); if (n === 4) dv.setInt32(addr, v, true); else if (n === 2) dv.setInt16(addr, v, true); else dv.setInt8(addr, v); },
    };
    return m;
  }
  const at = (I) => (!I ? "in the test setup" : I.given ? `in the given code ("${I.text}")` : `line ${I.line}`);

  function step(m, c) {
    if (c.halted) return null;
    const pc = c.pc >>> 0, x = c.x;
    const h = m.hostAt.get(pc);
    m.steps++;
    if (h) { h.fn(c, m); if (!c.halted) c.pc = x[1]; x[0] = 0; return null; }
    const I = m.prog.code.get(pc);
    if (!I) {
      const from = c.last ? ` after ${at(c.last)} ("${c.last.text}")` : "";
      throw new RunError(`The program jumped to ${hex(pc)}, which holds no instruction${from}. ${c.last && c.last.op === "jalr" && c.last.rs1 === 1 ? "ra was overwritten: save it before a call, or keep it unchanged." : "Did the code run past its end?"}`);
    }
    c.last = I;
    if (c.mode === "user" && m.trapOps.has(I.op)) { trap(m, c, 2, pc); return I; }
    if (c.mode === "user" && (I.op.startsWith("csr") || I.op === "mret")) throw new RunError(`${at(I)}: ${I.op} runs in user mode.`);
    let next = pc + 4;
    const u = (v) => v >>> 0;
    switch (I.op) {
      case "add": x[I.rd] = x[I.rs1] + x[I.rs2]; break;
      case "sub": x[I.rd] = x[I.rs1] - x[I.rs2]; break;
      case "sll": x[I.rd] = x[I.rs1] << (x[I.rs2] & 31); break;
      case "slt": x[I.rd] = x[I.rs1] < x[I.rs2] ? 1 : 0; break;
      case "sltu": x[I.rd] = u(x[I.rs1]) < u(x[I.rs2]) ? 1 : 0; break;
      case "xor": x[I.rd] = x[I.rs1] ^ x[I.rs2]; break;
      case "srl": x[I.rd] = x[I.rs1] >>> (x[I.rs2] & 31); break;
      case "sra": x[I.rd] = x[I.rs1] >> (x[I.rs2] & 31); break;
      case "or": x[I.rd] = x[I.rs1] | x[I.rs2]; break;
      case "and": x[I.rd] = x[I.rs1] & x[I.rs2]; break;
      case "mul": x[I.rd] = Math.imul(x[I.rs1], x[I.rs2]); break;
      case "mulh": x[I.rd] = Number((BigInt(x[I.rs1]) * BigInt(x[I.rs2])) >> 32n); break;
      case "mulhu": x[I.rd] = Number((BigInt(u(x[I.rs1])) * BigInt(u(x[I.rs2]))) >> 32n); break;
      case "mulhsu": x[I.rd] = Number((BigInt(x[I.rs1]) * BigInt(u(x[I.rs2]))) >> 32n); break;
      case "div": x[I.rd] = x[I.rs2] === 0 ? -1 : x[I.rs1] === -0x80000000 && x[I.rs2] === -1 ? x[I.rs1] : (x[I.rs1] / x[I.rs2]) | 0; break;
      case "divu": x[I.rd] = x[I.rs2] === 0 ? -1 : Math.floor(u(x[I.rs1]) / u(x[I.rs2])); break;
      case "rem": x[I.rd] = x[I.rs2] === 0 ? x[I.rs1] : x[I.rs1] === -0x80000000 && x[I.rs2] === -1 ? 0 : x[I.rs1] % x[I.rs2]; break;
      case "remu": x[I.rd] = x[I.rs2] === 0 ? x[I.rs1] : u(x[I.rs1]) % u(x[I.rs2]); break;
      case "addi": x[I.rd] = x[I.rs1] + I.imm; break;
      case "slti": x[I.rd] = x[I.rs1] < I.imm ? 1 : 0; break;
      case "sltiu": x[I.rd] = u(x[I.rs1]) < u(I.imm) ? 1 : 0; break;
      case "xori": x[I.rd] = x[I.rs1] ^ I.imm; break;
      case "ori": x[I.rd] = x[I.rs1] | I.imm; break;
      case "andi": x[I.rd] = x[I.rs1] & I.imm; break;
      case "slli": x[I.rd] = x[I.rs1] << I.imm; break;
      case "srli": x[I.rd] = x[I.rs1] >>> I.imm; break;
      case "srai": x[I.rd] = x[I.rs1] >> I.imm; break;
      case "li": x[I.rd] = I.imm; break;
      case "lw": x[I.rd] = m.read(x[I.rs1] + I.imm, 4, I); break;
      case "lh": x[I.rd] = m.read(x[I.rs1] + I.imm, 2, I); break;
      case "lb": x[I.rd] = m.read(x[I.rs1] + I.imm, 1, I); break;
      case "lhu": x[I.rd] = m.read(x[I.rs1] + I.imm, 2, I) & 0xffff; break;
      case "lbu": x[I.rd] = m.read(x[I.rs1] + I.imm, 1, I) & 0xff; break;
      case "sw": m.write(x[I.rs1] + I.imm, x[I.rs2], 4, I); break;
      case "sh": m.write(x[I.rs1] + I.imm, x[I.rs2], 2, I); break;
      case "sb": m.write(x[I.rs1] + I.imm, x[I.rs2], 1, I); break;
      case "beq": if (x[I.rs1] === x[I.rs2]) next = I.imm; break;
      case "bne": if (x[I.rs1] !== x[I.rs2]) next = I.imm; break;
      case "blt": if (x[I.rs1] < x[I.rs2]) next = I.imm; break;
      case "bge": if (x[I.rs1] >= x[I.rs2]) next = I.imm; break;
      case "bltu": if (u(x[I.rs1]) < u(x[I.rs2])) next = I.imm; break;
      case "bgeu": if (u(x[I.rs1]) >= u(x[I.rs2])) next = I.imm; break;
      case "jal": x[I.rd] = pc + 4; next = I.imm; break;
      case "jalr": { const t = (x[I.rs1] + I.imm) & ~1; x[I.rd] = pc + 4; next = t; break; }
      case "csrrw": case "csrrs": case "csrrc": {
        const old = c.csr[I.csr] | 0, v = x[I.rs1];
        if (I.op === "csrrw") c.csr[I.csr] = v; else if (I.rs1) c.csr[I.csr] = I.op === "csrrs" ? old | v : old & ~v;
        x[I.rd] = old; break;
      }
      case "mret": c.mode = "user"; next = c.csr.mepc >>> 0; break;
      case "ecall": trap(m, c, 8, pc); return I;
      case "swap": { const ea = x[I.rs1] + I.imm, t = m.read(ea, 4, I); m.write(ea, x[I.rd], 4, I); x[I.rd] = t; break; }
      case "amoswap": { const ea = x[I.rs1] + I.imm, t = m.read(ea, 4, I); m.write(ea, x[I.rs2], 4, I); x[I.rd] = t; break; }
      case "builtin": m.prog.builtins[I.name](c, m, I); break;
      default: throw new RunError(`${at(I)}: cannot run ${I.op}.`);
    }
    x[0] = 0;
    c.pc = next >>> 0;
    return I;
  }
  function trap(m, c, cause, pc) {
    if (c.mode !== "user") throw new RunError(`An exception (cause ${cause}) happened inside the handler at ${hex(pc)}.`);
    c.csr.mepc = pc; c.csr.mcause = cause; c.mode = "kernel"; c.pc = c.csr.mtvec >>> 0;
    m.traps.push({ core: c.id, pc, cause });
  }

  // Run one core until it halts or maxSteps.
  function run(m, c, maxSteps, onStep) {
    for (let s = 0; s < maxSteps && !c.halted; s++) { const pc = c.pc; const I = step(m, c); if (onStep) onStep(c, pc, I); }
    return c.halted;
  }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Interleave the cores one instruction at a time. stickiness: chance to keep running the same core.
  function runCores(m, { seed = 1, maxSteps = 1e5, stickiness = 0.75, onStep } = {}) {
    const R = rng(seed);
    let cur = null;
    for (let s = 0; s < maxSteps; s++) {
      const live = m.cores.filter((c) => !c.halted);
      if (!live.length) return { done: true, steps: s };
      if (!cur || cur.halted || R() > stickiness) cur = live[Math.floor(R() * live.length)];
      const pc = cur.pc; const I = step(m, cur);
      if (onStep) onStep(cur, pc, I);
    }
    return { done: m.cores.every((c) => c.halted), steps: maxSteps };
  }

  root.RVSim = { assemble, machine, step, run, runCores, rng, AsmError, RunError, REG, REG_NAME, hex, HOST_BASE };
})(typeof window !== "undefined" ? window : globalThis);
