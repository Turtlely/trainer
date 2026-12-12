// Real 6.191 Quiz 3 problems: the practice Quiz 3 exams from Spring 2025, Fall 2025, and Spring 2026
// (6191.mit.edu/fall26/resources/quizzes). Text and redrawn figures are in js/real-6191-q3.js under
// each problem's "img" key. Numeric parts are graded against the official answers; text parts
// (Yes/No, a letter, cache states) use "accept" (see partToks in app.js). Code and diagrams are
// self-checked against the official solution.
(function (root) {
  const t = String.raw;
  const P = [];
  const TERM = { sp25: "Spring 2025", fa25: "Fall 2025", sp26: "Spring 2026" };
  const part = (q, answer) => ({ q, answer });
  const txt = (q, answer, hint = "text", more = []) => ({ q, answer, accept: [answer, ...more], hint });
  const yn = (q, v) => txt(q, v ? "Yes" : "No", "Yes or No");
  // Cache states in a fixed order, for example "S I I S".
  const st = (q, answer) => ({ q, answer, accept: [answer], hint: "e.g. S I I S", ordered: true });
  const bus = (q, answer) => txt(q, answer, "e.g. P1: BusRd(A)", answer === "none" ? ["--", "no", "nothing"] : []);
  const quiz = (id, term, n, lec, title, topics, parts, note = "") => P.push({
    id, lec, title: `${title} (${TERM[term]} Q3 P${n})`, diff: "Hard", topics, parts,
    real: "quiz", source: `${TERM[term]} Quiz 3, Problem ${n}`, img: `q3${term}-p${n}`,
    statement: note, hints: [], solution: "",
  });
  // Rows of a coherence table: [label, bus, states...]
  const cohParts = (rows, pre, cols) => rows.flatMap(([lab, b, s]) => [bus(`${pre}${lab}: bus transactions`, b), st(`${pre}${lab}: states (${cols})`, s)]);

  // ================================================================ Spring 2025
  quiz(1701, "sp25", 1, 16, "Two processes: segmentation, timer interrupts, and emulation", ["Operating Systems", "Exceptions", "Segmentation"], [
    yn("(A) A: [[lw a0, 0(t0)]] segfaults?", false), yn("(A) A: [[lw a1, 0x150(t0)]] segfaults?", true), yn("(A) A: [[sw a1, 0x190(x0)]] segfaults?", false),
    yn("(A) B: [[lw a1, 0(t0)]] segfaults (in some iteration)?", true), yn("(A) B: [[sw t0, 0x700(x0)]] segfaults?", true),
    part("(B) Process B: t0", "0x50"), part("(B) Process B: t1", "0x300"), part("(B) Process B: pc", "0x8"), part("(B) Process A: pc", "0"),
    txt("(B) Process the OS returns to (A or B)", "A", "A or B"),
    part("(C) Address of the first instruction that raises an exception in A", "0xC"),
    txt("(C) Cause", "Unsupported Instruction", "Page Fault / Unsupported Instruction / Division By Zero", ["unsupported"]),
    part("(D) t0", "0x100"), part("(D) t1", "0x200"), part("(D) a0", "1"), part("(D) a1", "0"), part("(D) pc", "0x10"),
  ], "The boxes grade parts A–D. Draw the mode diagram of part E on paper.");
  quiz(1702, "sp25", 2, 17, "Page table sizes, page faults with LRU, and a TLB", ["Virtual Memory", "Page Tables", "TLB"], [
    part("(A) PTE size (bits)", "14"), part("(A) Number of entries", "2^11"), part("(B) Fraction that can be resident", "1"),
    txt("(C) PTE width (a–e)", "c", "a letter"), txt("(C) Number of entries (a–e)", "a", "a letter"),
    yn("(D) 0x2FC: page fault?", true), part("(D) 0x2FC: physical address", "0xA22FC"),
    yn("(D) 0x1C5C: page fault?", false), part("(D) 0x1C5C: physical address", "0xDCC5C"),
    yn("(D) 0x300: page fault?", false), part("(D) 0x300: physical address", "0xA2300"),
    part("(D) Store address: VPN", "0x6"), yn("(D) Store: page fault?", true), part("(D) Store: physical address", "0xE5958"),
    part("(E) VPN written back to disk", "0x5"), part("(E) Its PPN", "0xA2"),
    part("(F) Unique VPNs with 2^8-byte pages", "4"), part("(F) Unique VPNs with 2^16-byte pages", "1"),
    yn("(G) 0xF0A0: TLB hit?", true), part("(G) 0xF0A0: physical address", "0x100A0"),
    part("(G) Data address", "0x3008"), yn("(G) Data: TLB hit?", false), yn("(G) Data: page fault?", true), part("(G) Data: physical address", "0xB9008"),
  ]);
  quiz(1703, "sp25", 3, 19, "Exception (mis)handler for mul emulation", ["Exceptions", "Pipeline Diagrams", "Emulation"], [
    part("(A) Cycle in which the handler's [[csrw]] enters IF", "106"),
    part("(C) Cycle in which [[csrw]] enters IF again", "207"),
    txt("(D) The one instruction to add", "addi a2, a2, 4", "an instruction"),
    txt("(E) How many times is the handler called?", "Twice", "infinite / once / twice / ...", ["2", "two"]),
  ], "Fill in the pipeline diagrams on paper. The boxes grade the key cycles and parts D and E. You can also write the fix of part D in the code editor and run it on a RISC-V simulator.");
  quiz(1704, "sp25", 4, 20, "E-commerce synchronization with a QA thread", ["Synchronization", "Semaphores"], [
    txt("(A1) Exceeding 500 products: Possible or Not Possible", "Possible", "Possible / Not Possible"),
    txt("(A2) Buying a nonexistent product: Possible or Not Possible", "Possible", "Possible / Not Possible"),
    part("(B) Initial value of the capacity semaphore", "500"),
    part("(B) How many times does QA wait before [[inspect_10()]]?", "10"),
  ], "Write the semaphore code of part B in the code editor and run its tests.");
  quiz(1705, "sp25", 5, 21, "MSI and MESI traces for two blocks", ["Cache Coherence", "MSI", "MESI"], [
    ...cohParts([["I0 P1 reads A", "P1: BusRd(A)", "S I I I"], ["I1 P2 reads B", "P2: BusRd(B)", "S I I S"], ["I2 P1 writes A", "P1: BusRdX(A)", "M I I S"], ["I3 P1 writes B", "P1: BusRdX(B)", "M M I I"],
      ["I4 P2 writes B", "P2: BusRdX(B); P1: BusWB(B)", "M I I M"], ["I5 P1 reads B", "P1: BusRd(B); P2: BusWB(B)", "M S I S"], ["I6 P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S S S S"]], "(A) MSI ", "P1:A P1:B P2:A P2:B"),
    ...cohParts([["I0 P1 reads A", "P1: BusRd(A)", "E I I I"], ["I1 P2 reads B", "P2: BusRd(B)", "E I I E"], ["I2 P1 writes A", "none", "M I I E"], ["I3 P1 writes B", "P1: BusRdX(B)", "M M I I"],
      ["I4 P2 writes B", "P2: BusRdX(B); P1: BusWB(B)", "M I I M"], ["I5 P1 reads B", "P1: BusRd(B); P2: BusWB(B)", "M S I S"], ["I6 P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S S S S"]], "(B) MESI ", "P1:A P1:B P2:A P2:B"),
  ], "Write states as four letters in the order P1:A P1:B P2:A P2:B, for example \"S I I S\". Write bus transactions like \"P2: BusRdX(B); P1: BusWB(B)\", or none.");

  // ================================================================ Fall 2025
  quiz(1711, "fa25", 1, 16, "Processes, system calls, a timeline, and ecall in the pipeline", ["Operating Systems", "Exceptions", "Pipeline Diagrams"], [
    part("(A) Physical address of [[slli]]", "0x10C"), part("(A) Physical address of the string", "0x250"),
    txt("(B) [[lw a3, 0x50(a3)]] in A", "Memory Fault", "exception or None", ["memory"]), txt("(B) [[lw a3, 0x50(zero)]] in A", "None", "exception or None"),
    txt("(B) [[div a7, a3, a1]] in A", "Illegal Instruction", "exception or None", ["illegal"]), txt("(B) [[addi a0, a0, 1]] in A", "None", "exception or None"),
    txt("(C) 26 ms: process", "B", "A or B"), part("(C) 26 ms: a0", "0x50"), part("(C) 26 ms: a7", "0"),
    txt("(C) 30 ms: process", "B", "A or B"), txt("(C) 30 ms: completed instruction", "ecall", "an instruction"), part("(C) 30 ms: a7", "0x1B"),
    txt("(C) 50 ms: process", "A", "A or B"), txt("(C) 50 ms: completed instruction", "addi a0, a0, 1", "an instruction"), part("(C) 50 ms: a0", "1"), part("(C) 50 ms: a7", "0"),
    txt("(D) Possible errors (letters)", "a b d", "e.g. a c"),
    part("(E) Cycle in which [[csrw]] is fetched", "104"), txt("(E) Instruction fetched in cycle 109", "bneq", "an instruction"),
  ], "Fill in the pipeline diagram of part E on paper. The boxes grade its key cycles.");
  quiz(1712, "fa25", 2, 18, "Two-level page tables for a web server", ["Virtual Memory", "Multi-Level Page Tables"], [
    part("(A) Entries in one L1 table", "256"), part("(A) Entries in one L2 table", "4096"), part("(A) Size of one entry (bytes)", "2"),
    part("(A) Size of one L1 table (bytes)", "512"), part("(A) Size of one L2 table (bytes)", "8192"),
    part("(B) Pages for one L1 table", "1"), part("(B) Pages for one L2 table", "2"),
    part("(C) Number of L2 tables", "8"), part("(D) Page-table memory (KB)", "68"),
    part("(E) L2 tables in the best layout", "1"), part("(E) Page-table memory in the best layout (KB)", "12"),
  ], "Propose the new layout of part E on paper.");
  quiz(1713, "fa25", 3, 20, "Coffee shop synchronization", ["Synchronization", "Semaphores", "Race Conditions"], [
    txt("(A1) Final score 5 after ratings 1 and 3", "Not Possible", "Possible / Not Possible"),
    txt("(A2) Final score 4 after ratings 2, 4, 1", "Possible", "Possible / Not Possible"),
    txt("(A3) Two baristas collide at the espresso machine", "Possible", "Possible / Not Possible"),
    part("(B) Initial value of the counter-slots semaphore", "12"), part("(B) Initial value of the drinks-ready semaphore", "0"),
  ], "Write the semaphore code of part B in the code editor and run its tests.");
  quiz(1714, "fa25", 4, 21, "Buggy MSI protocols: stale data and hit ratio", ["Cache Coherence", "MSI"], [
    ...cohParts([["I0 P1 writes A", "P1: BusRd(A)", "M I"], ["I1 P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "S S"], ["I2 P2 writes A", "P2: BusRdX(A)", "I M"],
      ["I3 P1 writes A", "P1: BusRd(A); P2: BusWB(A)", "M S"], ["I4 P2 reads A", "none", "M S"], ["I5 P1 reads A", "none", "M S"]], "(A) ", "P1 P2"),
    yn("(A) Some loads return stale data?", true), txt("(A) Affected accesses", "I4", "e.g. I2 I3, or NONE"),
    txt("(A) Hit ratio: Lower, Higher, or No difference", "Higher", "Lower / Higher / No difference"), txt("(A) Accesses whose hit/miss changed", "I4", "e.g. I2, or NONE"),
    ...cohParts([["I0 P1 writes A", "P1: BusRdX(A)", "M I"], ["I1 P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "I S"], ["I2 P2 writes A", "P2: BusRdX(A)", "I M"],
      ["I3 P1 writes A", "P1: BusRdX(A); P2: BusWB(A)", "M I"], ["I4 P2 reads A", "P2: BusRd(A); P1: BusWB(A)", "I S"], ["I5 P1 reads A", "P1: BusRd(A)", "S S"]], "(B) ", "P1 P2"),
    yn("(B) Some loads return stale data?", false),
    txt("(B) Hit ratio: Lower, Higher, or No difference", "Lower", "Lower / Higher / No difference"), txt("(B) Accesses whose hit/miss changed", "I5", "e.g. I2, or NONE"),
  ], "Write states as two letters in the order P1 P2, for example \"M I\". Write bus transactions like \"P2: BusRd(A); P1: BusWB(A)\", or none.");
  quiz(1715, "fa25", 5, 22, "Vector-matrix product: loop order, tiling, and conflicts", ["Data Locality", "Tiling", "Caches"], [
    txt("(A) Better version (1 or 2)", "1", "1 or 2"), part("(B) Tile size t", "4"),
    txt("(B) Tile shape", "More columns", "same / more columns / more rows", ["columns"]),
    part("(C) Largest tile size without capacity misses", "6"),
    txt("(D) Set 0: arrays", "A", "e.g. B, C or None"), txt("(D) Set 2: arrays", "B C", "e.g. B, C or None"),
    txt("(D) Sets with likely conflict misses", "2", "set numbers"),
    txt("(D) Pattern changes for (i_t, j_t, or both)", "i_t j_t", "e.g. j_t", ["both"]),
  ], "Write the tiled loop of part B in the code editor and run its tests.");

  // ================================================================ Spring 2026
  quiz(1721, "sp26", 1, 17, "Two processes, a 2-entry TLB, and context switches", ["Virtual Memory", "TLB", "Context Switch"], [
    part("(A) x3", "111"), part("(A) x4", "333"), txt("(A) TLB (VPN→PPN pairs)", "0x10 0x3 0x20 0x5", "e.g. 0x10 0x3, 0x20 0x5"),
    part("(B) x3", "444"), txt("(B) TLB (VPN→PPN pairs)", "0x10 0x9 0x20 0x6", "e.g. 0x10 0x3, 0x20 0x5"),
    txt("(C) State to save (numbers)", "1 3", "e.g. 2 4"),
    part("(D) x4", "444"), txt("(D) x5", "CAN'T TELL", "a number or CAN'T TELL"), txt("(D) Final TLB (VPN→PPN pairs)", "0x10 0x9 0x12 0x4", "e.g. 0x10 0x3, 0x20 0x5"),
    part("(E) Virtual address", "0x1000"), part("(E) Wrong physical address", "0x300"), part("(E) Correct physical address", "0x900"),
    yn("(F) Still correct?", true), part("(F) Misses that become hits", "0"),
  ], "For TLB contents, list the VPN→PPN pairs, for example \"0x10 0x3, 0x20 0x5\".");
  quiz(1722, "sp26", 2, 18, "Page faults with LRU, a direct-mapped TLB, and a two-level table", ["Virtual Memory", "TLB", "Multi-Level Page Tables"], [
    part("(A) PTE size (bits)", "12"), part("(A) Number of entries", "2^16"),
    yn("(B) 0x10000: page fault?", false), part("(B) 0x10000: physical address", "0x9A0000"),
    yn("(B) 0x3FFA0: page fault?", true), part("(B) 0x3FFA0: physical address", "0x17FFA0"),
    yn("(B) 0x5303C: page fault?", true), part("(B) 0x5303C: physical address", "0x10303C"),
    part("(B) 0x3FFA4: physical address", "0x17FFA4"), part("(B) Load: physical address", "0x277898"),
    txt("(C) Evicted VPNs", "0x0 0x4", "e.g. 0x2 0x6"), part("(C) PPN written back to disk", "0x10"),
    part("(D) TLB index 1 after the code: VPN", "0x5"), part("(D) TLB index 3 after the code: VPN", "0x3"),
    part("(E) 0x124400 → physical address", "0x94400"), txt("(E) 0x55374 → physical address", "PAGE FAULT", "an address or PAGE FAULT"), part("(E) 0x73899 → physical address", "0x83899"),
  ]);
  quiz(1723, "sp26", 3, 19, "Emulating misaligned loads in the OS", ["Exceptions", "Emulation", "Instruction Encoding"], [
    yn("(A) Is Alice correct?", true),
    txt("(B) Expression for rd", "(inst >> 7) & 0x1F", "C expression", ["(inst >> 7) & 0x01F", "(inst >> 7) & 31", "(inst >> 7) & 0b11111"]),
    txt("(B) Expression for rs1", "(inst >> 15) & 0x1F", "C expression", ["(inst >> 15) & 0x01F", "(inst >> 15) & 31", "(inst >> 15) & 0b11111"]),
    txt("(B) New pc", "curProc->pc + 4", "C expression"),
  ], "Fill in the handler of parts B and C in the code editor and run its tests.");
  quiz(1724, "sp26", 4, 20, "Kernel Coaster: deadlock and a car/passenger protocol", ["Synchronization", "Semaphores", "Deadlock"], [
    txt("(A) What goes wrong", "deadlock", "one word"),
    txt("(B) Lines changed in safety_check_2", "1 2", "line numbers"),
    part("(C) Initial value of the platform semaphore", "1"), part("(C) How many times does a car signal can_board?", "4"),
  ], "Write the fix of part B and the coaster code of part C in the code editor and run their tests.");
  quiz(1725, "sp26", 5, 21, "MESI with delayed invalidations", ["Cache Coherence", "MESI", "Memory Consistency"], [
    ...cohParts([["I0 P1 reads A", "P1: BusRd(A)", "E I I I"], ["I1 P2 reads B", "P2: BusRd(B)", "E I I E"], ["I2 P2 writes A", "P2: BusRdX(A)", "I I M E"], ["I3 P1 reads A", "P1: BusRd(A); P2: BusWB(A)", "S I S E"],
      ["I4 P1 writes B", "P1: BusRdX(B)", "S M S I"], ["I5 P2 reads B", "P2: BusRd(B); P1: BusWB(B)", "S S S S"], ["I6 P1 reads A", "none", "S S S S"]], "(A) ", "P1:A P1:B P2:A P2:B"),
    ...cohParts([["I2 P2 writes A", "P2: BusRdX(A)", "S I M E"], ["I3 P1 reads A", "none", "S I M E"], ["I4 P1 writes B", "P1: BusRdX(B)", "I M M S"], ["I5 P2 reads B", "none", "I M M S"], ["I6 P1 reads A", "P1: BusRd(A); P2: BusWB(A)", "S M S S"]], "(B) ", "P1:A P1:B P2:A P2:B"),
    yn("(C) Coherent?", true),
  ], "Write states as four letters in the order P1:A P1:B P2:A P2:B. Write bus transactions like \"P1: BusRd(A); P2: BusWB(A)\", or none.");
  quiz(1726, "sp26", 6, 22, "Matrix-vector product with a one-line cache", ["Data Locality", "Caches", "Loop Order"], [
    txt("(A.i) Cycles for M", "12N", "in terms of N"), txt("(A.i) Cycles for V", "4N+4", "in terms of N"),
    txt("(A.ii) Cycles for M", "8N", "in terms of N"), txt("(A.ii) Cycles for V", "8N", "in terms of N"),
    yn("(B.i) Can M's cycles be reduced?", false), yn("(B.ii) Can V's cycles be reduced?", true),
    txt("(C) A.i: cycles for M", "8N", "in terms of N"), txt("(C) A.ii: cycles for M", "5N", "in terms of N"),
    txt("(C) Your version: cycles for M", "6N", "in terms of N"), txt("(C) Cycles for V (all versions)", "4N+2", "in terms of N"),
  ], "Write the loop of part B.iii in the code editor; its tests count the cache cycles.");

  // ================================================================ Fall 2026 worksheets L16-L22
  const ws = (id, lec, n, title, topics, parts = [], note = "") => P.push({
    id, lec, title: `${title} (L${lec} worksheet P${n})`, diff: "Medium", topics, parts,
    real: "worksheet", source: `Fall 2026 L${lec} worksheet, Problem ${n}`, img: `l${lec}-p${n}`,
    statement: note, hints: [], solution: "",
  });
  ws(1751, 16, 1, "Scheduling with eh_dispatcher and interrupt_timer", ["Operating Systems", "Exceptions"]);
  ws(1752, 16, 2, "A print system call with polled MMIO", ["Operating Systems", "System Calls", "I/O"]);
  ws(1753, 16, 3, "Emulating mul in the kernel", ["Exceptions", "Emulation"]);
  ws(1754, 16, 4, "Two processes, rem emulation, and timer interrupts (Fall 2020 quiz)", ["Operating Systems", "Exceptions"], [
    part("(A) a0", "6"), part("(A) pc", "0x55C"), part("(B) pc", "0x50"), part("(C) pc", "0x5C"), part("(D) a0", "6"), part("(D) pc", "0x55C")]);
  ws(1755, 16, 5, "OS duties and a two-thread timeline (Fall 2023 quiz)", ["Operating Systems", "Interrupts"], [
    txt("(A) OS responsibilities (numbers)", "1 2 5", "e.g. 3 4"), part("(B.ii) x2 at T = 30 ms", "4"), part("(C) x2 at T = 30 ms", "8"), yn("(D) Output independent of the allocations?", false)]);
  ws(1756, 17, 1, "micro-RISC page table: size and translation", ["Virtual Memory", "Page Tables"], [
    part("(A) Page table size (bits)", "80"), part("(B) Fetch physical address", "0x2BC"), part("(B) Load physical address", "0x4C8"), part("(C) PPN given to VPN 6", "5")]);
  ws(1757, 17, 2, "40-bit VA with a TLB: hits, faults, write-backs", ["Virtual Memory", "TLB"], [
    part("(A) Entry width (bits)", "22"), part("(A) Entries", "2^28"), yn("(B) VPN 2: TLB hit?", true), yn("(B) VPN 4: page fault?", true), part("(B) VPN 4: PPN", "1"),
    part("(C) PPN written to disk", "1"), part("(D) Physical address of the lw", "0x7004")]);
  ws(1758, 17, 3, "SRAM page table and a page-size change", ["Virtual Memory", "Page Tables"], [
    part("(A) L", "2^20"), part("(A) B", "14"), txt("(B) Entry size (a–e)", "b", "a letter"), txt("(B) Number of entries (a–e)", "a", "a letter"), txt("(B) Resident percentage (a–e)", "c", "a letter"),
    part("(C) PPN given to VPN 3", "0x7"), part("(D) PPN written to disk", "7")]);
  ws(1759, 17, 4, "Changing one parameter; a 4096-page table", ["Virtual Memory", "Page Tables"], [
    txt("(A) (a–e)", "a", "a letter"), txt("(B) (a–e)", "b", "a letter"), txt("(C) (a–e)", "a", "a letter"), txt("(D) (a–e)", "e", "a letter"),
    part("(E) Total bits", "2^16"), part("(F) High bit", "21"), part("(F) Low bit", "10"), part("(G) Physical address of 0x1234", "0xE34")]);
  ws(1760, 17, 5, "lw and sw across page boundaries", ["Virtual Memory", "Page Faults"], [
    part("(B) PPN written to disk", "6"), part("(C) lw fetch", "0x0FFC"), part("(C) lw data", "0x64C8"), part("(C) sw fetch", "0x4000"), part("(C) sw data", "0x7004")]);
  ws(1761, 17, 6, "64-bit VA: sizes, deducing a page table, TLB accesses (past quizzes)", ["Virtual Memory", "TLB"], [
    part("(A) Entries", "2^52"), part("(A) Width (bits)", "30"), part("(B) Largest resident fraction", "1/2^24"), txt("(C) Entries (a–e)", "e", "a letter"), txt("(C) Width (a–e)", "c", "a letter"),
    part("(D) PPN of VPN 0x18", "0x169"), part("(E3) Physical address of 0x1234", "0x534234"), yn("(E3) Page fault?", true), part("(E4) Physical address of 0x2008", "0x450008")]);
  ws(1762, 18, 1, "Page-table sizes, LRU faults, and a TLB", ["Virtual Memory", "TLB"], [
    part("(A) Entries", "2^28"), part("(A) Entry size (bits)", "16"), part("(B) Largest resident fraction", "1/2^14"),
    txt("(C) Virtual pages", "0.5x", "UNCHANGED / +1 / -1 / 2x / 0.5x"), txt("(C) Physical pages", "0.5x", "UNCHANGED / +1 / -1 / 2x / 0.5x"), txt("(C) Entry size", "-1", "UNCHANGED / +1 / -1 / 2x / 0.5x"),
    part("(D) Store physical address", "0xA52C"), part("(E) Fetch physical address", "0x5234"), part("(E) Load physical address", "0xBB0B0"), part("(F) Evicted PPN", "0x5"), yn("(F) Written back?", true)]);
  ws(1763, 18, 2, "Fast context switches are rocket science", ["Context Switch", "TLB", "Caches"], [
    yn("(A) Segmentation helps?", true), yn("(B) Process IDs in the TLB help?", true), yn("(C) Virtually addressed cache helps?", false), yn("(D) 16 registers help?", true)]);
  ws(1764, 18, 3, "Page-table sizes for 64-bit and MIPS R10000 addresses", ["Virtual Memory", "Multi-Level Page Tables"], [
    part("(A) Bytes", "2^55"), part("(B) Bytes", "2^37"), part("(C) Smallest overhead", "1/2^9"), part("(D) Largest overhead", "10"), part("(E) PTE bits", "33"), part("(F) Wasted bits", "31"),
    part("(G) Top-level index bits", "10"), part("(G) 2nd-level index bits", "10"), part("(G) 3rd-level index bits", "9"), part("(H) Minimum reach (KB)", "256"), part("(H) Maximum reach (GB)", "1")]);
  ws(1765, 18, 4, "A two-level page table in memory, and one in virtual memory", ["Virtual Memory", "Multi-Level Page Tables", "TLB"], [
    part("(A.i) Physical address of 0xE17B0", "0x617B0"), part("(A.ii) Physical address of 0x42514", "0x12514"), part("(B) Bytes for both levels", "80"),
    part("(C) Physical address of 0xA0708", "0xF0708"), part("(C) L1 index", "2"), part("(C) L2 index", "2")]);
  ws(1766, 18, 5, "40-bit VA with 64 KB pages: TLB and page table", ["Virtual Memory", "TLB"], [
    part("(A) Entry size (bits)", "22"), part("(A) Entries", "2^24"), part("(B) Ratio", "4"),
    part("(C1) Physical address", "0xBE7A6004"), part("(C2) Physical address", "0x80286"), part("(C3) Physical address", "0x708030"), part("(C4) Physical address", "0x8BEEF"), yn("(C4) Page fault?", true)]);
  ws(1767, 19, 1, "Which exception, where, and at what EPC", ["Exceptions", "Pipelined Processors"], [
    txt("(A) Cause", "Divide by zero", "a cause", ["divide by zero", "division by zero"]), part("(A) EPC", "0x108"), txt("(A) Stage", "EXE", "IF / DEC / EXE / MEM / WB"),
    part("(B) EPC", "0x210"), txt("(B) Stage", "MEM", "IF / DEC / EXE / MEM / WB"), part("(C) EPC", "0x1000"), txt("(C) Stage", "IF", "IF / DEC / EXE / MEM / WB"),
    txt("(D) Cause", "Illegal instruction", "a cause", ["illegal"]), part("(D) EPC", "0x118"), txt("(D) Stage", "DEC", "IF / DEC / EXE / MEM / WB")]);
  ws(1768, 19, 2, "Lazy and immediate exception handling in the pipeline", ["Exceptions", "Pipeline Diagrams"], [
    part("(A) Cycle in which the handler's first instruction is fetched", "506"), part("(B) That cycle", "504")]);
  ws(1769, 19, 3, "A Linux syscall program", ["System Calls", "RISC-V Assembly"], [part("read syscall number", "63"), part("getpid syscall number", "172"), part("exit code when the PID is not 0", "255")]);
  ws(1770, 19, 4, "Base and bound, and what each handler does", ["Segmentation", "Exceptions"], [
    part("(A) A: 0x3500", "0x4500"), txt("(A) A: 0x10000", "SEGFAULT", "an address or SEGFAULT"), part("(A) B: 0x10000", "0x20000"),
    txt("(B.iii) Emulate", "B", "letters or NONE"), txt("(B.vi) Add 4 to the saved pc", "B D", "letters or NONE"), txt("(B.vii) Subtract 4", "NONE", "letters or NONE"), txt("(B.viii) Choose a new process", "C", "letters or NONE")]);
  ws(1771, 19, 5, "NIC system calls and segmentation (Fall 2021 quiz)", ["Exceptions", "Segmentation", "I/O"], [
    txt("Process 2 segmentation fault: instruction", "sb a0, 0(a1)", "an instruction"), txt("Process 1 segmentation fault", "CAN'T HAPPEN", "an instruction or CAN'T HAPPEN")]);
  ws(1772, 19, 6, "SortMaster6004 (Spring 2021 quiz)", ["Exceptions", "Emulation", "System Calls"], [
    part("(A) pc after the first exception", "0xC"), txt("(B) Missing instruction", "li a7, 0x6004", "an instruction"), txt("(C) Printed", "Nothing", "digits or Nothing"), txt("(D) Possible output", "001234456678", "digits")]);
  ws(1773, 19, 7, "Bounds, exceptions, and toy_handler in the pipeline (Fall 2023 quiz)", ["Exceptions", "Segmentation", "Pipeline Diagrams"], [
    yn("(A.i) 0x200 out of bounds?", false), part("(A.i) Physical address", "0x20200"), yn("(A.ii) 0x21000 out of bounds?", true)]);
  ws(1774, 20, 1, "Precedence with semaphores", ["Synchronization", "Semaphores"], [part("(A) Initial value", "0"), part("(B) Initial value", "1")]);
  ws(1775, 20, 2, "Printing HELLO with three processes", ["Synchronization", "Semaphores"], [
    yn("(A) LEHO possible?", false), yn("(A) HLOE possible?", true), yn("(A) LOL possible?", true), txt("(B) Output", "HELO", "letters")]);
  ws(1776, 20, 3, "A shared counter: orders and semaphores", ["Synchronization", "Race Conditions"], [
    part("A1 A2 B1 B2", "13"), part("B1 A1 B2 A2", "11"), part("A1 B1 A2 B2", "12"), part("B1 A1 A2 B2", "12"), part("A1 B1 B2 A2", "11"), part("B1 B2 A1 A2", "13")]);
  ws(1777, 20, 4, "Entangled particle pairs: producer and consumer", ["Synchronization", "Semaphores"], [part("Initial value of the pairs semaphore", "0"), part("Initial value of the spaces semaphore", "50")]);
  ws(1778, 20, 5, "Stair traffic control", ["Synchronization", "Deadlock"], [part("SU", "1"), part("SL", "1"), part("L", "3")]);
  ws(1779, 20, 6, "Mutual exclusion and deadlock cases", ["Synchronization", "Deadlock"], [
    part("(A) Initial value", "1"), txt("(B) Case 1 deadlock?", "No", "Yes / No / Can't tell"), txt("(B) Case 2 deadlock?", "Yes", "Yes / No / Can't tell"), txt("(B) Case 3 deadlock?", "No", "Yes / No / Can't tell")]);
  ws(1780, 20, 7, "LearnScope grading threads (past quiz)", ["Synchronization", "Semaphores"], [
    txt("(A1) Same exam", "Possible", "Possible / Not Possible"), txt("(A2) k+1 before k", "Not Possible", "Possible / Not Possible"), txt("(A3) An exam skipped", "Possible", "Possible / Not Possible"),
    part("(B) Initial value of the email-spaces semaphore", "10")]);
  ws(1781, 21, 1, "MSI trace, and what MESI changes", ["Cache Coherence", "MSI", "MESI"], [
    st("(A) After I2 (P2 reads A): P1:A P1:B P2:A P2:B", "S I S I"), st("(A) After I6: P1:A P1:B P2:A P2:B", "S I S S")]);
  ws(1782, 21, 2, "Counting bus requests: MSI versus MESI", ["Cache Coherence", "MSI", "MESI"], [
    part("(A) MSI BusRdX", "4"), part("(A) MESI BusRdX", "0"), part("(B) MSI BusRd", "4")]);
  ws(1783, 21, 3, "Census counting on four cores (Fall 2023 quiz)", ["Cache Coherence", "Synchronization"], [
    part("(A.iii) MSI BusRdX", "4"), part("(A.iii) MESI BusRdX", "0"), part("(B.ii) MSI BusWB", "3"), part("(B.ii) MESI BusRdX", "3")]);
  ws(1784, 21, 4, "Semaphores from an atomic swap", ["Synchronization", "Atomic Instructions"], [], "Write Wait and Signal in RISC-V assembly in the code editor. The tests run them on several simulated cores at the same time.");
  ws(1785, 21, 5, "Bus and ring capacity", ["Cache Coherence", "Interconnect"], [part("(A) Cores", "10"), part("(B) Cores", "20")]);
  ws(1786, 22, 1, "Loop reordering for locality", ["Data Locality", "Loop Order"]);
  ws(1787, 22, 2, "Loop order and cache misses", ["Data Locality", "Caches"], [part("(A) Misses", "1024"), part("(B) Misses", "256"), part("(C) Misses", "8448")]);
  ws(1788, 22, 3, "Loop tiling", ["Data Locality", "Tiling"]);
  ws(1789, 22, 4, "Loop unrolling and SIMD", ["Loop Unrolling", "SIMD"], [part("(B) Branches, original", "1024"), part("(B) Branches, unrolled", "256")]);
  ws(1790, 22, 5, "Multithreading a matrix multiply", ["Multithreading", "Race Conditions"], [part("(B) Largest useful number of threads", "64")]);
  ws(1791, 22, 6, "Summing a matrix: locality, unrolling, threads (Fall 2023 quiz)", ["Data Locality", "Loop Unrolling", "Multithreading"], [
    txt("(A) Better program", "2", "1 or 2"), part("(B) Misses", "512")]);

  const TEXT = root.REAL_6191 || {};
  for (const p of P) {
    p.course = "6.191";
    const x = TEXT[p.img];
    if (x) Object.assign(p, { text: true, statement: (p.statement ? `${x.statement}\n\n**How to answer.** ${p.statement}` : x.statement), solution: x.solution });
    for (const q of p.parts) if (!q.accept && Number.isInteger(root.Expr.evaluate(q.answer))) q.tol = 0;
  }
  root.PROBLEMS = (root.PROBLEMS || []).concat(P);
})(typeof window !== "undefined" ? window : globalThis);
