// A small C interpreter for checking code written in the browser (6.191 OS and synchronization
// problems). It runs a C subset on a byte-addressed little-endian memory, so pointer casts, char and
// uint8_t loads, struct layouts, and pointer arithmetic behave like on a 32-bit RISC-V machine.
//
// Supported: int/char/short/unsigned/uint8_t/int32_t/... (32-bit int and pointers), pointers, arrays
// (also 2D), packed structs (no padding), typedef, #define (object- and function-like), string and
// char literals, all C operators, casts, sizeof, if/else, while, do, for, break, continue, return,
// goto with labels, functions. Not supported: floats, unions, enums, varargs (except printf).
//
// Thread extension (for semaphore problems): "semaphore s = K;", wait(s), signal(s), and blocks
// "thread Name { ... }" that repeat forever ("goto Name;" also restarts). "wait(s) x 10;" repeats a
// call statement. Threads run under a random interleaving scheduler: a thread can be preempted before
// every statement and between computing the right side of an assignment and storing it.
(function (root) {
  "use strict";

  class CError extends Error {
    constructor(msg, line) { super(line ? `line ${line}: ${msg}` : msg); this.line = line; }
  }

  // ------------------------------------------------------------------ lexer + preprocessor
  const PUNCT = ["<<=", ">>=", "...", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "&=", "^=", "|=",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "~", "&", "|", "^", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}", "#"];
  const ESC = { n: 10, t: 9, r: 13, 0: 0, "\\": 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11 };

  function lex(src, firstLine = 1) {
    const toks = [];
    let i = 0, line = firstLine;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === "\n") { line++; i++; toks.push({ k: "nl", line }); continue; }
      if (c === " " || c === "\t" || c === "\r") { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { i += 2; while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; } i += 2; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++; toks.push({ k: "id", v: src.slice(i, j), line }); i = j; continue; }
      if (/[0-9]/.test(c)) {
        let j = i, v, unsigned = false;
        if (c === "0" && /[xX]/.test(src[i + 1])) { j = i + 2; while (j < n && /[0-9a-fA-F]/.test(src[j])) j++; v = parseInt(src.slice(i + 2, j), 16); if (j === i + 2) throw new CError("bad hex number", line); }
        else if (c === "0" && /[bB]/.test(src[i + 1])) { j = i + 2; while (j < n && /[01]/.test(src[j])) j++; v = parseInt(src.slice(i + 2, j), 2); }
        else { while (j < n && /[0-9]/.test(src[j])) j++; v = parseInt(src.slice(i, j), 10); }
        const hex = /^0[xXbB]/.test(src.slice(i, i + 2));
        while (j < n && /[uUlL]/.test(src[j])) { if (/[uU]/.test(src[j])) unsigned = true; j++; }
        const xRep = /[xX]/.test(src[j] || "") && !/[A-Za-z0-9_]/.test(src[j + 1] || ""); // "4x" repetition shorthand
        if (!xRep && /[A-Za-z_.]/.test(src[j] || "")) throw new CError(`bad number "${src.slice(i, j + 1)}" (floats are not supported)`, line);
        // C typing: a literal that does not fit in int is unsigned (hex) or an error-free large value.
        if (v > 0xffffffff) throw new CError("number too large for 32 bits", line);
        toks.push({ k: "num", v, unsigned: unsigned || (v > 0x7fffffff && (hex || true)), line });
        i = j; continue;
      }
      if (c === "'") {
        let j = i + 1, v;
        if (src[j] === "\\") { const e = src[j + 1]; if (e === "x") { let m = j + 2; while (/[0-9a-fA-F]/.test(src[m])) m++; v = parseInt(src.slice(j + 2, m), 16); j = m; } else { v = ESC[e]; if (v === undefined) throw new CError(`unknown escape \\${e}`, line); j += 2; } }
        else { v = src.charCodeAt(j); j++; }
        if (src[j] !== "'") throw new CError("bad character literal", line);
        toks.push({ k: "num", v, unsigned: false, line }); i = j + 1; continue;
      }
      if (c === '"') {
        let j = i + 1, s = [];
        while (j < n && src[j] !== '"') {
          if (src[j] === "\n") throw new CError("unterminated string", line);
          if (src[j] === "\\") { const e = src[j + 1]; const v = ESC[e]; if (v === undefined) throw new CError(`unknown escape \\${e}`, line); s.push(v); j += 2; }
          else { s.push(src.charCodeAt(j)); j++; }
        }
        toks.push({ k: "str", v: s, line }); i = j + 1; continue;
      }
      const p = PUNCT.find((q) => src.startsWith(q, i));
      if (!p) throw new CError(`unexpected character "${c}"`, line);
      toks.push({ k: "p", v: p, line }); i += p.length;
    }
    toks.push({ k: "nl", line });
    return toks;
  }

  // #define handling and macro expansion; drops #include and other directives.
  function preprocess(toks, defines) {
    const macros = new Map(Object.entries(defines || {}).map(([k, v]) => [k, { params: null, body: lex(String(v)).filter((t) => t.k !== "nl") }]));
    const out = [];
    let i = 0, lineStart = true;
    while (i < toks.length) {
      const t = toks[i];
      if (t.k === "nl") { lineStart = true; i++; continue; }
      if (lineStart && t.k === "p" && t.v === "#") {
        let j = i + 1; const line = [];
        while (toks[j].k !== "nl") line.push(toks[j++]);
        if (line[0] && line[0].v === "define") {
          const name = line[1]; if (!name || name.k !== "id") throw new CError("bad #define", t.line);
          let params = null, k = 2;
          // function-like only if "(" directly follows the name on the same token stream
          if (line[2] && line[2].v === "(" ) {
            params = []; k = 3;
            while (line[k] && line[k].v !== ")") { if (line[k].k === "id") params.push(line[k].v); k++; }
            k++;
          }
          macros.set(name.v, { params, body: line.slice(k) });
        }
        i = j; continue;
      }
      lineStart = false;
      out.push(t); i++;
    }
    // expand
    const expand = (list, depth) => {
      if (depth > 20) throw new CError("macro expansion too deep");
      const res = [];
      for (let p = 0; p < list.length; p++) {
        const t = list[p], m = t.k === "id" && macros.get(t.v);
        if (!m) { res.push(t); continue; }
        if (!m.params) { res.push(...expand(m.body.map((b) => ({ ...b, line: t.line })), depth + 1)); continue; }
        if (!(list[p + 1] && list[p + 1].v === "(")) { res.push(t); continue; }
        // collect arguments
        const args = [[]]; let lvl = 0, q = p + 2;
        for (; q < list.length; q++) {
          const a = list[q];
          if (a.v === "(") lvl++;
          if (a.v === ")") { if (lvl === 0) break; lvl--; }
          if (a.v === "," && lvl === 0) { args.push([]); continue; }
          args[args.length - 1].push(a);
        }
        const body = [];
        m.body.forEach((b) => { const ix = b.k === "id" ? m.params.indexOf(b.v) : -1; if (ix >= 0) body.push({ k: "p", v: "(", line: t.line }, ...(args[ix] || []), { k: "p", v: ")", line: t.line }); else body.push({ ...b, line: t.line }); });
        res.push(...expand(body, depth + 1));
        p = q;
      }
      return res;
    };
    const exp = expand(out, 0);
    exp.push({ k: "eof", line: exp.length ? exp[exp.length - 1].line : 1 });
    return exp;
  }

  // ------------------------------------------------------------------ types
  const T = {
    void: { k: "void", size: 0, name: "void" },
    char: { k: "int", size: 1, signed: true, name: "char" },
    uchar: { k: "int", size: 1, signed: false, name: "unsigned char" },
    short: { k: "int", size: 2, signed: true, name: "short" },
    ushort: { k: "int", size: 2, signed: false, name: "unsigned short" },
    int: { k: "int", size: 4, signed: true, name: "int" },
    uint: { k: "int", size: 4, signed: false, name: "unsigned int" },
    sem: { k: "int", size: 4, signed: true, name: "semaphore", sem: true },
  };
  const ptr = (to) => ({ k: "ptr", to, size: 4 });
  const arr = (of, n) => ({ k: "arr", of, n, size: of.size * n });
  const typeName = (t) => t.k === "ptr" ? typeName(t.to) + "*" : t.k === "arr" ? `${typeName(t.of)}[${t.n}]` : t.k === "struct" ? `struct ${t.tag || "{…}"}` : t.k === "func" ? "function" : t.name;
  const isInt = (t) => t.k === "int";
  const isPtr = (t) => t.k === "ptr";
  const isScalar = (t) => t.k === "int" || t.k === "ptr";
  const BASE = { uint8_t: T.uchar, int8_t: T.char, uint16_t: T.ushort, int16_t: T.short, uint32_t: T.uint, int32_t: T.int, size_t: T.uint, uintptr_t: T.uint, intptr_t: T.int, bool: T.int, semaphore: T.sem };
  const QUAL = new Set(["volatile", "const", "static", "extern", "register", "inline", "signed", "unsigned", "short", "long", "int", "char", "void", "struct", "typedef"]);

  function wrap(v, t) {
    if (t.k === "ptr") return v >>> 0;
    if (t.k !== "int") return v;
    if (t.size === 4) return t.signed ? v | 0 : v >>> 0;
    const bits = t.size * 8, m = 2 ** bits;
    let r = ((v % m) + m) % m;
    if (t.signed && r >= m / 2) r -= m;
    return r;
  }

  // ------------------------------------------------------------------ parser
  function parse(toks, opts = {}) {
    let p = 0;
    const typedefs = new Map(Object.entries(opts.typedefs || {}));
    const structs = new Map();
    const peek = (o = 0) => toks[p + o];
    const at = (v, o = 0) => { const t = toks[p + o]; return t && (t.k === "p" || t.k === "id") && t.v === v; };
    const next = () => toks[p++];
    const fail = (msg, t = peek()) => { throw new CError(msg, t && t.line); };
    const expect = (v) => {
      if (!at(v)) {
        const prev = toks[p - 1];
        // a missing ";" at the end of a line: point at that line, not the next one
        if (v === ";" && prev && prev.line && peek().line > prev.line) fail(`missing ";" at the end of this line`, prev);
        fail(`expected "${v}" but found "${peek().v ?? peek().k}"`);
      }
      return next();
    };
    const ident = () => { const t = next(); if (t.k !== "id") fail(`expected a name but found "${t.v ?? t.k}"`, t); return t.v; };

    const isTypeStart = (o = 0) => {
      const t = peek(o); if (!t || t.k !== "id") return false;
      return QUAL.has(t.v) || BASE[t.v] !== undefined || typedefs.has(t.v);
    };

    // base type with qualifiers; returns {type, isTypedef}
    function baseType() {
      let signed = null, size = null, base = null, isTypedef = false, sawInt = false;
      for (;;) {
        const t = peek(); if (t.k !== "id") break;
        const v = t.v;
        if (v === "typedef") { isTypedef = true; next(); continue; }
        if (["volatile", "const", "static", "extern", "register", "inline"].includes(v)) { next(); continue; }
        if (v === "signed") { signed = true; next(); continue; }
        if (v === "unsigned") { signed = false; next(); continue; }
        if (v === "short") { size = 2; next(); continue; }
        if (v === "long") { size = 4; next(); continue; }
        if (v === "int") { sawInt = true; next(); continue; }
        if (v === "char") { size = 1; next(); continue; }
        if (v === "void") { base = T.void; next(); continue; }
        if (v === "struct") { next(); base = structType(); continue; }
        if (!base && size === null && signed === null && !sawInt && (BASE[v] || typedefs.has(v))) { base = BASE[v] || typedefs.get(v); next(); continue; }
        break;
      }
      if (!base) {
        if (size === null && signed === null && !sawInt) fail("expected a type");
        const sz = size || 4, sg = signed !== false;
        base = sz === 1 ? (sg ? T.char : T.uchar) : sz === 2 ? (sg ? T.short : T.ushort) : (sg ? T.int : T.uint);
      }
      return { type: base, isTypedef };
    }
    function structType() {
      let tag = null;
      if (peek().k === "id") tag = next().v;
      if (!at("{")) {
        if (!tag) fail("expected a struct body");
        if (!structs.has(tag)) structs.set(tag, { k: "struct", tag, fields: [], size: 0, incomplete: true });
        return structs.get(tag);
      }
      next();
      const st = (tag && structs.get(tag)) || { k: "struct", tag, fields: [], size: 0 };
      st.fields = []; st.size = 0; delete st.incomplete;
      if (tag) structs.set(tag, st);
      while (!at("}")) {
        const { type: bt } = baseType();
        for (;;) {
          const d = declarator(bt);
          if (!d.name) fail("expected a field name");
          if (d.type.k === "void") fail("void field");
          st.fields.push({ name: d.name, type: d.type, off: st.size });
          st.size += d.type.size; // packed: no padding
          if (at(",")) { next(); continue; }
          break;
        }
        expect(";");
      }
      expect("}");
      return st;
    }
    // declarator: pointers, name (optional), array dims, function params
    function declarator(bt, abstract = false) {
      let t = bt;
      while (at("*")) { next(); while (peek().k === "id" && ["const", "volatile"].includes(peek().v)) next(); t = ptr(t); }
      let name = null, params = null;
      if (peek().k === "id" && !isTypeStartWord(peek().v)) name = next().v;
      else if (!abstract && at("(") && at("*", 1)) { // function pointer: not supported
        fail("function pointers are not supported");
      }
      if (at("(") && name) {
        next(); params = [];
        if (at("void") && at(")", 1)) next();
        while (!at(")")) {
          const { type: pt } = baseType(); const d = declarator(pt, true);
          let ty = d.type; if (ty.k === "arr") ty = ptr(ty.of);
          params.push({ name: d.name, type: ty });
          if (at(",")) next(); else break;
        }
        expect(")");
        return { name, type: { k: "func", ret: t, params }, params };
      }
      const dims = [];
      while (at("[")) { next(); if (at("]")) { dims.push(null); next(); continue; } dims.push(constExpr()); expect("]"); }
      for (let i = dims.length - 1; i >= 0; i--) t = arr(t, dims[i] === null ? 0 : dims[i]);
      return { name, type: t };
    }
    const isTypeStartWord = (v) => QUAL.has(v) && !["signed", "unsigned"].includes(v) && false;
    function constExpr() {
      const e = assignExpr();
      const v = foldConst(e);
      if (v === null) fail("array size must be a constant");
      return v;
    }
    function foldConst(e) {
      if (e.k === "num") return e.v;
      if (e.k === "un" && e.op === "-") { const a = foldConst(e.a); return a === null ? null : -a; }
      if (e.k === "bin") { const a = foldConst(e.a), b = foldConst(e.b); if (a === null || b === null) return null;
        switch (e.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return Math.trunc(a / b); case "%": return a % b; case "<<": return a << b; case ">>": return a >> b; } }
      if (e.k === "sizeof" && e.type) return e.type.size;
      return null;
    }
    function typeName_() { const { type } = baseType(); return declarator(type, true).type; }

    // ---- expressions
    const BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
    function expr() { let e = assignExpr(); while (at(",")) { const line = next().line; e = { k: "comma", a: e, b: assignExpr(), line }; } return e; }
    function assignExpr() {
      const line = peek().line;
      const lhs = condExpr();
      const t = peek();
      if (t.k === "p" && ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>=", "&=", "^=", "|="].includes(t.v)) { next(); return { k: "assign", op: t.v, a: lhs, b: assignExpr(), line }; }
      return lhs;
    }
    function condExpr() {
      const c = binExpr(0);
      if (at("?")) { const line = next().line; const a = expr(); expect(":"); const b = condExpr(); return { k: "cond", c, a, b, line }; }
      return c;
    }
    function binExpr(lvl) {
      if (lvl >= BIN.length) return unary();
      let a = binExpr(lvl + 1);
      while (peek().k === "p" && BIN[lvl].includes(peek().v)) { const t = next(); a = { k: "bin", op: t.v, a, b: binExpr(lvl + 1), line: t.line }; }
      return a;
    }
    function unary() {
      const t = peek();
      if (t.k === "p" && ["-", "+", "!", "~", "*", "&"].includes(t.v)) { next(); return { k: "un", op: t.v, a: unary(), line: t.line }; }
      if (t.k === "p" && (t.v === "++" || t.v === "--")) { next(); return { k: "pre", op: t.v, a: unary(), line: t.line }; }
      if (t.k === "id" && t.v === "sizeof") {
        next();
        if (at("(") && isTypeStart(1)) { next(); const ty = typeName_(); expect(")"); return { k: "sizeof", type: ty, line: t.line }; }
        return { k: "sizeof", e: unary(), line: t.line };
      }
      if (t.k === "p" && t.v === "(" && isTypeStart(1)) { next(); const ty = typeName_(); expect(")"); return { k: "cast", type: ty, a: unary(), line: t.line }; }
      return postfix();
    }
    function postfix() {
      let e = primary();
      for (;;) {
        const t = peek();
        if (at("[")) { next(); const i = expr(); expect("]"); e = { k: "idx", a: e, i, line: t.line }; continue; }
        if (at("(")) {
          next(); const args = [];
          while (!at(")")) { args.push(assignExpr()); if (at(",")) next(); else break; }
          expect(")"); e = { k: "call", f: e, args, line: t.line }; continue;
        }
        if (at(".") || at("->")) { next(); e = { k: "mem", a: e, name: ident(), arrow: t.v === "->", line: t.line }; continue; }
        if (at("++") || at("--")) { next(); e = { k: "post", op: t.v, a: e, line: t.line }; continue; }
        return e;
      }
    }
    function primary() {
      const t = next();
      if (t.k === "num") return { k: "num", v: t.v, unsigned: t.unsigned, line: t.line };
      if (t.k === "str") { let s = t.v; while (peek().k === "str") s = s.concat(next().v); return { k: "str", v: s, line: t.line }; }
      if (t.k === "id") return { k: "id", name: t.v, line: t.line };
      if (t.k === "p" && t.v === "(") { const e = expr(); expect(")"); return e; }
      fail(`unexpected "${t.v ?? t.k}"`, t);
    }

    // ---- statements
    function block() { expect("{"); const body = []; while (!at("}")) { if (peek().k === "eof") fail("missing }"); body.push(stmt()); } next(); return { k: "block", body }; }
    function declStmt() {
      const line = peek().line;
      const { type: bt, isTypedef } = baseType();
      const decls = [];
      if (at(";")) { next(); return { k: "empty", line }; } // "struct X {...};"
      for (;;) {
        const d = declarator(bt);
        if (!d.name) fail("expected a variable name");
        if (isTypedef) { typedefs.set(d.name, d.type); }
        else {
          let init = null;
          if (at("=")) { next(); init = at("{") ? initList() : assignExpr(); }
          let ty = d.type;
          if (ty.k === "arr" && ty.n === 0 && init && init.k === "list") ty = arr(ty.of, init.items.length);
          if (ty.k === "arr" && ty.n === 0 && init && init.k === "str") ty = arr(ty.of, init.v.length + 1);
          decls.push({ name: d.name, type: ty, init, line, func: d.type.k === "func" });
        }
        if (at(",")) { next(); continue; }
        break;
      }
      expect(";");
      return { k: "decl", decls, line };
    }
    function initList() { expect("{"); const items = []; while (!at("}")) { items.push(at("{") ? initList() : assignExpr()); if (at(",")) next(); else break; } expect("}"); return { k: "list", items }; }
    function stmt() {
      const t = peek(), line = t.line;
      if (at("{")) return block();
      if (at(";")) { next(); return { k: "empty", line }; }
      if (t.k === "id") {
        switch (t.v) {
          case "if": { next(); expect("("); const c = expr(); expect(")"); const a = stmt(); let b = null; if (at("else")) { next(); b = stmt(); } return { k: "if", c, a, b, line }; }
          case "while": { next(); expect("("); const c = expr(); expect(")"); return { k: "while", c, body: stmt(), line }; }
          case "do": { next(); const body = stmt(); expect("while"); expect("("); const c = expr(); expect(")"); expect(";"); return { k: "do", c, body, line }; }
          case "for": {
            next(); expect("(");
            let init = null; if (!at(";")) init = isTypeStart() ? declStmt() : { k: "expr", e: expr(), line }; if (!init || init.k !== "decl") expect(";");
            const c = at(";") ? null : expr(); expect(";");
            const step = at(")") ? null : expr(); expect(")");
            return { k: "for", init, c, step, body: stmt(), line };
          }
          case "return": { next(); const e = at(";") ? null : expr(); expect(";"); return { k: "ret", e, line }; }
          case "break": next(); expect(";"); return { k: "break", line };
          case "continue": next(); expect(";"); return { k: "cont", line };
          case "goto": { next(); const label = ident(); expect(";"); return { k: "goto", label, line }; }
        }
        if (at(":", 1) && !typedefs.has(t.v)) { next(); next(); return { k: "label", name: t.v, stmt: at("}") ? { k: "empty", line } : stmt(), line }; }
        if (isTypeStart()) return declStmt();
      }
      const e = expr();
      let rep = 1;
      // exam shorthand: "wait(s) x 10;" or "signal(s) 4x;"
      if (peek().k === "id" && /^[xX]$/.test(peek().v) && peek(1).k === "num") { next(); rep = next().v; }
      else if (peek().k === "num" && peek(1).k === "id" && /^[xX]$/.test(peek(1).v)) { rep = next().v; next(); }
      else if (peek().k === "id" && /^\d+[xX]$/.test(peek().v)) { rep = parseInt(next().v, 10); }
      expect(";");
      return { k: "expr", e, rep, line };
    }

    // ---- top level
    const items = [];
    while (peek().k !== "eof") {
      const t = peek();
      if (at(";")) { next(); continue; }
      if (t.k === "id" && t.v === "thread") {
        next(); const name = ident(); const body = block();
        items.push({ k: "thread", name, body, line: t.line }); continue;
      }
      if (!isTypeStart()) {
        // allow bare top-level "Name:" lines in pasted exam code by giving a clear message
        fail(t.k === "id" && at(":", 1) ? `"${t.v}:" outside a thread: write "thread ${t.v} { ... }"` : `expected a declaration, function, or thread but found "${t.v ?? t.k}"`);
      }
      const save = p;
      const { type: bt, isTypedef } = baseType();
      if (!isTypedef && !at(";")) {
        const d0 = p; const d = declarator(bt);
        if (d.type.k === "func" && at("{")) {
          const body = block();
          items.push({ k: "func", name: d.name, type: d.type, params: d.params, body, line: t.line });
          continue;
        }
        p = save;
        void d0;
      } else p = save;
      items.push(declStmt());
    }
    return { items, typedefs, structs };
  }

  // ------------------------------------------------------------------ runtime
  class Ctl { constructor(kind, v) { this.kind = kind; this.v = v; } }
  const YIELD_STEP = { step: true };

  class VM {
    constructor(prog, opts = {}) {
      this.prog = prog;
      this.mem = new DataView(new ArrayBuffer(opts.memSize || 1 << 22));
      this.memSize = this.mem.byteLength;
      this.heap = 0x1000; // next free address for globals and strings
      this.stackTop = this.memSize;
      this.globals = new Map();
      this.funcs = new Map();
      this.threads = new Map();
      this.hosts = new Map(Object.entries(opts.hosts || {}));
      this.mmio = opts.mmio || null; // { read(addr, size) -> number|undefined, write(addr, size, v) -> bool }
      this.out = [];
      this.steps = 0;
      this.maxSteps = opts.maxSteps || 2e6;
      this.strings = new Map();
      for (const it of prog.items) {
        if (it.k === "func") { if (this.funcs.has(it.name)) throw new CError(`function ${it.name} is defined twice`, it.line); this.funcs.set(it.name, it); }
        else if (it.k === "thread") { if (this.threads.has(it.name)) throw new CError(`thread ${it.name} is defined twice`, it.line); this.threads.set(it.name, it); }
      }
      for (const it of prog.items) if (it.k === "decl") for (const d of it.decls) {
        if (d.func) continue; // prototype
        if (this.globals.has(d.name)) throw new CError(`${d.name} is declared twice`, d.line);
        if (d.type.k === "void") throw new CError(`variable ${d.name} has type void`, d.line);
        const addr = this.alloc(d.type.size || 4, d.type.k === "arr" ? 64 : 4); // arrays start on a 64-byte boundary (cache-line aligned)
        this.globals.set(d.name, { addr, type: d.type, line: d.line });
        if (d.init) this.initStatic(addr, d.type, d.init, d.line);
        if (d.type.sem && this.loadT(d.type, addr) < 0) throw new CError(`semaphore ${d.name} has a negative initial value`, d.line);
      }
    }
    alloc(n, align = 4) { this.heap = Math.ceil(this.heap / align) * align; const a = this.heap; this.heap += Math.max(n, 1); if (this.heap > this.memSize / 2) throw new CError("out of memory"); return a; }
    // global placement from the test harness: returns address
    defineGlobal(name, type, addr = null) { const a = addr ?? this.alloc(type.size); this.globals.set(name, { addr: a, type }); return a; }
    initStatic(addr, type, init, line) {
      // global initializers must be constants (numbers, strings, lists)
      const run = (g) => { let r; do { r = g.next(); } while (!r.done); return r.value; };
      const frame = { vars: new Map(), parent: null };
      run(this.initAt(addr, type, init, frame, line));
    }
    *initAt(addr, type, init, env, line) {
      if (init.k === "list") {
        if (type.k === "arr") { for (let i = 0; i < init.items.length && i < type.n; i++) yield* this.initAt(addr + i * type.of.size, type.of, init.items[i], env, line); return; }
        if (type.k === "struct") { init.items.forEach((it, i) => { if (i < type.fields.length) { const f = type.fields[i]; const g = this.initAt(addr + f.off, f.type, it, env, line); let r; do { r = g.next(); } while (!r.done); } }); return; }
        throw new CError("brace initializer for a non-array", line);
      }
      if (type.k === "arr" && init.k === "str") { init.v.forEach((c, i) => this.mem.setUint8(addr + i, c)); this.mem.setUint8(addr + init.v.length, 0); return; }
      const v = yield* this.rval(init, env);
      this.store(type, addr, this.convert(v, type, line), line);
    }

    // ---- memory
    check(addr, size, line) {
      if (addr < 0x100) throw new CError(`null pointer access (address 0x${(addr >>> 0).toString(16)})`, line);
      if (addr + size > this.memSize) throw new CError(`segmentation fault (address 0x${(addr >>> 0).toString(16)})`, line);
    }
    loadT(t, addr, line) {
      if (t.k === "int" || t.k === "ptr") {
        if (this.mmio) { const v = this.mmio.read(addr >>> 0, t.size); if (v !== undefined) return wrap(v, t); }
        this.check(addr, t.size, line);
        if (this.trace) this.trace(addr, t.size, false);
        const m = this.mem;
        if (t.k === "ptr") return m.getUint32(addr, true);
        switch (t.size) { case 1: return t.signed ? m.getInt8(addr) : m.getUint8(addr); case 2: return t.signed ? m.getInt16(addr, true) : m.getUint16(addr, true); default: return t.signed ? m.getInt32(addr, true) : m.getUint32(addr, true); }
      }
      throw new CError(`cannot load a value of type ${typeName(t)}`, line);
    }
    store(t, addr, v, line) {
      if (this.mmio && this.mmio.write(addr >>> 0, t.size, wrap(v, t))) return;
      this.check(addr, t.size, line);
      if (this.trace) this.trace(addr, t.size, true);
      const m = this.mem;
      switch (t.size) { case 1: m.setUint8(addr, v & 0xff); break; case 2: m.setUint16(addr, v & 0xffff, true); break; case 4: m.setUint32(addr, v >>> 0, true); break; default: throw new CError(`cannot store a value of type ${typeName(t)}`, line); }
    }
    readInt(addr) { return this.mem.getInt32(addr, true); }
    writeInt(addr, v) { this.mem.setUint32(addr, v >>> 0, true); }
    readByte(addr) { return this.mem.getUint8(addr); }
    writeBytes(addr, bytes) { bytes.forEach((b, i) => this.mem.setUint8(addr + i, b)); }
    cstring(addr) { let s = ""; for (let i = 0; i < 10000; i++) { const c = this.mem.getUint8(addr + i); if (!c) break; s += String.fromCharCode(c); } return s; }
    stringLit(bytes) { const key = bytes.join(","); if (!this.strings.has(key)) { const a = this.alloc(bytes.length + 1, 1); this.writeBytes(a, [...bytes, 0]); this.strings.set(key, a); } return this.strings.get(key); }

    // ---- values: {t, v} scalars; lvalues: {t, addr}
    convert(val, t, line) {
      if (t.k === "int") { if (val.t.k === "int" || val.t.k === "ptr") return wrap(val.v, t); }
      if (t.k === "ptr") { if (val.t.k === "int" || val.t.k === "ptr") return val.v >>> 0; }
      if (t.k === "void") return 0;
      throw new CError(`cannot convert ${typeName(val.t)} to ${typeName(t)}`, line);
    }
    lookup(name, env, line) {
      for (let e = env; e; e = e.parent) if (e.vars.has(name)) return e.vars.get(name);
      if (this.globals.has(name)) return this.globals.get(name);
      return null;
    }
    *lval(e, env) {
      switch (e.k) {
        case "id": {
          const v = this.lookup(e.name, env, e.line);
          if (!v) { if (this.funcs.has(e.name) || this.hosts.has(e.name)) throw new CError(`${e.name} is a function, not a variable`, e.line); throw new CError(`unknown name "${e.name}"`, e.line); }
          return { t: v.type, addr: v.addr };
        }
        case "un": if (e.op === "*") {
          const p = yield* this.rval(e.a, env);
          if (p.t.k !== "ptr") throw new CError(`cannot dereference a ${typeName(p.t)}`, e.line);
          if (p.t.to.k === "void") throw new CError("cannot dereference a void pointer (cast it first)", e.line);
          return { t: p.t.to, addr: p.v };
        } break;
        case "idx": {
          const a = yield* this.rval(e.a, env), i = yield* this.rval(e.i, env);
          let base = a, idx = i;
          if (a.t.k !== "ptr" && i.t.k === "ptr") { base = i; idx = a; }
          if (base.t.k !== "ptr") throw new CError(`cannot index a ${typeName(a.t)}`, e.line);
          if (idx.t.k !== "int") throw new CError("array index must be an integer", e.line);
          return { t: base.t.to, addr: (base.v + idx.v * base.t.to.size) >>> 0 };
        }
        case "mem": {
          let st, addr;
          if (e.arrow) { const p = yield* this.rval(e.a, env); if (p.t.k !== "ptr" || p.t.to.k !== "struct") throw new CError(`"->" needs a pointer to a struct (got ${typeName(p.t)})`, e.line); st = p.t.to; addr = p.v; }
          else { const l = yield* this.lval(e.a, env); if (l.t.k !== "struct") throw new CError(`"." needs a struct (got ${typeName(l.t)}); use "->" for pointers`, e.line); st = l.t; addr = l.addr; }
          const f = st.fields.find((x) => x.name === e.name);
          if (!f) throw new CError(`${typeName(st)} has no field "${e.name}"`, e.line);
          return { t: f.type, addr: addr + f.off };
        }
      }
      throw new CError("this expression cannot be assigned to (it is not an lvalue)", e.line);
    }
    decay(l) { if (l.t.k === "arr") return { t: ptr(l.t.of), v: l.addr }; if (l.t.k === "struct") return { t: l.t, v: l.addr, struct: true }; return { t: l.t, v: this.loadT(l.t, l.addr) }; }
    *rval(e, env) {
      switch (e.k) {
        case "num": return { t: e.unsigned ? T.uint : T.int, v: e.unsigned ? e.v >>> 0 : e.v | 0 };
        case "str": return { t: ptr(T.char), v: this.stringLit(e.v) };
        case "id": {
          const v = this.lookup(e.name, env, e.line);
          if (!v && (this.funcs.has(e.name) || this.hosts.has(e.name))) return { t: { k: "func" }, v: 0, fname: e.name };
          return this.decay(yield* this.lval(e, env));
        }
        case "idx": case "mem": return this.decay(yield* this.lval(e, env));
        case "comma": yield* this.rval(e.a, env); return yield* this.rval(e.b, env);
        case "cast": {
          const v = yield* this.rval(e.a, env);
          if (e.type.k === "void") return { t: T.void, v: 0 };
          if (!isScalar(e.type)) throw new CError(`cannot cast to ${typeName(e.type)}`, e.line);
          return { t: e.type, v: this.convert(v, e.type, e.line) };
        }
        case "sizeof": { if (e.type) return { t: T.uint, v: e.type.size }; const t = yield* this.typeOf(e.e, env); return { t: T.uint, v: t.size }; }
        case "un": {
          if (e.op === "*") return this.decay(yield* this.lval(e, env));
          if (e.op === "&") { const l = yield* this.lval(e.a, env); return { t: ptr(l.t), v: l.addr }; }
          const a = yield* this.rval(e.a, env);
          if (e.op === "!") return { t: T.int, v: a.v === 0 ? 1 : 0 };
          if (a.t.k !== "int") throw new CError(`operator ${e.op} needs a number`, e.line);
          const pt = this.promote(a.t);
          if (e.op === "-") return { t: pt, v: wrap(-a.v, pt) };
          if (e.op === "+") return { t: pt, v: wrap(a.v, pt) };
          if (e.op === "~") return { t: pt, v: wrap(~a.v, pt) };
          break;
        }
        case "pre": case "post": {
          const l = yield* this.lval(e.a, env);
          const old = this.loadT(l.t, l.addr, e.line);
          const d = (e.op === "++" ? 1 : -1) * (l.t.k === "ptr" ? l.t.to.size : 1);
          const nv = wrap(old + d, l.t);
          this.store(l.t, l.addr, nv, e.line);
          return { t: l.t, v: e.k === "pre" ? nv : old };
        }
        case "bin": return yield* this.binop(e, env);
        case "cond": { const c = yield* this.rval(e.c, env); return yield* this.rval(c.v !== 0 ? e.a : e.b, env); }
        case "assign": {
          const l = yield* this.lval(e.a, env);
          if (l.t.k === "arr") throw new CError("cannot assign to an array", e.line);
          let v;
          if (e.op === "=") {
            if (l.t.k === "struct") { const r = yield* this.rval(e.b, env); if (!r.struct || r.t !== l.t) throw new CError("struct assignment needs the same struct type", e.line); yield YIELD_STEP; for (let i = 0; i < l.t.size; i++) this.mem.setUint8(l.addr + i, this.mem.getUint8(r.v + i)); return r; }
            v = yield* this.rval(e.b, env);
          } else {
            const cur = this.decay(l), rhs = yield* this.rval(e.b, env);
            v = this.arith(e.op.slice(0, -1), cur, rhs, e.line);
          }
          const cv = this.convert(v, l.t, e.line);
          yield YIELD_STEP; // preemption point between computing and storing (lost updates)
          this.store(l.t, l.addr, cv, e.line);
          return { t: l.t, v: cv };
        }
        case "call": return yield* this.call(e, env);
      }
      throw new CError(`cannot evaluate this expression (${e.k})`, e.line);
    }
    *typeOf(e, env) { // for sizeof expr: evaluate lvalue type without side effects where possible
      if (e.k === "id" || e.k === "idx" || e.k === "mem" || (e.k === "un" && e.op === "*")) { const l = yield* this.lval(e, env); return l.t; }
      const v = yield* this.rval(e, env); return v.t;
    }
    promote(t) { return t.k === "int" && t.size < 4 ? T.int : t; }
    common(a, b) { const pa = this.promote(a), pb = this.promote(b); return (!pa.signed || !pb.signed) ? T.uint : T.int; }
    arith(op, a, b, line) {
      if (a.struct || b.struct) throw new CError("cannot do arithmetic on a struct", line);
      if (a.t.k === "func" || b.t.k === "func") throw new CError("a function name is not a value here (did you forget the parentheses?)", line);
      // pointer arithmetic
      if (a.t.k === "ptr" || b.t.k === "ptr") {
        if ((op === "+" || op === "-") && a.t.k === "ptr" && b.t.k === "int") return { t: a.t, v: (a.v + (op === "+" ? 1 : -1) * b.v * Math.max(1, a.t.to.size)) >>> 0 };
        if (op === "+" && b.t.k === "ptr" && a.t.k === "int") return { t: b.t, v: (b.v + a.v * Math.max(1, b.t.to.size)) >>> 0 };
        if (op === "-" && a.t.k === "ptr" && b.t.k === "ptr") return { t: T.int, v: ((a.v - b.v) / Math.max(1, a.t.to.size)) | 0 };
        if (["==", "!=", "<", ">", "<=", ">="].includes(op)) return { t: T.int, v: this.cmp(op, a.v >>> 0, b.v >>> 0) };
        if (op === "&&" || op === "||") return { t: T.int, v: op === "&&" ? +(a.v !== 0 && b.v !== 0) : +(a.v !== 0 || b.v !== 0) };
        // allow bit ops on pointers by treating them as unsigned numbers
        a = { t: T.uint, v: a.v >>> 0 }; if (b.t.k === "ptr") b = { t: T.uint, v: b.v >>> 0 };
      }
      if (op === "<<" || op === ">>") {
        const t = this.promote(a.t), s = b.v & 31;
        return { t, v: op === "<<" ? wrap(a.v << s, t) : t.signed ? a.v >> s : (a.v >>> 0) >>> s };
      }
      const t = this.common(a.t, b.t), x = wrap(a.v, t), y = wrap(b.v, t);
      switch (op) {
        case "+": return { t, v: wrap(x + y, t) };
        case "-": return { t, v: wrap(x - y, t) };
        case "*": return { t, v: wrap(t.signed ? Math.imul(x, y) : Math.imul(x, y) >>> 0, t) };
        case "/": if (y === 0) throw new CError("division by zero", line); return { t, v: wrap(Math.trunc(x / y), t) };
        case "%": if (y === 0) throw new CError("division by zero (%)", line); return { t, v: wrap(x % y, t) };
        case "&": return { t, v: wrap(x & y, t) };
        case "|": return { t, v: wrap(x | y, t) };
        case "^": return { t, v: wrap(x ^ y, t) };
        case "==": case "!=": case "<": case ">": case "<=": case ">=": return { t: T.int, v: this.cmp(op, x, y) };
      }
      throw new CError(`unknown operator ${op}`, line);
    }
    cmp(op, x, y) { switch (op) { case "==": return +(x === y); case "!=": return +(x !== y); case "<": return +(x < y); case ">": return +(x > y); case "<=": return +(x <= y); default: return +(x >= y); } }
    *binop(e, env) {
      if (e.op === "&&") { const a = yield* this.rval(e.a, env); if (a.v === 0) return { t: T.int, v: 0 }; const b = yield* this.rval(e.b, env); return { t: T.int, v: +(b.v !== 0) }; }
      if (e.op === "||") { const a = yield* this.rval(e.a, env); if (a.v !== 0) return { t: T.int, v: 1 }; const b = yield* this.rval(e.b, env); return { t: T.int, v: +(b.v !== 0) }; }
      const a = yield* this.rval(e.a, env), b = yield* this.rval(e.b, env);
      return this.arith(e.op, a, b, e.line);
    }
    *call(e, env) {
      if (e.f.k !== "id") throw new CError("only direct calls by name are supported", e.line);
      const name = e.f.name;
      if (name === "wait" || name === "signal") {
        if (e.args.length !== 1) throw new CError(`${name} takes one semaphore`, e.line);
        const l = yield* this.lval(e.args[0], env);
        if (!l.t.sem) throw new CError(`${name}() needs a semaphore (declare it as "semaphore s = K;")`, e.line);
        if (name === "wait") {
          while (this.readInt(l.addr) <= 0) yield { block: l.addr };
          this.writeInt(l.addr, this.readInt(l.addr) - 1);
        } else this.writeInt(l.addr, this.readInt(l.addr) + 1);
        if (this.onSem) this.onSem(name, l.addr, this.readInt(l.addr));
        return { t: T.void, v: 0 };
      }
      const args = [];
      for (const a of e.args) args.push(yield* this.rval(a, env));
      if (name === "printf") { this.out.push(this.format(args, e.line)); return { t: T.int, v: 0 }; }
      const f = this.funcs.get(name);
      if (f) return yield* this.invoke(f, args, e.line);
      const h = this.hosts.get(name);
      if (h) {
        const r = h.fn(args.map((a) => a.v), this, e.line);
        let v = r;
        if (r && typeof r.next === "function") v = yield* r;
        return { t: h.ret || T.int, v: v === undefined ? 0 : v };
      }
      throw new CError(`unknown function "${name}"`, e.line);
    }
    format(args, line) {
      if (!args.length || args[0].t.k !== "ptr") throw new CError("printf needs a format string", line);
      const fmt = this.cstring(args[0].v); let k = 1;
      return fmt.replace(/%[-0-9]*([dixXucsp%])/g, (m, c) => {
        if (c === "%") return "%";
        const a = args[k++]; if (!a) return m;
        switch (c) { case "d": case "i": return String(a.v | 0); case "u": return String(a.v >>> 0); case "x": case "p": return (a.v >>> 0).toString(16); case "X": return (a.v >>> 0).toString(16).toUpperCase(); case "c": return String.fromCharCode(a.v & 0xff); case "s": return this.cstring(a.v); }
        return m;
      });
    }
    *invoke(f, args, line) {
      if (args.length !== f.params.length) throw new CError(`${f.name} takes ${f.params.length} argument(s), but ${args.length} were given`, line);
      const env = { vars: new Map(), parent: null, sp: this.stackTop };
      const mark = this.stackTop;
      try {
        f.params.forEach((pr, i) => {
          const a = this.allocLocal(pr.type.size || 4);
          env.vars.set(pr.name, { addr: a, type: pr.type });
          this.store(pr.type, a, this.convert(args[i], pr.type, line), line);
        });
        try { yield* this.execBlockList(f.body.body, { vars: new Map(), parent: env }); }
        catch (c) {
          if (c instanceof Ctl && c.kind === "ret") {
            if (f.type.ret.k === "void") return { t: T.void, v: 0 };
            if (!c.v) throw new CError(`${f.name} must return a value`, line);
            return { t: f.type.ret, v: this.convert(c.v, f.type.ret, line) };
          }
          if (c instanceof Ctl && c.kind === "goto") throw new CError(`label "${c.v}" not found`, line);
          throw c;
        }
        if (f.type.ret.k !== "void") throw new CError(`${f.name} reached its end without returning a value`, line);
        return { t: T.void, v: 0 };
      } finally { this.stackTop = mark; }
    }
    allocLocal(n) { this.stackTop = Math.floor((this.stackTop - Math.max(n, 4)) / 4) * 4; if (this.stackTop < this.memSize / 2) throw new CError("stack overflow (infinite recursion?)"); return this.stackTop; }

    *execBlockList(list, env) {
      let i = 0;
      while (i < list.length) {
        try { yield* this.exec(list[i], env); i++; }
        catch (c) {
          if (c instanceof Ctl && c.kind === "goto") {
            const j = list.findIndex((s) => s.k === "label" && s.name === c.v);
            if (j < 0) throw c;
            i = j; continue;
          }
          throw c;
        }
      }
    }
    tick(line) { if (++this.steps > this.maxSteps) throw new CError("too many steps: is there an infinite loop?", line); }
    *exec(s, env) {
      this.tick(s.line);
      switch (s.k) {
        case "empty": return;
        case "block": { const mark = this.stackTop; try { return yield* this.execBlockList(s.body, { vars: new Map(), parent: env }); } finally { this.stackTop = mark; } }
        case "label": return yield* this.exec(s.stmt, env);
        case "decl":
          for (const d of s.decls) {
            if (d.func) continue;
            if (d.type.k === "void") throw new CError(`variable ${d.name} has type void`, d.line);
            const a = this.allocLocal(d.type.size || 4);
            env.vars.set(d.name, { addr: a, type: d.type });
            if (d.type.k === "arr" || d.type.k === "struct") for (let i = 0; i < d.type.size; i++) this.mem.setUint8(a + i, 0);
            if (d.init) { yield YIELD_STEP; yield* this.initAt(a, d.type, d.init, env, d.line); }
          }
          return;
        case "expr": for (let r = 0; r < s.rep; r++) { yield YIELD_STEP; yield* this.rval(s.e, env); } return;
        case "if": { yield YIELD_STEP; const c = yield* this.rval(s.c, env); if (c.v !== 0) yield* this.exec(s.a, env); else if (s.b) yield* this.exec(s.b, env); return; }
        case "while":
          for (;;) {
            yield YIELD_STEP; this.tick(s.line);
            const c = yield* this.rval(s.c, env); if (c.v === 0) return;
            try { yield* this.exec(s.body, env); } catch (x) { if (x instanceof Ctl && x.kind === "break") return; if (x instanceof Ctl && x.kind === "cont") continue; throw x; }
          }
        case "do":
          for (;;) {
            try { yield* this.exec(s.body, env); } catch (x) { if (x instanceof Ctl && x.kind === "break") return; if (!(x instanceof Ctl && x.kind === "cont")) throw x; }
            yield YIELD_STEP; this.tick(s.line);
            const c = yield* this.rval(s.c, env); if (c.v === 0) return;
          }
        case "for": {
          const fenv = { vars: new Map(), parent: env }, mark = this.stackTop;
          try {
          if (s.init) yield* this.exec(s.init, fenv);
          for (;;) {
            yield YIELD_STEP; this.tick(s.line);
            if (s.c) { const c = yield* this.rval(s.c, fenv); if (c.v === 0) return; }
            try { yield* this.exec(s.body, fenv); } catch (x) { if (x instanceof Ctl && x.kind === "break") return; if (!(x instanceof Ctl && x.kind === "cont")) throw x; }
            if (s.step) yield* this.rval(s.step, fenv);
          }
          } finally { this.stackTop = mark; }
        }
        case "ret": { yield YIELD_STEP; const v = s.e ? yield* this.rval(s.e, env) : null; throw new Ctl("ret", v); }
        case "break": throw new Ctl("break");
        case "cont": throw new Ctl("cont");
        case "goto": throw new Ctl("goto", s.label);
      }
      throw new CError(`unknown statement ${s.k}`, s.line);
    }

    // ---- API for tests
    hasFunc(name) { return this.funcs.has(name); }
    // Run a function to completion (no threads). args are numbers; returns a number.
    callFunc(name, args = []) {
      const f = this.funcs.get(name);
      if (!f) throw new CError(`function "${name}" is not defined`);
      const g = this.invoke(f, args.map((v, i) => ({ t: isScalar(f.params[i] ? f.params[i].type : T.int) ? (f.params[i] ? f.params[i].type : T.int) : T.int, v })), 0);
      for (;;) {
        const r = g.next();
        if (r.done) return r.value.v;
        if (r.value && r.value.block !== undefined) throw new CError("wait() blocked forever: no other thread can signal");
      }
    }
    global(name) { const g = this.globals.get(name); if (!g) throw new CError(`global "${name}" is not declared`); return g; }
    get(name) { const g = this.global(name); return this.loadT(g.type, g.addr); }
    set(name, v) { const g = this.global(name); this.store(g.type, g.addr, wrap(v, g.type)); }
    semaphores() { return [...this.globals.entries()].filter(([, g]) => g.type.sem).map(([name, g]) => ({ name, addr: g.addr, init: g.initVal })); }

    // ---- threads
    *threadBody(th, tid) {
      const env = { vars: new Map(), parent: null };
      for (;;) {
        const mark = this.stackTop;
        try { yield* this.execBlockList(th.body.body, { vars: new Map(), parent: env }); }
        catch (c) {
          this.stackTop = mark;
          if (c instanceof Ctl && c.kind === "goto" && c.v === th.name) continue;
          if (c instanceof Ctl && c.kind === "goto") throw new CError(`label "${c.v}" not found in thread ${th.name}`);
          if (c instanceof Ctl) throw new CError(`"${c.kind === "ret" ? "return" : c.kind}" is not allowed directly in a thread`);
          throw c;
        }
        this.stackTop = mark;
      }
    }
  }

  // Seeded random numbers (mulberry32).
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Run threads with a random interleaving. spec: [{thread: "Producer", count: 2}, ...]
  // Returns {deadlock, steps, threads}; throws CError on runtime errors (tagged with the thread).
  function runThreads(vm, spec, { seed = 1, maxSteps = 20000, stopWhen = null, stickiness = 0.5 } = {}) {
    const R = rng(seed);
    const ts = [];
    for (const s of spec) {
      const th = vm.threads.get(s.thread);
      if (!th) throw new CError(`thread "${s.thread}" is not defined (write "thread ${s.thread} { ... }")`);
      for (let i = 0; i < s.count; i++) {
        const t = { name: `${s.thread}${s.count > 1 ? " #" + (i + 1) : ""}`, kind: s.thread, idx: i, gen: null, blocked: null, steps: 0 };
        const saveTop = vm.stackTop; vm.stackTop = vm.memSize - ts.length * 0x8000; t.stackTop = vm.stackTop; vm.stackTop = saveTop;
        ts.push(t);
      }
    }
    ts.forEach((t) => { const save = vm.stackTop; vm.stackTop = t.stackTop; t.gen = vm.threadBody(vm.threads.get(t.kind), t); t.stackTopSaved = vm.stackTop; vm.stackTop = save; });
    vm.current = null;
    let cur = null;
    for (let step = 0; step < maxSteps; step++) {
      const runnable = ts.filter((t) => t.blocked === null || vm.readInt(t.blocked) > 0);
      if (!runnable.length) return { deadlock: true, steps: step, threads: ts };
      if (!cur || !runnable.includes(cur) || R() > stickiness) cur = runnable[Math.floor(R() * runnable.length)];
      vm.current = cur;
      const save = vm.stackTop; vm.stackTop = cur.stackTopSaved;
      let r;
      try { r = cur.gen.next(); }
      catch (err) { vm.stackTop = save; if (err instanceof CError) { err.message = `${cur.name}: ${err.message}`; } throw err; }
      cur.stackTopSaved = vm.stackTop; vm.stackTop = save;
      cur.steps++;
      cur.blocked = r.value && r.value.block !== undefined ? r.value.block : null;
      if (stopWhen && stopWhen()) return { deadlock: false, steps: step + 1, threads: ts, stopped: true };
    }
    return { deadlock: false, steps: maxSteps, threads: ts };
  }

  function compile(src, opts = {}) {
    // Setup code gets line 0 so that errors in the user's code keep the editor's line numbers.
    const pre = lex(opts.prelude || "", 0).map((t) => ({ ...t, line: 0 }));
    const toks = preprocess(pre.concat(lex(src, 1)), opts.defines);
    const prog = parse(toks, opts);
    // remember semaphore initial values
    const vm = new VM(prog, opts);
    for (const [, g] of vm.globals) if (g.type.sem) g.initVal = vm.readInt(g.addr);
    return vm;
  }

  root.CInterp = { compile, runThreads, CError, T, ptr, arr, typeName, rng };
})(typeof window !== "undefined" ? window : globalThis);
