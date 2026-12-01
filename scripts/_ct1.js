require("../js/cinterp.js");
const { compile, CError } = globalThis.CInterp;
const prelude = `typedef struct { int pc; int regs[31]; } ProcState;
ProcState procTbl[numProcs];`;
const user = `
ProcState* interrupt_timer(ProcState* curProc);
ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == TIMER_INTERRUPT)
    return interrupt_timer(curProc); // process scheduling
  return curProc;
}
ProcState* interrupt_timer(ProcState* curProc) {
  int curPid = curProc - procTbl;            // index of curProc in procTbl
  int nextPid = (curPid + 1) % numProcs;     // next pid, with roll over
  return &procTbl[nextPid];
}`;
try {
  const vm = compile(user, { prelude, defines: { numProcs: 4, TIMER_INTERRUPT: 7 } });
  const base = vm.global("procTbl").addr, sz = 128;
  for (let i = 0; i < 4; i++) { const r = vm.callFunc("eh_dispatcher", [base + i * sz, 7]); console.log(i, "->", (r - base) / sz); }
  console.log("other cause:", (vm.callFunc("eh_dispatcher", [base + 2 * sz, 3]) - base) / sz);
} catch (e) { console.log("ERR", e.message); }
// error reporting
try { compile("int f( { return 1; }", {}); } catch (e) { console.log("syntax:", e.message); }
try { const vm = compile("int f(int* p) { return *p; }"); vm.callFunc("f", [0]); } catch (e) { console.log("runtime:", e.message); }
try { const vm = compile("int f() { while (1); return 0; }", { maxSteps: 10000 }); vm.callFunc("f"); } catch (e) { console.log("loop:", e.message); }
// arithmetic semantics
const vm2 = compile(`
int a() { int x = -7; return x / 2; }
int b() { int x = -7; return x % 3; }
unsigned c() { unsigned x = 0xFFFFFFFF; return x + 2; }
int d() { char c = 200; return c; }
int e() { unsigned char c = 200; return c << 2; }
int f() { int x = -1; return x < 0x80000000; }
int g() { int x = 0x80000000; return x >> 4; }
int h() { unsigned x = 0x80000000; return x >> 4; }
int i() { int a[3] = {1,2,3}; int* p = a; p++; return *p + p[1]; }
int j() { char s[] = "hey"; return sizeof(s) * 100 + s[1]; }
int k() { int t = 0; for (int i = 0; i < 5; i++) { if (i == 3) continue; t += i; } return t; }
int l() { int x = 5; x ? 1 : 2; return x > 3 ? 10 : 20; }
`);
for (const n of "abcdefghijkl") console.log(n, vm2.callFunc(n));
