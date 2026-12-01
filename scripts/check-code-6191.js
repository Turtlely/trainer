// Checks the in-browser code tasks: every official solution passes all tests, and common mistakes fail.
const path = require("path");
require(path.join(__dirname, "..", "js", "cinterp.js"));
require(path.join(__dirname, "..", "js", "code-6191.js"));
const { runTask, all } = globalThis.CodeTasks;
let fails = 0;
const show = (r) => r.filter((x) => !x.ok).map((x) => `      ✗ ${x.name}: ${x.msg}`).join("\n");
function expectPass(id, ti, src, label) {
  const t0 = Date.now(), r = runTask(id, ti, src), bad = r.filter((x) => !x.ok);
  if (bad.length) { fails++; console.log(`FAIL ${id}/${all[id].tasks[ti].id} ${label}: should pass\n${show(r)}`); }
  else console.log(`ok   ${id}/${all[id].tasks[ti].id} ${label} (${r.length} tests, ${Date.now() - t0} ms)`);
}
function expectFail(id, ti, src, label, re) {
  const r = runTask(id, ti, src), bad = r.filter((x) => !x.ok);
  const hit = bad.find((x) => !re || re.test(x.msg));
  if (!hit) { fails++; console.log(`FAIL ${id}/${all[id].tasks[ti].id} ${label}: should fail${re ? " with " + re : ""}; got:\n${bad.length ? show(r) : "      (all tests passed)"}`); }
  else console.log(`ok   ${id}/${all[id].tasks[ti].id} rejects ${label}: "${hit.msg.slice(0, 110)}"`);
}
const S = {};
S[1751] = `ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == TIMER_INTERRUPT) return interrupt_timer(curProc);
  return curProc;
}
ProcState* interrupt_timer(ProcState* curProc) {
  int curPid = curProc - procTbl;
  int nextPid = (curPid + 1) % numProcs;
  return &procTbl[nextPid];
}`;
S[1752] = `ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == SYSCALL) { curProc->pc += 4; return syscall_eh(curProc); }
  return curProc;
}
ProcState* syscall_eh(ProcState* curProc) {
  int syscall = curProc->regs[REG_a7];
  if (syscall == SYS_print) { print_string((char*) va_to_pa(curProc, curProc->regs[REG_a0])); return curProc; }
  return curProc;
}
void print_string(char* s) { while (*s != 0) { print_char(*s); s++; } }
void print_char(char x) {
  while (*display_mmio < 0x80000000);
  *display_mmio = x;
}`;
S[1753] = `ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == 0x02) return illegal_eh(curProc);
  return curProc;
}
ProcState* illegal_eh(ProcState* curProc) {
  int inst = load_mem(curProc->pc);
  int rd  = (inst >> 7)  & 0x1F;
  int rs1 = (inst >> 15) & 0x1F;
  int rs2 = (inst >> 20) & 0x1F;
  if ((inst & MASK_MUL) == MATCH_MUL) {
    curProc->regs[REG_idx(rd)] = multiply(curProc->regs[REG_idx(rs1)], curProc->regs[REG_idx(rs2)]);
    curProc->pc = curProc->pc + 4;
  }
  return curProc;
}`;
const LW = (bytes) => `int va_to_pa(ProcState* curProc, int va);
ProcState* misaligned_lw_eh(ProcState* curProc) {
   int pa = va_to_pa(curProc, curProc->pc);
   int inst = *((int *) pa);
   int rd  = (inst >> 7) & 0x1F;
   int rs1 = (inst >> 15) & 0x1F;
   int imm = inst >> 20;
   int virtual_addr = curProc->regs[rs1] + imm;
   char* phys_addr = (char*) va_to_pa(curProc, virtual_addr);
${bytes}
   int data = (int) byte0 + (int) (byte1 << 8) + (int) (byte2 << 16) + (int) (byte3 << 24);
   curProc->regs[rd] = data;
   curProc->pc = curProc->pc + 4;
   return curProc;
}`;
const LWB = `   uint8_t byte0 = *phys_addr;        uint8_t byte1 = *(phys_addr + 1);
   uint8_t byte2 = *(phys_addr + 2);  uint8_t byte3 = *(phys_addr + 3);`;
const LWC = `   int page_offset = ((int) phys_addr) % PAGE_SIZE;
   uint8_t byte0 = *phys_addr;
   uint8_t byte1 = (page_offset + 1 < PAGE_SIZE) ? *(phys_addr + 1) : 0;
   uint8_t byte2 = (page_offset + 2 < PAGE_SIZE) ? *(phys_addr + 2) : 0;
   uint8_t byte3 = (page_offset + 3 < PAGE_SIZE) ? *(phys_addr + 3) : 0;`;
S[1704] = `int count = 0;
semaphore lock = 1;
semaphore capacity = 500;
semaphore inspect = 0;
semaphore finished = 0;
thread Producer {
  wait(capacity);
  wait(lock);
  count = count + 1;
  signal(lock);
  create_product();
  signal(inspect);
}
thread QA {
  wait(inspect) x 10;
  inspect_10();
  signal(finished) x 10;
}
thread Sales {
  wait(finished);
  buy_product();
  signal(capacity);
}`;
S[1713] = `int total_art_score = 0;
semaphore espresso_sem = 1;    semaphore milk_sem = 1;
semaphore counter_slots = 12;  semaphore drinks_ready = 0;
semaphore score_lock = 1;
thread barista {
  wait(espresso_sem);
  pull_espresso_shot();
  signal(espresso_sem);
  wait(milk_sem);
  steam_milk();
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
}
thread serve_loop {
  wait(drinks_ready);
  take_from_counter();
  signal(counter_slots);
  serve_to_customer();
}`;
S["1724b"] = all[1724].tasks[0].template.replace("  wait(gate);\n  wait(control_panel);\n  complete_safety_check_2", "  wait(control_panel);\n  wait(gate);\n  complete_safety_check_2");
S["1724c"] = `semaphore platform_available = 1;
semaphore can_board = 0;
semaphore boarded = 0;
semaphore can_exit = 0;
semaphore exited = 0;
thread kernelCoasterCar {
  wait(platform_available);
  arrive_at_platform();
  signal(can_board) 4x;
  wait(boarded) 4x;
  leave_platform();
  signal(platform_available);
  go_to_tracks();
  run_ride();
  wait(platform_available);
  arrive_at_platform();
  signal(can_exit) 4x;
  wait(exited) 4x;
  leave_platform();
  signal(platform_available);
  go_to_storage();
}
thread passenger {
  wait(can_board);
  board_car();
  signal(boarded);
  ride();
  wait(can_exit);
  exit_car();
  signal(exited);
}`;
S[1715] = `void tiled() {
  for (int i_t = 0; i_t < n; i_t += t)
    for (int j_t = 0; j_t < n; j_t += t)
      for (int i = i_t; i < i_t + t; i++)
        for (int j = j_t; j < j_t + t; j++)
          C[j] += A[i] * B[i][j];
}`;
S[1726] = `void compute() {
  for (int j = 0; j < 4; j += 2)
    for (int i = 0; i < N; i++)
      for (int jj = j; jj < j + 2; jj++)
        O[i] += M[i][jj] * V[jj];
}`;
S[1788] = `void kernel() {
  for (int i = 0; i < N; i += T)
    for (int j = 0; j < N; j += T)
      for (int k = 0; k < N; k += T)
        for (int m = 0; m < N; m += T)
          for (int ii = i; ii < i + T; ii++)
            for (int jj = j; jj < j + T; jj++)
              for (int kk = k; kk < k + T; kk++)
                for (int mm = m; mm < m + T; mm++)
                  A[ii][mm] += B[ii][jj] * C[jj][kk] * D[kk][mm];
}`;

// ---- official solutions pass
expectPass(1751, 0, S[1751], "official");
expectPass(1752, 0, S[1752], "official");
expectPass(1753, 0, S[1753], "official");
expectPass(1723, 0, LW(LWB), "official B");
expectPass(1723, 1, LW(LWC), "official C");
expectPass(1704, 0, S[1704], "official");
expectPass(1713, 0, S[1713], "official");
expectPass(1724, 0, S["1724b"], "official B");
expectPass(1724, 1, S["1724c"], "official C");
expectPass(1715, 0, S[1715], "official");
expectPass(1726, 0, S[1726], "official");
const ref1786 = [
  `void kernel() { for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) C[k][i] += A[k][j] * B[j][i]; }`,
  `void kernel() { for (int j = 0; j < M; j++) for (int i = 0; i < N; i++) C[j][i] = A[i][j] + B[j][i]; }`,
  `void kernel() { for (int j = 0; j < N; j++) for (int m = 0; m < N; m++) for (int i = 0; i < N; i++) for (int k = 0; k < N; k++) A[i][j][m] += B[m][i][k] * C[j][m][i]; }`];
ref1786.forEach((s, i) => expectPass(1786, i, s, "best order"));
expectPass(1788, 0, S[1788], "official");

// ---- templates and mistakes fail
for (const id of Object.keys(all)) all[id].tasks.forEach((t, i) => expectFail(+id, i, t.template, "the untouched template"));
expectFail(1751, 0, S[1751].replace("% numProcs", "% 4"), "a hard-coded 4", /numProcs/);
expectFail(1752, 0, S[1752].replace("curProc->pc += 4; ", ""), "no pc += 4", /pc/);
expectFail(1752, 0, S[1752].replace("while (*display_mmio < 0x80000000);", ""), "no ready wait", /busy/);
expectFail(1752, 0, S[1752].replace("(char*) va_to_pa(curProc, curProc->regs[REG_a0])", "(char*) curProc->regs[REG_a0]"), "no va_to_pa");
expectFail(1753, 0, S[1753].replace("    curProc->pc = curProc->pc + 4;\n", ""), "no pc + 4", /pc/);
expectFail(1753, 0, S[1753].replace("(inst >> 20) & 0x1F", "(inst >> 15) & 0x1F"), "a wrong rs2 field");
expectFail(1753, 0, S[1753].replace("if ((inst & MASK_MUL) == MATCH_MUL) {", "{"), "no opcode check", /div/);
expectFail(1723, 0, LW(LWB.replace("uint8_t byte0", "char byte0")), "char instead of uint8_t (sign extension)");
expectFail(1723, 0, LW(LWB).replace("(int) byte0 + (int) (byte1 << 8) + (int) (byte2 << 16) + (int) (byte3 << 24)", "(int) byte3 + (int) (byte2 << 8) + (int) (byte1 << 16) + (int) (byte0 << 24)"), "big-endian order", /little-endian/);
expectFail(1723, 1, LW(LWB.replace("uint8_t byte0", "int page_offset = 0; uint8_t byte0")), "no page check");
expectFail(1704, 0, S[1704].replace("  wait(lock);\n  count = count + 1;\n  signal(lock);", "  count = count + 1;"), "no lock on count", /count/);
expectFail(1704, 0, S[1704].replace("wait(inspect) x 10;", "wait(inspect);"), "QA waits for only 1", /QA/);
expectFail(1704, 0, S[1704].replace("  wait(finished);\n", ""), "sales do not wait", /bought/);
expectFail(1704, 0, S[1704].replace("semaphore capacity = 500;", "semaphore capacity = 499;"), "capacity 499", /500/);
expectPass(1704, 0, S[1704].replace("thread Producer {\n  wait(capacity);\n  wait(lock);", "thread Producer {\n  wait(lock);\n  wait(capacity);"), "lock taken before capacity (also correct)");
expectFail(1704, 0, S[1704].replace("semaphore lock = 1;", "semaphore lock = 1;\nsemaphore extra = 1;"), "5 semaphores", /at most 4/);
expectFail(1713, 0, S[1713].replace("  wait(score_lock);\n", "").replace("  signal(score_lock);\n", ""), "no score lock", /lost/);
expectFail(1713, 0, S[1713].replace("  wait(espresso_sem);\n", ""), "no espresso lock", /espresso/);
expectFail(1713, 0, S[1713].replace("  wait(drinks_ready);\n", ""), "server does not wait", /empty/);
expectFail(1713, 0, S[1713].replace("  signal(espresso_sem);\n  wait(milk_sem);", "  wait(milk_sem);").replace("  signal(milk_sem);\n  pour", "  signal(milk_sem);\n  signal(espresso_sem);\n  pour"), "one lock held over both machines", /cover too much/);
expectFail(1724, 0, all[1724].tasks[0].template, "the deadlocking original", /Deadlock/);
expectFail(1724, 1, S["1724c"].replace("wait(boarded) 4x;", "wait(boarded) 3x;"), "car waits for only 3", /passenger/);
expectFail(1724, 1, S["1724c"].replace("  wait(can_exit);\n", ""), "passengers exit any time", /exited/);
expectPass(1715, 0, S[1715].replace("for (int i_t = 0; i_t < n; i_t += t)\n    for (int j_t = 0; j_t < n; j_t += t)", "for (int j_t = 0; j_t < n; j_t += t)\n    for (int i_t = 0; i_t < n; i_t += t)").replace("for (int i = i_t; i < i_t + t; i++)\n        for (int j = j_t; j < j_t + t; j++)", "for (int j = j_t; j < j_t + t; j++)\n        for (int i = i_t; i < i_t + t; i++)"), "swapped order inside tiles (also correct)");
expectFail(1726, 0, `void compute() { for (int i = 0; i < N; i++) for (int j = 0; j < 4; j++) O[i] += M[i][j] * V[j]; }`, "version (ii)", /cycles/);
expectFail(1788, 0, `void kernel() { for (int i = 0; i < N; i += T) for (int ii = i; ii < i + T; ii++) for (int j = 0; j < N; j++) for (int k = 0; k < N; k++) for (int m = 0; m < N; m++) A[ii][m] += B[ii][j] * C[j][k] * D[k][m]; }`, "only i tiled", /misses/);
// syntax errors give a line number
expectFail(1751, 0, "ProcState* eh_dispatcher(ProcState* curProc, int cause) {\n  return curProc\n}", "a missing semicolon", /line 2: missing/);
console.log(fails ? `\n${fails} FAILURE(S)` : "\nall code-task checks passed");
process.exit(fails ? 1 : 0);
