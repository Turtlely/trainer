# grindr

A LeetCode-style practice site for probability interview problems and MIT course quizzes.
A course selector in the top bar switches between 6.3700 (probability), 6.191
(computation structures), and 6.3000 (signal processing).

## Features

- 456 probability problems: Easy, Medium, and Hard, over 40 topics (dice, cards, Bayes, Markov chains,
  martingales, geometric probability, order statistics, inference, and more).
- A 6.3700 (MIT Introduction to Probability, Fall 2026) course view. Problems are grouped by lecture
  (lecture numbers and titles follow the Fall 2026 calendar, L1-L23), with textbook sections
  (Bertsekas & Tsitsiklis) and per-lecture progress. 41 interview-style problems outside the
  syllabus are listed as extras. Problems in parts 1-4 store OCW 6.041SC lecture numbers, and
  `toFall()` in `js/course.js` maps them to the Fall 2026 order (the limit theorems come before the
  Bernoulli/Poisson processes this term).
- 6.3700 course materials (`js/problems-6370-real.js`, 81 problems): the Fall 2026 Quiz 2 with the
  official solutions, the Quiz 2 review, Problem Set 7, Recitations 14-23, Problem Sets 8-10,
  examples from the Lecture 20, 22, and 23 slides, and the Fall 2023 and Fall 2024 finals (the Quiz 2 and both finals are also
  timed exams). The PS8 and PS9 keys were compared with the official solutions (one PS9 key was
  fixed). The Fall 2023 and Fall 2024 final keys match the official solutions (posted Dec 11).
  The recitations whose solutions only cite the textbook had no posted answers; those answers were
  worked out here and checked by simulation or exact
  computation, and the source label says so. Answers with symbols are checked at stated values.
- A 6.191 (MIT Computation Structures, Fall 2026) course view with 259 problems for Quiz 2
  (L7-L15: Minispec sequential circuits, pipelining, design tradeoffs, RISC-V assembly, the
  RISC-V processor, memory hierarchy, caches, pipelined processors, hazards), plus L6 timing review.
  79 are official problems: the Quiz 2 exams from Fall 2025, Spring 2025, and Spring 2026, and the
  Fall 2026 L7-L15 worksheets. Their text and official solutions are transcribed, and their
  diagrams (circuits, datapaths, pipeline diagrams, cache tables) are redrawn as SVG in the site
  style, so they follow the light and dark themes. Click a figure to see it at full size. Each
  numeric part has its own answer box. The other 180 are written practice problems modeled on
  them. The list has a source filter (past quiz, worksheet, written practice).
- 6.191 Quiz 3 (L16-L22: operating systems, virtual memory, exceptions and I/O, synchronization,
  cache coherence, parallel processing): the practice Quiz 3 exams from Spring 2025, Fall 2025,
  and Spring 2026 (16 problems, also as timed 2-hour exams) and the Fall 2026 L16-L22 worksheets
  (41 problems), in `js/problems-6191-q3.js`, with text and redrawn figures (MSI and MESI
  diagrams, page tables, mode timelines, pipeline diagrams) in `js/real-6191-q3.js` and
  `js/real-6191-ws3.js`. Text parts (Yes/No, letters, cache states, bus transactions) have answer
  boxes; a part with `ordered: true` keeps its token order. Six Quiz 3 drills
  (`js/drills-6191-q3.js`): address translation with an LRU page table and a TLB, page-table
  sizes, MSI/MESI traces, races and semaphore orders, segmentation and exceptions, and loop cache
  misses. `scripts/check-drills-6191-q3.js` recomputes them with separate code and checks the
  coherence model against the official Quiz 3 tables.
- In-browser code with tests for 6.191 Quiz 3 problems that ask for code (1751, 1752, 1753, 1723,
  1704, 1713, 1724, 1715, 1726, 1786, 1788): an editor on the problem page (auto-indent, Ctrl+Enter
  runs, code saved per problem) and a "Run tests" button. `js/cinterp.js` is a small C interpreter
  (ints, pointers, arrays, packed structs, typedef, #define, casts; byte-addressed little-endian
  memory, MMIO hooks, an access trace) with a thread mode for semaphore code (`semaphore s = K;`,
  `wait`/`signal`, `thread Name { ... }`, `wait(s) x 10;`) run under random interleavings.
  `js/code-6191.js` holds each problem's template, hidden setup, and tests (correct values, ready-bit
  polling, little-endian bytes, deadlock, lost updates, capacity limits, cache misses and cycles).
  `scripts/check-code-6191.js` checks that the official solutions pass and that common mistakes fail.
- RISC-V assembly tasks for 1703 D (the one-instruction handler fix) and 1784 (Wait and Signal from
  `swap`). `js/rvsim.js` is an RV32IM assembler and simulator with CSRs, `mret`, traps, `swap` and
  `amoswap.w`, and several cores that run one instruction at a time in a random order. One source
  line is one 4-byte instruction; loads and stores accept an absolute label (`lw a1, curProc`).
- 6.191 generated drills (the Drills tab). Each drill makes a new problem from a random seed, and
  the link keeps the seed. There are 13 types: pipeline diagrams for a loop (a past-quiz loop or a
  randomly generated one; fill in the grid and the bypass row, under random bypass paths, branch
  and jump resolve stages, and load timing; then stalls, annulments, CPI, clock period, and the
  unpipelined time), straight-line code from an empty pipeline (with the NOPs a compiler must
  insert when there is no stall logic), the same loop on two processors, cache traces (direct-mapped,
  set-associative, or fully associative; unified or split; fill in the final cache, hits, misses,
  and write-backs), cache hit ratios of loops, cache geometry and AMAT, K-stage pipelining of a
  circuit (you can also click edges to place registers, and the page checks that the pipeline is
  valid and gives its period and latency), composed pipelines, decoder outputs, pipeline and cache facts, Minispec state over
  cycles, Minispec writing (fill in the blanks of a module or function template, like Fall 2025
  Problem 1), and area and delay scaling. The progress page has a Drills section with results per
  drill type and the recent attempts. The answers come from `js/sim-6191.js`: a pipeline
  simulator (checked against 9 official pipeline diagrams by `scripts/check-sim.js`) and a cache
  simulator (checked against Fall 2025 Quiz 2 Problem 4 by `scripts/check-drills.js`).
  The generators are in `js/drills-6191.js`.
- 6.3700 generated drills for Quiz 2 (L8-L13), in the Drills tab when the course is 6.3700: linear
  combinations, joint PMF tables, the law of total variance, random sums, random parameters,
  indicator variances, joint PDFs, conditioning on an event, derived distributions, convolution,
  continuous and mixed Bayes, and true/false checks. The generators are in `js/drills-6370.js`
  and compute answers with exact fractions. `scripts/check-drills-6370.js` checks them by Monte
  Carlo simulation (901 answers) and by numeric integration.
- A 6.3000 (MIT Signal Processing, Fall 2026) course view for Quiz 2 (L1-L13: Fourier series and
  transforms, sampling, systems, convolution, frequency response, modulation, DFT, circular
  convolution). 72 written practice problems (`js/problems-6300.js`, answers recomputed by
  `scripts/check_6300.py` with numpy/scipy), 17 official problems from the Spring 2022, Fall 2022,
  Fall 2023, and Spring 2025 Quiz 2 exams (`js/problems-6300-real.js`). Every plot and block
  diagram of these problems is redrawn as SVG from the signal it shows, with the original panel
  letters, and matching answers (plot letters, Yes/No, "f0*f2") have their own answer boxes.
  `scripts/check-real-6300.js` recomputes each matching answer from the signals (numerical
  Fourier integrals, direct DFT sums, convolutions) and checks it against the official key. The
  past quizzes are also timed exams. There are 35
  drill types (`js/drills-6300.js`) including plot-matching drills. Eight drills are about systems:
  property tables, system types (linear, time-invariant, causal, memoryless, stable; 42 systems),
  "could it be LTI" input-output pairs, system identification, difference equations, block
  diagrams (cascade, parallel, feedback, echo inverses, step responses), CT systems, and sinusoids
  through FIR filters. Five are about communication systems: AM spectra, demodulation errors
  (phase error, frequency error, sine carrier), frequency-division multiplexing, AM with carrier
  (envelope detection, impulse areas, power), and matching modulated spectra to plots. Seven are
  about the DFT, including DFT properties (shifts, flips, modulation, zero padding, repetition,
  inserted zeros), windows and resolution, and the inverse DFT. Four more drills
  (`js/drills-6300-ft.js`, added for the final) build intuition for transforms: 2D DFT matching
  in the style of the review sheet ("Two-Dimensional Patterns": 32×32 dots and bars; "Squares":
  48×48 arrays of squares, checkerboards, missing corners, blurred squares), with the images and
  DFT magnitudes drawn as pixel images from the actual DFTs; matching CT or DT signals (impulses,
  impulse trains, pulses, sincs, Gaussians, cosines, exponentials) to their transforms, with one
  signal at two widths in each set; and "how does the transform change": a signal and its
  transform before one change, then a choice of 5 plots on the same scales for the new transform
  (or, for some CT questions, the new signal). Text grid answers may list synonyms with `|`.
  Six harder 2D drills (`js/drills-6300-2d.js`) follow past final problems: plaids (find the
  image from a small real 2D DFT), the mystery rectangle (size and angle from the zeros of its
  DFT), combining a letter image with checkerboards, stripes, and impulse pairs by × and ⊛,
  pluses and minuses (shifted copies share a DFT panel), a synthetic photo and edited copies
  (shift, rotate, mirror, blur, edges, stripes, zoom, checkerboard) against log-scale DFTs, and
  DFT edits (real part, conjugate, DC removed, filters, phase removed) in the HW12 "Cats" style.
  The checker verifies them with direct O(N^4) transforms and spatial-domain identities.
  `scripts/check-drills-6300.js` checks the drills by numerical integration, direct sums, DFT
  products, ODE simulation, time-domain simulation of modulators, numerical Fourier transforms,
  and numeric tests of all six properties of every system in the table. A Quiz 2 formula sheet is in `formula-sheet-6.3000.html`.
- 6.3000 final exam material (the final is on Mon Dec 14 and covers L1-L22): the Fall 2026 Quiz 2,
  the Spring 2022, Fall 2022, Fall 2023, and Spring 2025 finals (`js/problems-6300-final.js`), the
  final review questions, and Homework 10-11 (`js/problems-6300-hw.js`). Figures are converted from
  the official PDFs into SVG (vector paths and text; pixel grids as pixel-exact PNGs) in
  `js/figs-6300-final.js`, `js/figs-6300-review.js`, and `js/figs-6300-hw.js`; photos and
  spectrograms are re-encoded images. The HW11 keys match the official solutions. The list has a
  Homework source.
- 6.3000 material after Quiz 2 (`js/problems-6300-late.js`, figures in `js/figs-6300-rec.js`):
  recitations 11A-13B (ids 3801-3808, source "Recitation"), the lecture "Check Yourself" questions
  of L14-L22 (3831-3838, source "Lecture question"), and the new HW12 problems (3721-3722). Answers
  come from the recitation answer slides, the lecture slides, and the HW12 solutions. A text part
  with `pairs: true` is graded as an unordered set of integer pairs such as "(0,1), (0,-1), (0,0)".
- Study guides in `notes/` (index at `notes/index.html`): `6191-quiz3.html`, `6370-final.html`,
  `6300-final.html`. Each has concepts, formulas (KaTeX), worked examples, traps, inline SVG
  diagrams, and links to the matching practice problems. A course lists its guides in
  `guides: [{ name, href }]` and the course page shows them as buttons. The pages share
  `notes/notes.css` and `notes/notes.js` (follows the site's light/dark theme; prints cleanly).
  The Pages workflow copies `notes/` into the site.
- A short Quiz 2 formula sheet for 6.3700 (`formula-sheet-6.3700.html`, A4), linked from the
  6.3700 course page.
- Timed practice exams (6.3700: Quiz 1, Quiz 2, Final; 6.191: Quiz 2) drawn at random across the
  lectures in scope. 6.191 also has the three past Quiz 2 exams as fixed 2-hour exams.
- Problem list with search, difficulty / status / topic filters, sorting, and stars.
- Problem page with a statement, hints, a solution, and notes.
- Answer checking: enter a number or an exact expression (`3/8`, `1-(5/6)^4`, `sqrt(2)/2`,
  `1/e`, `C(52,5)`, `0x1F`, `0b1011`). Answers within 0.05% relative error are accepted.
  Problems with `tol: 0` need an exact match (all integer, hex, and binary answers in 6.191).
- Status per problem (Todo / Attempted / Solved), submission history, and a manual
  "Mark as solved" toggle.
- Progress page with totals, acceptance rate, average tries to solve, average time to solve, total
  practice time, the hardest problems you tried (ranked by wrong tries, hints, opened solutions,
  time, and open status), per-difficulty averages, a per-topic table, and recent activity.
- Each problem page has a timer that counts active time over all visits. It counts while the page
  is visible and pauses after 5 idle minutes.
- Progress is saved in `localStorage`. Use Export / Import to back it up.

## Run

The site is static. Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8123
```

Then go to http://localhost:8123.

## Keyboard

- `/` focuses the search box.
- `R` opens a random unsolved problem from the current filter.
- `Alt+Left` / `Alt+Right` go to the previous / next problem.
- `Enter` in the answer box submits.

## Add problems

Problems live in `js/problems-*.js`. Each entry has an `id`, `title`, `diff`, `topics`,
`answer` (an expression), `statement`, `hints`, and `solution`. Optional fields: `course`
(default `6.3700`), `lec` (the lecture number in that course) and `tol` (relative tolerance;
`0` means exact). `js/course.js` holds the course registry, the 6.3700 structure, and the
lecture map for 6.3700 problems without `lec`. `js/course-6191.js` holds the 6.191 structure.
An official problem (`js/problems-6191-real.js`) has `real` (`quiz` or `worksheet`), `source`,
`img` (the key of its text in `js/real-6191-quiz.js` or `js/real-6191-ws.js`), and `parts` (a
list of `{ q, answer }`) in place of `answer`. A part with `accept` (a list of strings) is a text
part: case, spaces, and separators are ignored, and the order of the tokens does not matter.
Parts without a number are self-checked. Problem text can link out with `[text](https://...)`.
Figures are SVG built with the helpers in `js/fig.js` (boxes, wires, muxes, dataflow graphs with
register dots, state machines, pipeline diagrams, and two RISC-V datapath drawings). To see every
figure at full size, serve the folder and open `scripts/figs.html` (add `?f=name` to filter).
To add a course, write a `course-*.js` file that calls `addCourse()`, and load it after
`course.js` in `index.html`.

Math uses `$...$` and `$$...$$` (KaTeX); write `\$` for a literal dollar sign. A paragraph that
starts with `~~~` is a code block, and `[[text]]` is inline code. Problem text can also use
`**bold**`, `- ` bullet lists, `| a | b |` tables (a `|---|` second row makes a header row), and
`@fig name` to insert a figure. After an edit, run:

```bash
node scripts/check.js
```

The script checks for duplicate ids, missing fields, answers that do not evaluate,
unbalanced `$` delimiters, unknown lectures, unknown figures, and control characters left by
bad escapes.

## Deploy to GitHub Pages

The workflow `.github/workflows/pages.yml` deploys the site on every push to `main`.
It runs `scripts/check.js`, `scripts/check-sim.js`, `scripts/check-drills.js`, and
`scripts/check-drills-6370.js`, `scripts/check-drills-6300.js`, and `scripts/check-real-6300.js` first, so a broken problem bank, simulator, or drill stops the deploy.

1. Create a repository on GitHub and push `main` to it.
2. In the repository, go to **Settings > Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to `main`, or run the workflow by hand from the **Actions** tab.

The site is then at `https://<user>.github.io/<repo>/`. All paths in the site are relative,
so it works under a sub-path. Progress is stored per browser and per origin, so progress
from `localhost` does not carry over. Use Export and Import to move it.
