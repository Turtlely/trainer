// Transform-intuition drills for the 6.3000 final (Fall 2026):
//   s_2dpat   2D image -> |2D DFT| matching, 32x32 dots and bars (review sheet "Two-Dimensional Patterns")
//   s_2dsq    2D image -> |2D DFT| matching, 48x48 arrays of squares (review sheet "Squares")
//   s_ftshape signal -> Fourier transform shape matching, CT or DT (delta, comb, pulse, sinc, Gaussian, ...)
//   s_ftscale how the transform changes when a width, period, frequency, or rate changes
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
    comb: { ps: [0.5, 1, 2], tex: (T) => `x(t)=\\sum_n\\delta(t-${T}n)\\ \\text{(impulse train, period ${T})}`, sig: (T) => ({ imp: combAt(T, 1, -4, 4) }), ft: (T) => ({ imp: combAt((2 * PI) / T, (2 * PI) / T, -4 * PI, 4 * PI) }),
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

  // ================================================================ how the transform changes
  const SPREAD = (g) => (Math.abs(g - 1) < 1e-9 ? "same" : g > 1 ? "wider|out|farther|spreads out|more spread" : "narrower|in|closer|less spread");
  const HEIGHT = (h) => (Math.abs(h - 1) < 1e-9 ? "same" : h > 1 ? "higher|taller|larger|bigger|up" : "lower|shorter|smaller|down");
  const word = (f) => (f === 2 ? "doubles" : f === 3 ? "triples" : f === 0.5 ? "is halved" : "becomes one third as large");
  const FS = [2, 3, 0.5, 1 / 3];
  const SC = [
    { sig: "a pulse $x(t)=1$ for $|t|<W/2$ (width $W$)", p: "the width $W$", g: (f) => 1 / f, h: (f) => f, why: "$X(\\omega)=\\frac{2\\sin(\\omega W/2)}{\\omega}$: $X(0)=W$ (the area) and the first zeros are at $\\pm2\\pi/W$." },
    { sig: "a Gaussian $x(t)=e^{-t^2/(2\\sigma^2)}$", p: "$\\sigma$", g: (f) => 1 / f, h: (f) => f, why: "$X(\\omega)=\\sigma\\sqrt{2\\pi}\\,e^{-\\sigma^2\\omega^2/2}$: width $1/\\sigma$, height $\\sigma\\sqrt{2\\pi}$." },
    { sig: "a triangle $x(t)=1-|t|/a$ for $|t|<a$", p: "$a$", g: (f) => 1 / f, h: (f) => f, why: "$X(\\omega)=a\\left(\\frac{\\sin(a\\omega/2)}{a\\omega/2}\\right)^2$: $X(0)=a$ (the area) and zeros at $\\pm2\\pi/a$." },
    { sig: "a sinc $x(t)=\\frac{\\sin(Bt)}{\\pi t}$", p: "$B$", g: (f) => f, h: () => 1, why: "$X(\\omega)=1$ for $|\\omega|<B$: the rectangle gets wider or narrower but its height stays 1. (In time, $x(0)=B/\\pi$ changes.)" },
    { sig: "an impulse train $x(t)=\\sum_n\\delta(t-nT)$", p: "the period $T$", g: (f) => 1 / f, h: (f) => 1 / f, why: "$X(\\omega)=\\frac{2\\pi}{T}\\sum_k\\delta(\\omega-2\\pi k/T)$: impulses every $2\\pi/T$, each of area $2\\pi/T$." },
    { sig: "$x(t)=\\cos(\\omega_0t)$", p: "$\\omega_0$", g: (f) => f, h: () => 1, why: "Two impulses of area $\\pi$ at $\\pm\\omega_0$: they move, their size does not change." },
    { sig: "a pulse delayed by $t_0$, $x(t)=p(t-t_0)$", p: "the delay $t_0$", g: () => 1, h: () => 1, why: "A delay multiplies $X$ by $e^{-j\\omega t_0}$: only the phase changes, $|X|$ does not." },
    { sig: "$x(t)=A\\,p(t)$ for a fixed pulse $p(t)$", p: "$A$", g: () => 1, h: (f) => f, why: "Linearity: $X(\\omega)=A\\,P(\\omega)$. The shape stays, the height scales by $A$." },
    { sig: "$x(t)=e^{-at}u(t)$", p: "the decay rate $a$", g: (f) => f, h: (f) => 1 / f, why: "$|X(\\omega)|=1/\\sqrt{a^2+\\omega^2}$: the peak $1/a$ is at 0 and $|X|$ falls to $1/\\sqrt2$ of it at $|\\omega|=a$. Faster decay in time, wider and lower in frequency." },
    { sig: "$y(t)=x(ct)$ for a fixed pulse $x(t)$", p: "$c$", g: (f) => f, h: (f) => 1 / f, why: "$x(ct)\\leftrightarrow\\frac1{|c|}X(\\omega/c)$: squeezing in time stretches in frequency and lowers it by the same factor." },
    { sig: "a periodic train of pulses of fixed width, period $T$", p: "the period $T$", g: (f) => 1 / f, h: (f) => 1 / f, why: "The transform is impulses at multiples of $2\\pi/T$ with areas $2\\pi a_k$, and $a_k=\\frac1T P(k\\cdot2\\pi/T)$: a longer period packs the lines closer and makes them smaller. The sinc envelope does not change shape." },
    { sig: "a periodic train of pulses of width $W$, fixed period", p: "the pulse width $W$", g: (f) => 1 / f, h: (f) => f, why: "The lines stay at multiples of $2\\pi/T$, but the sinc envelope (zeros at $2\\pi/W$) gets narrower or wider, and $a_0=W/T$ follows $W$." },
    { sig: "a DT pulse $x[n]=1$ for $0\\le n<L$", p: "the length $L$", g: (f) => 1 / f, h: (f) => f, fs: [2, 0.5], why: "$|X(\\Omega)|=\\left|\\frac{\\sin(\\Omega L/2)}{\\sin(\\Omega/2)}\\right|$: height $L$ at $\\Omega=0$, zeros at multiples of $2\\pi/L$." },
    { sig: "$x[n]=\\cos(\\Omega_0 n)$ with $\\Omega_0=\\pi/8$", p: "$\\Omega_0$", g: (f) => f, h: () => 1, why: "Impulses of area $\\pi$ at $\\pm\\Omega_0$ (here $\\Omega_0$ stays below $\\pi$, so there is no aliasing)." },
    { sig: "a modulated signal $x(t)\\cos(\\omega_c t)$, with $x$ fixed and band-limited well below $\\omega_c$", p: "$\\omega_c$", g: (f) => f, h: () => 1, why: "Two half-height copies of $X$ sit at $\\pm\\omega_c$: they move out or in, their height stays $\\frac12$ of $X$'s." },
    { sig: "$x[n]=a^n u[n]$ with $0<a<1$", p: "a", g: (f) => 1 / f, h: (f) => f, fs: [2, 0.5], change: (f) => (f > 1 ? "$a$ goes from 0.5 to 0.9" : "$a$ goes from 0.9 to 0.5"),
      why: "$|X(\\Omega)|=\\frac1{|1-ae^{-j\\Omega}|}$: the peak $\\frac1{1-a}$ is at $\\Omega=0$. The closer $a$ is to 1, the slower $x$ decays and the taller and narrower the peak." },
  ];

  function ftScale(R) {
    const rows = R.shuffle(SC).slice(0, 6).map((s) => { const f = R.pick(s.fs || FS); return { s, f, change: s.change ? s.change(f) : `${s.p} ${word(f)}` }; });
    const first = (a) => a.split("|")[0];
    return {
      title: "How does the transform change?",
      statement: `**How does the transform change?** In each row one parameter of a signal changes. Say what happens to the magnitude of its Fourier transform:
- **spread**: \`wider\` (the transform reaches farther out: wider lobes, lines farther apart, or peaks at higher frequency), \`narrower\`, or \`same\`;
- **height**: \`higher\`, \`lower\`, or \`same\` (the peak of $|X|$, or the area of the largest impulse).

${rows.map((r, i) => `${i + 1}. For ${r.s.sig}: ${r.change}.`).join("\n")}`,
      grids: [{ id: "s", caption: "wider / narrower / same, and higher / lower / same", rowLabels: rows.map((_, i) => `Row ${i + 1}`), colLabels: ["spread", "height"], answer: rows.map((r) => [SPREAD(r.s.g(r.f)), HEIGHT(r.s.h(r.f))]), kind: "text" }],
      parts: [],
      solution: rows.map((r, i) => `${i + 1}. **${first(SPREAD(r.s.g(r.f)))}, ${first(HEIGHT(r.s.h(r.f)))}.** ${r.s.why}`).join("\n")
        + "\n\n**The one rule behind most rows:** $x(ct)\\leftrightarrow\\frac1{|c|}X(\\omega/c)$. Narrow in time is wide in frequency. The height at $\\omega=0$ is the area of the signal, so a wider pulse of the same height has a taller transform. A delay changes only the phase. Period $T$ in time means lines every $2\\pi/T$ in frequency.",
      _: { rows: rows.map((r) => ({ g: r.s.g(r.f), h: r.s.h(r.f) })) },
    };
  }

  Object.assign(D.DRILLS, {
    s_2dpat: { name: "2D DFT matching: patterns", blurb: "Match 32×32 images of dots and bars in grids to their 2D DFT magnitudes, with 2 extra panels (review sheet \"Two-Dimensional Patterns\" style).", gen: pat2d },
    s_2dsq: { name: "2D DFT matching: squares", blurb: "Match 48×48 arrays of squares (grids, checkerboards, missing corners, blurred) to their 2D DFT magnitudes (review sheet \"Squares\" style).", gen: sq2d },
    s_ftshape: { name: "Transform shapes", blurb: "Match CT or DT signals (impulses, impulse trains, pulses, sincs, Gaussians, cosines, exponentials) to plots of their transforms. Each set has the same signal at two widths.", gen: ftShape },
    s_ftscale: { name: "How does the transform change?", blurb: "Width, period, frequency, delay, or decay rate changes: does the transform get wider or narrower, higher or lower?", gen: ftScale },
  });
  const gen0 = D.generate;
  D.generate = (type, seed) => { figSeq = 0; return gen0(type, seed); };
  D._ft = { CT, DT, dft2mag, bmp };
})(typeof window !== "undefined" ? window : globalThis);
