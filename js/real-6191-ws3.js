// Transcribed text and redrawn figures for the 6.191 Fall 2026 lecture worksheets L16-L22
// (Quiz 3). Keys match the "img" keys in problems-6191-q3.js. Statements come from the blank
// worksheets and solutions from the official worksheet solutions.
(function (root) {
  const t = String.raw;
  const R = (root.REAL_6191 = root.REAL_6191 || {});
  const F = root.Fig, { svg, def, pipe } = F;
  const r1 = (v) => Math.round(v * 10) / 10;

  // Two-level mode timeline: events [time, label, kind] where kind "dip" returns to user mode.
  function modes(T, events, o = {}) {
    const W = 620, x0 = 70, sx = (W - x0 - 20) / T, yU = 40, yK = 96, out = [];
    out.push(F.t(34, yU, "User\nmode", { s: 11 }), F.t(34, yK, "Supervisor\nmode", { s: 11 }));
    out.push(`<line class="grid" x1="${x0}" y1="${yU}" x2="${W - 10}" y2="${yU}"/>`, `<line class="grid" x1="${x0}" y1="${yK}" x2="${W - 10}" y2="${yK}"/>`);
    for (let tt = 0; tt <= T; tt += o.step || 5) out.push(F.t(x0 + tt * sx, 130, `T=${tt}`, { s: 10, c: "mut" }), `<line class="ln mut" stroke-dasharray="3 4" x1="${x0 + tt * sx}" y1="${yU - 12}" x2="${x0 + tt * sx}" y2="${yK + 10}"/>`);
    const pts = [[x0, yK], [x0 + 6, yK], [x0 + 12, yU]];
    events.forEach(([tt, lab], i) => { const x = x0 + tt * sx; pts.push([x - 3, yU], [x, yK], [x + 4, yK], [x + 7, yU]); out.push(F.t(x, 14 + (i % 2) * 11, lab, { s: 9, c: "acc" })); });
    pts.push([W - 12, yU]);
    out.push(F.line(pts, { c: "acc", w: 2 }));
    return svg(W, 140, out);
  }

  // ================================================================ L16 Operating Systems
  R["l16-p1"] = {
    statement: t`[[curProc]] points to a [[ProcState]] structure in memory that stores the state of the current process. On interrupts and exceptions, execution goes to the common handler, whose arguments are [[curProc]] and [[cause]] (an integer that gives the reason for the exception or interrupt). The common handler stores all registers (and pc) of the current process at [[curProc]]. Then it calls [[eh_dispatcher]], which handles the exception and returns the location of the [[ProcState]] of the process that continues.

Implement process scheduling (switching to the next process on timer interrupts) with these handlers:

~~~
typedef struct {
  int pc;
  int regs[31];
  ...
} ProcState;

ProcState procTbl[numProcs]; // global process state table
~~~

**(A)** Write the [[eh_dispatcher]] signature from the common handler's arguments. Make it handle timer interrupts: if the cause is [[TIMER_INTERRUPT]], call the helper [[interrupt_timer]] with the current process state to get the next process state.

**(B)** Implement [[interrupt_timer]], which finds and increments the process index and returns the new process state address.`,
    solution: t`**(A)**

~~~
ProcState* eh_dispatcher(ProcState* curProc, int cause) {
  if (cause == TIMER_INTERRUPT)
    return interrupt_timer(curProc); // process scheduling
  else if (...)
    ...
}
~~~

It returns a [[ProcState*]]; it gets the current process state and the cause number.

**(B)**

~~~
ProcState* interrupt_timer(ProcState* curProc) {
  int curPid = curProc - procTbl;            // index of curProc in procTbl
  int nextPid = (curPid + 1) % numProcs;     // next pid, with roll over
  return &procTbl[nextPid];
}
~~~`,
  };

  R["l16-p2"] = {
    statement: t`A system call does simple polling-based text display. To print, a process makes an [[ecall]] with the call number [[SYS_print]] (= 0x13) in a7 and the address of the string in a0:

~~~
start:
    la a0, hello_string
    li a7, 0x13
    ecall
hello_string:
    .ascii "Hello from process!\n\0"
~~~

[[curProc->fieldname]] reads or updates a field of the current process state (for example [[curProc->pc += 4]]). Register indices: [[#define REG_idx(i) (i - 1)]], and [[REG_a0]] … [[REG_a7]] are [[REG_idx(10)]] … [[REG_idx(17)]]; [[curProc->regs[REG_a0]]] is a0.

The display uses one memory-mapped I/O register: bit 31 is the ready bit (1 only when the display can print a character), and bits 7–0 hold the character. To print, the processor writes the character to bits 7–0 and sets the ready bit to 0; the display sets it back to 1 when it is done.

**(A)** Extend [[eh_dispatcher]]: if the cause is [[SYSCALL]], call [[syscall_eh]] with the current process state. Does the dispatcher need to do something with the process's pc?

**(B)** [[syscall_eh]] checks the syscall number and does the action. Use [[void print_string(char* s)]] and [[int va_to_pa(ProcState* curProc, int va)]].

**(C)** Implement [[print_string]] with [[void print_char(char x)]]. C strings end with the character 0.

**(D)** Implement [[print_char]] with the MMIO register; the global [[display_mmio]] holds its address.`,
    solution: t`**(A)**

~~~
} else if (cause == SYSCALL) {
  curProc->pc += 4;           // resume after the ecall
  return syscall_eh(curProc);
}
~~~

**(B)**

~~~
ProcState* syscall_eh(ProcState* curProc) {
  int syscall = curProc->regs[REG_a7];
  if (syscall == SYS_print) {
    print_string((char*) va_to_pa(curProc, curProc->regs[REG_a0]));
    return curProc;
  } else if { ... }
}
~~~

**(C)**

~~~
void print_string(char* s) {
  while (*s != 0) {
    print_char(*s);
    s++;
  }
}
~~~

**(D)**

~~~
void print_char(char x) {
  while (*display_mmio < 0x80000000); // wait until ready (bit 31 set)
  *display_mmio = x;                   // write the char and clear the ready bit
}
~~~`,
  };

  R["l16-p3"] = {
    statement: t`Emulate a missing instruction: [[mul x1, x2, x3]] (in RV32IM but not RV32I). When the processor reaches it, it raises an exception with cause number 0x02. Decode [[mul]] as an R-type instruction.

**(A)** Extend [[eh_dispatcher]] to call [[illegal_eh]] with [[curProc]] for this cause.

**(B)** [[curProc->pc]] holds the pc of the illegal instruction. Use [[load_mem]] to get the instruction, decode its fields, check the opcode and function codes with [[MASK_MUL]] and [[MATCH_MUL]], do the multiply (a kernel [[multiply]] function exists), and store the result in the destination register.`,
    solution: t`**(A)**

~~~
} else if (cause == 0x02)   // illegal instruction
  return illegal_eh(curProc);
~~~

**(B)**

~~~
ProcState* illegal_eh(ProcState* curProc) {
  int inst = load_mem(curProc->pc);
  int rd  = (inst >> 7)  & 0x1F;
  int rs1 = (inst >> 15) & 0x1F;
  int rs2 = (inst >> 20) & 0x1F;
  if ((inst & MASK_MUL) == MATCH_MUL) {
    curProc->regs[REG_idx(rd)] = multiply(curProc->regs[REG_idx(rs1)], curProc->regs[REG_idx(rs2)]);
    curProc->pc = curProc->pc + 4;   // resume at pc + 4
  }
  return curProc;
}
~~~`,
  };

  R["l16-p4"] = {
    statement: t`**(Fall 2020 Quiz 3)** Two processes run these RISC-V programs (virtual addresses; each pseudoinstruction is one instruction):

~~~
program for process A:              program for process B:
. = 0x50                            . = 0x550
  li a0, 0x250  // address of string  li a0, 13
  li a7, 0x13   // print_string       li a1, 7
  ecall                               rem a0, a0, a1  // a0 = a0 mod a1
  mv a0, a7                           li a2, 0x700
  ret                                 mv a0, a2
. = 0x250                             sw a0, 0(a2)
string:                               ret
  .ascii "printing from program A"
~~~

For each part, give the answer or CAN'T TELL, with an explanation. All memory accesses are legal, and neither process has run yet.

**(A) (3 points)** The OS schedules process B first. The processor does not support [[rem]], so the OS emulates it. What are a0 and pc (virtual) when the common handler returns to B after emulating [[rem]]?

**(B) (3 points)** Just before B executes [[li a2, 0x700]], a timer interrupt switches to process A. What are a0 and pc when the handler returns to A?

**(C) (3 points)** After A executes [[ecall]], what is pc when the handler returns to A?

**(D) (3 points)** Just before A executes [[mv]], a second timer interrupt switches to B. What are a0 and pc when the handler returns to B?`,
    solution: t`**(A)** a0 = 13 mod 7 = **6**; pc = 0x550 + 3·4 = **0x55C** (the instruction after [[rem]]).

**(B)** A has not run: pc = **0x50**, and a0 is **CAN'T TELL** (or 0 if you assume registers start at 0).

**(C)** **0x5C**: the instruction after the [[ecall]] (0x50 + 3·4).

**(D)** a0 = **6**, pc = **0x55C**: B resumes at [[li a2, 0x700]], where it was interrupted, and has not changed a0.`,
  };

  def("l16-p5-code", svg(560, 250, [
    ...[0, 3, 8, 10, 20].map((tt) => { const y = 20 + tt * 10.5; return `<line class="ln mut" stroke-dasharray="4 4" x1="50" y1="${y}" x2="540" y2="${y}"/>` + F.t(28, y, `T=${tt}`, { s: 10 }); }),
    F.box(80, 26, 170, 98, "", { fill: false }), F.t(165, 40, "addi x2, x0, 0x8", { s: 11, m: true }), F.t(165, 54, "…", { s: 11 }), F.t(165, 74, "ecall", { s: 11, m: true }), F.t(165, 90, "…", { s: 11 }),
    F.box(80, 134, 170, 80, "", { fill: false }), F.t(165, 148, "sw x2, 0x504(x0)", { s: 11, m: true }), F.t(165, 164, "…", { s: 11 }),
    F.box(290, 26, 170, 98, "", { fill: false }), F.t(375, 40, "addi x1, x0, 0x2", { s: 11, m: true }), F.t(375, 54, "ecall", { s: 11, m: true }), F.t(375, 68, "…", { s: 11 }), F.t(375, 82, "lw x3, 0x504(x0)", { s: 11, m: true }), F.t(375, 100, "div x2, x3, x1", { s: 11, m: true }), F.t(375, 114, "…", { s: 11 }),
    F.box(290, 134, 170, 80, "", { fill: false }), F.t(375, 148, "sw x2, 0x504(x0)", { s: 11, m: true }), F.t(375, 164, "…", { s: 11 }),
    F.t(165, 10, "Thread 1", { s: 12, b: true }), F.t(375, 10, "Thread 2", { s: 12, b: true }),
  ]));
  def("l16-p5-sol", modes(30, [[3, "ecall"], [9, "NI"], [11, "NI"], [13, "DIO"], [15, "NI"], [20, "timer"], [22, "ecall"], [24, "NI"], [25, "NI"], [29, "div"]]));

  R["l16-p5"] = {
    statement: t`**(Fall 2023 Quiz 3)**

**(A) (3 points)** Which of these are main responsibilities of an operating system? 1. Abstraction; 2. Isolation; 3. Branch prediction; 4. Hazard resolution; 5. Resource management; 6. Data encryption; 7. Caching.

**(B)** A single-CPU RISC-V system runs an application with two threads. The OS gives thread 1 20 ms and thread 2 10 ms (enforced with timer interrupts). Thread 1 starts first. The figure shows part of each thread's code and how long each region takes (thread 1 runs 0–20 ms on its first turn; the regions shown run at about T = 0–3, 3–8, 8–10, and 10–20 ms). "…" means instructions that do not affect anything of interest; [[lw]] and [[sw]] cause no exceptions. The hardware has no divider, so division is emulated. External events: network interrupts at T = 9, 11, 15, 24, and 25 ms, and a disk I/O interrupt at T = 13 ms.

@fig l16-p5-code

i. (5 points) Draw when the processor runs in user mode and in supervisor mode, and label each transition with its cause (NI for network interrupt, DIO for disk I/O). Each exception takes less than 0.5 ms to handle.

ii. (2 points) What is x2 at T = 30 ms?

**(C) (2 points)** The OS now gives each thread 10 ms. What is x2 at T = 30 ms?

**(D) (1 point)** Is the program's output independent of the CPU time allocations?

**(E) (2 points)** If yes, how should the allocations be set? If no, how can you fix this without relying on the allocations?

**(F) (2 points)** The network and disk requests do not matter to this program. How could you handle them to reduce the cost of the many mode switches?

**(G) (2 points)** Can the same optimization be applied to exceptions caused by the program and to emulated instructions? Explain.`,
    solution: t`**(A)** **1, 2, and 5**: abstraction, isolation, and resource management.

**(B)** i.

@fig l16-p5-sol

Thread 1 runs from T = 0: its [[ecall]], then the network and disk interrupts (each returns to thread 1). The timer interrupt at T = 20 schedules thread 2: its [[ecall]], two network interrupts, and the emulated [[div]] (each returns to thread 2).

ii. **4**: thread 1 stored 8 at 0x504 during its 20 ms, so thread 2 loads 8 and divides by 2.

**(C)** **8**: thread 1 runs 0–10 ms, thread 2 runs 10–20 ms (its [[lw]] now reads 0x504 before thread 1 stores 8 there), and at T = 30 ms thread 1 is running again with x2 = 8. In part B, thread 2 is running at T = 30 ms with x2 = 8/2 = 4.

**(D)** **No.**

**(E)** Use semaphores to enforce the precedence constraint (thread 1's store before thread 2's load).

**(F)** Batch the network and disk requests and handle several together, instead of switching modes for each one.

**(G)** **No**: exceptions caused by the program (and emulated instructions) must be handled in program order, at the instruction that caused them, so they cannot be postponed and batched.`,
  };

  // ================================================================ L17 Virtual Memory 1
  R["l17-p1"] = {
    statement: t`The micro-RISC has 12-bit virtual addresses, 11-bit physical addresses, and 256-byte ($2^8$) pages. All physical pages are in use. The page table is:

| VPN | D | R | PPN | |
|---|---|---|---|---|
| 0 | 0 | 1 | 2 | |
| 1 | — | 0 | — | |
| 2 | 0 | 1 | 4 | |
| 3 | — | 0 | — | |
| 4 | 1 | 1 | 0 | |
| 5 | 1 | 1 | 1 | |
| 6 | — | 0 | — | |
| 7 | — | 0 | — | |
| 8 | — | 0 | — | |
| 9 | — | 0 | — | |
| A | — | 0 | — | |
| B | — | 0 | — | |
| C | 1 | 1 | 7 | |
| D | 1 | 1 | 6 | |
| E | 1 | 1 | 5 | LRU |
| F | 0 | 1 | 3 | |

**(A)** With the usual dirty and resident bits, what is the total size of the page table in bits?

**(B)** The instruction [[lw x1, 0x2C8(x0)]] at virtual address 0x0BC is about to run. Which physical addresses do the instruction fetch and the load access?

**(C)** A few instructions later, [[sw x1, 0(x2)]] at virtual address 0x0CC runs, with x2 = SP = 0x600. Show the page table after the store. (Mark entries that no longer matter as — 0 —.)`,
    solution: t`**(A)** Offset 8 bits, VPN 4 bits, PPN 3 bits; an entry is 3 + 2 = 5 bits; $2^4\cdot5=$ **80 bits**.

**(B)** 0x0BC: VPN 0 → PPN 2 → **0x2BC**. 0x2C8: VPN 2 → PPN 4 → **0x4C8**.

**(C)** 0x0CC is in VPN 0 (resident). 0x600 is VPN 6, not resident: page fault. The LRU page E is evicted; it is dirty, so PPN 5 is written back to disk. VPN 6 gets PPN 5 with D = 1 (it is a store). New entries: VPN 6: D = 1, R = 1, PPN 5; VPN E: — 0 —.`,
  };

  R["l17-p2"] = {
    statement: t`A RISC-V processor has 40-bit virtual addresses, 4096-byte ($2^{12}$) pages, $2^{32}$ bytes of physical memory, and a Flash disk. The MMU and page-fault handler use LRU replacement. (The word size here is at least 40 bits.)

**(A)** With the standard dirty and resident bits, what is the width of a page table entry, and how many entries are there?

**(B)** This program runs. The page table (first 8 entries) and a 4-entry fully associative TLB are below, before the program runs.

~~~
. = 0x0
lui x3, 2
lw x5, 0x600(x3)
lui x3, 4
sw x5, 0x100(x3)
~~~

| TLB tag (VPN) | D | R | PPN | |
|---|---|---|---|---|
| 0x3 | 1 | 1 | 0x1 | LRU |
| 0x2 | 0 | 1 | 0x3 | |
| 0x6 | 0 | 1 | 0x2 | |
| 0x1 | 0 | 1 | 0x5 | next LRU |

| VPN | D | R | PPN | |
|---|---|---|---|---|
| 0 | 1 | 1 | 0x7 | |
| 1 | 0 | 1 | 0x5 | |
| 2 | 0 | 1 | 0x3 | |
| 3 | 1 | 1 | 0x1 | LRU |
| 4 | -- | 0 | -- | |
| 5 | 0 | 1 | 0x0 | |
| 6 | 0 | 1 | 0x2 | |
| 7 | 0 | 1 | 0x6 | next LRU |

For each virtual page the program accesses, give the VPN, whether its first access hits in the TLB, whether it causes a page fault, and the PPN it ends up in.

**(C)** Which physical pages, if any, are written to disk?

**(D)** What is the physical address of the [[lw]] instruction?`,
    solution: t`**(A)** Offset 12 bits, VPN 28 bits, PPN 20 bits. Entry: 20 + 2 = **22 bits**; **$2^{28}$** entries.

**(B)** [[lw]] reads 0x2000 + 0x600 = 0x2600 (VPN 2); [[sw]] writes 0x4000 + 0x100 = 0x4100 (VPN 4).

| VPN | TLB hit | Page fault | PPN |
|---|---|---|---|
| 0 | No | No | 7 |
| 2 | Yes | No | 3 |
| 4 | No | Yes | 1 |

VPN 0 misses in the TLB and replaces the LRU entry (0x3) with 0x0 → 0x7. VPN 4 faults: the LRU page VPN 3 (dirty) gives up PPN 0x1, and the TLB's next-LRU entry (0x1) is replaced with 0x4 → 0x1.

**(C)** **PPN 1** (VPN 3 was dirty).

**(D)** The [[lw]] is at 0x4: VPN 0 → PPN 7 → **0x7004**.`,
  };

  R["l17-p3"] = {
    statement: t`A RISC-V processor has 32-bit virtual addresses, 4096-byte ($2^{12}$) pages, $2^{24}$ bytes of physical memory, and LRU replacement.

**(A)** The page table is a separate SRAM with $L$ entries of $B$ bits each (with dirty and resident bits). What are $L$ and $B$?

**(B)** If the page size becomes 2048 ($2^{11}$) bytes with the same address sizes, how do these change: (a) doubled, (b) increased by 1, (c) stays the same, (d) decreased by 1, (e) halved? Size of a page table entry; number of entries; largest percentage of virtual memory that can be resident at once.

**(C)** With $2^{12}$-byte pages, a program is halted just before [[sw x1, 0x4C8(x2)]] at PC = 0x1234, with x2 = 0x3000. All physical pages are in use. Show the page table after the store.

| VPN | D | R | PPN | |
|---|---|---|---|---|
| 0 | 1 | 1 | 0x1 | |
| 1 | 0 | 1 | 0x0 | |
| 2 | 1 | 1 | 0x6 | |
| 3 | -- | 0 | -- | |
| 4 | 0 | 1 | 0x4 | next LRU |
| 5 | 0 | 1 | 0x2 | |
| 6 | 1 | 1 | 0x7 | LRU |
| 7 | 0 | 1 | 0x3 | |

**(D)** Which physical pages, if any, are written to disk?`,
    solution: t`**(A)** VPN 20 bits, PPN 12 bits: **$L=2^{20}$**, **$B=12+2=14$**.

**(B)** Entry size: **b** (one more PPN bit). Entries: **a** (one more VPN bit). Resident percentage: **c** ($2^{24}/2^{32}$ either way).

**(C)** The fetch at 0x1234 is VPN 1 (resident). The store goes to 0x34C8: VPN 3, not resident, so the LRU page VPN 6 is evicted. After: VPN 3: D = 1, R = 1, PPN 0x7; VPN 6: R = 0.

**(D)** **PPN 7** (VPN 6 was dirty).`,
  };

  R["l17-p4"] = {
    statement: t`A virtual memory system uses a single-level page table. Each question changes just one parameter of the original system. Choose (a) stays the same, (b) doubles, (c) is reduced by half, (d) increases by one, (e) decreases by one.

**(A)** Physical memory size doubles: the number of page table entries …
**(B)** Page size halves: the number of entries …
**(C)** Virtual memory size doubles: the bits in each entry …
**(D)** Page size doubles: the bits in each entry …

A new processor has 4096 ($2^{12}$) virtual pages and 16384 ($2^{14}$) physical pages of 1024 ($2^{10}$) bytes. The first 8 page table entries are:

| index | D | R | PPN |
|---|---|---|---|
| 0 | 1 | 1 | 0x22 |
| 1 | 0 | 1 | 0x01 |
| 2 | -- | 0 | -- |
| 3 | 0 | 1 | 0x02 |
| 4 | 1 | 1 | 0x03 |
| 5 | -- | 0 | -- |
| 6 | 1 | 1 | 0x15 |
| 7 | 0 | 1 | |

**(E)** What is the total number of bits in the page table?
**(F)** Which address bits choose the page table entry? A[ : ]
**(G)** What is the physical address of virtual location 0x1234 (or "not resident")?
**(H)** Briefly explain what made the D bit of page 6 equal to 1.`,
    solution: t`**(A)** **(a)**: entries depend only on the VPN bits. **(B)** **(b)**: one more VPN bit. **(C)** **(a)**: an entry holds only the PPN and status bits. **(D)** **(e)**: the PPN is one bit shorter.

**(E)** $2^{12}$ entries × (14 + 2) bits = $2^{12}\cdot16=$ **$2^{16}$** bits.

**(F)** The offset is 10 bits, so **A[21:10]**.

**(G)** 0x1234: offset 0x234, VPN 4 → PPN 3 → **0xE34**.

**(H)** A store instruction wrote to a location in virtual page 6.`,
  };

  R["l17-p5"] = {
    statement: t`**(A)** A RISC-V implementation has 32-bit virtual and physical addresses and $2^{12}$-byte pages. A program is halted just before these instructions; x2 = 0x3000 and x3 = 0x6000. All physical pages are in use. Show the page table after both instructions run.

~~~
lw x1, 0x4C8(x2)   | PC = 0x1FFC
sw x1, 0x4(x3)     | PC = 0x2000
~~~

| VPN | D | R | PPN | |
|---|---|---|---|---|
| 0 | 1 | 1 | 0x1 | |
| 1 | 0 | 1 | 0x0 | |
| 2 | 1 | 1 | 0x6 | LRU |
| 3 | -- | 0 | -- | |
| 4 | 0 | 1 | 0x4 | next LRU |
| 5 | 0 | 1 | 0x2 | |
| 6 | 0 | 1 | 0x7 | |
| 7 | 0 | 1 | 0x3 | |

**(B)** Which physical pages, if any, are written to disk?

**(C)** Give the 32-bit physical addresses of the four memory accesses: the [[lw]] fetch, the [[lw]] data read, the [[sw]] fetch, and the [[sw]] data write.`,
    solution: t`**(A)** [[lw]] fetch: 0x1FFC, VPN 1 → PPN 0. [[lw]] data: 0x34C8, VPN 3, page fault: evict LRU VPN 2 (dirty), so VPN 3 gets PPN 0x6. [[sw]] fetch: 0x2000, VPN 2, now not resident: evict next LRU VPN 4, so VPN 2 gets PPN 0x4. [[sw]] data: 0x6004, VPN 6 → PPN 7, and D becomes 1.

After: VPN 2: D = 0, R = 1, PPN 0x4; VPN 3: D = 0, R = 1, PPN 0x6; VPN 4: R = 0; VPN 6: D = 1.

**(B)** **PPN 6** (VPN 2 was dirty when it was evicted).

**(C)** **0x0FFC**, **0x64C8**, **0x4000**, **0x7004**.`,
  };

  R["l17-p6"] = {
    statement: t`**(From past quizzes)** A processor has 64-bit virtual addresses, 40-bit physical addresses, and $2^{12}$-byte pages. The page table uses LRU replacement and a page-fault handler.

**(A)** With a dirty bit and a resident bit per entry, how many entries does the page table have, and how wide is each entry?

**(B)** What is the largest fraction of virtual memory that can be resident at once (the page table is not in physical memory)?

**(C)** If virtual memory is halved (same physical address length and page size), how do the number of entries and the entry width change? (a) doubled, (b) increased by 1, (c) stays the same, (d) decreased by 1, (e) halved.

**(D)** This fragment runs, and the MMU's inputs and outputs are recorded. Instruction pages are read-only.

~~~
sw  x11, 0(x10)
lw  x11, 4(x13)
lui x12, 4
~~~

| Access type | Virtual address | Physical address |
|---|---|---|
| Inst. fetch | 0x60FF8 | 0x10FF8 |
| Data write | 0x04600 | 0x74600 |
| Inst. fetch | 0x60FFC | 0x10FFC |
| Data read | 0x18410 | 0x169410 |
| Inst. fetch | 0x61000 | 0x09000 |

List every page table entry you can deduce: VPN, D, R, and PPN (? if unknown).

**(E)** Later, the TLB and page table are as below (LRU page as marked). For each access (each starting from this state), give the PPN, the physical address, and whether it causes a TLB miss and a page fault: 0x6004, 0x6030, 0x1234, 0x2008.

| TLB VPN | V | D | PPN |
|---|---|---|---|
| 0x0 | 1 | 0 | 0x1337 |
| 0x1 | 0 | 0 | 0x7 |
| 0x6 | 1 | 1 | 0x33 |
| 0x3 | 1 | 0 | 0x534 |

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 0 | 0x1337 | |
| 1 | 0 | 0 | --- | |
| 2 | 1 | 0 | 0x450 | |
| 3 | 1 | 0 | 0x534 | LRU page |
| 4 | 0 | 0 | --- | |
| 5 | 1 | 1 | 0xAB5 | |
| 6 | 1 | 1 | 0x33 | |`,
    solution: t`**(A)** **$2^{52}$** entries; width 28 + 2 = **30 bits**.

**(B)** $2^{40}/2^{64}=$ **$1/2^{24}$**.

**(C)** Entries: **e** (halved). Width: **c** (same).

**(D)**

| VPN | D | R | PPN |
|---|---|---|---|
| 0x60 | 0 | 1 | 0x10 |
| 0x04 | 1 | 1 | 0x74 |
| 0x18 | ? | 1 | 0x169 |
| 0x61 | 0 | 1 | 0x9 |

Instruction pages are read-only, so their D bits are 0; the page written by the store is dirty.

**(E)**

| Address | PPN | Physical address | TLB miss | Page fault |
|---|---|---|---|---|
| 0x6004 | 0x33 | 0x33004 | N | N |
| 0x6030 | 0x33 | 0x33030 | N | N |
| 0x1234 | 0x534 | 0x534234 | Y | Y |
| 0x2008 | 0x450 | 0x450008 | Y | N |

0x1234 is VPN 1, not resident: the LRU page (VPN 3) gives up PPN 0x534.`,
  };

  // ================================================================ L18 Virtual Memory 2
  R["l18-p1"] = {
    statement: t`A processor has 40-bit virtual addresses, 26-bit physical addresses, and $2^{12}$-byte pages.

**(A) (2 points)** With a dirty and a resident bit per entry: the number of page table entries, and the size of each entry in bits.

**(B) (1 point)** The largest fraction of virtual memory that can be resident at once.

**(C) (3 points)** If the page size became $2^{13}$ bytes (the only change), how would each change: UNCHANGED, +1, −1, 2x, 0.5x, or CAN'T TELL? Number of virtual pages; number of physical pages; size of page table entries.

For the rest of this problem, pages are $2^{12}$ bytes.

**(D) (7 points)** A program is halted right before [[sw x6, 0(x5)]] at virtual address 0x3CA4, with x5 = 0x552C. The page table uses LRU replacement, and all physical pages are in use. For the instruction fetch and the data access, give the virtual address, VPN, page fault (Yes/No), PPN, and physical address (hex). Then give the page table after the instruction runs.

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 0 | 0x7F | |
| 1 | 0 | -- | -- | |
| 2 | 1 | 0 | 0xA | LRU |
| 3 | 1 | 0 | 0x18 | |
| 4 | 1 | 1 | 0x9 | |
| 5 | 0 | -- | -- | |
| 6 | 1 | 1 | 0x4 | |
| 7 | 0 | -- | -- | |

**(E) (5 points)** Now add a 4-entry fully associative TLB with LRU replacement. The TLB and page table (also LRU) are below; all physical pages are in use. A program is halted before [[lw x7, 0(x5)]] at 0x1234, with x5 = 0xB0B0. For each access, give the virtual address, VPN, TLB hit, page fault, PPN, and physical address.

| TLB VPN | V | R | D | PPN | |
|---|---|---|---|---|---|
| 0x3 | 1 | 1 | 0 | 0xA3 | LRU |
| 0xFF | 1 | 1 | 1 | 0x40 | |
| 0xB | 1 | 1 | 1 | 0xBB | |
| 0x12 | 1 | 1 | 0 | 0x7 | |

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 1 | 0x6 | |
| 1 | 0 | -- | -- | |
| 2 | 1 | 0 | 0x1A | |
| 3 | 1 | 0 | 0xA3 | |
| 4 | 1 | 1 | 0x5 | LRU |
| 5 | 1 | 1 | 0xB2 | |
| 6 | 0 | -- | -- | |
| 7 | 0 | -- | -- | |

**(F) (2 points)** With the page table of part E, which PPN would a page fault evict, and would it be written back to disk? Explain.`,
    solution: t`**(A)** **$2^{28}$** entries; 14 + 2 = **16 bits** each.

**(B)** $2^{26}/2^{40}=$ **$1/2^{14}$**.

**(C)** The offset grows by 1 bit, so the VPN and the PPN each lose a bit: virtual pages **0.5x**, physical pages **0.5x**, page table entries **−1** bit.

**(D)**

| Virtual address | VPN | Page fault | PPN | Physical address |
|---|---|---|---|---|
| 0x3CA4 | 3 | No | 0x18 | 0x18CA4 |
| 0x552C | 5 | Yes | 0xA | 0xA52C |

VPN 5 takes the LRU page (VPN 2, clean). After: VPN 2: R = 0; VPN 5: R = 1, D = 1 (store), PPN 0xA. Other rows are unchanged.

**(E)**

| Virtual address | VPN | TLB hit | Page fault | PPN | Physical address |
|---|---|---|---|---|---|
| 0x1234 | 0x1 | No | Yes | 0x5 | 0x5234 |
| 0xB0B0 | 0xB | Yes | No | 0xBB | 0xBB0B0 |

**(F)** **PPN 0x5**: the LRU page is VPN 4. **Yes**, it is written back, because its dirty bit is 1.`,
  };

  R["l18-p2"] = {
    statement: t`**Fast Context Switches are Rocket Science (12 points).** You design the processor for a Mars spaceship: a typical RISC-V with paging, 32-bit virtual and physical addresses, 4 KB pages, a 64-entry fully associative TLB without process IDs, and a 32 KB virtually-indexed, physically-tagged (VIPT) cache: the cache is indexed with the page-offset bits of the virtual address while the TLB translates the page number, and the cache tag is compared with the physical page number.

About 90% of the time goes to context switches. The code is 128 processes, run round-robin; each does a tiny action (tens of instructions) and yields to the OS. For each hardware change, say whether it would help (Yes) or not (No), and why.

**(A) (3 points)** Segmentation-based virtual memory instead of paging.

**(B) (3 points)** Process IDs in the TLB.

**(C) (3 points)** A virtually addressed cache (virtual index and virtual tag) instead of the VIPT cache.

**(D) (3 points)** A RISC-V variant with 16 general-purpose registers instead of 32.`,
    solution: t`**(A)** **Yes**: segmentation needs no TLB, so there is no TLB flush and no TLB misses after each switch.

**(B)** **Yes**: the OS no longer flushes the TLB on a context switch. (No is acceptable only if you argue that flushes are cheap and, with 128 processes, no entry survives until a process runs again.)

**(C)** **No**: a virtually addressed cache must be flushed on context switches, which adds cost.

**(D)** **Yes**: fewer registers to save and restore on each switch.`,
  };

  def("l18-p3-layout", svg(460, 200, [
    F.box(180, 20, 240, 50, "Reserved for Stack", { b: true, s: 12 }), F.box(180, 70, 240, 70, ""), F.box(180, 140, 240, 50, "Reserved for Code and Heap", { b: true, s: 12 }),
    F.t(170, 22, "0xFFFFFFFFFFFFFFFF", { s: 10, m: true, a: "end" }), F.t(170, 68, "0xFF00000000000000", { s: 10, m: true, a: "end" }),
    F.t(170, 142, "0x00FFFFFFFFFFFFFF", { s: 10, m: true, a: "end" }), F.t(170, 188, "0x0000000000000000", { s: 10, m: true, a: "end" }),
  ]));
  R["l18-p3"] = {
    statement: t`**(6.823 Spring 2019 Quiz 1 study materials)**

**(A)** For 64-bit virtual addresses, 4 KB ($2^{12}$-byte) pages, 8-byte page table entries, and byte addressing, how large is a single-level page table (bytes)?

Many 64-bit ISAs implement only part of the virtual address space, for example by splitting it into three parts: a stack region, a code-and-heap region, and an unused region. A circuit checks that the top eight bits of an address are all zeros or all ones; otherwise it raises an invalid-address trap.

@fig l18-p3-layout

The MIPS R10000 translates only the low 44 address bits. Bits 63:62 select the user, supervisor, or kernel address space, and bits 61:44 must be all zeros or all ones.

**(B)** How large is a single-level page table for MIPS R10000 addresses (4 KB pages, 8-byte entries)?

A three-level page table splits the 44-bit address into VA[43:33] (1st-level index), VA[32:22] (2nd), VA[21:12] (3rd), and VA[11:0] (page offset). Page table overhead = (bytes of physical memory holding page tables) / (bytes holding pages). A whole page-table page (1024 or 2048 entries) is allocated even if only one entry is used; no pages are swapped to disk; entries are 64 bits.

**(C)** What is the smallest possible page table overhead?

**(D)** Once a user page is allocated, the whole page counts as useful. What is the largest possible overhead?

The R10000 has 40-bit physical addresses. A TLB entry holds the PPN, one valid bit, one dirty bit, and three cache-status bits.

**(E)** What is the size of a PTE with 4 KB pages (bits)?

**(F)** MIPS/Linux stores each PTE in a 64-bit word. How many bits are wasted at the minimum size?

A MIPS/Linux comment: "Each address space has a top-level page table with 1024 entries of 8 byte pointers to pmd tables. Each pmd table is a pair of 4KB pages, giving 1024 entries of 8 byte pointers to 3rd level page tables. Each (3rd level) page table is a single 4K page, or 512 entries of 8 byte pointers."

**(G)** With 4 KB pages, how many bits is each index (top level, 2nd level, 3rd level)?

**(H)** A TLB page mask lets each entry map any power-of-four page size from 4 KB to 16 MB. What are the minimum and maximum reach of a 64-entry TLB?

*Parts I–K (homonyms and synonyms in virtually tagged caches) are not on the quiz.*`,
    solution: t`**(A)** 52-bit VPN: $2^{52}$ entries × 8 bytes = **$2^{55}$** bytes (32 petabytes).

**(B)** 2 address-space bits × 32-bit VPN: $2^{34}$ entries × 8 = **$2^{37}$** bytes (or $3\cdot2^{35}$ if you count three 44-bit segments).

**(C)** All pages resident: $8(2^{11}+2^{11}\cdot2^{11}+2^{11}\cdot2^{11}\cdot2^{10})/2^{44}\approx2^{35}/2^{44}=$ **$1/2^9$**.

**(D)** One data page: one table at each level: $8(2^{11}+2^{11}+2^{10})/2^{12}=$ **10**.

**(E)** PPN 28 bits + V + D + 3 status = **33 bits**.

**(F)** 64 − 33 = **31 bits**.

**(G)** Top level: **10** bits (1024 entries); 2nd: **10** bits; 3rd: **9** bits (512 entries).

**(H)** Minimum 64 × 4 KB = **256 KB**; maximum 64 × 16 MB = **1 GB**.`,
  };

  // Memory dumps for L18 P4 as figures.
  const memTable = (rows, title) => {
    const out = [F.t(70, 12, "Address (PA)", { s: 11, b: true }), F.t(200, 12, "Contents", { s: 11, b: true })];
    rows.forEach(([a, v], i) => { const y = 22 + i * 18; out.push(F.t(70, y + 9, a, { s: 11, m: true }), `<rect class="bx nofill" x="150" y="${y}" width="100" height="18"/>`, F.t(200, y + 9, v, { s: 11, m: true })); });
    out.push(F.t(150, 34 + rows.length * 18, title, { s: 11 }));
    return svg(270, 46 + rows.length * 18, out);
  };
  def("l18-p4-memA", memTable([["0x0:104C", "0x7:1A02"], ["0x0:1048", "0x3:0044"], ["0x0:1044", "0x2:0560"], ["0x0:1040", "0xA:0FFF"], ["0x0:103C", "0xC:D031"], ["0x0:1038", "0xA:6213"], ["0x0:1034", "0x9:1997"], ["0x0:1030", "0xD:AB04"], ["0x0:102C", "0xF:A000"], ["0x0:1028", "0x6:0020"], ["0x0:1024", "0x5:1040"], ["0x0:1020", "0x4:AA40"], ["0x0:101C", "0x3:10EF"], ["0x0:1018", "0xB:EA46"], ["0x0:1014", "0x2:061B"], ["0x0:1010", "0x1:0040"], ["0x0:100C", "0x0:1020"], ["0x0:1008", "0x0:1048"], ["0x0:1004", "0x0:1010"], ["0x0:1000", "0x0:1038"]], "Part of memory (physical space)"));
  def("l18-p4-memC", memTable([["0x3:1048", "0x3:0044"], ["0x3:1044", "0x2:0560"], ["0x3:1040", "0x1:0FFF"], ["0x3:103C", "0x1:D031"], ["0x3:1038", "0xA:6213"], ["0x3:1034", "0x9:1997"], ["……", "……"], ["0x1:0018", "0xF:A000"], ["0x1:0014", "0x6:0020"], ["0x1:0010", "0x1:1040"], ["0x1:000C", "0x4:AA40"], ["0x1:0008", "0x3:10EF"], ["0x1:0004", "0xB:EA46"], ["……", "……"], ["0x0:1010", "0x1:0040"], ["0x0:100C", "0x0:1020"], ["0x0:1008", "0x2:0010"], ["0x0:1004", "0x8:0010"], ["0x0:1000", "0x8:1038"]], "Part of memory (physical space)"));
  def("l18-p4-va", svg(470, 70, [F.t(20, 10, "19 18", { s: 10, a: "start" }), F.t(84, 10, "17 16", { s: 10, a: "start" }), F.t(150, 10, "15 … 0", { s: 10, a: "start" }),
    F.box(20, 18, 60, 26, "p1 (L1 index)", { s: 10 }), F.box(80, 18, 60, 26, "p2 (L2 index)", { s: 10 }), F.box(140, 18, 120, 26, "page offset", { s: 11 }),
    F.t(300, 10, "L2 PTE:", { s: 11, a: "start" }), F.box(300, 18, 50, 26, "0", { s: 10 }), F.box(350, 18, 50, 26, "PPN", { s: 10 }), F.box(400, 18, 60, 26, "status", { s: 10 }),
    F.t(300, 54, "31–20", { s: 9, a: "start", c: "mut" }), F.t(352, 54, "19–16", { s: 9, a: "start", c: "mut" }), F.t(404, 54, "15–0", { s: 9, a: "start", c: "mut" })]));
  R["l18-p4"] = {
    statement: t`**(6.823 Spring 2019 Quiz 1 study materials)** A virtual memory system has 64 KB ($2^{16}$-byte) pages and a 2-level page table. The physical address of the level-1 table (0x01000) is in the Page Table Base Register. Virtual and physical addresses are 20 bits. Level-1 and level-2 entries are 4 bytes; memory is byte-addressed; all pages and tables are in memory. Each level-1 entry holds the **physical address** of a level-2 table, and each level-2 entry holds the PTE of a data page. The virtual address is split into p1 (bits 19–18, L1 index), p2 (bits 17–16, L2 index), and the page offset (bits 15–0). An L2 PTE holds 0 in bits 31–20, the PPN in bits 19–16, and status bits in 15–0.

@fig l18-p4-va

Addresses are written with a colon between the page number and the rest.

**(A)** The 4-entry fully associative TLB holds only 0x8 → 0x3 (empty lines are filled first). Memory is shown below. Give the final TLB (VPN and PPN) after accessing these addresses in order, and translate each: i. 0xE:17B0; ii. 0x4:2514.

@fig l18-p4-memA

**(B)** What is the largest total memory needed for the level-1 and level-2 tables (bytes)?

Ben puts only the level-1 table in physical memory and stores the level-2 tables in **virtual** memory: each level-1 entry now holds the **virtual address** of a level-2 table. Everything else stays the same.

**(C)** The TLB again holds only 0x8 → 0x3, and memory is below (different from part A). Translate 0xA:0708 and give the final TLB. Also give the L1 index and L2 index of 0xA0708, and the virtual and physical addresses of its level-2 table.

@fig l18-p4-memC

**(D)** Alice says Ben's scheme can loop forever. Describe when.`,
    solution: t`**(A)** i. 0xE17B0: L1 index 3 → entry at 0x0:100C = 0x0:1020 (the L2 table). L2 index 2 → entry at 0x0:1028 = 0x6:0020, so PPN 6: **0x617B0**. ii. 0x42514: L1 index 1 → 0x0:1004 = 0x0:1010; L2 index 0 → 0x0:1010 = 0x1:0040, PPN 1: **0x12514**. Final TLB: 0x8 → 0x3, **0xE → 0x6**, **0x4 → 0x1**.

**(B)** L1: 4 entries × 4 bytes; 4 L2 tables × 4 entries × 4 bytes: 16 + 64 = **80 bytes**.

**(C)** L1 index **2**: entry 0x0:1008 = VA **0x2:0010** (the L2 table's virtual address). Translate it: L1 index 0 → 0x0:1000 = VA 0x8:1038 → TLB: VPN 0x8 → PPN 0x3, so PA 0x3:1038; its index 2 is at 0x3:1040 = 0x1:0FFF: VPN 0x2 → PPN 0x1 (add to TLB). So the L2 table is at PA **0x1:0010**. L2 index **2** → 0x1:0018 = 0xF:A000: VPN 0xA → PPN 0xF. PA **0xF0708**. Final TLB: 0x8 → 0x3, **0x2 → 0x1**, **0xA → 0xF**.

**(D)** When a translation needed while translating is not in the TLB (for example when the TLB is empty), or when the VPN of the address and the VPN of the level-1 entry are the same: translating a VPN then requires translating the same VPN, forever.`,
  };

  R["l18-p5"] = {
    statement: t`A system has 40-bit virtual addresses, 36-bit physical addresses, and 64 KB ($2^{16}$-byte) pages; each page table entry has dirty and resident bits. (The word size is at least 40 bits.)

**(A) (2 points)** For a flat page table: the entry size in bits, and the number of entries.

**(B) (1 point)** With 16 KB ($2^{14}$) pages instead, what is the ratio (new number of entries) / (old)?

Use 64 KB pages for the rest.

**(C) (6 points)** The page table and TLB are below; the page table uses LRU replacement and the LRU page is marked. For each access (each starting from this state), give the PPN, the physical address, and whether it causes a TLB miss and a page fault: 0x06004, 0x30286, 0x68030, 0x4BEEF.

| TLB VPN | V | D | PPN |
|---|---|---|---|
| 0x0 | 1 | 0 | 0xBE7A |
| 0x3 | 0 | 0 | 0x7 |
| 0x5 | 1 | 1 | 0xFF |
| 0x2 | 1 | 0 | 0x900 |

| VPN | R | D | PPN | |
|---|---|---|---|---|
| 0 | 1 | 0 | 0xBE7A | |
| 1 | 0 | 0 | --- | |
| 2 | 1 | 0 | 0x900 | |
| 3 | 1 | 0 | 0x8 | LRU page |
| 4 | 0 | 0 | --- | |
| 5 | 1 | 1 | 0xFF | |
| 6 | 1 | 0 | 0x70 | |`,
    solution: t`**(A)** Offset 16, VPN 24, PPN 20 bits: entry **22 bits**, **$2^{24}$** entries.

**(B)** Two more VPN bits: **4**.

**(C)** The VPN is address >> 16.

| Address | PPN | Physical address | TLB miss | Page fault |
|---|---|---|---|---|
| 0x06004 | 0xBE7A | 0xBE7A6004 | N | N |
| 0x30286 | 0x8 | 0x80286 | Y (TLB entry invalid) | N |
| 0x68030 | 0x70 | 0x708030 | Y | N |
| 0x4BEEF | 0x8 | 0x8BEEF | Y | Y (VPN 4 takes the LRU page's PPN 0x8) |`,
  };
  // ================================================================ L19 Exceptions and I/O
  R["l19-p1"] = {
    statement: t`An RV32IM processor (it supports [[div]]) runs each program below in user mode with exceptions enabled. Each program's virtual memory runs from 0x0000 to 0x1000 (exclusive); memory without code or data holds zeros. Division by zero raises an exception. For each program, say whether it raises an exception; if it does, give the cause, the EPC, and the pipeline stage (IF, DEC, EXE, MEM, WB) where it happens.

[[la rd, label]] loads the address of a label. [[li rd, constant]] is one instruction if the constant fits in 12 bits, else two.

~~~
(A)                          (B)
.= 0x100                     .= 0x200
addi a0, zero, 0x400         addi a1, x0, 0x400   // a1 = 0x400
lw a1, 4(a0)                 lw a0, 0(a1)         // a0 = 0x900
div a2, a0, a1               addi a2, x0, 0       // a2 = 0x0
addi a2, a2, 0xff            lw a3, 4(a1)         // a3 = 0x1000
div a0, a0, a2               loop:
ret                              lw a1, 0(a0)
.= 0x400                         add a2, a2, a1
secret: .word 0xcafef00d         addi a0, a0, 4
                                 ble a0, a3, loop
(C)                          mv a0, a2
.= 0x300                     ret
li a0, 0x7                   .= 0x400
li a1, 0x14                  B: .word 0x900, 0x1000
call func                    .= 0x900
ret                          A: .word 0xbeef, 0xf00d, 0xcafe
.= 0x1000
func:                        (D)
    add a0, a0, a1           .= 0x100
    ret                      la a0, A
                             li a2, 0x0
                             li a3, 0x140
                             loop:
                                 addi a0, a0, 4
                                 ble a0, a3, loop
                             mv a0, a2
                             A: .word 0x34, 0x56
~~~`,
    solution: t`| Program | Cause | EPC | Stage |
|---|---|---|---|
| (A) | Divide by zero | 0x108 | EXE |
| (B) | Memory fault | 0x210 | MEM |
| (C) | Memory fault | 0x1000 | IF |
| (D) | Illegal instruction | 0x118 | DEC |

(A) [[lw]] from 0x404 returns 0, so the first [[div]] divides by zero; arithmetic exceptions happen in EXE. (B) The loop loads every word from 0x900 through 0x1000 inclusive; 0x1000 is outside the address space. (C) Fetching [[func]] at 0x1000 faults in IF. (D) There is no [[ret]] after [[mv]], so execution continues into the data word 0x34, which is not a valid instruction.`,
  };

  const rows19 = (s) => Object.fromEntries(s.trim().split("\n").map((l) => { const [k, ...v] = l.trim().split(/\s+/); return [k, v.map((c) => (c === "." ? "" : c))]; }));
  def("l19-p2-a", pipe({ start: 500, rows: rows19(`
    IF  lw ble lui sw sw xor addi sw
    DEC . lw ble lui sw sw nop addi
    EXE . . lw ble lui sw nop nop
    MEM . . . lw ble lui nop nop
    WB  . . . . lw ble nop nop`) }));
  def("l19-p2-b", pipe({ start: 500, rows: rows19(`
    IF  lw ble lui sw addi sw sw sw
    DEC . lw ble lui nop addi sw sw
    EXE . . lw ble nop nop addi sw
    MEM . . . lw nop nop nop addi
    WB  . . . . nop nop nop nop`) }));
  def("l19-p2-c", pipe({ start: 500, rows: rows19(`
    IF  lw ble lui addi addi sw sw sw
    DEC . lw ble nop nop addi sw sw
    EXE . . lw ble nop nop addi sw
    MEM . . . lw nop nop nop addi
    WB  . . . . nop nop nop nop`) }));
  def("l19-p2-blank", pipe({ start: 500, rows: { IF: ["lw", ...Array(7).fill("")], DEC: Array(8).fill(""), EXE: Array(8).fill(""), MEM: Array(8).fill(""), WB: Array(8).fill("") } }));
  R["l19-p2"] = {
    statement: t`A user program and a kernel handler are below; mtvec = 0x100. The loop runs in steady state on a RISC-V processor with exceptions enabled, full bypassing, and branches resolved in EXE.

~~~
// program 1 space (virtual)          // kernel space (physical)
.= 0x500                              .= 0x100
li a0, 0x800                          handler:
li a1, 0x0                              addi t0, zero, zero
li a2, 0x0                              sw a0, 0(t0)
li a3, 0x904                            sw a1, 4(t0)
li a4, 0x0                              sw a2, 8(t0)
loop:                                   sw a3, 12(t0)
    add a2, a2, a1                      ...
    addi a0, a0, 4
    lw a1, 0(a0)
    ble a0, a3, loop
lui a4, 0x1000
sw a2, 0(a4)
sw a1, 4(a4)
xor a0, a1, a2
...
~~~

**(A)** Exceptions are handled lazily (at the commit point, between MEM and WB). [[lui]] raises a memory fault in IF. Draw the pipeline in the last loop iteration (a0 = 0x904), from cycle 500 with [[lw]] in IF.

@fig l19-p2-blank

**(B)** Now the [[lw]] also raises an exception in MEM on the last iteration (still lazy). Draw the pipeline.

**(C)** Now exceptions are handled immediately, in the stage where they happen; both [[lui]] and [[lw]] raise exceptions. Draw the pipeline.`,
    solution: t`**(A)** The [[lui]] fault waits until [[lui]] reaches the commit point in cycle 505; in 506 the pipeline is annulled and the handler's first instruction ([[addi]]) is fetched.

@fig l19-p2-a

**(B)** The [[lw]] exception is handled at its commit point in cycle 503, so the handler is fetched in 504. The [[lui]] never reaches the commit point, so its exception is never handled.

@fig l19-p2-b

**(C)** The [[lui]] fault in IF (cycle 502) makes the handler start in 503; in 503 the [[lw]] faults in MEM, so the handler is fetched again in 504.

@fig l19-p2-c`,
  };

  R["l19-p3"] = {
    statement: t`Write a RISC-V program that runs under Linux. Syscalls:

| Name | Syscall # | Arg0 | Arg1 | Arg2 | Return |
|---|---|---|---|---|---|
| read | 63 | int fd | char* buf | int count | int |
| write | 64 | int fd | char* buf | int count | int |
| exit | 93 | int error | | | int |
| getpid | 172 | | | | int (PID) |

The program: 1. reads 5 characters from fd 0 (standard input); 2. checks whether its process ID is 0; 3. if it is, writes the 5 characters to fd 1 (standard output) and exits with code 0; 4. otherwise exits with code 255. Fill in the skeleton (the syscall number goes in a7, arguments in a0–a2):

~~~
.= 0x100
buffer: .word 0x0, 0x0, 0x0, 0x0, 0x0
main:       // Read 5 characters from standard input
  li a1, 0x100
  ________        // read syscall #
  ________        // read syscall arg 0
  ________        // read syscall arg 2
  ecall
            // Get PID
  ________        // getpid syscall #
  ________        // do syscall
  beqz a0, is_zero
is_not_zero:  // Exit with code 255
  ________
  ________
  ecall
is_zero:      // Write buffer to standard output
  ________ ________ ________ ________
  ecall
            // Exit with code 0
  ________ ________
  ecall
~~~`,
    solution: t`~~~
main:
  li a1, 0x100
  li a7, 63        // read
  li a0, 0x00      // fd 0
  li a2, 0x05      // 5 characters
  ecall
  li a7, 172       // getpid
  ecall
  beqz a0, is_zero
is_not_zero:
  li a7, 93        // exit
  li a0, 0xff      // code 255
  ecall
is_zero:
  li a7, 64        // write
  li a0, 0x01      // fd 1
  li a1, 0x100
  li a2, 0x05
  ecall
  li a7, 93        // exit
  li a0, 0x00      // code 0
  ecall
~~~`,
  };

  R["l19-p4"] = {
    statement: t`**(A)** A RISC-V system with segmentation runs processes A (base 0x1000, bound 0x4000) and B (base 0x10000, bound 0x40000). Translate each virtual address for each process, or write SEGFAULT: 0x500, 0x3500, 0x10000. (The bound check and the translation happen in parallel.)

**(B)** Each sequence below makes the processor enter privileged mode through an interrupt or exception. The OS switches processes only while servicing timer interrupts.

~~~
Sequence A                       Sequence B
  // address 0x0 not resident      li x1, 0x1234
  lw x1, 0x0(x0)                   li x2, 0x7
                                   div x3, x1, x2   // not in RV32I
Sequence C                       Sequence D
  li x1, 0x10000                 endless_loop:
  li x2, 0                         la a0, string    // loads address
loop:  // gets a timer interrupt   li a7, 0x13      // syscall number
  addi x2, x2, 1                   ecall
  bne x1, x2, loop                 j endless_loop
                                 string: .ascii "Hello from Quiz 3!\n\0"
~~~

Which sequences (or NONE) … (i) enter privileged mode; (ii) save x1–x31 and the exception pc of the current process; (iii) handle the exception by emulating the instruction at the saved pc; (iv) handle it by loading a page from disk; (v) handle a system call; (vi) add 4 to the saved pc; (vii) subtract 4 from the saved pc; (viii) choose a new current process (possibly the same one); (ix) load the current process's registers, leave privileged mode, and return to its saved pc?`,
    solution: t`**(A)**

| Virtual address | Process A | Process B |
|---|---|---|
| 0x500 | 0x1500 | 0x10500 |
| 0x3500 | 0x4500 | 0x13500 |
| 0x10000 | SEGFAULT | 0x20000 |

**(B)** (i) **A, B, C, D**. (ii) **A, B, C, D**. (iii) **B**. (iv) **A**. (v) **D**. (vi) **B, D**. (vii) **NONE**. (viii) **C**. (ix) **A, B, C, D**.`,
  };

  R["l19-p5"] = {
    statement: t`**(Fall 2021 quiz)** Two user processes run the same program on a standard RISC-V processor, with different addresses. Every 0x1000 loop iterations, the code reads a one-byte network packet through a system call (number 0x6004 in a7; it returns the byte stored at the NIC's MMIO address 0x77778888 in a0, without clearing it), stores the byte in place of the "?" in its string with [[sb]], and prints the string with system call 0x13 (string address in a0). The OS uses segmentation; a process that gets a segmentation fault crashes and is never run again.

~~~
Process 1 (base=0x1000, bound=0x3000)    Process 2 (base=0x6000, bound=0x1000)
. = 0x0                                  . = 0x0
start:                                   start:
  li t0, 0                                 li t0, 0
  li t1, 0x1000                            li t1, 0x1000
loop:                                    loop:
  addi t0, t0, 1                           addi t0, t0, 1
  blt t0, t1, next                         blt t0, t1, next
  mv t0, zero                              mv t0, zero
  li a7, 0x6004                            li a7, 0x6004
  ecall          // ecall A                ecall          // ecall A
  li a1, 0x2018                            li a1, 0x1018
  sb a0, 0(a1)                             sb a0, 0(a1)
  li a0, 0x2000                            li a0, 0x1000
  li a7, 0x13                              li a7, 0x13
  ecall          // ecall B                ecall          // ecall B
next:                                    next:
  j loop                                   j loop
. = 0x2000                               . = 0x1000
  .ascii "Proc 1: received value  "        .ascii "Proc 2: received value  "
. = 0x2018                               . = 0x1018
  .ascii "?"                               .ascii "?"
  .ascii "\n\0"                            .ascii "\n\0"
~~~

**(A) (8 points)** For each process, can each event happen: a timer interrupt, a system call, a segmentation fault? If it cannot, write CAN'T HAPPEN. If it can, give the triggering instruction (name ecall A or ecall B; write both if there are two places, or MANY PCs if more), and where the OS returns: the triggering pc, triggering pc + 4, triggering pc − 4, or Doesn't Return.`,
    solution: t`| Event | Process 1 trigger | Process 1 return | Process 2 trigger | Process 2 return |
|---|---|---|---|---|
| Timer interrupt | MANY PCs | Triggering pc | MANY PCs | Triggering pc |
| System call | ecall A, ecall B | Triggering pc + 4 | ecall A | Triggering pc + 4 |
| Segmentation fault | CAN'T HAPPEN | CAN'T HAPPEN | [[sb a0, 0(a1)]] | Doesn't Return |

Process 2's bound is 0x1000, so its [[sb]] to 0x1018 faults and the process is killed; it never reaches ecall B.`,
  };

  R["l19-p6"] = {
    statement: t`**(Spring 2021 quiz)** The OS "SortMaster6004" supports base-and-bound addressing, timer interrupts for scheduling, a [[print_dec]] system call, and software emulation of a custom instruction [[sort rs1, rs2]]: Reg[rs1] holds the virtual address of an array and Reg[rs2] its length. The sort handler sorts the array (unsigned, smallest first) and returns to the same process without changing its registers. The syscall handler calls [[print_dec]] when a7 = 0x6004; [[print_dec]] prints the single decimal digit in a2 and changes no registers. All array values are in [0, 9]. (The bound check and translation happen in parallel.)

~~~
Process 1 (base=0x1000, bound=0x3000)    Process 2 (base=0x6000, bound=0x4000)
. = 0x0                                  . = 0x0
sortarr1:                                sortarr2:
  li a1, 8                                 li a1, 4
  la a0, arr1                              la a0, arr2
  sort a0, a1                              sort a0, a1
printarr1:                               printarr2:
  lw a2, 0(a0)                             lw a2, 0(a0)
  ecall                                    ecall
  addi a0, a0, 4                           addi a0, a0, 4
  addi a1, a1, -1                          addi a1, a1, -1
  bnez a1, printarr1                       bnez a1, printarr2
  ret                                      ret
. = 0x2000                               . = 0x1000
arr1: .word 4, 1, 5, 7, 3, 8, 2, 6       arr2: .word 6, 0, 0, 4
~~~

For A–C, only process 1 runs and timer interrupts are off.

**(A) (2 points)** What is pc right after returning to process 1 after the first exception? Can't tell / 0xC / 0x14 / 0x100C / 0x1014.

**(B) (3 points)** Process 1 does not print the sorted array. Why, and how do you fix it so it prints 12345678?

**(C) (3 points)** With the fix, if process 1's bound were 0x1000, what would it print? Explain.

Both processes are now fixed. For D and E, timer interrupts are on, process 1 runs first, and both run to completion.

**(D) (2 points)** Which outputs are possible? None of these / 415738266004 / 001234456678 / 600412345678.

**(E) (10 points)** The exceptions below happen in this order. For each, which process was running, and what were a0, a1, a2 (or "can't tell")? All registers start at 0; timer interrupts always switch processes.

| Exception | Process | a0 | a1 | a2 |
|---|---|---|---|---|
| ILLEGAL_INSTRUCTION | | | | |
| TIMER_INTERRUPT | | | | |
| ILLEGAL_INSTRUCTION | | | | |
| SYSTEM_CALL | | | | |
| SYSTEM_CALL | | | | |
| TIMER_INTERRUPT | | | | |
| SYSTEM_CALL | | | | |`,
    solution: t`**(A)** **0xC**: the first exception is the illegal [[sort]] at 0x8; the handler returns to the next instruction (virtual address).

**(B)** a7 never gets 0x6004, so the syscall handler does not call [[print_dec]]. Fix: add [[li a7, 0x6004]] (before the print loop).

**(C)** **Nothing**: [[arr1]] is at virtual 0x2000, beyond the bound 0x1000, so the [[sort]] emulation or the first [[lw]] gets a bound violation and the process is killed.

**(D)** **001234456678** only. (The digits of both sorted arrays interleave: 0, 0, 4, 6 from process 2 and 1–8 from process 1.)

**(E)**

| Exception | Process | a0 | a1 | a2 |
|---|---|---|---|---|
| ILLEGAL_INSTRUCTION | 1 | 0x2000 | 8 | 0 |
| TIMER_INTERRUPT | 1 | 0x2000 | 8 | can't tell |
| ILLEGAL_INSTRUCTION | 2 | 0x1000 | 4 | 0 |
| SYSTEM_CALL | 2 | 0x1000 | 4 | 0 |
| SYSTEM_CALL | 2 | 0x1004 | 3 | 0 |
| TIMER_INTERRUPT | 2 | can't tell | can't tell | can't tell |
| SYSTEM_CALL | 1 | 0x2000 | 8 | 1 |`,
  };

  def("l19-p7-c", pipe({ start: 1, rows: rows19(`
    IF  li li lw li add addi addi csrr mret addi
    DEC . li li lw li add NOP addi csrr mret
    EXE . . li li lw li NOP NOP addi csrr
    MEM . . . li li lw NOP NOP NOP addi
    WB  . . . . li li NOP NOP NOP NOP`) }));
  def("l19-p7-d", pipe({ start: 400, rows: rows19(`
    IF  mul addi addi csrr mret addi csrw addi addi
    DEC . mul NOP addi csrr mret addi NOP addi
    EXE . . NOP NOP addi csrr mret NOP NOP
    MEM . . . NOP NOP addi csrr mret NOP
    WB  . . . . NOP NOP addi csrr mret`) }));
  R["l19-p7"] = {
    statement: t`**(Fall 2023 quiz)** A RISC-V system with segmentation runs process A with base 0x20000 and bound 0x20000.

**(A) (2 points)** For virtual addresses i. 0x200 and ii. 0x21000: out of bounds (Yes/No), and the physical address (or N/A).

**(B) (4 points)** Which instructions of process A raise an exception?

~~~
//  process A code                  // kernel space
li a0, 0x40000                      toy_handler:
li a1, 0x20                             addi a4, a4, 1
lw a2, 0x0(a0)                          csrr a5, mepc
li a3, 0x200                            mret
loop:                                   addi a5, a5, 4
    add a2, a2, a1                      csrw mepc, a5
    addi a1, a1, -1                     ...
    addi a3, a3, 4
    sw a2, 0(a3)
    bnez a1, loop
addi a3, a3, -0x200
li a7, 0x13 // syscall number
mv a0, a3
ecall
...
~~~

The processor has full bypassing and annulment, and exceptions are handled **immediately**. The [[toy_handler]] always returns to the instruction right after the faulting one (ignore its actual code). [[mret]] behaves like a branch: its next PC is known in EXE, and branches are predicted not taken.

**(C) (5 points)** Fill in the pipeline from the first [[li]] (cycles 1–10).

**(D) (5 points)** Alyssa changes the [[add]] in the loop to [[mul]], which the OS emulates. The loop is in steady state; [[mul]] is fetched in cycle 400. Fill in cycles 400–408.`,
    solution: t`**(A)** i. **No**, 0x20000 + 0x200 = **0x20200**. ii. **Yes** (0x21000 ≥ 0x20000), **N/A**.

**(B)** **[[lw a2, 0x0(a0)]]** (0x40000 is out of bounds) and **[[ecall]]**.

**(C)** The [[lw]] faults in MEM in cycle 6 and is handled immediately: the instructions behind it are annulled and the handler is fetched from cycle 7.

@fig l19-p7-c

**(D)** [[mul]] is illegal; the exception is raised in DEC in cycle 401 and handled immediately, so the handler is fetched from cycle 402. [[mret]] resolves in EXE in 406, annulling the instructions behind it, and the loop resumes at the [[addi]] after the [[mul]] in 407.

@fig l19-p7-d`,
  };
  // ================================================================ L20 Synchronization
  R["l20-p1"] = {
    statement: t`P1 and P2 run concurrently. P1 runs section A then section B; P2 runs section C then section D (so A ⪯ B and C ⪯ D). Each process runs once (no loops). Add [[wait]] and [[signal]] calls, with initial values for your semaphores, using as few semaphores as possible and no unnecessary precedence constraints.

~~~
Process P1             Process P2
  ...Section A...        ...Section C...
  ...Section B...        ...Section D...
~~~

**(A)** B ⪯ C: P1 finishes before P2 begins.

**(B)** D ⪯ A or B ⪯ C: the two processes must not overlap, but may run in either order.

**(C)** A ⪯ D and C ⪯ B: both first sections finish before either second section begins.`,
    solution: t`**(A)** S = 0.

~~~
P1:  A;  B;  signal(S)          P2:  wait(S);  C;  D
~~~

**(B)** M = 1 (a mutual-exclusion lock).

~~~
P1:  wait(M);  A;  B;  signal(M)          P2:  wait(M);  C;  D;  signal(M)
~~~

**(C)** S = 0, T = 0.

~~~
P1:  A;  signal(S);  wait(T);  B          P2:  C;  signal(T);  wait(S);  D
~~~`,
  };

  R["l20-p2"] = {
    statement: t`Three processes share a processor and can use shared semaphores. They intend to print "HELLO". Execution may switch between them at any point.

~~~
Process 1                Process 2               Process 3
Loop1: print("H")        Loop2: print("L")       Loop3: print("O")
       print("E")               goto Loop2              goto Loop3
       goto Loop1
~~~

**(A)** With no semaphores, can the system print each of: LEHO, HLOE, LOL?

**(B)** A partial attempt to print "HELLO" exactly once is below. What does it print?

~~~
Semaphores: a = 1, b = 0, c = 0;
Process 1           Process 2           Process 3
loop_a:             loop_b:             loop_c:
  wait(a)             wait(b)             wait(c)
  print("H")          print("L")          print("O")
  print("E")          signal(c)           goto loop_c
  signal(b)           goto loop_b
  goto loop_a
~~~

**(C)** Add any missing [[wait(S)]] and [[signal(S)]] calls (S is a, b, or c) so that only "HELLO" can be printed, exactly once. Give new initial values if they change; semaphores cannot start negative.`,
    solution: t`**(A)** LEHO: **No** (E needs an H before it). HLOE: **Yes**. LOL: **Yes**.

**(B)** **HELO**: one L, then one O.

**(C)** Process 1 signals b twice; process 3 waits on c twice (the initial values stay a = 1, b = 0, c = 0):

~~~
Process 1           Process 2           Process 3
loop_a:             loop_b:             loop_c:
  wait(a)             wait(b)             wait(c)
  print("H")          print("L")          wait(c)
  print("E")          signal(c)           print("O")
  signal(b)           goto loop_b         goto loop_c
  signal(b)
  goto loop_a
~~~`,
  };

  R["l20-p3"] = {
    statement: t`Two processes share [[counter]] at address 0x100, which starts at 10:

~~~
Process A                     Process B
...                           ...
A1: lw x1, 0x100(x0)          B1: lw x1, 0x100(x0)
    addi x1, x1, 1                addi x1, x1, 2
A2: sw x1, 0x100(x0)          B2: sw x1, 0x100(x0)
...                           ...
~~~

**(A)** On a timesharing system, the loads and stores can run in six orders. Give the final counter for each: A1 A2 B1 B2; B1 A1 B2 A2; A1 B1 A2 B2; B1 A1 A2 B2; A1 B1 B2 A2; B1 B2 A1 A2.

Add the fewest semaphores (with initial values) and [[wait]]/[[signal]] calls that guarantee a final value, while allowing every order that gives it.

**(B)** The final counter must be 12.

**(C)** The final counter must not be 13.`,
    solution: t`**(A)**

| Order | counter |
|---|---|
| A1 A2 B1 B2 | 13 |
| B1 A1 B2 A2 | 11 |
| A1 B1 A2 B2 | 12 |
| B1 A1 A2 B2 | 12 |
| A1 B1 B2 A2 | 11 |
| B1 B2 A1 A2 | 13 |

**(B)** 12 needs B to read the old value (B1 before A2) and B to write last (A2 before B2). x = 0, y = 0:

~~~
A1;  addi;  wait(x);  A2;  signal(y)          B1;  signal(x);  addi;  wait(y);  B2
~~~

**(C)** 13 happens only when one process finishes before the other reads, so make each read come before the other's write. x = 0, y = 0:

~~~
A1;  signal(x);  addi;  wait(y);  A2          B1;  signal(y);  addi;  wait(x);  B2
~~~`,
  };

  R["l20-p4"] = {
    statement: t`Several production machines (each runs Producer) make pairs of entangled particles and put each pair into a 100-particle buffer, where a pair takes 2 locations. One packaging machine (Consumer) takes a pair from the buffer and ships it. The rules:

1. A producer may place a pair only if there are two free spaces.
2. A pair must be in consecutive locations (no particle of another producer between them).
3. The buffer capacity (100 particles, 50 pairs) must not be exceeded.
4. The packaging machine breaks if it finds the buffer empty; it may proceed only when there are at least two particles.

Add semaphores (with initial values), WAITs, and SIGNALs so the rules hold and there is no deadlock. Use as few semaphores as possible and no unnecessary precedence constraints.

~~~
Shared Memory: particle buffer[100];   // holds 100 particles

Producer                      Consumer
PLoop:                        CLoop:
   Produce pair P1, P2           Fetch P1 from buffer
   Place P1 in buffer            Fetch P2 from buffer
   Place P2 in buffer            Package and ship
   Go to PLoop                   Go to CLoop
~~~`,
    solution: t`P = 0 (pairs in the buffer, rule 4), S = 50 (free pair spaces, rules 1 and 3), M = 1 (mutual exclusion among producers, rule 2).

~~~
Producer                      Consumer
PLoop:                        CLoop:
   Produce pair P1, P2           WAIT(P)
   WAIT(S); WAIT(M)              Fetch P1 from buffer
   Place P1 in buffer            Fetch P2 from buffer
   Place P2 in buffer            SIGNAL(S)
   SIGNAL(M); SIGNAL(P)          Package and ship
   Go to PLoop                   Go to CLoop
~~~`,
  };

  def("l20-p5-stairs", svg(330, 140, [
    F.line([[20, 20], [110, 20], [110, 36], [130, 36], [130, 52], [150, 52], [150, 68], [250, 68], [250, 84], [270, 84], [270, 100], [290, 100], [290, 116], [320, 116]], { w: 2 }),
    F.t(40, 10, "Upper floor", { s: 11 }), F.t(160, 40, "SU", { s: 11 }), F.t(195, 80, "Landing", { s: 11 }), F.t(300, 84, "SL", { s: 11 }), F.t(280, 132, "Lower floor", { s: 11 }),
  ]));
  R["l20-p5"] = {
    statement: t`The MIT Safety Office wants semaphores to control stair traffic. Most connections between floors are two flights of stairs with a landing between them.

@fig l20-p5-stairs

Constraints: only 1 person at a time on each flight; at most 3 people on a landing; as few traffic constraints as possible; no deadlock (a concern with travel in both directions). Once on a flight, people keep going to their destination floor (no backing up), but may pause on the landing. The semaphores SU, L, and SL control the upper flight, the landing, and the lower flight. Give their initial values and add [[wait()]] and [[signal()]] calls. Many students run [[Down()]] and [[Up()]] at once.

~~~
semaphore SU = ____, SL = ____, L = ____;

Down() {                        Up() {
    Enter SU;                       Enter SL;
    Exit SU/enter landing;          Exit SL/enter landing;
    Exit landing/enter SL;          Exit landing/enter SU;
    Exit SL;                        Exit SU;
}                               }
~~~`,
    solution: t`SU = 1, SL = 1, L = 3.

~~~
Down() {                        Up() {
    wait(L)                         wait(L)
    wait(SU)                        wait(SL)
    Enter SU;                       Enter SL;
    Exit SU/enter landing;          Exit SL/enter landing;
    signal(SU)                      signal(SL)
    wait(SL)                        wait(SU)
    Exit landing/enter SL;          Exit landing/enter SU;
    signal(L)                       signal(L)
    Exit SL;                        Exit SU;
    signal(SL)                      signal(SU)
}                               }
~~~

Reserving a landing spot **before** taking the first flight prevents deadlock: nobody can be on a flight while waiting for a full landing.`,
  };

  R["l20-p6"] = {
    statement: t`**(A)** Semaphore S gives mutual exclusion for a shared buffer; no other semaphores are used. What is its initial value?

**(B)** Can each set of processes deadlock (Yes / No / Can't tell)? The last two are variants of the first.

~~~
Case 1: s1 = 1, s2 = 1, s3 = 1
P1:            P2:            P3:
wait(s1);      wait(s2);      wait(s1);
wait(s2);      wait(s3);      wait(s2);
print("1");    print("2");    wait(s3);
signal(s2);    signal(s3);    print("3");
signal(s1);    signal(s2);    signal(s3);
                              signal(s2);
                              signal(s1);

Case 2: s1 = 1, s2 = 1, s3 = 1 (P3 changed)
P1: as above   P2: as above   P3:
                              wait(s2);
                              wait(s3);
                              wait(s1);
                              print("3");
                              signal(s1);
                              signal(s3);
                              signal(s2);

Case 3: s1 = 2, s2 = 1, s3 = 1 (P3 as in case 2)
~~~`,
    solution: t`**(A)** **1**: at most one [[wait]] succeeds until a [[signal]].

**(B)** Case 1: **No**: every process takes the semaphores in the same global order (s1, s2, s3). Case 2: **Yes**: P1 holds s1 and waits for s2 while P3 holds s2 and waits for s1. Case 3: **No**: with s1 = 2 both [[wait(s1)]] calls succeed.`,
  };

  R["l20-p7"] = {
    statement: t`**(From a past quiz)** LearnScope grades exams in parallel by running several threads of [[gradeExams]]:

~~~
Shared Memory:
exams = [exam0, exam1, exam2, ... , exam99];
next_exam = 0;

gradeExams:
    exam = exams[next_exam]        // Get ungraded exam
    next_exam = next_exam + 1
    grade(exam)                    // Grade exam
    goto gradeExams
~~~

**(A)** Threads A and B run this with no synchronization. Is each possible? 1. A and B start grading the same exam. 2. A gets exam k+1 before B gets exam k. 3. An exam is skipped and never graded.

When [[gradeExams]] finishes an exam, it emails a score report to Silvina, who runs [[enterGrades]]: read a score report email, enter the grade, repeat. She wants at most 10 unread score reports and does not want to check email when there are none. Between 2 and 9 threads run [[gradeExams]].

**(B)** Add semaphores to enforce: 1. no two threads grade the same exam; 2. at most 10 unread score reports; 3. [[readScoreReportEmail()]] only when there is an unread report; 4. after all 100 exams are claimed, threads stop trying to grade; 5. no deadlock while exams remain; 6. as few semaphores as possible and no extra precedence constraints.

~~~
gradeExams:                     enterGrades:
    exam = exams[next_exam]         readScoreReportEmail()
    next_exam = next_exam + 1       enterGrade()
    grade(exam)                     goto enterGrades
    emailScoreReport(exam)
    goto gradeExams
~~~`,
    solution: t`**(A)** 1. **Possible**. 2. **Not possible**. 3. **Possible** (both threads read k, then both increment: k + 1 is skipped).

**(B)**

~~~
semaphore remainingExams = 100;
semaphore nextExamLock = 1;
semaphore emailSpaces = 10;
semaphore unreadEmails = 0;

gradeExams:                         enterGrades:
    wait(remainingExams)                wait(unreadEmails)
    wait(nextExamLock)                  readScoreReportEmail()
    exam = exams[next_exam]             signal(emailSpaces)
    next_exam = next_exam + 1           enterGrade()
    signal(nextExamLock)                goto enterGrades
    grade(exam)
    wait(emailSpaces)
    emailScoreReport(exam)
    signal(unreadEmails)
    goto gradeExams
~~~`,
  };
  // ================================================================ L21 Cache Coherence
  // Four cores with private caches on a bus, with the accesses each core makes.
  const cores = (lists, names = ["Core 1", "Core 2", "Core 3", "Core 4"], caches = ["Cache 1", "Cache 2", "Cache 3", "Cache 4"]) => {
    const out = [], w = 130, h = 18 + 16 * Math.max(...lists.map((l) => l.length));
    lists.forEach((l, i) => {
      const x = 10 + i * (w + 10);
      out.push(F.box(x + 10, 6, w - 20, 26, caches[i], { s: 12 }), F.box(x + 10, 34, w - 20, 22, names[i], { s: 12, b: true }));
      out.push(`<rect class="bx nofill" x="${x}" y="64" width="${w}" height="${h}"/>`);
      l.forEach((a, j) => out.push(F.t(x + w / 2, 80 + j * 16, a, { s: 12, m: true })));
    });
    return svg(10 + lists.length * (w + 10), 70 + h, out);
  };
  const busRow = (cols, rows) => `| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}`;

  R["l21-p1"] = {
    statement: t`Ben designs a snoopy, write-invalidate MSI protocol for write-back caches. P1 and P2 have private snoopy caches, both initially empty. The accesses:

~~~
I0 P2: read A
I1 P1: write A
I2 P2: read A
I3 P1: write A
I4 P2: read A
I5 P2: read B
I6 P2: read A
~~~

@fig q3-msi

**(A)** Blocks A and B do not conflict. Using MSI, give the bus transactions and the states of A and B in each cache after each access.

**(B)** With MESI instead, which bus transactions and cache states would differ?

**(C)** Describe a scenario where the E state of MESI removes a bus transaction.`,
    solution: t`**(A)**

${busRow(["Access", "Shared bus transactions", "P1: A", "P1: B", "P2: A", "P2: B"], [
  ["P2 reads A", "P2: BusRd(A)", "I", "I", "S", "I"], ["P1 writes A", "P1: BusRdX(A)", "M", "I", "I", "I"], ["P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S", "I", "S", "I"],
  ["P1 writes A", "P1: BusRdX(A)", "M", "I", "I", "I"], ["P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S", "I", "S", "I"], ["P2 reads B", "P2: BusRd(B)", "S", "I", "S", "S"], ["P2 reads A", "none", "S", "I", "S", "S"]])}

**(B)** After the first access, P2's A would be **E**; in the last two rows, P2's B would be **E**. The bus transactions are the same.

**(C)** If P2 then wrote B, no BusRdX(B) would be needed, because P2 already has B exclusively (E → M silently).`,
  };

  def("l21-p2-a", cores([["(1) LD A", "(2) ST A"], ["(3) LD B", "(4) ST B"], ["(5) LD C", "(6) ST C"], ["(7) LD D", "(8) ST D"]]));
  def("l21-p2-b", cores([["(1) LD A"], ["(2) LD A"], ["(3) LD A"], ["(4) LD A"]]));
  R["l21-p2"] = {
    statement: t`Compare the MSI and MESI protocols (diagrams in Problem 1 and in the Spring 2025 Quiz 3 problem).

**(A)** A four-core system has private caches kept coherent by a bus-based snoopy protocol. Each core's thread loads and then stores its own address (core 1 uses A, core 2 uses B, …), and the addresses are in different cache lines. The numbers give the global order; each access completes before the next begins. All caches start empty (I). Count each type of bus request (BusRd, BusRdX, BusWB) for MSI and for MESI.

@fig l21-p2-a

**(B)** Now each thread reads globally shared data, in this order. Ignore coherence responses. Count each type of bus request for MSI and MESI.

@fig l21-p2-b`,
    solution: t`**(A)**

${busRow(["Protocol", "# BusRd", "# BusRdX", "# BusWB"], [["MSI", "4", "4", "0"], ["MESI", "4", "0", "0"]])}

With MESI each load finds no other sharer and goes to E, so each store is a silent E → M.

**(B)**

${busRow(["Protocol", "# BusRd", "# BusRdX", "# BusWB"], [["MSI", "4", "0", "0"], ["MESI", "4", "0", "0"]])}`,
  };

  def("l21-p3-sys", svg(560, 150, [
    F.box(20, 110, 520, 26, "Bus", { s: 12 }), F.box(220, 4, 120, 26, "Main Memory", { s: 12 }), F.line([[280, 30], [280, 110]]),
    ...["Core A", "Core B", "Core C", "Core D"].map((n, i) => { const x = 30 + i * 130; return F.box(x, 40, 110, 22, n, { s: 12, b: true }) + F.box(x, 64, 110, 22, "Cache", { s: 12 }) + F.line([[x + 55, 86], [x + 55, 110]]); }),
  ]));
  def("l21-p3-a", cores([["(1) lw a1, pop_A", "(5) sw a1, pop_A"], ["(2) lw a1, pop_B", "(6) sw a1, pop_B"], ["(3) lw a1, pop_C", "(7) sw a1, pop_C"], ["(4) lw a1, pop_D", "(8) sw a1, pop_D"]], ["Core A", "Core B", "Core C", "Core D"], ["Cache", "Cache", "Cache", "Cache"]));
  def("l21-p3-b", cores([["(1) lw a2, sum", "(2) sw a2, sum"], ["(3) lw a2, sum", "(7) sw a2, sum"], ["(4) lw a2, sum", "(5) sw a2, sum"], ["(6) lw a2, sum", "(8) sw a2, sum"]], ["Core A", "Core B", "Core C", "Core D"], ["Cache", "Cache", "Cache", "Cache"]));
  R["l21-p3"] = {
    statement: t`**(Fall 2023 Quiz 3)** Four domains each run one core of a four-core system; the private caches are kept coherent with a snoopy, write-invalidate MSI protocol.

@fig l21-p3-sys

**(A)** Each core updates its own population count:

~~~
call pop_count      // counts the additional population of the area
lw a1, <pop_label>  // loads the previous population
add a1, a1, a0      // calculates a sum
sw a1, <pop_label>  // stores the updated population
~~~

The memory accesses interleave in this order:

@fig l21-p3-a

i. (2 points) The locations are all different, so look only at core A. Give the bus transactions of each access (N/A if none, in order if several) and the state of pop_A's line after each access.

ii. (2 points) Repeat i. for a MESI protocol.

iii. (3 points) For each protocol, count each type of bus request across all cores.

**(B)** Each core then updates the shared global count [[sum]]:

~~~
lw a2, sum          // gets the current global count
add a2, a2, a0      // updates the population
sw a2, sum          // stores the updated population
~~~

The accesses interleave in this order:

@fig l21-p3-b

i. (5 points) With MSI, give the bus transactions of each access and the state of [[sum]]'s line in each cache afterwards.

ii. (3 points) With MESI instead, how many bus transactions of each type are there (only for [[sum]])?

**(C) (3 points)** Two processors could read [[sum]] at the same time and lose an update. Add semaphores (with initial values) so the final [[sum]] is correct, while blocking as few instructions as possible.`,
    solution: t`**(A)** i. [[lw]]: BusRd → pop_A: S. [[sw]]: BusRdX → pop_A: M.

ii. [[lw]]: BusRd → pop_A: **E**. [[sw]]: N/A (silent) → pop_A: M.

iii.

${busRow(["Protocol", "# BusRd", "# BusRdX", "# BusWB"], [["MSI", "4", "4", "0"], ["MESI", "4", "0", "0"]])}

**(B)** i.

${busRow(["Access", "Bus transactions", "A", "B", "C", "D"], [
  ["Core A: lw", "BusRd", "S", "I", "I", "I"], ["Core A: sw", "BusRdX", "M", "I", "I", "I"], ["Core B: lw", "BusRd, BusWB", "S", "S", "I", "I"], ["Core C: lw", "BusRd", "S", "S", "S", "I"],
  ["Core C: sw", "BusRdX", "I", "I", "M", "I"], ["Core D: lw", "BusRd, BusWB", "I", "I", "S", "S"], ["Core B: sw", "BusRdX", "I", "M", "I", "I"], ["Core D: sw", "BusRdX, BusWB", "I", "I", "I", "M"]])}

ii.

${busRow(["Protocol", "# BusRd", "# BusRdX", "# BusWB"], [["MSI", "4", "4", "3"], ["MESI", "4", "3", "3"]])}

Only core A's first read finds no sharers (E), so its store needs no BusRdX.

**(C)** [[sum_sem = 1]]; put [[wait(sum_sem)]] right before [[lw a2, sum]] and [[signal(sum_sem)]] right after [[sw a2, sum]]. The population update before it needs no lock.`,
  };

  R["l21-p4"] = {
    statement: t`A multicore processor runs one thread per core; the threads share memory (each has its own stack). The processor has an atomic instruction [[swap]]; the coherence protocol guarantees that no other [[swap]] accesses the same location at the same time:

~~~
swap rs1, literal, rd
  PC <= PC + 4
  EA <= Reg[rs1] + literal
  TMP     <= Mem[EA]      // atomic with following line
  Mem[EA] <= Reg[rd]      // atomic with preceding line
  Reg[rd] <= TMP
~~~

[[swap]] can implement a lock (a binary semaphore):

~~~
      li x1, 0           // WAIT operation on lock
loop: swap x0, lock, x1
      beqz x1, loop
      ... critical section ...
      li x1, 1           // SIGNAL operation on lock
      sw x1, lock(x0)
~~~

Using these pieces, write general [[Wait(s)]] and [[Signal(s)]] for a counting semaphore at shared location s. They must work when different cores call them at the same time.`,
    solution: t`~~~
Wait(s):
again: li x1, 0          // lock mutex
loop:  swap x0, lock, x1
       beqz x1, loop
       lw x1, s(x0)
       bnez x1, gotit
       li x1, 1          // unlock mutex
       sw x1, lock(x0)
       beqz x0, again    // repeat
gotit: addi x1, x1, -1
       sw x1, s(x0)
       li x1, 1          // unlock mutex
       sw x1, lock(x0)

Signal(s):
       li x1, 0          // lock mutex
loop:  swap x0, lock, x1
       beqz x1, loop
       lw x1, s(x0)
       addi x1, x1, 1
       sw x1, s(x0)
       li x1, 1          // unlock mutex
       sw x1, lock(x0)
~~~

The lock makes each read-modify-write of s atomic. [[Wait]] releases the lock while s is 0 so that a [[Signal]] can get in.`,
  };

  def("l21-p5-nets", svg(560, 150, [
    F.box(10, 10, 240, 24, "Shared memory", { s: 11 }), F.line([[130, 34], [130, 54]]), F.box(10, 54, 240, 18, "Bus", { s: 11 }),
    ...[0, 1, 2, 3].map((i) => F.line([[40 + i * 60, 72], [40 + i * 60, 92]]) + F.box(20 + i * 60, 92, 40, 24, "core", { s: 10 })),
    F.t(130, 138, "(A) bus", { s: 11 }),
    `<circle class="ln" cx="420" cy="70" r="50"/>`, ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI * 2 * i) / 6; return `<circle class="bx" cx="${r1(420 + 50 * Math.cos(a))}" cy="${r1(70 + 50 * Math.sin(a))}" r="11"/>`; }),
    F.t(420, 138, "(B) unidirectional ring", { s: 11 }),
  ]));
  R["l21-p5"] = {
    statement: t`Snoopy protocols need broadcast. They usually use a bus, which carries one message at a time to all nodes.

@fig l21-p5-nets

**(A)** Ben designs a bus-based snoopy protocol. 1/5 of instructions access memory; a memory operation misses in the cache with probability 1/4; each miss needs two bus messages (request and acknowledgment). So each core makes $\frac15\cdot\frac14\cdot2=\frac1{10}$ messages per instruction. Every bus message takes one cycle. How many cores can the bus support (counting only its message capacity)?

**(B)** For a larger system, Ben uses a unidirectional ring: the requesting core sends the request around the ring, and each node forwards it or replaces it with its response. Each core can send or forward one message per cycle. At how many cores does the ring saturate (one more core would delay messages)?`,
    solution: t`**(A)** The bus carries 1 message per cycle and each core makes 1/10 message per cycle: $N/10=1$, so **10 cores**.

**(B)** The ring carries $N$ messages per cycle (one per core). A request travels the whole ring: $N$ hops. Each core starts a request every 20 cycles, so the load is $N\cdot N/20$ hops per cycle; $N^2/20=N$ gives **20 cores**.`,
  };
  // ================================================================ L22 Parallel Processing
  R["l22-p1"] = {
    statement: t`All arrays are stored in row-major order. Reorder each loop nest for the best data locality.

~~~
(A)
for i in range(0, N):
  for j in range(0, N):
    for k in range(0, N):
      C[k][i] += A[k][j] * B[j][i]

(B)
for i in range(0, N):
  for j in range(0, M):
    C[j][i] = A[i][j] + B[j][i]

(C)
for i in range(0, N):
  for j in range(0, N):
    for k in range(0, N):
      for m in range(0, N):
        A[i][j][m] += B[m][i][k] * C[j][m][i]
~~~`,
    solution: t`**(A)** Order **k, j, i**:

~~~
for k in range(0, N):
  for j in range(0, N):
    for i in range(0, N):
      C[k][i] += A[k][j] * B[j][i]
~~~

The original reads all three arrays column by column. With i innermost, C, A, and B are all read along rows.

**(B)** Order **j, i**: it reads B and C row by row and gives up locality only on A.

**(C)** Order **j, m, i, k**. A and C use the same indices in different orders, so both cannot be good. B and C both put m before i, so iterate m before i; j comes before m in A and C, so iterate j first; k is last in B, so it goes innermost.`,
  };

  R["l22-p2"] = {
    statement: t`~~~
sum = 0
for j in range(0, 32):
  for i in range(0, 32):
    sum += A[i][j]
~~~

The program runs with a direct-mapped data cache of 64 words and 4-word blocks (separate from the instruction cache).

**(A)** How many data cache misses are there?

**(B)** The loops are swapped (i outer, j inner). How many misses now?

~~~
sum = 0
for i in range(0, 32):
  for j in range(0, 32):
    for k in range(0, 32):
      sum += A[i][j] * B[j][k]
~~~

**(C)** This program runs on a 2-way set-associative data cache of 128 words with 4-word blocks and LRU replacement. How many misses are there in accesses to A and B?`,
    solution: t`**(A)** **1024**: walking down a column, each block brings 3 neighbors from other columns, and the whole column overwrites the cache before they are used.

**(B)** **256**: row order, one miss per 4-word block: $32\cdot32/4$.

**(C)** **8448**. A[i][j] stays cached for the 32 iterations of k, and its block also serves the next 3 values of j: 1 miss per 128 accesses, $32768/128=256$. B is read sequentially, 1 miss per 4 accesses, and it does not fit in the cache, so each i repeats the misses: $32768/4=8192$. Total $256+8192=8448$.`,
  };

  R["l22-p3"] = {
    statement: t`**(A)** Tile these loops with tile size $T$:

~~~
for i in range(0, N):
  for j in range(0, N):
    for k in range(0, N):
      for m in range(0, N):
        A[i][m] += B[i][j] * C[j][k] * D[k][m]
~~~

**(B)** For each new inner loop introduced by tiling (mm innermost, then kk, jj, ii), how many elements of each array (A, B, C, D) does it access?

**(C)** What cache size would prevent the most cache misses within the inner loops?`,
    solution: t`**(A)**

~~~
for i in range(0, N, T):
  for j in range(0, N, T):
    for k in range(0, N, T):
      for m in range(0, N, T):
        for ii in range(i, i + T):
          for jj in range(j, j + T):
            for kk in range(k, k + T):
              for mm in range(m, m + T):
                A[ii][mm] += B[ii][jj] * C[jj][kk] * D[kk][mm]
~~~

**(B)**

| Loop | A | B | C | D |
|---|---|---|---|---|
| mm | $T$ | 1 | 1 | $T$ |
| kk | $T$ | 1 | $T$ | $T^2$ |
| jj | $T$ | $T$ | $T^2$ | $T^2$ |
| ii | $T^2$ | $T^2$ | $T^2$ | $T^2$ |

**(C)** **$4T^2$**: a tile uses $T^2$ elements of each of the four arrays, and all are reused.`,
  };

  R["l22-p4"] = {
    statement: t`~~~
// arr is an 1024-element array of ints
int sum = 0;
for (int i = 0; i < 1024; i++) {
    sum += arr[i];
}
~~~

**(A)** Unroll the loop by a factor of 4.

**(B)** Translated directly to RISC-V, how many times is a branch executed in the original code, and in the unrolled code?

**(C)** Now the array has 1027 elements ([[i < 1027]]). Unroll by 4.

**(D)** For each, does unrolling increase, not change, or decrease it: code size; number of instructions executed; readability; instruction cache misses; data cache misses; values stored in memory?

~~~
// A and B are 1024-element arrays of 32-bit ints
int sum = 0;
for (int i = 0; i < 1024; i++) {
    sum += A[i] * B[i];
}
~~~

**(E)** Unroll this loop by 4.

**(F)** A SIMD instruction [[dot_vec4]] takes two array addresses, multiplies four 32-bit ints pairwise, and sums the products. Rewrite the loop with it.`,
    solution: t`**(A)**

~~~
for (int i = 0; i < 1024; i += 4) {
    sum += arr[i];
    sum += arr[i+1];
    sum += arr[i+2];
    sum += arr[i+3];
}
~~~

**(B)** Original: **1024**. Unrolled: **256**.

**(C)** The same unrolled loop up to 1024, then the three left-over elements:

~~~
for (int i = 0; i < 1024; i += 4) { ...same body... }
sum += arr[1024];
sum += arr[1025];
sum += arr[1026];
~~~

**(D)** Code size: **increase**. Instructions executed: **decrease** (fewer branches and counter updates). Readability: **decrease**. Instruction cache misses: **increase** (larger code). Data cache misses: **no change** (same data in the same order). Values stored in memory: **no change** if the iterations reuse the same registers (with large unrolling, registers can spill, which increases it).

**(E)**

~~~
for (int i = 0; i < 1024; i += 4) {
    sum += A[i] * B[i];
    sum += A[i+1] * B[i+1];
    sum += A[i+2] * B[i+2];
    sum += A[i+3] * B[i+3];
}
~~~

**(F)**

~~~
for (int i = 0; i < 1024; i += 4) {
    sum += dot_vec4(&A[i], &B[i]);
}
~~~`,
  };

  R["l22-p5"] = {
    statement: t`~~~
// N = 64
for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++)
        for (int k = 0; k < N; k++)
            C[i][j] += A[i][k] * B[k][j];
~~~

**(A)** The loop is multithreaded with 8 threads using [[#pragma omp parallel for]], with the iterations of i split statically into 8 even chunks. What loop does thread t run?

**(B)** What is the largest number of threads this can use and still gain from parallelism? Is there another way to use more threads?

**(C)** What do the threads share? Does it cause problems?

The loops are reordered to k, j, i (with [[C[i][j] += A[i][k] * B[k][j]]] innermost).

**(D)** With 8 threads splitting the iterations of k, what loop does thread t run?

**(E)** What do these threads share? Does it cause problems?`,
    solution: t`**(A)**

~~~
for (int i = t*(N/8); i < (t+1)*(N/8); i++)
    for (int j = 0; j < N; j++)
        for (int k = 0; k < N; k++)
            C[i][j] += A[i][k] * B[k][j];
~~~

**(B)** **64** threads (one per value of i). Splitting the inner loops as well would allow more.

**(C)** They read the same parts of B. That is fine: B is only read, so there are no races.

**(D)**

~~~
for (int k = t*(N/8); k < (t+1)*(N/8); k++)
    for (int j = 0; j < N; j++)
        for (int i = 0; i < N; i++)
            C[i][j] += A[i][k] * B[k][j];
~~~

**(E)** They share C, and now several threads update the same C[i][j]. The update is a read ([[temp = C[i][j] + A[i][k]*B[k][j]]]) and a write ([[C[i][j] = temp]]); if two threads read before either writes, one update is lost.`,
  };

  R["l22-p6"] = {
    statement: t`**(Fall 2023 Quiz 3)** Linda sums all elements of a 64×64 matrix M stored in row-major order; [[sum]] is in shared memory.

~~~
Program 1                          Program 2
int sum = 0;                       int sum = 0;
for (int j = 0; j < 64; j++)       for (int i = 0; i < 64; i++)
  for (int i = 0; i < 64; i++)       for (int j = 0; j < 64; j++)
    sum += M[i][j];                    sum += M[i][j];
~~~

Each runs with a direct-mapped data cache of 64 words and 8-word blocks (separate from the instruction cache).

**(A) (3 points)** Which program has fewer data cache misses? Why?

**(B) (2 points)** How many data cache misses does that program have?

**(C) (4 points)** Unroll the inner loop of Program 1 by 4.

**(D) (3 points)** Program 2 runs on a multithreaded processor with 8 threads. What do the threads share? Does it cause problems?`,
    solution: t`**(A)** **Program 2**: a block holds 8 consecutive elements of one row, and Program 2 walks along rows, so only 1 access in 8 misses.

**(B)** $64\cdot64/8=$ **512**.

**(C)**

~~~
int sum = 0;
for (int j = 0; j < 64; j++) {
  for (int i = 0; i < 64; i += 4) {
    sum += M[i][j];
    sum += M[i+1][j];
    sum += M[i+2][j];
    sum += M[i+3][j];
  }
}
~~~

**(D)** All threads share [[sum]]. Without a semaphore around the update, updates can be lost.`,
  };
})(typeof window !== "undefined" ? window : globalThis);
