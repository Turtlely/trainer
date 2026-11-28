// 6.3000 Fall 2026 Homework 10 and 11 (the homework after Quiz 2). Text is transcribed from the
// homework pages. Figures: vector plots converted from the HW10 solution PDFs, raster figures from the
// homework pages re-encoded, and plots that follow from a formula drawn by D._panels (js/figs-6300-hw.js).
// HW10 answers come from the official solutions. HW11 solutions were not released when this file was
// written (due Dec 3), so the HW11 answers were worked out here: the 11x11 phase problems were solved by
// computing the DFT of the transcribed signals and matching every cell of every panel; Fourier Matching
// by correlating DFT magnitudes with the panels; the other two by reasoning (explained in each solution).
// Load after drills-6300.js and figs-6300-hw.js.
(function (root) {
  const t = String.raw;
  const P = [];
  const D = root.Drills6300, F = root.Fig;
  const part = (q, answer, more = {}) => Object.assign({ q, answer }, more);
  const tpart = (q, answer, hint = "letter", more = []) => ({ q, answer, accept: [answer, ...more], hint });
  const hw = (id, hwn, lec, title, topics, statement, solution, parts, official = true) => P.push({
    id, course: "6.3000", lec, title: `${title} (HW${hwn})`, diff: "Medium", topics, parts,
    real: "homework", source: `Fall 2026 Homework ${hwn}${official ? "" : " (answers worked out here; no official key yet)"}`, text: true,
    statement, hints: [], solution,
  });

  // ================================================================ Homework 10
  const OPT = {
    none: ["none", "no change"],
    "N up": ["N up", "N increased", "increase N", "larger N", "N larger"],
    "N down": ["N down", "N decreased", "decrease N", "smaller N", "N smaller"],
    "s up": ["s up", "s increased", "increase s", "larger s", "s larger"],
    "s down": ["s down", "s decreased", "decrease s", "smaller s", "s smaller"],
    hann: ["hann", "rect to hann", "rectangular to hann"],
    rect: ["rect", "hann to rect", "hann to rectangular", "rectangular"],
  };
  const spec = (q, key) => ({ q, answer: key, accept: OPT[key], hint: "none, N up, N down, s up, s down, hann, rect" });
  hw(3701, 10, 14, "Spectrogram matching: which parameter changed?", ["STFT", "Spectrograms"],
    t`Each pair of spectrograms below was computed from the same piece of music, with at most one change in parameters. Which change best describes the step from Spectrogram 1 (left) to Spectrogram 2 (right)?

- **none**: no change was made
- **N up** / **N down**: the window size $N$ was increased / decreased
- **s up** / **s down**: the step size $s$ was increased / decreased
- **hann**: the window was changed from rectangular to Hann
- **rect**: the window was changed from Hann to rectangular

Parts a and b:

@fig hw10-spec-1

Parts c to f:

@fig hw10-spec-2`,
    t`**a: N up. b: s down. c: N up. d: s up. e: N down. f: Hann → rect.**

- A longer window $N$ gives finer frequency resolution (thin horizontal lines for the notes) and coarser time resolution (note onsets smear sideways). A shorter window does the reverse.
- The step size $s$ changes only how many columns there are. A larger step gives fewer, wider columns (blockier in time). The frequency detail does not change.
- A rectangular window has high sidelobes, so energy leaks into the bins near each note: the lines look smeared vertically, with a noisy floor. A Hann window has lower sidelobes, so the lines are cleaner, but its main lobe is a little wider.`,
    [spec("Part a", "N up"), spec("Part b", "s down"), spec("Part c", "N up"), spec("Part d", "s up"), spec("Part e", "N down"), spec("Part f", "rect")]);

  hw(3702, 10, 10, "Echo measurement: h(t) = δ(t − T₁) + ε δ(t − T₂)", ["Frequency Response", "Fourier Transform"],
    t`A single echo interferes with a speaker's voice that a microphone records:

@fig hw10-echo-room

Model the recording as an LTI system with the voice as input and the microphone signal as output, with impulse response
$$h(t)=\delta(t-T_1)+\epsilon\,\delta(t-T_2)$$
where $T_1$ is the delay of the direct path, $T_2$ the delay of the echo path, and $\epsilon$ the amplitude of the echo.

**Part a.** Sketch the magnitude and angle of the frequency response with no echo ($\epsilon=0$). Label the important values.

**Part b.** With an echo, the magnitude and angle of the frequency response for $|\omega|<1500$ rad/s are below. Find values of $T_1$, $T_2$, and $\epsilon$ that agree with the plots. (The boxes accept answers within 10%.)

@fig hw10-echo-H`,
    t`**Part a.** $H(\omega)=e^{-j\omega T_1}$: the magnitude is 1 for all $\omega$, and the angle is the straight line $-\omega T_1$ (slope $-T_1$, wrapped into $(-\pi,\pi]$).

**Part b.** $H(\omega)=e^{-j\omega T_1}\left(1+\epsilon e^{-j\omega(T_2-T_1)}\right)$, so
$$|H(\omega)|=\sqrt{1+2\epsilon\cos\omega(T_2-T_1)+\epsilon^2}.$$
It swings between $1+\epsilon$ and $1-\epsilon$ with period $\frac{2\pi}{T_2-T_1}$ in $\omega$. The plot swings between 1.2 and 0.8, so $\epsilon=0.2$. Two periods fit in 1500 rad/s, so $\frac{2\pi}{T_2-T_1}=750$ and $T_2-T_1=\frac{4\pi}{1500}$.

The angle is $-\omega T_1$ plus a small wiggle (because $\epsilon$ is small). The average slope gives **$T_1=\frac{\pi}{1500}$** s. Then **$T_2=\frac{\pi}{1500}+\frac{4\pi}{1500}=\frac{\pi}{300}$** s, and **$\epsilon=0.2$**.`,
    [part("$T_1$ (s)", "pi/1500", { tol: 0.1 }), part("$T_2$ (s)", "pi/300", { tol: 0.1 }), part("$\\epsilon$", "0.2", { tol: 0.1 })]);

  const fb = [9, 9, 9, 0, 0, 0, 0, 9, 9], fc = [45, 36, 27, 18, 9, 9, 18, 27, 36];
  hw(3703, 10, 13, "Interpreting Fourier transforms: sampling a DTFT, then the inverse DFT", ["DFT", "DTFT", "Circular Convolution"],
    t`$F_a(\Omega)$ is the DTFT of a pulse of unknown width: $f_a[n]=1$ for $-W\le n\le W$ and 0 otherwise.

@fig hw10-ift-Fa

$F_b[k]=F_a\left(\frac{2\pi k}{9}\right)$ for integer $k$ is a sampled version of it.

**Part 1.** Use an inverse DFT with $N=9$ (6.3000 convention: the $\frac1N$ is in the analysis equation) to find $f_b[n]$ for $n=0,\dots,8$.

**Part 2.** $F_c[k]=F_b^2[k]$. Use an inverse DFT with $N=9$ to find $f_c[n]$.`,
    t`**Part 1.** $F_a(\Omega)=\dfrac{\sin\left(\Omega(W+\frac12)\right)}{\sin(\Omega/2)}$. Its first zero is at $\Omega=\frac{\pi}{W+1/2}$. The plot shows it at $\frac{2\pi}5$, so $W=2$.

Sampling a DTFT at $N$ points aliases the time signal with period $N$. The synthesis sum has no $\frac1N$, so $f_b[n]=\sum_k F_b[k]e^{j2\pi kn/9}=9\sum_l f_a[n-9l]$. The five samples $n=-2..2$ become $n=0,1,2,7,8$:
$$f_b=[${fb.join(", ")}].$$

**Part 2.** Multiplying DFTs is circular convolution in time. With this convention, $f_c[n]=\frac1N(f_b\circledast f_b)[n]$. The result is a triangle: $f_c[0]=\frac{5\cdot81}{9}=45$, and it falls by 9 for each step away from $n=0$ (circularly):
$$f_c=[${fc.join(", ")}].$$`,
    [...fb.map((v, n) => part(`$f_b[${n}]$`, String(v))), ...fc.map((v, n) => part(`$f_c[${n}]$`, String(v)))]);

  {
    const ns = Array.from({ length: 13 }, (_, i) => i - 2);
    const h1 = (n) => ({ 1: -1, 2: -2, 3: -3, 5: 3, 6: 2, 7: 1 })[n] || 0;
    const h2 = (n) => (n >= 0 && n % 2 === 0 ? 0.5 ** (n / 2) : 0);
    F.def("hw10-fr-h1", D._panels([{ label: "h₁[n]", kind: "stem", xs: ns, ys: ns.map(h1), yrange: [-3.4, 3.4], yticks: [[3, "3"], [1, "1"], [-1, "−1"], [-3, "−3"]], xticks: [[0, "0"], [4, "4"], [8, "8"]], xlab: "n" }], 1, 380, 140));
    F.def("hw10-fr-h2", D._panels([{ label: "h₂[n]", kind: "stem", xs: ns, ys: ns.map(h2), yrange: [-0.15, 1.15], yticks: [[1, "1"], [0.5, "½"], [0.25, "¼"]], xticks: [[0, "0"], [2, "2"], [4, "4"], [6, "6"], [8, "8"], [10, "10"]], xlab: "n" }], 1, 380, 130));
  }
  hw(3704, 10, 10, "Frequency responses from unit-sample responses", ["Frequency Response", "DTFT"],
    t`**Part 1.** Find the DTFT of $x[n]=\sum_{k=0}^{\infty}a^k\delta[n-5k]=\delta[n]+a\,\delta[n-5]+a^2\delta[n-10]+\dots$ (with $|a|<1$). To check your closed form, evaluate it for $a=\frac12$.

**Part 2.** Find $H_1(\Omega)$ for the system with this unit-sample response (zero outside the range shown):

@fig hw10-fr-h1

**Part 3.** Find $H_2(\Omega)$ for the system with this unit-sample response ($h_2[n]=0$ for $n<0$; the pattern continues):

@fig hw10-fr-h2`,
    t`**Part 1.** A geometric series in $ae^{-j5\Omega}$: $X(\Omega)=\dfrac{1}{1-ae^{-j5\Omega}}$. With $a=\frac12$: $X(0)=2$ and $X(\pi/5)=\frac1{1+1/2}=\frac23$.

**Part 2.** $H_1(\Omega)=-e^{-j\Omega}-2e^{-j2\Omega}-3e^{-j3\Omega}+3e^{-j5\Omega}+2e^{-j6\Omega}+e^{-j7\Omega}$. The samples add to 0, so $H_1(0)=0$. At $\Omega=\frac\pi2$, $e^{-j\pi n/2}=-j,-1,j,-j,-1,j$ for $n=1,2,3,5,6,7$, and the sum is $j+2-3j-3j-2+j=-4j$.

**Part 3.** $h_2[n]=\left(\frac12\right)^{n/2}$ for even $n\ge0$, so $H_2(\Omega)=\sum_m\left(\tfrac12e^{-j2\Omega}\right)^m=\dfrac{1}{1-\frac12e^{-j2\Omega}}$. Then $H_2(0)=2$ and $H_2(\frac\pi2)=\frac1{1+1/2}=\frac23$.`,
    [part("Part 1, $a=\\frac12$: $X(0)$", "2"), part("Part 1, $a=\\frac12$: $X(\\pi/5)$", "2/3"), part("$H_1(0)$", "0"), part("$\\operatorname{Im}H_1(\\pi/2)$", "-4"), part("$\\operatorname{Re}H_1(\\pi/2)$", "0"), part("$H_2(0)$", "2"), part("$H_2(\\pi/2)$", "2/3")]);

  // ================================================================ Homework 11
  hw(3711, 11, 17, "Fourier basis functions: 2D DFTs of plane waves (R = C = 128)", ["2D DFT"],
    t`For each signal ($0\le r,c<128$), find the 2D DFT $F[k_r,k_c]$ with $R=C=128$, using the 6.3000 convention $F[k_r,k_c]=\frac1{RC}\sum_r\sum_c f[r,c]e^{-j2\pi(k_rr/R+k_cc/C)}$. Consider $-64\le k_r,k_c<64$. Which pairs give $F\ne0$, and what are the values?

**Part 1.** $f[r,c]=\cos\left(\frac{2\pi}{128}(3c+4r)\right)$

@fig hw11-basis-1

**Part 2.** $f[r,c]=\cos\left(\frac{2\pi}{128}3c\right)\cos\left(\frac{2\pi}{128}4r\right)$

@fig hw11-basis-2

**Part 3.** $f[r,c]=\cos\left(\frac{2\pi}{128}3c\right)+\cos\left(\frac{2\pi}{128}4r\right)$

@fig hw11-basis-3`,
    t`Each complex exponential $e^{j2\pi(ar+bc)/128}$ is one basis function: its DFT is 1 at $(k_r,k_c)=(a,b)$ and 0 at every other pair.

**Part 1.** $f=\frac12e^{j2\pi(4r+3c)/128}+\frac12e^{-j2\pi(4r+3c)/128}$, so $F[4,3]=F[-4,-3]=\frac12$. This is a wave tilted along the direction $(4,3)$.

**Part 2.** The product of two cosines expands into four exponentials: $F[\pm4,\pm3]=\frac14$ (all four sign pairs). This is a checkerboard pattern.

**Part 3.** The sum keeps the two 1D waves apart: $F[0,\pm3]=\frac12$ and $F[\pm4,0]=\frac12$.`,
    [part("Part 1: $F[4,3]$", "1/2"), part("Part 1: $F[4,-3]$", "0"), part("Part 1: number of nonzero $F$", "2"),
      part("Part 2: $F[4,3]$", "1/4"), part("Part 2: $F[-4,3]$", "1/4"), part("Part 2: number of nonzero $F$", "4"),
      part("Part 3: $F[0,3]$", "1/2"), part("Part 3: $F[4,0]$", "1/2"), part("Part 3: $F[4,3]$", "0"), part("Part 3: number of nonzero $F$", "4")]);

  const P1 = ["C", "B", "B", "G", "D", "E"];
  hw(3712, 11, 5, "Find the phase in 1D: DT Fourier series angles (N = 20)", ["DT Fourier Series", "Matching"],
    t`The signals on the left are periodic with period $N=20$. The plots on the right show the angles of Fourier series coefficients $a_k$ (an "X" marks an undefined angle). Which angle plot (A–G) belongs to each signal? (A plot can be the answer for more than one signal.)

@fig hw11-ph1d`,
    t`${P1.map((L, i) => `Signal ${i + 1}: **${L}**`).join(". ")}. (Worked out here; the official key was not out yet.)

Write each signal as the constant 1 minus a few impulses. The constant affects only $a_0$. An impulse of size $-b$ at $n_0$ gives $-\frac b{20}e^{-j2\pi kn_0/20}$: angle $\pi-\frac{\pi kn_0}{10}$.

- **1:** $1-\delta[n]$: $a_k=-\frac1{20}$ for $k\ne0$ (angle $\pi$), $a_0=\frac{19}{20}$ (angle 0): **C**.
- **2:** $1-\delta[n-1]$: the angle falls linearly from $\pi$ (slope $-\frac\pi{10}$ per $k$): **B**.
- **3:** $1-2\delta[n-1]$: only the size changes, so the angles match signal 2: **B**.
- **4:** $1-\delta[n-2]$: twice the slope, so it wraps once at $k=10$: **G**.
- **5:** $1-\delta[n]-\delta[n-10]$: $a_k\propto1+(-1)^k$, which is 0 for odd $k$ (X) and gives angle $\pi$ for even $k$: **D**.
- **6:** $1-\delta[n-1]-\delta[n-11]$: X for odd $k$, and $\pi-\frac{\pi k}{10}$ for even $k$: **E**.`,
    P1.map((L, i) => tpart(`Signal ${i + 1}`, L)), false);

  const P2 = ["C", "E", "L", "F", "A", "D", "J", "K"];
  hw(3713, 11, 17, "Find the phase in 2D: real DFTs of symmetric 11 × 11 patterns", ["2D DFT", "Matching"],
    t`Panels 1–8 show $11\times11$ signals (black $-1$, gray 0, white 1; origin at the center, $r$ increasing downward, $c$ to the right).

@fig hw11-ph2d-f

Which panel (A–L) shows the angle of each signal's $11\times11$ DFT? Black is 0, white is $\pi$, and gray marks samples where the angle is undefined (magnitude 0).

@fig hw11-ph2d-F`,
    t`${P2.map((L, i) => `${i + 1}: **${L}**`).join(". ")}. (Worked out here by computing each DFT; every cell of the chosen panel matches.)

Every signal is symmetric about the origin, so every DFT is real: each angle is 0 (positive), $\pi$ (negative), or undefined (0).

- **1** ($-1$ at the center, $+1$ to its left and right): $F\propto-1+2\cos\frac{2\pi k_c}{11}$. It depends only on $k_c$, so the panel is constant down each column: **C**.
- **2** (a black row with white rows above and below): $F$ is nonzero only for $k_c=0$, where it is $-1+2\cos\frac{2\pi k_r}{11}$: **E**.
- **4** (full rows: white at $r=\pm2$, black at $r=0$): nonzero only for $k_c=0$, where it is $-1+2\cos\frac{4\pi k_r}{11}$. This changes sign more often than signal 2: **F**.
- **5** (full columns white, black, white) is signal 2 turned 90°: **A**.
- **6** and **7** (a black row segment between two white segments, 3 and 5 wide) are separable: $\left(-1+2\cos\frac{2\pi k_r}{11}\right)\times$ a Dirichlet kernel in $k_c$. The sign pattern of the product gives **D** (3 wide) and **J** (5 wide).
- **3** (two white blocks, 3 wide and 5 tall, above and below the center row) and **8** (a white column with a black center) are also separable, with the roles of $k_r$ and $k_c$ swapped: **L** and **K**.`,
    P2.map((L, i) => tpart(`Signal ${i + 1}`, L)), false);

  const P3 = ["A", "I", "Y", "K", "Z", "Q", "P", "U"];
  hw(3714, 11, 17, "2D phases: DFT angles of shifted impulses (11 × 11)", ["2D DFT", "Matching"],
    t`Each panel shows an $11\times11$ image (gray 0, white 1; origin at the center, $r$ down, $c$ right).

@fig hw11-2dph-f

Which panel (A–Z) shows the angle of each image's $11\times11$ DFT? Black is 0, white is $\pm\pi$, red is positive, and blue is negative (solid red $\frac\pi2$, solid blue $-\frac\pi2$). The origin is at the center, $k_r$ increases downward, and $k_c$ to the right. For reference, A ramps from $-\pi$ in the top row to $\pi$ in the bottom row.

@fig hw11-2dph-F`,
    t`${P3.map((L, i) => `${i + 1}: **${L}**`).join(". ")}. (Worked out here by computing each DFT and comparing every cell.)

An impulse at $(r_0,c_0)$ has DFT $\frac1{121}e^{-j2\pi(k_rr_0+k_cc_0)/11}$: a linear phase ramp. The ramp runs in the direction of $(r_0,c_0)$, and its slope grows with the distance from the origin.

- **1** (impulse one row above the center, $r_0=-1$): the angle is $\frac{2\pi k_r}{11}$, a vertical ramp from about $-\pi$ to $\pi$: **A**.
- **2** ($r_0=c_0=-1$): a diagonal ramp: **I**. **4** ($r_0=c_0=-2$): the same diagonal ramp, twice as steep: **K**. **3** (the corner, $r_0=c_0=-5$): the steepest, a checkerboard-like pattern: **Y**.
- **5** ($r_0=1$, $c_0=3$): a steep ramp that is mostly horizontal: **Z**.
- **6** (two impulses, symmetric about the origin): the sum is real, $2\cos(\cdot)$, so the angle is only 0 or $\pi$, in diagonal bands: **Q**. **7** (two impulses at $r=\pm2$): bands across $k_r$ only: **P**.
- **8** (a full row at $r_0=2$ plus one impulse at the origin): the row is nonzero only at $k_c=0$, so the angle varies only down the center column: **U**.`,
    P3.map((L, i) => tpart(`Image ${i + 1}`, L)), false);

  const P4 = ["B", "G", "F", "E", "A", "D", "C"];
  hw(3715, 11, 17, "Fourier matching: outlines of shapes and their DFT magnitudes", ["2D DFT", "Matching"],
    t`In each image, white is 1 and black is 0; the origin is in the lower-left corner.

@fig hw11-fm-f

Each panel below shows the DFT magnitudes of one of the images (origin at the center). Which transform (A–G) goes with each image (1–7)?

@fig hw11-fm-F`,
    t`${P4.map((L, i) => `${i + 1}: **${L}**`).join(". ")}. (Worked out here; correlating each computed DFT magnitude with the panels gives the same answers.)

A straight edge gives a streak in the DFT, perpendicular to the edge. Parallel edges share a streak. So the streak directions count the edge directions.

- **1** (circle): no straight edges, so the DFT is rotationally symmetric, with rings: **B**.
- **2** (square): two edge directions give a cross: **G**.
- **4** (octagon): four edge directions give 8 streaks, a cross plus an X: **E**.
- **5** (hexagon) and **7** (triangle) both have three edge directions (6 streaks). The hexagon's parallel opposite sides make ripples along each streak (**A**). The triangle's streaks are clean (**C**).
- **6** (pentagon): five edge directions, none parallel, give 10 streaks: **D**.
- **3** (stick figure): no regular structure, a blob with ring-like texture from the round head: **F**.`,
    P4.map((L, i) => tpart(`Image ${i + 1}`, L)), false);

  const P5 = ["D", "B", "C", "A", "F", "E", "G"];
  hw(3716, 11, 17, "Fourier picture matching: photos and their DFT magnitudes", ["2D DFT", "Images", "Matching"],
    t`In each image, white is 1, black 0, and grays between; the origin is in the lower-left corner.

@fig hw11-fpm-f

Each panel below shows the DFT magnitudes of one of the images (origin at the center). Which transform (A–G) goes with each image (1–7)?

@fig hw11-fpm-F`,
    t`${P5.map((L, i) => `${i + 1}: **${L}**`).join(". ")}. (Worked out here by reasoning; the official key was not out yet.)

- **3** (honeycomb): a periodic hexagonal pattern gives a hexagonal lattice of bright dots: **C**.
- **5** (STOP sign): a large octagon gives a compact center with an 8-point star: **F**.
- **1** (sea and horizon): mostly horizontal structure (the horizon and the waves), so the energy spreads along the vertical $k$ axis: **D**.
- **7** (facade with a regular grid of windows): a strong cross with periodic dots along the axes from the window spacing: **G**. **6** (a busier street scene) also has strong horizontal and vertical lines, but less regular: the other cross, **E**.
- **2** (a few large peppers) is smooth, so its energy stays near the origin: the small blob, **B**. **4** (many small peppers) has more fine detail: the wider blob, **A**.`,
    P5.map((L, i) => tpart(`Image ${i + 1}`, L)), false);

  hw(3717, 11, 17, "MIT logo lab: DTFTs of pulses and rectangles", ["DTFT", "2D Fourier Transform"],
    t`The lab builds an image from white rectangles on a black background, and makes each rectangle as a horizontal pulse times a vertical pulse. (The lab itself is Python code with lib6300; these are its pencil-and-paper parts.)

**Part a.** Find a closed form for the DTFT $F(\Omega)$ of $f[n]=1$ for $0\le n<W$ (0 otherwise).

**Part b.** Find the DTFT of the shifted pulse $f_{n_0}[n]=f[n-n_0]$.

**Part c.** Find the 2D DTFT $G(\Omega_r,\Omega_c)$ of $g[r,c]=1$ for $0\le r<W_r$ and $0\le c<W_c$ (0 otherwise).

**Part d.** Find the 2D DTFT of the shifted rectangle $g[r-r_0,c-c_0]$.

To check your closed forms, enter the values below.`,
    t`**Part a.** $F(\Omega)=\sum_{n=0}^{W-1}e^{-j\Omega n}=\dfrac{1-e^{-j\Omega W}}{1-e^{-j\Omega}}=e^{-j\Omega(W-1)/2}\dfrac{\sin(\Omega W/2)}{\sin(\Omega/2)}$. Then $F(0)=W$. For $W=5$, $F(\pi)=1-1+1-1+1=1$. For $W=4$, $F(\pi/2)=1-j-1+j=0$.

**Part b.** A shift multiplies by a phase: $F_{n_0}(\Omega)=e^{-j\Omega n_0}F(\Omega)$. The magnitude does not change.

**Part c.** $g$ is separable, so $G(\Omega_r,\Omega_c)=F_{W_r}(\Omega_r)F_{W_c}(\Omega_c)$, the product of the two 1D closed forms. $G(0,0)=W_rW_c$, the number of white pixels.

**Part d.** $G_{r_0,c_0}=e^{-j(\Omega_rr_0+\Omega_cc_0)}G(\Omega_r,\Omega_c)$. The magnitude does not change.`,
    [part("$F(0)$ for $W=5$", "5"), part("$F(\\pi)$ for $W=5$", "1"), part("$|F(\\pi/2)|$ for $W=4$", "0"), part("$|F_{n_0}(\\pi)|$ for $W=5$, $n_0=7$", "1"),
      part("$G(0,0)$ for $W_r=3$, $W_c=8$", "24"), part("$|G_{r_0,c_0}(0,0)|$ for $W_r=3$, $W_c=8$, $r_0=c_0=10$", "24")]);

  for (const p of P) for (const q of p.parts) if (!q.accept && q.tol === undefined && Number.isInteger(root.Expr.evaluate(q.answer))) q.tol = 0;
  root.PROBLEMS = (root.PROBLEMS || []).concat(P);
})(typeof window !== "undefined" ? window : globalThis);
