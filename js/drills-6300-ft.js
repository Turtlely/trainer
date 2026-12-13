// Transform-intuition drills for the 6.3000 final (Fall 2026):
//   s_2dpat   2D image -> |2D DFT| matching, 32x32 dots and bars (review sheet "Two-Dimensional Patterns")
//   s_2dsq    2D image -> |2D DFT| matching, 48x48 arrays of squares (review sheet "Squares")
//   s_ftshape signal -> Fourier transform shape matching, CT or DT (delta, comb, pulse, sinc, Gaussian, ...)
//   s_ftscale one parameter changes: pick the plot of the new transform (or the new signal) from 5 plots
// Images are drawn as 8-bit grayscale BMP data URIs inside the SVG figures, from the actual DFTs.
// Each generator also returns its data under "_" for scripts/check-drills-6300.js.
// Load after drills-6300.js.
(function (root) {
  const D = root.Drills6300, F = root.Fig, PI = Math.PI;
  const panels = D._panels;
  let figSeq = 0;
  const fig = (m) => { const k = `spft-${++figSeq}`; F.def(k, m); return `@fig ${k}`; };
  const LET = (i) => String.fromCharCode(65 + i);
  const isInt = (v) => Math.abs(v - Math.round(v)) < 1e-9;

  // Short plain-text value for plot labels: integers, multiples of π, small fractions.
  function fmt(v) {
    if (isInt(v)) return String(Math.round(v));
    for (const d of [1, 2, 3, 4]) { const n = (v * d) / PI; if (isInt(n) && Math.round(n)) { const k = Math.round(n); return `${k === 1 ? "" : k === -1 ? "-" : k}π${d > 1 ? "/" + d : ""}`; } }
    for (const d of [2, 3, 4, 5, 8]) if (isInt(v * d)) return `${Math.round(v * d)}/${d}`;
    return v.toFixed(2);
  }
  // The same for TeX.
  const tfmt = (v) => fmt(v).replace(/π/g, "\\pi ").replace(/^(-?)([^/]*)\/(\d+)$/, (_, s, n, d) => `${s}\\tfrac{${n || 1}}{${d}}`);

  // ================================================================ 2D images
  const b64 = (bin) => (typeof btoa === "function" ? btoa(bin) : Buffer.from(bin, "binary").toString("base64"));
  // 8-bit grayscale BMP; vals[r*N+c] in [0,1], row 0 at the top.
  function bmp(vals, N) {
    const rowBytes = (N + 3) & ~3, off = 14 + 40 + 1024, size = off + rowBytes * N;
    const b = new Uint8Array(size), dv = new DataView(b.buffer);
    b[0] = 66; b[1] = 77; dv.setUint32(2, size, true); dv.setUint32(10, off, true);
    dv.setUint32(14, 40, true); dv.setInt32(18, N, true); dv.setInt32(22, N, true); dv.setUint16(26, 1, true); dv.setUint16(28, 8, true);
    dv.setUint32(34, rowBytes * N, true); dv.setUint32(46, 256, true);
    for (let i = 0; i < 256; i++) b[54 + 4 * i] = b[55 + 4 * i] = b[56 + 4 * i] = i;
    for (let r = 0; r < N; r++) { const row = off + (N - 1 - r) * rowBytes; for (let c = 0; c < N; c++) b[row + c] = Math.round(255 * Math.max(0, Math.min(1, vals[r * N + c]))); }
    let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return "data:image/bmp;base64," + b64(s);
  }
  // A grid of labeled square images.
  function imgGrid(list, N, cols, px) {
    const cw = px + 18, ch = px + 34, rows = Math.ceil(list.length / cols);
    let s = "";
    list.forEach((it, i) => {
      const x = (i % cols) * cw + 9, y = Math.floor(i / cols) * ch;
      s += F.t(x + px / 2, y + 12, it.label, { b: true, s: 13 });
      s += `<image x="${x}" y="${y + 22}" width="${px}" height="${px}" preserveAspectRatio="none" style="image-rendering:pixelated" href="${bmp(it.vals, N)}"/>`;
      s += `<rect x="${x}" y="${y + 22}" width="${px}" height="${px}" fill="none" class="ln mut" stroke-width="1"/>`;
    });
    return F.svg(cols * cw + 9, rows * ch + 2, s);
  }
  // |2D DFT|, computed row by row then column by column, shifted so k=0 is at index N/2, scaled to max 1.
  function dft2mag(f, N) {
    const co = Array.from({ length: N }, (_, k) => Math.cos((2 * PI * k) / N)), si = Array.from({ length: N }, (_, k) => -Math.sin((2 * PI * k) / N));
    const ar = new Float64Array(N * N), ai = new Float64Array(N * N);
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) { let sr = 0, sm = 0; for (let c = 0; c < N; c++) { const v = f[r * N + c]; if (!v) continue; const m = (k * c) % N; sr += v * co[m]; sm += v * si[m]; } ar[r * N + k] = sr; ai[r * N + k] = sm; }
    const out = new Float64Array(N * N); let mx = 0;
    for (let kc = 0; kc < N; kc++) for (let kr = 0; kr < N; kr++) {
      let sr = 0, sm = 0;
      for (let r = 0; r < N; r++) { const m = (kr * r) % N, xr = ar[r * N + kc], xi = ai[r * N + kc]; sr += xr * co[m] - xi * si[m]; sm += xr * si[m] + xi * co[m]; }
      const v = Math.hypot(sr, sm), i = ((kr + N / 2) % N) * N + ((kc + N / 2) % N);
      out[i] = v; if (v > mx) mx = v;
    }
    for (let i = 0; i < out.length; i++) out[i] = mx ? out[i] / mx : 0;
    return out;
  }
  // Image from a shape (h x w array) stamped at center-relative positions [r, c]; (0,0) is index N/2.
  function render(it, N) {
    const f = new Float64Array(N * N);
    for (const [pr, pc] of it.pos) for (let i = 0; i < it.h; i++) for (let j = 0; j < it.w; j++) {
      const r = ((pr + N / 2 - Math.floor(it.h / 2) + i) % N + N) % N, c = ((pc + N / 2 - Math.floor(it.w / 2) + j) % N + N) % N;
      f[r * N + c] = Math.min(1, f[r * N + c] + it.shape[i * it.w + j]);
    }
    return f;
  }
  const maxdiff = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
  const centered = (m, d) => Array.from({ length: m }, (_, i) => Math.round((i - (m - 1) / 2) * d - 0.01));
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const zeroAt = (N, L) => (isInt(N / L) ? `${N / L}` : `\\approx${(N / L).toFixed(1)}`);

  // Copies along one axis -> text about the k axis.
  function copiesWhy(N, m, d, ax) {
    if (m === 1) return "";
    const sp = isInt(N / d) ? `${N / d}` : `${(N / d).toFixed(1)}`;
    if (m === 2) return ` Two copies ${d} apart along $${ax}$ multiply $|F|$ by $|\\cos(\\pi k_${ax}\\cdot${d}/${N})|$: bright lines every ${sp} along $k_${ax}$, dark halfway between.`;
    return ` ${m} copies ${d} apart along $${ax}$: sharp peaks every ${sp} along $k_${ax}$, with ${plural(m - 2, "faint ripple")} between neighboring peaks.`;
  }

  // ---- pattern items (32 x 32): dots, bars, small squares, in grids of copies
  function patternItem(R, N) {
    for (;;) {
      const kind = R.pick(["dot", "dot", "vbar", "hbar", "vbar", "hbar", "sq"]);
      const L = R.pick([3, 4, 5, 6, 8]);
      const [h, w] = kind === "dot" ? [1, 1] : kind === "vbar" ? [L, 1] : kind === "hbar" ? [1, L] : [2, 2];
      const opts = [[1, 0], [1, 0], [2, 4], [2, 8], [2, 16], [4, 4], [4, 8], [3, 8]];
      const [mr, dr] = R.pick(opts), [mc, dc] = R.pick(opts);
      if (mr === 1 && mc === 1 && kind === "dot") continue;
      if ((mr - 1) * dr + h > N - 2 || (mc - 1) * dc + w > N - 2) continue;
      if ((mr > 1 && dr <= h) || (mc > 1 && dc <= w)) continue;
      const pos = []; for (const r of centered(mr, dr)) for (const c of centered(mc, dc)) pos.push([r, c]);
      const shapeTxt = kind === "dot" ? "single pixels" : kind === "vbar" ? `vertical bars ${L} pixels tall` : kind === "hbar" ? `horizontal bars ${L} pixels wide` : "2×2 squares";
      const desc = mr * mc === 1 ? (kind === "vbar" ? `one vertical bar, ${L} pixels tall` : kind === "hbar" ? `one horizontal bar, ${L} pixels wide` : "one 2×2 square")
        : `${mr} row${mr > 1 ? "s" : ""} × ${mc} column${mc > 1 ? "s" : ""} of ${shapeTxt}${mr > 1 ? `, rows ${dr} apart` : ""}${mc > 1 ? `, columns ${dc} apart` : ""}`;
      let why = kind === "dot" ? "One pixel has a flat DFT, so only the arrangement of copies shapes $|F|$."
        : kind === "vbar" ? `A vertical bar ${L} pixels tall is long along $r$, so its DFT is narrow along $k_r$: it falls to 0 at $k_r=\\pm${zeroAt(N, L)}$ and does not change along $k_c$. That makes a horizontal band.`
        : kind === "hbar" ? `A horizontal bar ${L} pixels wide is long along $c$, so its DFT is narrow along $k_c$: it falls to 0 at $k_c=\\pm${zeroAt(N, L)}$ and does not change along $k_r$. That makes a vertical band.`
        : "A 2×2 square has a broad, smooth envelope that dims toward the edges ($|k|$ near 16) and reaches 0 there.";
      why += copiesWhy(N, mr, dr, "r") + copiesWhy(N, mc, dc, "c");
      return { kind, h, w, shape: new Float64Array(h * w).fill(1), pos, desc, why, key: `${kind}${L}:${mr}/${dr}:${mc}/${dc}` };
    }
  }

  // ---- square-array items (48 x 48): full grids, checkerboards, grids without corners, blurred squares
  function squareItem(R, N) {
    for (;;) {
      const s = R.pick([1, 2, 3, 4, 6]), d = R.pick([6, 8, 12]), m = R.pick([2, 3, 4, 4, 6]);
      const kind = R.pick(["full", "full", "full", "checker", "corners", "blur"]);
      if ((m - 1) * d + s + (kind === "blur" ? 2 : 0) > N - 2 || d < s + 2) continue;
      if (kind === "corners" && m !== 4) continue;
      if (kind === "checker" && m < 3) continue;
      if (kind === "blur" && s < 2) continue;
      const cs = centered(m, d), pos = [];
      cs.forEach((r, i) => cs.forEach((c, j) => {
        if (kind === "checker" && (i + j) % 2) return;
        if (kind === "corners" && (i === 0 || i === m - 1) && (j === 0 || j === m - 1)) return;
        pos.push([r, c]);
      }));
      let h = s, w = s, shape = new Float64Array(s * s).fill(1);
      if (kind === "blur") { // the square convolved with [1 2 1]/4 along each axis, scaled to peak 1
        h = w = s + 2; const k = [1, 2, 1], row = Array(s + 2).fill(0);
        for (let i = 0; i < s; i++) for (let j = 0; j < 3; j++) row[i + j] += k[j];
        const mx = Math.max(...row); shape = new Float64Array(h * w);
        for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) shape[i * w + j] = (row[i] * row[j]) / (mx * mx);
      }
      const sp = N / d;
      const sizeWhy = s === 1 ? "Each square is one pixel, so the envelope is flat and the peaks stay bright out to the edge."
        : `Each square is ${s}×${s}, so the envelope reaches 0 at $|k_r|$ or $|k_c|=${N / s}$: the peaks fade away from the center${N / s < 24 ? " and come back weaker past the first zero" : ""}.`;
      const desc = { full: `a ${m}×${m} grid of ${s}×${s} squares, ${d} pixels apart`, checker: `${s}×${s} squares on a checkerboard (every other spot of a ${m}×${m} grid, spacing ${d})`,
        corners: `a 4×4 grid of ${s}×${s} squares, ${d} apart, with the 4 corner squares missing`, blur: `a ${m}×${m} grid of blurred ${s}×${s} squares, ${d} apart` }[kind];
      let why = kind === "checker"
        ? `The checkerboard repeats every ${d} pixels diagonally, so peaks sit at multiples of ${N / (2 * d)} along each axis, but only where $(k_r+k_c)/${N / (2 * d)}$ is even: a checkerboard of peaks, rotated 45° from a plain grid.`
        : `Spacing ${d}: peaks every ${sp} bins along both $k_r$ and $k_c$.`;
      if (kind === "full" || kind === "blur") why += m === 2 ? " Two copies per row: a cosine pattern, with dark lines halfway between peaks." : ` ${m} copies per row: sharp peaks, with ${plural(m - 2, "faint ripple")} between them.`;
      if (kind === "corners") why += " Without the corners the image is not a product of a row pattern and a column pattern, so the bins between the main peaks are not all dark: a few dim dots appear between them.";
      why += " " + (kind === "blur" ? "The blur is a low-pass filter: the outer peaks fade faster and more smoothly than for sharp squares of the same size." : sizeWhy);
      return { kind, h, w, shape, pos, desc, why, key: `${kind}:${s}:${d}:${m}` };
    }
  }

  function match2d(R, N, count, extra, sampler) {
    const all = [];
    for (let guard = 0; all.length < count + extra && guard < 2000; guard++) {
      const it = sampler(R, N);
      if (all.some((o) => o.key === it.key)) continue;
      it.f = render(it, N); it.mag = dft2mag(it.f, N);
      if (all.some((o) => maxdiff(o.mag, it.mag) < 0.15)) continue;
      all.push(it);
    }
    const sel = all.slice(0, count), order = R.shuffle(all.map((_, i) => i));
    const labelOf = (i) => LET(order.indexOf(i));
    return { sel, all, order, answer: sel.map((_, i) => labelOf(i)) };
  }

  const RULES2D = `**Rules for matching 2D DFT magnitudes**
- Copies $d$ pixels apart along an axis give peaks $N/d$ bins apart along the **same** axis of $k$. Closer copies, farther peaks.
- A shape that is long along one axis gives a transform that is narrow along that axis: a vertical bar gives a horizontal band.
- More copies give sharper peaks, with $m-2$ faint ripples between neighbors for $m$ copies; two copies give a cosine with dark lines halfway.
- The size of each piece sets the envelope: a piece $L$ pixels long has its first zero at $N/L$ bins. A single pixel has a flat envelope.
- $|F|$ ignores shifts, so only the shape and the spacing matter, not where the pattern sits.
- Real images have $|F[k_r,k_c]|=|F[-k_r,-k_c]|$: every panel is symmetric through its center.`;

  function twoD(R, N, count, extra, sampler, styleName, px) {
    const ms = match2d(R, N, count, extra, sampler);
    const sig = ms.sel.map((it, i) => ({ label: `f${i}`, vals: it.f }));
    const pan = ms.order.map((idx, i) => ({ label: LET(i), vals: ms.all[idx].mag }));
    const lastL = LET(pan.length - 1);
    return {
      title: `2D DFT matching: ${styleName}`,
      statement: `**2D DFT matching (review sheet "${styleName}" style).** Each image $f_i[r,c]$ has ${N}×${N} pixels; black is 0 and white is 1, and $r=c=0$ is at the center. Panels A–${lastL} show 2D DFT magnitudes $|F[k_r,k_c]|$ (${N}-point in each direction) with $k_r=k_c=0$ at the center; black is 0 and white is the largest value in that panel. ${extra} panels match no image. Match each image to the magnitude of its DFT.

${fig(imgGrid(sig, N, 4, px))}

${fig(imgGrid(pan, N, 4, px))}`,
      grids: [{ id: "m", caption: "DFT panel letter for each image", rowLabels: sig.map((s) => s.label), colLabels: ["DFT"], answer: ms.answer.map((a) => [a]), kind: "text" }],
      parts: [],
      solution: ms.sel.map((it, i) => `- $f_${i}$ (${it.desc}): **${ms.answer[i]}**. ${it.why}`).join("\n") + "\n\n" + RULES2D,
      _: { N, items: ms.sel.map((it) => it.f), panels: pan.map((p) => ({ label: p.label, mag: p.vals })) },
    };
  }
  const pat2d = (R) => twoD(R, 32, 8, 2, patternItem, "Two-Dimensional Patterns", 112);
  const sq2d = (R) => twoD(R, 48, 6, 2, squareItem, "Squares", 132);

  // ================================================================ 1D transform shapes
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  const TS = lin(-4, 4, 401), WS = lin(-4 * PI, 4 * PI, 401), NS = lin(-10, 10, 21), OS = lin(-PI, PI, 401);
  const nz = (w) => (Math.abs(w) < 1e-9 ? 1e-9 : w);
  const sincw = (w, W) => (2 * Math.sin((nz(w) * W) / 2)) / nz(w); // ∫_{-W/2}^{W/2} e^{-jωt} dt
  // Impulse lists: [[location, area], ...] within a range.
  const combAt = (step, area, lo, hi) => { const out = []; for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9; k++) out.push([k * step, area]); return out; };

  // Each family: params, tex(p), and sig / ft as { line: f } or { imp: [[x, area]] }; abs: plot |X|.
  const CT = {
    rect: { ps: [1, 2, 4], tex: (W) => `x(t)=1\\text{ for }|t|<${tfmt(W / 2)}\\ \\text{(width ${W})}`, sig: (W) => ({ line: (t) => +(Math.abs(t) < W / 2) }), ft: (W) => ({ line: (w) => sincw(w, W) }),
      why: (W) => `$X(\\omega)=\\frac{2\\sin(${tfmt(W / 2)}\\omega)}{\\omega}$: height $X(0)=${W}$ (the area of the pulse) and first zeros at $\\omega=\\pm${tfmt((2 * PI) / W)}$. A wider pulse gives a taller, narrower sinc.` },
    tri: { ps: [1, 2], tex: (a) => `x(t)=1-|t|/${a}\\text{ for }|t|<${a}\\ \\text{(triangle)}`, sig: (a) => ({ line: (t) => Math.max(0, 1 - Math.abs(t) / a) }), ft: (a) => ({ line: (w) => (sincw(w, a) ** 2) / a }),
      why: (a) => `A triangle is a pulse of width ${a} convolved with itself (divided by ${a}), so $X(\\omega)=\\frac1{${a}}\\left(\\frac{2\\sin(${tfmt(a / 2)}\\omega)}{\\omega}\\right)^2$: never negative, $X(0)=${a}$, zeros at $\\pm${tfmt((2 * PI) / a)}$, and the side lobes die off fast.` },
    gauss: { ps: [0.5, 1, 2], tex: (s) => `x(t)=e^{-t^2/(2\\cdot${s}^2)}\\ \\text{(Gaussian, }\\sigma=${s})`, sig: (s) => ({ line: (t) => Math.exp(-(t * t) / (2 * s * s)) }), ft: (s) => ({ line: (w) => s * Math.sqrt(2 * PI) * Math.exp(-(s * s * w * w) / 2) }),
      why: (s) => `A Gaussian transforms to a Gaussian: $X(\\omega)=${s}\\sqrt{2\\pi}\\,e^{-${s}^2\\omega^2/2}$. Its width in $\\omega$ is $1/\\sigma=${tfmt(1 / s)}$ and its height is $\\sigma\\sqrt{2\\pi}\\approx${(s * Math.sqrt(2 * PI)).toFixed(2)}$. No side lobes.` },
    sinc: { ps: [PI, 2 * PI, 3 * PI], tex: (B) => `x(t)=\\frac{\\sin(${tfmt(B)}t)}{\\pi t}`, sig: (B) => ({ line: (t) => (Math.abs(t) < 1e-9 ? B / PI : Math.sin(B * t) / (PI * t)) }), ft: (B) => ({ line: (w) => +(Math.abs(w) < B) }),
      why: (B) => `sinc $\\leftrightarrow$ rectangle: $X(\\omega)=1$ for $|\\omega|<${tfmt(B)}$, else 0. A taller, narrower sinc (larger $B$, $x(0)=B/\\pi$) gives a wider rectangle of the same height 1.` },
    delta: { ps: [0], tex: () => `x(t)=\\delta(t)`, sig: () => ({ imp: [[0, 1]] }), ft: () => ({ line: () => 1 }), key: () => "flat",
      why: () => "An impulse contains every frequency equally: $X(\\omega)=1$, flat." },
    dshift: { ps: [1, 2], tex: (d) => `x(t)=\\delta(t-${d})`, sig: (d) => ({ imp: [[d, 1]] }), ft: () => ({ line: () => 1 }), abs: true, key: () => "flat",
      why: (d) => `$X(\\omega)=e^{-j${d}\\omega}$: a delay changes only the phase, so $|X(\\omega)|=1$, the same plot as $\\delta(t)$.` },
    const: { ps: [1], tex: () => `x(t)=1`, sig: () => ({ line: () => 1 }), ft: () => ({ imp: [[0, 2 * PI]] }),
      why: () => "A constant has only the frequency 0: $X(\\omega)=2\\pi\\delta(\\omega)$, one impulse of area $2\\pi$." },
    comb: { ps: [0.5, 1, 2], tex: (T) => `x(t)=\\sum_n\\delta(t-${T === 1 ? "" : tfmt(T)}n)\\ \\text{(impulse train, period ${T})}`, sig: (T) => ({ imp: combAt(T, 1, -4, 4) }), ft: (T) => ({ imp: combAt((2 * PI) / T, (2 * PI) / T, -4 * PI, 4 * PI) }),
      why: (T) => `An impulse train transforms to an impulse train: $X(\\omega)=\\frac{2\\pi}{${T}}\\sum_k\\delta(\\omega-k\\cdot${tfmt((2 * PI) / T)})$. Period ${T} in time gives spacing $${tfmt((2 * PI) / T)}$ and area $${tfmt((2 * PI) / T)}$ in frequency: closer impulses in time, farther apart in frequency.` },
    cos: { ps: [PI, 2 * PI, 3 * PI], tex: (w0) => `x(t)=\\cos(${tfmt(w0)}t)`, sig: (w0) => ({ line: (t) => Math.cos(w0 * t) }), ft: (w0) => ({ imp: [[-w0, PI], [w0, PI]] }),
      why: (w0) => `$X(\\omega)=\\pi\\delta(\\omega-${tfmt(w0)})+\\pi\\delta(\\omega+${tfmt(w0)})$: two impulses of area $\\pi$ at $\\pm${tfmt(w0)}$.` },
    dexp: { ps: [1, 3], tex: (a) => `x(t)=e^{-${a === 1 ? "" : a}|t|}`, sig: (a) => ({ line: (t) => Math.exp(-a * Math.abs(t)) }), ft: (a) => ({ line: (w) => (2 * a) / (a * a + w * w) }),
      why: (a) => `$X(\\omega)=\\frac{2\\cdot${a}}{${a * a}+\\omega^2}$: height $${tfmt(2 / a)}$ at 0, half height at $|\\omega|=${a}$. The sharp corner at $t=0$ makes the tails fall off slowly (like $1/\\omega^2$).` },
    cexp: { ps: [1, 3], tex: (a) => `x(t)=e^{-${a === 1 ? "" : a}t}u(t)`, sig: (a) => ({ line: (t) => (t >= 0 ? Math.exp(-a * t) : 0) }), ft: (a) => ({ line: (w) => 1 / Math.hypot(a, w) }), abs: true,
      why: (a) => `$X(\\omega)=\\frac1{${a}+j\\omega}$ is complex; $|X(\\omega)|=\\frac1{\\sqrt{${a * a}+\\omega^2}}$: peak $${tfmt(1 / a)}$ at 0 and a slow $1/|\\omega|$ tail (from the jump at $t=0$).` },
    rectcos: { ps: [2 * PI, 3 * PI], tex: (w0) => `x(t)=\\cos(${tfmt(w0)}t)\\text{ for }|t|<1\\ \\text{(a pulse of width 2 times a cosine)}`, sig: (w0) => ({ line: (t) => (Math.abs(t) < 1 ? Math.cos(w0 * t) : 0) }), ft: (w0) => ({ line: (w) => (sincw(w - w0, 2) + sincw(w + w0, 2)) / 2 }),
      why: (w0) => `Multiplying by $\\cos(${tfmt(w0)}t)$ shifts half of the pulse transform to each of $\\pm${tfmt(w0)}$: two sincs of height 1 (half of the pulse area 2), with zeros $\\pi$ from each center.` },
    twod: { ps: [0.5, 1], tex: (d) => `x(t)=\\delta(t-${d})+\\delta(t+${d})`, sig: (d) => ({ imp: [[-d, 1], [d, 1]] }), ft: (d) => ({ line: (w) => 2 * Math.cos(w * d) }),
      why: (d) => `$X(\\omega)=e^{-j${d}\\omega}+e^{j${d}\\omega}=2\\cos(${d}\\omega)$: a cosine in frequency with period $${tfmt((2 * PI) / d)}$. Impulses farther apart give a faster ripple.` },
  };
  const geoMag = (a) => (w) => 1 / Math.hypot(1 - a * Math.cos(w), a * Math.sin(w));
  const dirich = (L) => (w) => (Math.abs(Math.sin(w / 2)) < 1e-9 ? L : Math.sin((w * L) / 2) / Math.sin(w / 2));
  const DT = {
    imp: { ps: [0], tex: () => `x[n]=\\delta[n]`, sig: () => ({ imp: [[0, 1]] }), ft: () => ({ line: () => 1 }), key: () => "flat",
      why: () => "$X(\\Omega)=1$ for every $\\Omega$: flat." },
    shift: { ps: [2, 3], tex: (n0) => `x[n]=\\delta[n-${n0}]`, sig: (n0) => ({ imp: [[n0, 1]] }), ft: () => ({ line: () => 1 }), abs: true, key: () => "flat",
      why: (n0) => `$X(\\Omega)=e^{-j${n0}\\Omega}$: only the phase changes, so $|X|=1$, the same plot as $\\delta[n]$.` },
    pulse: { ps: [1, 2, 4], tex: (M) => `x[n]=1\\text{ for }|n|\\le${M}\\ \\text{(${2 * M + 1} samples)}`, sig: (M) => ({ imp: NS.filter((n) => Math.abs(n) <= M).map((n) => [n, 1]) }), ft: (M) => ({ line: dirich(2 * M + 1) }),
      why: (M) => `$X(\\Omega)=\\frac{\\sin(${2 * M + 1}\\Omega/2)}{\\sin(\\Omega/2)}$: height ${2 * M + 1} (the number of samples) at $\\Omega=0$ and zeros at multiples of $2\\pi/${2 * M + 1}$. More samples, taller and narrower.` },
    dconst: { ps: [1], tex: () => `x[n]=1`, sig: () => ({ imp: NS.map((n) => [n, 1]) }), ft: () => ({ imp: [[0, 2 * PI]] }),
      why: () => "$X(\\Omega)=2\\pi\\delta(\\Omega)$ in $-\\pi<\\Omega\\le\\pi$ (repeating every $2\\pi$)." },
    dcos: { ps: [PI / 4, PI / 2, (3 * PI) / 4], tex: (w0) => `x[n]=\\cos(${tfmt(w0)}n)`, sig: (w0) => ({ imp: NS.map((n) => [n, Math.cos(w0 * n)]) }), ft: (w0) => ({ imp: [[-w0, PI], [w0, PI]] }),
      why: (w0) => `Impulses of area $\\pi$ at $\\Omega=\\pm${tfmt(w0)}$.` },
    alt: { ps: [1], tex: () => `x[n]=(-1)^n`, sig: () => ({ imp: NS.map((n) => [n, n % 2 ? -1 : 1]) }), ft: () => ({ imp: [[-PI, 2 * PI], [PI, 2 * PI]] }),
      why: () => "$(-1)^n=e^{j\\pi n}$: one impulse of area $2\\pi$ at $\\Omega=\\pi$ (drawn at both $\\pm\\pi$, which are the same frequency). The fastest DT signal sits at the edge." },
    geo: { ps: [0.5, 0.8, -0.8], tex: (a) => `x[n]=(${a})^n u[n]`, sig: (a) => ({ imp: NS.filter((n) => n >= 0).map((n) => [n, a ** n]) }), ft: (a) => ({ line: geoMag(a) }), abs: true,
      why: (a) => `$|X(\\Omega)|=\\frac1{|1-${a < 0 ? `(${a})` : a}e^{-j\\Omega}|}$: ${a > 0 ? `a low-pass peak of $\\frac1{1-${a}}=${tfmt(1 / (1 - a))}$ at $\\Omega=0$` : `a high-pass peak of $\\frac1{1-0.8}=5$ at $\\Omega=\\pm\\pi$, because the signs alternate`}. The closer $|a|$ is to 1, the taller and narrower the peak.` },
    dcomb: { ps: [2, 4], tex: (P) => `x[n]=\\sum_k\\delta[n-${P}k]\\ \\text{(${P === 2 ? "every other sample" : `every ${P}th sample`})}`, sig: (P) => ({ imp: NS.filter((n) => n % P === 0).map((n) => [n, 1]) }), ft: (P) => ({ imp: combAt((2 * PI) / P, (2 * PI) / P, -PI, PI) }),
      why: (P) => `Impulses of area $${tfmt((2 * PI) / P)}$ every $${tfmt((2 * PI) / P)}$ in $\\Omega$ (${P === 2 ? "at 0 and $\\pm\\pi$" : "at 0, $\\pm\\pi/2$, and $\\pm\\pi$"}).` },
    dsinc: { ps: [PI / 4, PI / 2], tex: (wc) => `x[n]=\\frac{\\sin(${tfmt(wc)}n)}{\\pi n}`, sig: (wc) => ({ imp: NS.map((n) => [n, n ? Math.sin(wc * n) / (PI * n) : wc / PI]) }), ft: (wc) => ({ line: (w) => +(Math.abs(w) < wc) }),
      why: (wc) => `An ideal low-pass filter: $X(\\Omega)=1$ for $|\\Omega|<${tfmt(wc)}$ and 0 elsewhere in $|\\Omega|\\le\\pi$.` },
    diff: { ps: [1], tex: () => `x[n]=\\delta[n]-\\delta[n-1]`, sig: () => ({ imp: [[0, 1], [1, -1]] }), ft: () => ({ line: (w) => 2 * Math.abs(Math.sin(w / 2)) }), abs: true,
      why: () => "$|X(\\Omega)|=|1-e^{-j\\Omega}|=2|\\sin(\\Omega/2)|$: 0 at DC and 2 at $\\pm\\pi$, a high-pass filter." },
    sum2: { ps: [1], tex: () => `x[n]=\\delta[n]+\\delta[n-1]`, sig: () => ({ imp: [[0, 1], [1, 1]] }), ft: () => ({ line: (w) => 2 * Math.abs(Math.cos(w / 2)) }), abs: true,
      why: () => "$|X(\\Omega)|=|1+e^{-j\\Omega}|=2|\\cos(\\Omega/2)|$: 2 at DC and 0 at $\\pm\\pi$, a low-pass filter." },
    dgauss: { ps: [1, 3], tex: (s) => `x[n]=e^{-n^2/(2\\cdot${s}^2)}`, sig: (s) => ({ imp: NS.map((n) => [n, Math.exp(-(n * n) / (2 * s * s))]) }),
      ft: (s) => ({ line: (w) => { let v = 0; for (let n = -40; n <= 40; n++) v += Math.exp(-(n * n) / (2 * s * s)) * Math.cos(w * n); return v; } }),
      why: (s) => `Close to a Gaussian in $\\Omega$ of width about $1/${s}$, repeated every $2\\pi$; height $\\sum_n x[n]\\approx${(s * Math.sqrt(2 * PI)).toFixed(2)}$. ${s === 1 ? "The narrow one in $n$ is the wide one in $\\Omega$." : "The wide one in $n$ is the narrow one in $\\Omega$."}` },
  };

  // Plot a { line } or { imp } description on a grid.
  function plotOf(desc, grid, lo, hi, label, ticks, xlab) {
    let xs, ys, kind;
    if (desc.imp) { kind = "stem"; xs = desc.imp.map((p) => p[0]); ys = desc.imp.map((p) => p[1]); }
    else { kind = "line"; xs = grid; ys = grid.map(desc.line); }
    const mx = Math.max(...ys.map(Math.abs)), mn = Math.min(0, ...ys);
    const top = Math.max(...ys);
    const edge = kind === "stem" && xs.some((x) => Math.abs(x - hi) < 1e-9); // the axis letter would sit on an impulse
    return { label, kind, xs, ys, xrange: [lo, hi], yrange: [mn < -1e-9 ? mn * 1.15 : -0.05 * mx, mx * 1.15], yticks: [[top, fmt(top)]], xticks: ticks, xlab: edge ? "" : xlab };
  }
  const tticks = [[-4, "-4"], [-2, "-2"], [0, "0"], [2, "2"], [4, "4"]];
  const wticks = [[-4 * PI, "-4π"], [-2 * PI, "-2π"], [0, "0"], [2 * PI, "2π"], [4 * PI, "4π"]];
  const nticks = [[-10, "-10"], [-5, "-5"], [0, "0"], [5, "5"], [10, "10"]];
  const oticks = [[-PI, "-π"], [-PI / 2, "-π/2"], [0, "0"], [PI / 2, "π/2"], [PI, "π"]];

  function ftShape(R) {
    const ct = R.chance(0.5), FAM = ct ? CT : DT, names = Object.keys(FAM);
    const multi = R.shuffle(names.filter((n) => FAM[n].ps.length > 1)).slice(0, 2);
    const single = R.shuffle(names.filter((n) => !multi.includes(n))).slice(0, 2);
    const items = [];
    for (const n of multi) for (const p of R.shuffle(FAM[n].ps).slice(0, 2)) items.push({ n, p });
    for (const n of single) items.push({ n, p: R.pick(FAM[n].ps) });
    const pool = []; // distractors: unused parameters, then other families
    for (const n of multi) for (const p of FAM[n].ps) if (!items.some((i) => i.n === n && i.p === p)) pool.push({ n, p });
    for (const n of R.shuffle(names.filter((n) => !multi.includes(n) && !single.includes(n)))) pool.push({ n, p: R.pick(FAM[n].ps) });
    const keyOf = (it) => (FAM[it.n].key ? FAM[it.n].key(it.p) : `${it.n}:${it.p}`);
    const sel = R.shuffle(items);
    const extras = []; for (const it of pool) { if (extras.length >= 2) break; if (![...sel, ...extras].some((o) => keyOf(o) === keyOf(it))) extras.push(it); }
    const uniq = []; for (const it of [...sel, ...extras]) if (!uniq.some((u) => keyOf(u) === keyOf(it))) uniq.push(it);
    const order = R.shuffle(uniq);
    const answer = sel.map((it) => LET(order.findIndex((u) => keyOf(u) === keyOf(it))));
    const [glo, ghi, grid, gt, gx] = ct ? [-4 * PI, 4 * PI, WS, wticks, "ω"] : [-PI, PI, OS, oticks, "Ω"];
    const [slo, shi, sgrid, st, sx] = ct ? [-4, 4, TS, tticks, "t"] : [-10, 10, NS, nticks, "n"];
    const sigP = sel.map((it, i) => plotOf(FAM[it.n].sig(it.p), sgrid, slo, shi, `x${i}`, st, sx));
    const ftP = order.map((it, i) => plotOf(FAM[it.n].ft(it.p), grid, glo, ghi, LET(i), gt, gx));
    const absNote = (it) => (FAM[it.n].abs ? " (plotted as $|X|$)" : "");
    const X = ct ? "X(\\omega)" : "X(\\Omega)";
    return {
      title: `Transform shapes: ${ct ? "CT Fourier transforms" : "DT Fourier transforms"} (matching)`,
      statement: `**What does the transform look like?** Match each ${ct ? "continuous-time" : "discrete-time"} signal to its ${ct ? "Fourier transform $X(\\omega)=\\int x(t)e^{-j\\omega t}\\,dt$, shown for $|\\omega|\\le4\\pi$" : "DTFT $X(\\Omega)=\\sum_n x[n]e^{-j\\Omega n}$, shown for $|\\Omega|\\le\\pi$"}. Each plot shows $${X}$ when it is real and $|${X}|$ when it is complex. Stems ${ct ? "are impulses; a stem's height is the impulse's area" : "on the signal plots are samples; on the transform plots they are impulses, with height = area"}. Each plot has its own vertical scale, labeled with its top value. Some plots match no signal, and one plot can match two signals.

${sel.map((it, i) => `- $x_${i}$: $${FAM[it.n].tex(it.p)}$`).join("\n")}

${fig(panels(sigP, 3, 200, 92))}

${fig(panels(ftP, 3, 200, 92))}`,
      grids: [{ id: "m", caption: "Transform plot letter for each signal", rowLabels: sel.map((_, i) => `x${i}`), colLabels: ["plot"], answer: answer.map((a) => [a]), kind: "text" }],
      parts: [],
      solution: sel.map((it, i) => `- $${FAM[it.n].tex(it.p)}$: **${answer[i]}**${absNote(it)}. ${FAM[it.n].why(it.p)}`).join("\n")
        + `\n\n**Pairs to know.** Narrow in ${ct ? "time" : "$n$"} means wide in frequency, and the reverse. Impulse $\\leftrightarrow$ flat; constant $\\leftrightarrow$ impulse at 0; impulse train $\\leftrightarrow$ impulse train (period $T$ $\\to$ spacing $2\\pi/T$); pulse $\\leftrightarrow$ sinc; sinc $\\leftrightarrow$ pulse; Gaussian $\\leftrightarrow$ Gaussian; cosine $\\leftrightarrow$ two impulses. The value at frequency 0 is the area (or sum) of the signal. A shift changes only the phase.`,
      _: { ct, items: sel.map((it) => ({ n: it.n, p: it.p })), answer, order: order.map((it) => ({ n: it.n, p: it.p })) },
    };
  }

  // ================================================================ how the transform changes (graphical)
  // Each scenario: sig(p) and ft(p) as { line } or { imp }, pairs [p0, p1] of before/after values,
  // tex(p), change(p0, p1), why(p0, p1). abs: plot |X|. ct: continuous time. noInv: no "pick the new signal" form.
  const rectAt = (W, c = 0) => (t) => +(Math.abs(t - c) < W / 2);
  const ptrain = (T, W) => (t) => { const r = (((t + W / 2) % T) + T) % T; return +(r < W); };
  const lineTrain = (w0, area) => { const out = []; for (let k = -Math.ceil((40 * PI) / w0); k * w0 <= 40 * PI; k++) out.push([k * w0, area(k * w0)]); return out; };
  const SCN = [
    { ct: 1, name: "pulse", sig: (W) => ({ line: rectAt(W) }), ft: (W) => ({ line: (w) => sincw(w, W) }), pairs: [[1, 2], [2, 1], [1, 0.5], [2, 4]],
      tex: (W) => `x(t)=1\\text{ for }|t|<${tfmt(W / 2)}`, change: (a, b) => `the pulse width goes from ${fmt(a)} to ${fmt(b)}`,
      why: (a, b) => `$X(\\omega)=\\frac{2\\sin(\\omega W/2)}{\\omega}$: the height $X(0)=W$ is the area of the pulse and the first zeros are at $\\pm2\\pi/W$. Width ${fmt(a)} $\\to$ ${fmt(b)} moves the zeros from $\\pm${tfmt((2 * PI) / a)}$ to $\\pm${tfmt((2 * PI) / b)}$ and the peak from ${fmt(a)} to ${fmt(b)}.` },
    { ct: 1, name: "Gaussian", sig: (s) => ({ line: (t) => Math.exp(-(t * t) / (2 * s * s)) }), ft: (s) => ({ line: (w) => s * Math.sqrt(2 * PI) * Math.exp(-(s * s * w * w) / 2) }), pairs: [[0.5, 1], [1, 0.5], [1, 2], [2, 1]],
      tex: (s) => `x(t)=e^{-t^2/(2\\sigma^2)},\\ \\sigma=${tfmt(s)}`, change: (a, b) => `$\\sigma$ goes from ${fmt(a)} to ${fmt(b)}`,
      why: (a, b) => `$X(\\omega)=\\sigma\\sqrt{2\\pi}\\,e^{-\\sigma^2\\omega^2/2}$: width $1/\\sigma$ in $\\omega$, height $\\sigma\\sqrt{2\\pi}$ (the area). $\\sigma$ ${b > a ? "grows" : "shrinks"} by ${fmt(Math.max(a, b) / Math.min(a, b))}, so $X$ gets that many times ${b > a ? "narrower and taller" : "wider and lower"}.` },
    { ct: 1, name: "triangle", sig: (a) => ({ line: (t) => Math.max(0, 1 - Math.abs(t) / a) }), ft: (a) => ({ line: (w) => (sincw(w, a) ** 2) / a }), pairs: [[1, 2], [2, 1], [0.5, 1], [1, 0.5]],
      tex: (a) => `x(t)=1-|t|/${tfmt(a)}\\text{ for }|t|<${tfmt(a)}`, change: (a, b) => `the half-width goes from ${fmt(a)} to ${fmt(b)}`,
      why: (a, b) => `$X(\\omega)=a\\left(\\frac{\\sin(a\\omega/2)}{a\\omega/2}\\right)^2$: $X(0)=a$ (the area) and zeros at multiples of $2\\pi/a$. $a$: ${fmt(a)} $\\to$ ${fmt(b)}, so the peak goes ${fmt(a)} $\\to$ ${fmt(b)} and the first zero $${tfmt((2 * PI) / a)}\\to${tfmt((2 * PI) / b)}$.` },
    { ct: 1, name: "sinc", sig: (B) => ({ line: (t) => (Math.abs(t) < 1e-9 ? B / PI : Math.sin(B * t) / (PI * t)) }), ft: (B) => ({ line: (w) => +(Math.abs(w) < B) }), pairs: [[PI, 2 * PI], [2 * PI, PI], [2 * PI, 3 * PI], [3 * PI, 2 * PI]],
      tex: (B) => `x(t)=\\frac{\\sin(${tfmt(B)}t)}{\\pi t}`, change: (a, b) => `$B$ in $\\frac{\\sin(Bt)}{\\pi t}$ goes from $${tfmt(a)}$ to $${tfmt(b)}$`,
      why: (a, b) => `$X(\\omega)=1$ for $|\\omega|<B$: the rectangle edge moves from $${tfmt(a)}$ to $${tfmt(b)}$ but the height stays 1. In time the sinc gets ${b > a ? "taller and narrower" : "lower and wider"} ($x(0)=B/\\pi$), and the transform does the opposite in width only.` },
    { ct: 1, name: "impulse train", sig: (T) => ({ imp: combAt(T, 1, -40, 40) }), ft: (T) => ({ imp: combAt((2 * PI) / T, (2 * PI) / T, -40 * PI, 40 * PI) }), pairs: [[1, 2], [2, 1], [1, 0.5], [0.5, 1]],
      tex: (T) => `x(t)=\\sum_n\\delta(t-${T === 1 ? "" : tfmt(T)}n)`, change: (a, b) => `the period $T$ goes from ${fmt(a)} to ${fmt(b)}`,
      why: (a, b) => `$X(\\omega)=\\frac{2\\pi}{T}\\sum_k\\delta(\\omega-2\\pi k/T)$: impulses every $2\\pi/T$, each of area $2\\pi/T$. $T$: ${fmt(a)} $\\to$ ${fmt(b)} changes both the spacing and the area from $${tfmt((2 * PI) / a)}$ to $${tfmt((2 * PI) / b)}$.` },
    { ct: 1, name: "cosine", sig: (w0) => ({ line: (t) => Math.cos(w0 * t) }), ft: (w0) => ({ imp: [[-w0, PI], [w0, PI]] }), pairs: [[PI, 2 * PI], [2 * PI, PI], [PI, 3 * PI], [3 * PI, PI], [2 * PI, 3 * PI]],
      tex: (w0) => `x(t)=\\cos(${tfmt(w0)}t)`, change: (a, b) => `the frequency goes from $${tfmt(a)}$ to $${tfmt(b)}$`,
      why: (a, b) => `Two impulses of area $\\pi$ at $\\pm\\omega_0$. They move from $\\pm${tfmt(a)}$ to $\\pm${tfmt(b)}$; their area stays $\\pi$.` },
    { ct: 1, name: "delayed pulse", abs: 1, noInv: 1, sig: (t0) => ({ line: rectAt(1, t0) }), ft: () => ({ line: (w) => Math.abs(sincw(w, 1)) }), pairs: [[0, 2], [1, -2], [0, -1.5], [2, 0]],
      tex: (t0) => `x(t)=1\\text{ for }|t-${t0 < 0 ? `(${fmt(t0)})` : fmt(t0)}|<\\tfrac12`, change: (a, b) => `the pulse moves from $t=${fmt(a)}$ to $t=${fmt(b)}$`,
      why: () => "A delay multiplies $X$ by $e^{-j\\omega t_0}$, which has magnitude 1. Only the phase changes: $|X|$ is exactly the same plot." },
    { ct: 1, name: "scaled Gaussian", sig: (A) => ({ line: (t) => A * Math.exp(-(t * t) / (2 * 0.7 * 0.7)) }), ft: (A) => ({ line: (w) => A * 0.7 * Math.sqrt(2 * PI) * Math.exp(-(0.49 * w * w) / 2) }), pairs: [[1, 2], [2, 1], [1, 3]],
      tex: (A) => `x(t)=${A === 1 ? "" : A}e^{-t^2/(2\\cdot0.7^2)}`, change: (a, b) => `the amplitude goes from ${a} to ${b}`,
      why: (a, b) => `Linearity: multiplying $x$ by a number multiplies $X$ by the same number. Same width, height ${b > a ? "×" + fmt(b / a) : "÷" + fmt(a / b)}.` },
    { ct: 1, name: "one-sided exponential", abs: 1, sig: (a) => ({ line: (t) => (t >= 0 ? Math.exp(-a * t) : 0) }), ft: (a) => ({ line: (w) => 1 / Math.hypot(a, w) }), pairs: [[1, 2], [2, 1], [1, 3], [3, 1]],
      tex: (a) => `x(t)=e^{-${a === 1 ? "" : a}t}u(t)`, change: (a, b) => `the decay rate goes from ${a} to ${b}`,
      why: (a, b) => `$|X(\\omega)|=1/\\sqrt{a^2+\\omega^2}$: peak $1/a$ at 0, down to $1/\\sqrt2$ of the peak at $|\\omega|=a$. ${b > a ? "Faster decay: shorter in time, so wider and lower in frequency." : "Slower decay: longer in time, so narrower and taller in frequency."}` },
    { ct: 1, name: "two-sided exponential", sig: (a) => ({ line: (t) => Math.exp(-a * Math.abs(t)) }), ft: (a) => ({ line: (w) => (2 * a) / (a * a + w * w) }), pairs: [[1, 2], [2, 1], [1, 3]],
      tex: (a) => `x(t)=e^{-${a === 1 ? "" : a}|t|}`, change: (a, b) => `the decay rate goes from ${a} to ${b}`,
      why: (a, b) => `$X(\\omega)=\\frac{2a}{a^2+\\omega^2}$: height $2/a$ (the area), half height at $|\\omega|=a$. $a$: ${a} $\\to$ ${b}, so ${b > a ? "wider and lower" : "narrower and taller"} by ${fmt(Math.max(a, b) / Math.min(a, b))}.` },
    { ct: 1, name: "pulse train (period)", sig: (T) => ({ line: ptrain(T, 0.5) }), ft: (T) => ({ imp: lineTrain((2 * PI) / T, (w) => ((2 * PI) / T) * sincw(w, 0.5)) }), pairs: [[1, 2], [2, 1]],
      tex: (T) => `x(t)=\\text{pulses of width }\\tfrac12\\text{ repeated every }${T}`, change: (a, b) => `the period goes from ${a} to ${b}, with the pulse width fixed at 1/2`,
      why: (a, b) => `The transform has impulses at multiples of $2\\pi/T$ with areas $\\frac{2\\pi}{T}P(\\omega)$, where $P(\\omega)=\\frac{2\\sin(\\omega/4)}{\\omega}$ is the transform of one pulse. The envelope $P$ does not change. The lines move ${b > a ? "closer together" : "farther apart"} (spacing $${tfmt((2 * PI) / a)}\\to${tfmt((2 * PI) / b)}$) and get ${b > a ? "smaller" : "bigger"} by the same factor.` },
    { ct: 1, name: "pulse train (width)", sig: (W) => ({ line: ptrain(2, W) }), ft: (W) => ({ imp: lineTrain(PI, (w) => PI * sincw(w, W)) }), pairs: [[0.5, 1], [1, 0.5]],
      tex: (W) => `x(t)=\\text{pulses of width }${tfmt(W)}\\text{ repeated every }2`, change: (a, b) => `the pulse width goes from ${fmt(a)} to ${fmt(b)}, with the period fixed at 2`,
      why: (a, b) => `The lines stay at multiples of $2\\pi/T=\\pi$. Their areas follow the envelope $\\pi\\cdot\\frac{2\\sin(\\omega W/2)}{\\omega}$, which gets ${b > a ? "taller and narrower" : "lower and wider"}: first zero $${tfmt((2 * PI) / a)}\\to${tfmt((2 * PI) / b)}$, center line area $\\pi W$: $${tfmt(PI * a)}\\to${tfmt(PI * b)}$.` },
    { ct: 1, name: "modulated pulse", sig: (wc) => ({ line: (t) => (Math.abs(t) < 1 ? Math.cos(wc * t) : 0) }), ft: (wc) => ({ line: (w) => (sincw(w - wc, 2) + sincw(w + wc, 2)) / 2 }), pairs: [[2 * PI, 3 * PI], [3 * PI, 2 * PI], [PI, 2 * PI]],
      tex: (wc) => `x(t)=\\cos(${tfmt(wc)}t)\\text{ for }|t|<1`, change: (a, b) => `the carrier frequency goes from $${tfmt(a)}$ to $${tfmt(b)}$`,
      why: (a, b) => `Multiplying by $\\cos(\\omega_c t)$ puts a half-height copy of the pulse transform at each of $\\pm\\omega_c$. The copies move from $\\pm${tfmt(a)}$ to $\\pm${tfmt(b)}$; their shape and height do not change.` },
    // ---------------- DT
    { ct: 0, name: "DT pulse", sig: (M) => ({ imp: NS.filter((n) => Math.abs(n) <= M).map((n) => [n, 1]) }), ft: (M) => ({ line: dirich(2 * M + 1) }), pairs: [[1, 3], [3, 1], [2, 4], [4, 2]],
      tex: (M) => `x[n]=1\\text{ for }|n|\\le${M}`, change: (a, b) => `the pulse goes from ${2 * a + 1} to ${2 * b + 1} samples`,
      why: (a, b) => `$X(\\Omega)=\\frac{\\sin(L\\Omega/2)}{\\sin(\\Omega/2)}$ with $L$ samples: height $L$ at 0, zeros at multiples of $2\\pi/L$. $L$: ${2 * a + 1} $\\to$ ${2 * b + 1}, so ${b > a ? "taller and narrower" : "lower and wider"}. It is not an exact stretch, because it must repeat every $2\\pi$.` },
    { ct: 0, name: "DT cosine", sig: (w0) => ({ imp: NS.map((n) => [n, Math.cos(w0 * n)]) }), ft: (w0) => ({ imp: [[-w0, PI], [w0, PI]] }), pairs: [[PI / 4, PI / 2], [PI / 2, PI / 4], [PI / 4, (3 * PI) / 4], [(3 * PI) / 4, PI / 4]],
      tex: (w0) => `x[n]=\\cos(${tfmt(w0)}n)`, change: (a, b) => `$\\Omega_0$ goes from $${tfmt(a)}$ to $${tfmt(b)}$`,
      why: (a, b) => `Impulses of area $\\pi$ at $\\pm\\Omega_0$: they move from $\\pm${tfmt(a)}$ to $\\pm${tfmt(b)}$, same area.` },
    { ct: 0, name: "geometric", abs: 1, sig: (a) => ({ imp: NS.filter((n) => n >= 0).map((n) => [n, a ** n]) }), ft: (a) => ({ line: geoMag(a) }), pairs: [[0.5, 0.8], [0.8, 0.5]],
      tex: (a) => `x[n]=(${a})^n u[n]`, change: (a, b) => `$a$ goes from ${a} to ${b}`,
      why: (a, b) => `$|X(\\Omega)|=\\frac1{|1-ae^{-j\\Omega}|}$: peak $\\frac1{1-a}$ at 0 (${fmt(1 / (1 - a))} $\\to$ ${fmt(1 / (1 - b))}). ${b > a ? "$a$ closer to 1 decays more slowly, so the peak is taller and narrower." : "Smaller $a$ decays faster, so the peak is lower and wider."} The value at $\\Omega=\\pi$ is $\\frac1{1+a}$, so it moves only a little.` },
    { ct: 0, name: "DT impulse train", sig: (P) => ({ imp: NS.filter((n) => n % P === 0).map((n) => [n, 1]) }), ft: (P) => ({ imp: combAt((2 * PI) / P, (2 * PI) / P, -8 * PI, 8 * PI) }), pairs: [[2, 4], [4, 2]],
      tex: (P) => `x[n]=\\sum_k\\delta[n-${P}k]`, change: (a, b) => `the period goes from ${a} to ${b} samples`,
      why: (a, b) => `Impulses of area $2\\pi/P$ every $2\\pi/P$: $P$: ${a} $\\to$ ${b} changes spacing and area from $${tfmt((2 * PI) / a)}$ to $${tfmt((2 * PI) / b)}$.` },
    { ct: 0, name: "delayed DT pulse", abs: 1, sig: (n0) => ({ imp: NS.filter((n) => Math.abs(n - n0) <= 1).map((n) => [n, 1]) }), ft: () => ({ line: (w) => Math.abs(dirich(3)(w)) }), pairs: [[0, 3], [2, -2], [0, -4]],
      tex: (n0) => `x[n]=1\\text{ for }|n-${n0 < 0 ? `(${n0})` : n0}|\\le1`, change: (a, b) => `the pulse moves from $n=${a}$ to $n=${b}$`,
      why: () => "A delay multiplies $X$ by $e^{-j\\Omega n_0}$, of magnitude 1: $|X|$ does not change at all." },
    { ct: 0, name: "DT sinc", sig: (wc) => ({ imp: NS.map((n) => [n, n ? Math.sin(wc * n) / (PI * n) : wc / PI]) }), ft: (wc) => ({ line: (w) => +(Math.abs(w) < wc) }), pairs: [[PI / 4, PI / 2], [PI / 2, PI / 4], [PI / 4, (3 * PI) / 4]],
      tex: (wc) => `x[n]=\\frac{\\sin(${tfmt(wc)}n)}{\\pi n}`, change: (a, b) => `the cutoff goes from $${tfmt(a)}$ to $${tfmt(b)}$`,
      why: (a, b) => `An ideal low-pass filter: $X(\\Omega)=1$ for $|\\Omega|<\\Omega_c$. The edge moves from $${tfmt(a)}$ to $${tfmt(b)}$; the height stays 1.` },
  ];

  const scaleDesc = (d, a, b) => (d.imp ? { imp: d.imp.map(([x, v]) => [x * a, v * b]) } : { line: (x) => b * d.line(x / a) });
  // Samples on a grid: lines as values, impulses binned to the nearest grid point.
  function vec(d, grid, lo, hi) {
    if (d.line) return { kind: "line", v: grid.map(d.line) };
    const v = grid.map(() => 0), step = (hi - lo) / (grid.length - 1);
    for (const [x, a] of d.imp) if (x >= lo - 1e-9 && x <= hi + 1e-9) v[Math.round((x - lo) / step)] += a;
    return { kind: "imp", v };
  }
  const vdist = (p, q) => (p.kind !== q.kind ? Infinity : Math.max(...p.v.map((x, i) => Math.abs(x - q.v[i]))));
  const sideAxes = (ct, side) => (side === "ft" ? (ct ? [-4 * PI, 4 * PI, WS, wticks, "ω"] : [-PI, PI, OS, oticks, "Ω"]) : ct ? [-4, 4, TS, tticks, "t"] : [-10, 10, NS, nticks, "n"]);
  const clip = (d, lo, hi) => (d.imp ? { imp: d.imp.filter(([x]) => x >= lo - 1e-9 && x <= hi + 1e-9) } : d);
  function shared(descs, grid, lo, hi, labels, ticks, xlab, refTop) {
    const all = descs.map((d) => (d.imp ? clip(d, lo, hi).imp.map((p) => p[1]) : grid.map(d.line)));
    const mx = Math.max(...all.flat()), mn = Math.min(0, ...all.flat()), span = Math.max(mx, -mn);
    return descs.map((d, i) => {
      const c = clip(d, lo, hi), stem = !!c.imp;
      const xs = stem ? c.imp.map((p) => p[0]) : grid, ys = stem ? c.imp.map((p) => p[1]) : all[i];
      const edge = stem && xs.some((x) => x > hi - 0.03 * (hi - lo));
      return { label: labels[i], kind: stem ? "stem" : "line", xs, ys, xrange: [lo - 0.04 * (hi - lo), hi + 0.04 * (hi - lo)], yrange: [mn < -1e-9 ? mn - 0.12 * span : -0.05 * span, mx + 0.12 * span], yticks: [[refTop, fmt(refTop)]], xticks: ticks, xlab: edge ? "" : xlab };
    });
  }
  const topOf = (d, grid, lo, hi) => Math.max(...(d.imp ? clip(d, lo, hi).imp.map((p) => p[1]) : grid.map(d.line)));
  const times = (k) => (isInt(k) ? String(Math.round(k)) : fmt(k));
  function describe(a, b) {
    if (a === 1 && b === 1) return "the old plot unchanged";
    const s = a === 1 ? "at the same width" : a > 1 ? `${times(a)} times wider` : `${times(1 / a)} times narrower`;
    const h = b === 1 ? "at the same height" : b > 1 ? `${times(b)} times taller` : `${times(1 / b)} times lower`;
    return `the old plot ${s} and ${h}`;
  }

  // One question: the old signal and transform, a change, and 5 candidate plots of the new one.
  function scaleQuestion(R, sc, qi) {
    const [p0, p1] = R.pick(sc.pairs);
    const inv = sc.ct && !sc.noInv && R.chance(0.3); // pick the new signal from the transform change
    const ask = inv ? "sig" : "ft", show = inv ? "ft" : "sig";
    const get = (side) => (side === "ft" ? sc.ft : sc.sig);
    const [lo, hi, grid, ticks, xlab] = sideAxes(sc.ct, ask);
    const r = Math.abs(p1 / p0), k = isFinite(r) && r > 0 && Math.abs(Math.log(r)) > 0.1 ? Math.min(3, Math.max(r, 1 / r)) : 2;
    const pool = [{ p: p1, a: 1, b: 1, ok: true }, { p: p0, a: 1, b: 1 }];
    for (const [a, b] of R.shuffle([[k, 1], [1 / k, 1], [1, k], [1, 1 / k], [k, k], [1 / k, 1 / k], [k, 1 / k], [1 / k, k]])) pool.push({ p: p0, a, b });
    const base = get(ask)(p0), ref = Math.max(...vec(base, grid, lo, hi).v.map(Math.abs), ...vec(get(ask)(p1), grid, lo, hi).v.map(Math.abs));
    const kept = [];
    for (const c of pool) {
      c.d = scaleDesc(get(ask)(c.p), c.a, c.b); c.vec = vec(c.d, grid, lo, hi);
      if (Math.max(...c.vec.v.map(Math.abs)) < 0.05 * ref) continue; // nothing visible in range
      if (c.d.imp && clip(c.d, lo, hi).imp.length === 0) continue;
      if (kept.some((o) => vdist(o.vec, c.vec) < 0.12 * ref)) continue;
      kept.push(c);
      if (kept.length === 5) break;
    }
    // What the right answer is, in stretch terms, when it is one.
    const asStretch = pool.slice(1).find((c) => vdist(c.vec || vec(scaleDesc(get(ask)(c.p), c.a, c.b), grid, lo, hi), kept[0].vec) < 0.01 * ref);
    const order = R.shuffle(kept.map((_, i) => i)), ans = LET(order.indexOf(0));
    const X = sc.ct ? "X(\\omega)" : "X(\\Omega)", Xp = sc.abs ? `|${X}|` : X;
    const xl = sc.ct ? "x(t)" : "x[n]", Xl = sc.ct ? (sc.abs ? "|X(ω)|" : "X(ω)") : sc.abs ? "|X(Ω)|" : "X(Ω)";
    const refTop = topOf(base, grid, lo, hi);
    const cand = shared(order.map((i) => kept[i].d), grid, lo, hi, order.map((_, i) => LET(i)), ticks, xlab, refTop);
    const [slo, shi, sgrid, sticks, sxlab] = sideAxes(sc.ct, show);
    const oldAsk = shared([base], grid, lo, hi, [`${inv ? xl : Xl} before`], ticks, xlab, refTop)[0];
    oldAsk.yrange = cand[0].yrange;
    const sTop = topOf(get(show)(p0), sgrid, slo, shi);
    const shownPair = shared([get(show)(p0), get(show)(p1)], sgrid, slo, shi, [`${inv ? Xl : xl} before`, `${inv ? Xl : xl} after`], sticks, sxlab, sTop);
    const top = [shownPair[0], shownPair[1], oldAsk];
    const lead = inv
      ? `**Q${qi}.** The ${sc.name}: before, $${sc.tex(p0)}$. The transform changes as shown (${sc.abs ? "magnitudes; " : ""}same scales before and after). Which plot is the new signal ${xl}?`
      : `**Q${qi}.** The ${sc.name}: $${sc.tex(p0)}$. Change: ${sc.change(p0, p1)}, so now $${sc.tex(p1)}$. Which plot is the new ${sc.abs ? "magnitude " : ""}$${Xp}$?`;
    const others = order.map((idx, i) => (idx === 0 ? null : `${LET(i)} is ${describe(kept[idx].a, kept[idx].b)}`)).filter(Boolean);
    return {
      text: `${lead}\n\n${fig(panels(top, 3, 200, 92))}\n\n${fig(panels(cand, 3, 200, 92))}`,
      answer: ans,
      solution: `**Q${qi}: ${ans}**${asStretch ? ` (${describe(asStretch.a, asStretch.b)})` : ""}. ${inv ? `The new signal is $${sc.tex(p1)}$: ${sc.change(p0, p1)}. ` : ""}${sc.why(p0, p1)} Wrong choices: ${others.join("; ")}.`,
      data: { name: sc.name, ct: !!sc.ct, inv, ask, p0, p1, answer: ans, options: order.map((i) => ({ p: kept[i].p, a: kept[i].a, b: kept[i].b, ok: !!kept[i].ok })) },
    };
  }

  function ftScale(R) {
    const ct = R.shuffle(SCN.filter((s) => s.ct)), dt = R.shuffle(SCN.filter((s) => !s.ct));
    const picks = R.shuffle([ct[0], ct[1], R.chance(0.5) ? ct[2] : dt[0]]);
    const qs = picks.map((sc, i) => scaleQuestion(R, sc, i + 1));
    return {
      title: "How does the transform change? (graphical)",
      statement: `**How does the transform change?** Each question shows a signal before and after one change, and the old transform. Pick the plot (A–E) that shows the new transform. Some questions go the other way: the transform changes and you pick the new signal. All plots in one row group share the same scales, and the tick on the vertical axis marks the old peak, so you can compare heights directly. Stems on transform plots are impulses (height = area); stems on $x[n]$ plots are samples.\n\n${qs.map((q) => q.text).join("\n\n")}`,
      grids: [{ id: "m", caption: "Plot letter for each question", rowLabels: qs.map((_, i) => `Q${i + 1}`), colLabels: ["plot"], answer: qs.map((q) => [q.answer]), kind: "text" }],
      parts: [],
      solution: qs.map((q) => q.solution).join("\n\n")
        + "\n\n**The one rule behind most questions:** $x(ct)\\leftrightarrow\\frac1{|c|}X(\\omega/c)$. Narrow in time is wide in frequency. The height at $\\omega=0$ is the area of the signal, so a wider pulse of the same height has a taller transform. A delay changes only the phase. Period $T$ in time means lines every $2\\pi/T$ in frequency. Multiplying by $\\cos(\\omega_c t)$ moves half-height copies to $\\pm\\omega_c$.",
      _: { qs: qs.map((q) => q.data) },
    };
  }

  Object.assign(D.DRILLS, {
    s_2dpat: { name: "2D DFT matching: patterns", blurb: "Match 32×32 images of dots and bars in grids to their 2D DFT magnitudes, with 2 extra panels (review sheet \"Two-Dimensional Patterns\" style).", gen: pat2d },
    s_2dsq: { name: "2D DFT matching: squares", blurb: "Match 48×48 arrays of squares (grids, checkerboards, missing corners, blurred) to their 2D DFT magnitudes (review sheet \"Squares\" style).", gen: sq2d },
    s_ftshape: { name: "Transform shapes", blurb: "Match CT or DT signals (impulses, impulse trains, pulses, sincs, Gaussians, cosines, exponentials) to plots of their transforms. Each set has the same signal at two widths.", gen: ftShape },
    s_ftscale: { name: "How does the transform change?", blurb: "See a signal and its transform, change a width, period, frequency, delay, or decay rate, and pick the new transform from 5 plots on the same scales.", gen: ftScale },
  });
  const gen0 = D.generate;
  D.generate = (type, seed) => { figSeq = 0; return gen0(type, seed); };
  D._ft = { CT, DT, SCN, dft2mag, bmp };
})(typeof window !== "undefined" ? window : globalThis);
