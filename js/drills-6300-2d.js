// Harder 2D DFT drills for the 6.3000 final (Fall 2026), in the style of past final problems:
//   s_2dplaid   2D DFT -> image: find f[r,c] from a small real DFT (Fall 2022 "Plaids")
//   s_2dmystery size and angle of a rectangle from its 2D DFT magnitude (Fall 2023 "Mystery Photograph")
//   s_2dcombine multiply and circularly convolve an image with checkerboards, stripes, and impulse pairs
//               (Fall 2023 "Combining Images", Spring 2025 "Tetra")
//   s_2dpm      bars and pluses at different positions -> |2D DFT| (Spring 2025 "Pluses and Minuses")
//   s_2dscene   a synthetic photo and edited copies (shift, rotate, blur, edges, stripes, zoom) -> |2D DFT|
//   s_2dedit    edit the 2D DFT of a synthetic photo (real part, conjugate, DC removed, ...) -> image (HW12 "Cats")
// All images are computed here and drawn as 8-bit palette BMP data URIs. Arrays are stored with the
// origin r = c = 0 at index 0 (row-major, indices mod N) and are rolled so that the origin is at the
// center for display. Each generator returns its data under "_" for scripts/check-drills-6300.js.
// Load after drills-6300-ft.js.
(function (root) {
  const D = root.Drills6300, F = root.Fig, PI = Math.PI;
  let figSeq = 0;
  const fig = (m) => { const k = `sp2d-${++figSeq}`; F.def(k, m); return `@fig ${k}`; };
  const LET = (i) => String.fromCharCode(65 + i);
  const md = (a, N) => ((a % N) + N) % N;

  // ---------------------------------------------------------------- images
  const b64 = (bin) => (typeof btoa === "function" ? btoa(bin) : Buffer.from(bin, "binary").toString("base64"));
  const GRAY = Array.from({ length: 256 }, (_, i) => [i, i, i]);
  // Signed: index 127 - 127|v| is red for v < 0 (bright red at -1), 128 + 127v is gray for v >= 0.
  const SIGNED = Array.from({ length: 256 }, (_, i) => (i < 128 ? [Math.round((255 * (127 - i)) / 127), 0, 0] : Array(3).fill(Math.round((255 * (i - 128)) / 127))));
  function bmp8(idx, W, H, pal) {
    const rowBytes = (W + 3) & ~3, off = 14 + 40 + 1024, size = off + rowBytes * H;
    const b = new Uint8Array(size), dv = new DataView(b.buffer);
    b[0] = 66; b[1] = 77; dv.setUint32(2, size, true); dv.setUint32(10, off, true);
    dv.setUint32(14, 40, true); dv.setInt32(18, W, true); dv.setInt32(22, H, true); dv.setUint16(26, 1, true); dv.setUint16(28, 8, true);
    dv.setUint32(34, rowBytes * H, true); dv.setUint32(46, 256, true);
    for (let i = 0; i < 256; i++) { b[54 + 4 * i] = pal[i][2]; b[55 + 4 * i] = pal[i][1]; b[56 + 4 * i] = pal[i][0]; }
    for (let r = 0; r < H; r++) { const row = off + (H - 1 - r) * rowBytes; for (let c = 0; c < W; c++) b[row + c] = idx[r * W + c]; }
    let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return "data:image/bmp;base64," + b64(s);
  }
  // Roll an origin-at-0 array so the origin is at index N/2 (the center).
  const roll = (a, N) => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[md(r + N / 2, N) * N + md(c + N / 2, N)] = a[r * N + c]; return o; };
  // Gray, black = lo and white = hi (default: the smallest and largest value).
  function graySrc(a, N, lo, hi) {
    if (lo === undefined) { lo = Infinity; hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } }
    const span = hi - lo > 1e-9 * Math.max(1, Math.abs(hi)) ? hi - lo : 0;
    const idx = Uint8Array.from(a, (v) => (span ? Math.round(255 * Math.max(0, Math.min(1, (v - lo) / span))) : 128));
    return bmp8(idx, N, N, GRAY);
  }
  const signedSrc = (a, N) => bmp8(Uint8Array.from(a, (v) => { const x = Math.max(-1, Math.min(1, v)); return x < 0 ? 127 - Math.round(-127 * x) : 128 + Math.round(127 * x); }), N, N, SIGNED);
  function imgs(list, cols, px) {
    const cw = px + 18, ch = px + 34, rows = Math.ceil(list.length / cols);
    let s = "";
    list.forEach((it, i) => {
      const x = (i % cols) * cw + 9, y = Math.floor(i / cols) * ch;
      s += F.t(x + px / 2, y + 12, it.label, { b: true, s: 13 });
      s += `<image x="${x}" y="${y + 22}" width="${px}" height="${px}" preserveAspectRatio="none" style="image-rendering:pixelated" href="${it.src}"/>`;
      s += `<rect x="${x}" y="${y + 22}" width="${px}" height="${px}" fill="none" class="ln mut" stroke-width="1"/>`;
    });
    return F.svg(cols * cw + 9, rows * ch + 2, s);
  }

  // 2D DFT of a complex array (origin at index 0). sign -1: sum x e^{-j...} (no 1/N^2); sign +1: sum X e^{+j...}.
  function dft2(re, im, N, sign) {
    const co = Array.from({ length: N }, (_, k) => Math.cos((2 * PI * k) / N)), si = Array.from({ length: N }, (_, k) => sign * Math.sin((2 * PI * k) / N));
    const tr = new Float64Array(N * N), ti = new Float64Array(N * N), or = new Float64Array(N * N), oi = new Float64Array(N * N);
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
      let sr = 0, sm = 0;
      for (let c = 0; c < N; c++) { const xr = re[r * N + c], xi = im ? im[r * N + c] : 0; if (!xr && !xi) continue; const m = (k * c) % N; sr += xr * co[m] - xi * si[m]; sm += xr * si[m] + xi * co[m]; }
      tr[r * N + k] = sr; ti[r * N + k] = sm;
    }
    for (let kc = 0; kc < N; kc++) for (let k = 0; k < N; k++) {
      let sr = 0, sm = 0;
      for (let r = 0; r < N; r++) { const xr = tr[r * N + kc], xi = ti[r * N + kc], m = (k * r) % N; sr += xr * co[m] - xi * si[m]; sm += xr * si[m] + xi * co[m]; }
      or[k * N + kc] = sr; oi[k * N + kc] = sm;
    }
    return { re: or, im: oi };
  }
  const mag = (X) => Float64Array.from(X.re, (v, i) => Math.hypot(v, X.im[i]));
  const scaleMax = (a) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return Float64Array.from(a, (v) => (m ? v / m : 0)); };
  const logView = (a) => { const s = scaleMax(a); return Float64Array.from(s, (v) => Math.log10(1 + 1000 * v) / 3); };
  const maxdiff = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
  // Display-normalized copy (smallest 0, largest 1), for comparing images as they will look.
  function norm01(a) { let lo = Infinity, hi = -Infinity; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const s = hi - lo > 1e-9 * Math.max(1, Math.abs(hi)) ? hi - lo : 0; return Float64Array.from(a, (v) => (s ? (v - lo) / s : 0.5)); }

  // ---------------------------------------------------------------- synthetic pictures
  const FONT = {
    F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"], R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"], G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
    P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"], L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"], E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  };
  // Two letters, scale 3 or 2, placed off center; origin at index 0, so image row i is r = i - N/2.
  function letters(R, N) {
    const s = N >= 48 ? R.pick([2, 3]) : 2, ks = R.shuffle(Object.keys(FONT)).slice(0, 2), f = new Float64Array(N * N);
    const w = (5 * 2 + 2) * s, h = 7 * s, r0 = R.int(-N / 2 + 3, N / 2 - h - 3 > -N / 2 + 3 ? N / 2 - h - 3 : -N / 2 + 3), c0 = R.int(-N / 2 + 3, Math.max(-N / 2 + 3, N / 2 - w - 3));
    ks.forEach((k, li) => FONT[k].forEach((row, i) => [...row].forEach((b, j) => {
      if (b !== "1") return;
      for (let a = 0; a < s; a++) for (let bb = 0; bb < s; bb++) f[md(r0 + i * s + a, N) * N + md(c0 + (li * 6 + j) * s + bb, N)] = 1;
    })));
    return { f, text: ks.join("") };
  }
  // A small scene: a dark gradient, two or three bright shapes, and one striped patch. Values in [0, 1].
  function scene(R, N) {
    const f = new Float64Array(N * N), g0 = R.pick([0, 0.05]), g1 = R.pick([0.15, 0.25]), dir = R.pick([0, 1]);
    const shapes = [];
    const nS = R.int(2, 3);
    for (let i = 0; i < nS; i++) {
      const kind = R.pick(["ell", "rect", "tri"]), cr = R.int(-N / 3, N / 3), cc = R.int(-N / 3, N / 3), a = R.int(N / 10, N / 5), b = R.int(N / 14, N / 7), th = R.pick([0, 0.4, 0.8, 1.2, 2]), v = R.pick([0.55, 0.75, 0.95]);
      shapes.push({ kind, cr, cc, a, b, th, v });
    }
    const st = { cr: R.int(-N / 4, N / 4), cc: R.int(-N / 4, N / 4), a: R.int(N / 8, N / 5), b: R.int(N / 8, N / 5), per: R.pick([3, 4]), ori: R.pick([0, 1]) };
    const inside = (s, r, c) => {
      const y = r - s.cr, x = c - s.cc, u = x * Math.cos(s.th) + y * Math.sin(s.th), w = -x * Math.sin(s.th) + y * Math.cos(s.th);
      if (s.kind === "ell") return (u / s.a) ** 2 + (w / s.b) ** 2 <= 1;
      if (s.kind === "rect") return Math.abs(u) <= s.a && Math.abs(w) <= s.b;
      return w <= s.b && w >= -s.b && Math.abs(u) <= (s.a * (s.b - w)) / (2 * s.b); // a triangle pointing toward -w
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const r = i - N / 2, c = j - N / 2; let v = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const rr = r + (a - 1) / 3, cc = c + (b - 1) / 3;
        let p = g0 + ((g1 - g0) * ((dir ? rr : cc) + N / 2)) / N;
        for (const s of shapes) if (inside(s, rr, cc)) p = s.v;
        if (Math.abs(rr - st.cr) <= st.a && Math.abs(cc - st.cc) <= st.b) p = Math.floor((st.ori ? rr : cc) / (st.per / 2)) % 2 ? 0.9 : 0.1;
        v += p / 9;
      }
      f[md(r, N) * N + md(c, N)] = v;
    }
    return f;
  }

  // ================================================================ Plaids (DFT -> image)
  const PN = 12;
  // 1D cosine terms with few values on 12 points: [tex in k, function of k, impulses [[position, weight]]].
  const COS = [
    [6, "(-1)^{K}", (k) => (k % 2 ? -1 : 1), [[6, 1]]],
    [2, "\\cos(2\\pi K/6)", (k) => Math.cos((2 * PI * k) / 6), [[2, 0.5], [-2, 0.5]]],
    [3, "\\cos(2\\pi K/4)", (k) => Math.cos((2 * PI * k) / 4), [[3, 0.5], [-3, 0.5]]],
    [4, "\\cos(2\\pi K/3)", (k) => Math.cos((2 * PI * k) / 3), [[4, 0.5], [-4, 0.5]]],
  ];
  const ONE = [0, "1", () => 1, [[0, 1]]];
  const frac = (v) => { for (const d of [1, 2, 4, 8]) if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d === 1 ? String(Math.round(v * d)) : `${Math.round(v * d)}/${d}`; return v.toFixed(3); };
  const tcoef = (v, first) => { const s = v < 0 ? "-" : first ? "" : "+", a = Math.abs(v), t = a === 1 ? "" : frac(a).includes("/") ? `\\tfrac{${frac(a).split("/")[0]}}{${frac(a).split("/")[1]}}` : frac(a); return s + t; };
  function plaidTerms(R) {
    const cos = () => R.pick(COS), co = () => R.pick([1, 1, 0.5, -0.5, 0.25]);
    switch (R.int(0, 4)) {
      case 0: { const a = R.pick([0.5, 1]), t = cos(); return [[a, ONE, ONE], [R.pick([-1, 1]) * a, ...(R.chance(0.5) ? [t, ONE] : [ONE, t])]]; }
      case 1: return [[co(), cos(), ONE], [co(), ONE, cos()]];
      case 2: return [[co(), cos(), cos()]];
      case 3: return [[co(), ONE, ONE], [co(), cos(), cos()]];
      default: { const t = cos(); return [[co(), t, ONE], [co(), ONE, t], [co(), ONE, ONE]]; }
    }
  }
  function onePlaid(R) {
    for (;;) {
      const terms = plaidTerms(R);
      const Fv = new Float64Array(PN * PN); // origin at 0
      for (let r = 0; r < PN; r++) for (let c = 0; c < PN; c++) { const kr = r, kc = c; let v = 0; for (const [a, A, B] of terms) v += a * A[2](kr) * B[2](kc); Fv[r * PN + c] = Math.abs(v) < 1e-12 ? 0 : v; }
      const vals = [...new Set([...Fv].map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => b - a);
      if (vals.length < 2 || vals.length > 4) continue;
      // f from the impulse lists: F = sum a A(kr) B(kc), with A(k) = sum w e^{-j2pi k p/12}  ->  f[p_r, p_c] += 144 a w_r w_c.
      // (cos(2pi k p/12) = (e^{-j..p} + e^{-j..(-p)})/2, and (-1)^k = e^{-j2pi k 6/12}.)
      const fv = new Map();
      for (const [a, A, B] of terms) for (const [pr, wr] of A[3]) for (const [pc, wc] of B[3]) {
        const key = `${md(pr + 6, 12) - 6},${md(pc + 6, 12) - 6}`; fv.set(key, (fv.get(key) || 0) + 144 * a * wr * wc);
      }
      for (const [k, v] of fv) if (Math.abs(v) < 1e-9) fv.delete(k);
      if (!fv.size) continue;
      const tex = terms.map(([a, A, B], i) => {
        const parts = [A, B].map((T, j) => (T === ONE ? "" : T[1].replace(/K/g, j ? "k_c" : "k_r"))).filter(Boolean);
        if (parts.length) return `${tcoef(a, i === 0)}${parts.join("")}`;
        const t = tcoef(a, i === 0); return /\d|\}$/.test(t) ? t : t + "1";
      }).join("");
      return { Fv, vals, fv, tex };
    }
  }
  function plaidFig(Fv, vals) {
    const px = 14, n = PN, lo = vals[vals.length - 1], hi = vals[0];
    const show = roll(Fv, n), src = graySrc(show, n, lo, hi), W = n * px;
    let s = `<image x="30" y="18" width="${W}" height="${W}" preserveAspectRatio="none" style="image-rendering:pixelated" href="${src}"/><rect x="30" y="18" width="${W}" height="${W}" fill="none" class="ln mut"/>`;
    [-6, -3, 0, 3, 5].forEach((k) => { s += F.t(30 + (k + 6.5) * px, 18 + W + 10, String(k), { s: 10 }); s += F.t(22, 18 + (k + 6.5) * px, String(k), { s: 10, a: "end" }); });
    s += F.t(30 + W / 2, 8, "k_c →", { s: 11 }) + F.t(8, 18 + W / 2 - 14, "k_r", { s: 11 }) + F.t(8, 18 + W / 2, "↓", { s: 11 });
    vals.forEach((v, i) => {
      const g = Math.round((255 * (v - lo)) / (hi - lo)), y = 24 + i * 24;
      s += `<rect x="${W + 48}" y="${y}" width="16" height="16" style="fill:rgb(${g},${g},${g});stroke:#888;stroke-width:1"/>` + F.t(W + 72, y + 8, `= ${frac(v)}`, { s: 12, a: "start" });
    });
    return F.svg(W + 130, W + 36, s);
  }
  function plaid(R) {
    const ps = [onePlaid(R), onePlaid(R), onePlaid(R)];
    const parts = [], sol = [];
    ps.forEach((p, i) => {
      const nz = [...p.fv.entries()], zeroCands = [];
      for (let r = -6; r < 6; r++) for (let c = -6; c < 6; c++) if (!p.fv.has(`${r},${c}`) && (Math.abs(r) + Math.abs(c) <= 8)) zeroCands.push(`${r},${c}`);
      const asks = R.shuffle(nz).slice(0, 2).map(([k]) => k).concat(R.chance(0.5) ? [R.pick(zeroCands)] : []);
      parts.push({ q: `Plaid ${i + 1}: how many pixels of $f_${i + 1}$ are nonzero?`, answer: String(p.fv.size), tol: 0 });
      for (const k of asks) parts.push({ q: `Plaid ${i + 1}: $f_${i + 1}[${k}]$`, answer: String(Math.round(p.fv.get(k) || 0)), tol: 0 });
      sol.push(`**Plaid ${i + 1}.** $F_${i + 1}=${p.tex}$. Nonzero pixels: ${nz.map(([k, v]) => `$f[${k}]=${Math.round(v)}$`).join(", ")}.`);
    });
    return {
      title: "2D DFT → image: plaids",
      statement: `**Plaids (Fall 2022 final style).** Each picture is a real 12×12 2D DFT $F_i[k_r,k_c]$ with $-6\\le k_r,k_c\\le5$; the center square is $k_r=k_c=0$, $k_r$ increases downward and $k_c$ to the right. The legend gives the exact value of each gray level. Use the 6.3000 convention $F[k_r,k_c]=\\frac1{144}\\sum_r\\sum_c f[r,c]e^{-j2\\pi(k_rr+k_cc)/12}$, so $f[r,c]=\\sum_{k_r}\\sum_{k_c}F[k_r,k_c]e^{j2\\pi(k_rr+k_cc)/12}$ with $-6\\le r,c\\le5$. Positions are written $f[r,c]$.

${ps.map((p, i) => `**Plaid ${i + 1}.**\n\n${fig(plaidFig(p.Fv, p.vals))}`).join("\n\n")}`,
      grids: [], parts,
      solution: sol.join("\n\n") + `\n\n**Method.** Read the DFT as a sum of a constant, $(-1)^{k}$, and cosines along each axis. Then use: a constant $a$ gives $144a$ at $(0,0)$; $(-1)^{k_r}=e^{-j2\\pi k_r\\cdot6/12}$ gives a pixel at $r=\\pm6$ (the same place, written $r=-6$); $\\cos(2\\pi k_r p/12)$ gives half of the weight at $r=p$ and half at $r=-p$; a product of a $k_r$ term and a $k_c$ term gives the product of the two patterns (pixels off the axes), and a sum gives the sum. Check: the value at $(0,0)$ of $F$ is the sum of all pixels divided by 144, and $f[0,0]$ is the sum of all values of $F$.`,
      _: { plaids: ps.map((p) => ({ F: [...p.Fv], f: [...p.fv.entries()] })) },
    };
  }

  // ================================================================ Mystery photograph (rectangle from |DFT|)
  const ANG = { 0: "0|180|-180", 45: "45|225|-135", 90: "90|-90|270", 135: "135|-45|315" };
  function mystery(R) {
    const N = 128;
    let L, S; do { L = R.int(5, 14); S = R.int(3, 10); } while (S >= L - 1);
    const th = R.pick([0, 45, 90, 135]), t = (th * PI) / 180;
    const f = new Float64Array(N * N), cu = Math.cos(t), su = Math.sin(t); // long side direction: +c by cos, up (-r) by sin
    for (let r = -20; r <= 20; r++) for (let c = -20; c <= 20; c++) {
      let v = 0;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const y = r + (a + 0.5) / 4 - 0.5, x = c + (b + 0.5) / 4 - 0.5, u = x * cu - y * su, w = x * su + y * cu;
        if (Math.abs(u) <= L / 2 && Math.abs(w) <= S / 2) v++;
      }
      if (v) f[md(r, N) * N + md(c, N)] = v / 16;
    }
    const M = mag(dft2(f, null, N, -1));
    const view = Float64Array.from(scaleMax(M), Math.sqrt);
    const cm = (p) => +(p * 0.1).toFixed(2);
    return {
      title: "Mystery object from its 2D DFT",
      statement: `**Mystery photograph (Fall 2023 final style).** A white rectangle on a black background is photographed. The image $f[r,c]$ is 128×128 pixels and covers 12.8 cm × 12.8 cm (0 is black, 1 is white). Below is its 2D DFT magnitude, with $k_r=k_c=0$ at the center, $k_r$ increasing downward and $k_c$ to the right. To make the zeros easier to see, brightness is $\\sqrt{|F|}$ scaled to a maximum of 1. Find the size of the rectangle and the direction of its long side: an angle measured counterclockwise from the horizontal ($c$) axis, one of 0, 45, 90, or 135 degrees.

${fig(imgs([{ label: "√|F[k_r,k_c]|", src: graySrc(roll(view, N), N) }], 1, 384))}`,
      grids: [{ id: "a", caption: "Angle of the long side (degrees)", rowLabels: ["angle"], colLabels: ["degrees"], answer: [[ANG[th]]], kind: "text" }],
      parts: [{ q: "Long side (cm)", answer: String(cm(L)), tol: 0.1 }, { q: "Short side (cm)", answer: String(cm(S)), tol: 0.1 }],
      solution: `The rectangle is **${cm(L)} cm × ${cm(S)} cm** (${L}×${S} pixels), with its long side at **${th}°**.

A rectangle is a product of two pulses along its own axes, so its DFT is a product of two sincs along the **same** axes: the pattern lines up with the rectangle, rotated by ${th}°. A side of $W$ pixels gives zeros every $N/W$ bins along that side's direction (for the 45° directions, measure distance along the diagonal: the zeros are $N/W$ apart in $\\sqrt{k_r^2+k_c^2}$, which is $N/(W\\sqrt2)$ steps along each axis).

- Along the long side (${th}°): zeros every $128/${L}\\approx${(128 / L).toFixed(1)}$ bins, the **closely spaced** zeros. Long in space is narrow in frequency.
- Along the short side (${(th + 90) % 180}°): zeros every $128/${S}\\approx${(128 / S).toFixed(1)}$ bins, the widely spaced zeros.

Count zeros across the panel: about $W$ zeros fit across the 128 bins for a side of $W$ pixels. Then each pixel is $12.8/128=0.1$ cm.`,
      _: { N, L, S, th, f: [...f] },
    };
  }

  // ================================================================ Combining images
  // Kernels on an N x N grid, origin at index 0. space: h[r,c]; freq: H[k_r,k_c] (inverse taken with the 1/N^2 analysis convention).
  const KERN = [
    { id: "chk", tex: "h[r,c]=\\tfrac12+\\tfrac12(-1)^{r+c}", space: (r, c) => 0.5 + 0.5 * ((r + c) % 2 ? -1 : 1), say: "a checkerboard image (1 on even $r+c$)" },
    { id: "Hchk", tex: "H[k_r,k_c]=\\tfrac12+\\tfrac12(-1)^{k_r+k_c}", freq: (k, l) => 0.5 + 0.5 * ((k + l) % 2 ? -1 : 1), say: "two impulses, at $(0,0)$ and $(\\frac N2,\\frac N2)$" },
    { id: "row", tex: "h[r,c]=1\\text{ if }r\\text{ is even, else }0", space: (r) => +(r % 2 === 0), say: "every other row" },
    { id: "Hrow", tex: "H[k_r,k_c]=1\\text{ if }k_r\\text{ is even, else }0", freq: (k) => +(k % 2 === 0), say: "two impulses, at $(0,0)$ and $(\\frac N2,0)$" },
    { id: "sin", m: 1, tex: (m) => `h[r,c]=\\sin(2\\pi\\cdot${m}r/N)`, space: (r, c, m, N) => Math.sin((2 * PI * m * r) / N), say: (m) => `${m} horizontal stripes (a sinusoid along $r$); its DFT is two dots at $k_r=\\pm${m}$` },
    { id: "Hsin", m: 1, tex: (m) => `H[k_r,k_c]=j\\sin(2\\pi\\cdot${m}k_r/N)`, freq: (k, l, m, N) => [0, Math.sin((2 * PI * m * k) / N)], say: (m) => `two impulses of opposite sign at $r=\\mp${m}$` },
    { id: "cos", m: 1, tex: (m) => `h[r,c]=\\cos(2\\pi\\cdot${m}c/N)`, space: (r, c, m, N) => Math.cos((2 * PI * m * c) / N), say: (m) => `${m} vertical stripes (a sinusoid along $c$); its DFT is two dots at $k_c=\\pm${m}$` },
    { id: "Hcos", m: 1, tex: (m) => `H[k_r,k_c]=\\cos(2\\pi\\cdot${m}k_c/N)`, freq: (k, l, m, N) => Math.cos((2 * PI * m * l) / N), say: (m) => `two equal impulses at $c=\\pm${m}$` },
  ];
  function kernelSpace(K, N, m) {
    const h = new Float64Array(N * N);
    if (K.space) { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) h[r * N + c] = K.space(r, c, m, N); return h; }
    const re = new Float64Array(N * N), im = new Float64Array(N * N);
    for (let k = 0; k < N; k++) for (let l = 0; l < N; l++) { const v = K.freq(k, l, m, N); if (Array.isArray(v)) { re[k * N + l] = v[0]; im[k * N + l] = v[1]; } else re[k * N + l] = v; }
    const x = dft2(re, im, N, 1); return x.re; // real for every kernel here
  }
  function cconv(f, h, N) {
    const Fx = dft2(f, null, N, -1), Hx = dft2(h, null, N, -1), re = new Float64Array(N * N), im = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) { re[i] = Fx.re[i] * Hx.re[i] - Fx.im[i] * Hx.im[i]; im[i] = Fx.re[i] * Hx.im[i] + Fx.im[i] * Hx.re[i]; }
    const y = dft2(re, im, N, 1); return Float64Array.from(y.re, (v) => v / (N * N));
  }
  function combine(R) {
    const N = 48, { f, text } = letters(R, N), m = R.pick([3, 4, 6]);
    const ks = KERN.map((K) => ({ K, h: kernelSpace(K, N, m) }));
    const pickPair = () => { const a = R.shuffle([0, 2, 4, 6]); const b = R.shuffle([1, 3, 5, 7]); return R.shuffle([a[0], b[0]]); };
    const use = pickPair();
    const all = []; // every combination with every kernel
    ks.forEach(({ K, h }, ki) => {
      all.push({ ki, op: "×", v: Float64Array.from(f, (x, i) => x * h[i]) });
      all.push({ ki, op: "⊛", v: cconv(f, h, N) });
    });
    all.forEach((a) => { a.n = norm01(a.v); });
    const asked = use.flatMap((ki) => all.filter((a) => a.ki === ki));
    const shown = [];
    const add = (a) => { const same = shown.find((s) => maxdiff(s.n, a.n) < 0.08); if (same) return same; shown.push(a); return a; };
    const askedShown = asked.map(add);
    for (const a of R.shuffle(all.filter((x) => !use.includes(x.ki)))) { if (shown.length >= 9) break; if (!shown.some((s) => maxdiff(s.n, a.n) < 0.08)) shown.push(a); }
    const order = R.shuffle(shown.map((_, i) => i)), lab = (a) => LET(order.indexOf(shown.indexOf(a)));
    const texOf = (K) => (typeof K.tex === "function" ? K.tex(m) : K.tex), sayOf = (K) => (typeof K.say === "function" ? K.say(m) : K.say);
    const rows = asked.map((a, i) => ({ q: `(f${a.op === "×" ? "\\times" : "\\circledast"} h_${use.indexOf(a.ki) + 1})[r,c]`, a: lab(askedShown[i]), A: a }));
    const how = (a) => {
      const K = ks[a.ki].K;
      if (a.op === "×") return K.space ? `multiplying by ${sayOf(K)} keeps $f$ where $h$ is large and zeros it (or flips its sign) elsewhere.` : `$h$ is ${sayOf(K)}, so the product keeps only the pixels of $f$ at those points.`;
      return K.space ? `$h$ is ${sayOf(K)}; convolution multiplies the DFTs, so it keeps only the parts of $F$ where $H$ is nonzero.` : `$h$ is ${sayOf(K)}, so convolving gives a sum of shifted copies of $f$ (wrapping around the edges).`;
    };
    return {
      title: "Combining images: multiply and convolve",
      statement: `**Combining images (Fall 2023 and Spring 2025 final style).** $f[r,c]$ is the ${N}×${N} image below (black 0, white 1), with $r=c=0$ at the center, $r$ increasing downward and $c$ to the right, and indices taken mod $N=${N}$. Two more images are defined by formulas; a kernel given by its DFT means the inverse 2D DFT of that array (6.3000 convention, with $\\frac1{N^2}$ in the analysis equation). $\\circledast$ is ${N}×${N} circular convolution.

- $${texOf(ks[use[0]].K)}$
- $${texOf(ks[use[1]].K)}$

${fig(imgs([{ label: "f[r,c]", src: graySrc(roll(f, N), N, 0, 1) }], 1, 144))}

Which image (A–${LET(shown.length - 1)}) is each of ${rows.map((r) => `$${r.q}$`).join(", ")}? In each image black is the smallest value and white the largest. Some images match nothing, and one image can match two answers.

${fig(imgs(order.map((idx, i) => ({ label: LET(i), src: graySrc(roll(shown[idx].v, N), N) })), 3, 132))}`,
      grids: [{ id: "m", caption: "Image letter for each combination", rowLabels: rows.map((r) => r.q.replace(/\\times/, "×").replace(/\\circledast/, "⊛").replace(/_(\d)/, "$1")), colLabels: ["image"], answer: rows.map((r) => [r.a]), kind: "text" }],
      parts: [],
      solution: rows.map((r) => `- $${r.q}$: **${r.a}**. ${how(r.A)}`).join("\n")
        + `\n\n**Rules.** Multiplying images convolves their DFTs, and convolving images multiplies their DFTs. A kernel that is two impulses in space makes two shifted copies under $\\circledast$ and keeps two pixels under $\\times$. A kernel whose DFT is two impulses (a sinusoid, or a checkerboard, which is $(-1)^{r+c}=e^{j\\pi(r+c)}$) keeps only those two frequencies of $f$ under $\\circledast$, and under $\\times$ shifts copies of $F$, which shows up as stripes on the object. Checkerboards and "every other row" kernels are a constant plus a highest-frequency term, so they give half of $f$ plus a modulated half. The letters were ${text}.`,
      _: { N, f: [...f], m, use: use.map((ki) => ks[ki].K.id), rows: rows.map((r) => ({ op: r.A.op, k: ks[r.A.ki].K.id, a: r.a })), shown: order.map((idx) => ({ k: ks[shown[idx].ki].K.id, op: shown[idx].op, n: [...shown[idx].n] })) },
    };
  }

  // ================================================================ Pluses and minuses (18 x 18)
  function pmShape(R) {
    const k = R.pick(["h", "v", "plus", "sq", "two", "L"]), L = R.pick([3, 4, 5, 7]), a = R.pick([1, 2]);
    const cells = [];
    if (k === "h") for (let j = 0; j < L; j++) cells.push([0, j]);
    if (k === "v") for (let i = 0; i < L; i++) cells.push([i, 0]);
    if (k === "plus") { const h = Math.floor(L / 2); for (let j = -h; j <= h; j++) cells.push([0, j]); for (let i = -h; i <= h; i++) if (i) cells.push([i, 0]); }
    if (k === "sq") for (let i = 0; i <= a; i++) for (let j = 0; j <= a; j++) cells.push([i, j]);
    if (k === "two") { cells.push([0, 0]); if (a === 1) cells.push([0, L]); else cells.push([L, 0]); }
    if (k === "L") { for (let i = 0; i < L; i++) cells.push([i, 0]); for (let j = 1; j < L - 1; j++) cells.push([L - 1, j]); }
    const name = { h: `a horizontal bar ${L} wide`, v: `a vertical bar ${L} tall`, plus: `a plus ${2 * Math.floor(L / 2) + 1} pixels across`, sq: `a ${a + 1}×${a + 1} square`, two: `two pixels ${L} apart ${a === 1 ? "horizontally" : "vertically"}`, L: `an L shape ${L} tall` }[k];
    return { k, cells, name, key: `${k}:${k === "sq" ? a : L}:${k === "two" ? a : ""}` };
  }
  const placeShape = (s, N, r0, c0) => { const f = new Float64Array(N * N); for (const [i, j] of s.cells) f[md(r0 + i, N) * N + md(c0 + j, N)] = 1; return f; };
  function pm(R) {
    const N = 18, keys = [];
    while (keys.length < 6) { const s = pmShape(R); if (!keys.some((o) => o.key === s.key)) keys.push(s); }
    if (!keys.some((s) => s.k === "h") || !keys.some((s) => s.k === "v")) { // make a rotation pair
      const L = R.pick([3, 4, 5, 7]), hb = { k: "h", cells: Array.from({ length: L }, (_, j) => [0, j]), name: `a horizontal bar ${L} wide`, key: `h:${L}:` }, vb = { k: "v", cells: Array.from({ length: L }, (_, i) => [i, 0]), name: `a vertical bar ${L} tall`, key: `v:${L}:` };
      keys.splice(0, 2, hb, vb); for (let i = 2; i < keys.length; i++) if (keys[i].key === hb.key || keys[i].key === vb.key) keys[i] = { ...pmShape(R) };
    }
    if (!keys.some((s) => s.k === "plus")) { const L = R.pick([3, 5, 7]), h = Math.floor(L / 2), cells = []; for (let j = -h; j <= h; j++) cells.push([0, j]); for (let i = -h; i <= h; i++) if (i) cells.push([i, 0]); keys[5] = { k: "plus", cells, name: `a plus ${L} pixels across`, key: `plus:${L}:` }; }
    const uniqKeys = []; for (const k of keys) if (!uniqKeys.some((u) => u.key === k.key)) uniqKeys.push(k);
    const imgsL = []; // 8 images: each shape once, and two shapes a second time at another place
    const dup = R.shuffle(uniqKeys).slice(0, 8 - uniqKeys.length);
    for (const s of R.shuffle([...uniqKeys, ...dup])) imgsL.push({ s, f: placeShape(s, N, R.int(-7, 3), R.int(-7, 3)) });
    imgsL.forEach((it) => { it.M = scaleMax(mag(dft2(it.f, null, N, -1))); });
    const panels = [];
    for (const it of imgsL) if (!panels.some((p) => maxdiff(p.M, it.M) < 1e-9)) panels.push({ M: it.M, s: it.s });
    for (let g = 0; panels.length < 12 && g < 500; g++) {
      const s = pmShape(R), M = scaleMax(mag(dft2(placeShape(s, N, 0, 0), null, N, -1)));
      if (!panels.some((p) => maxdiff(p.M, M) < 0.1)) panels.push({ M, s });
    }
    const order = R.shuffle(panels.map((_, i) => i));
    const ans = imgsL.map((it) => LET(order.indexOf(panels.findIndex((p) => maxdiff(p.M, it.M) < 1e-9))));
    return {
      title: "2D DFT matching: pluses and minuses",
      statement: `**Pluses and minuses (Spring 2025 final style).** The images $f_1$–$f_8$ are 18×18 (black 0, white 1, $r=c=0$ at the center). Panels A–L show 2D DFT magnitudes $|F[k_r,k_c]|$ with $k_r=k_c=0$ at the center (black 0, white the largest value in that panel). Which panel is the DFT magnitude of each image? Some panels match no image, and a panel can match more than one image.

${fig(imgs(imgsL.map((it, i) => ({ label: `f${i + 1}`, src: graySrc(roll(it.f, N), N, 0, 1) })), 4, 104))}

${fig(imgs(order.map((idx, i) => ({ label: LET(i), src: graySrc(roll(panels[idx].M, N), N, 0, 1) })), 4, 104))}`,
      grids: [{ id: "m", caption: "DFT panel letter for each image", rowLabels: imgsL.map((_, i) => `f${i + 1}`), colLabels: ["DFT"], answer: ans.map((a) => [a]), kind: "text" }],
      parts: [],
      solution: imgsL.map((it, i) => `- $f_${i + 1}$ (${it.s.name}): **${ans[i]}**.`).join("\n")
        + `\n\n**Rules.** A shift multiplies $F$ by a phase $e^{-j2\\pi(k_rr_0+k_cc_0)/18}$, so the same shape anywhere in the frame has the **same** magnitude panel. A horizontal bar $L$ wide is narrow along $c$, so $|F|$ varies only along $k_c$ (vertical stripes, with zeros at multiples of $18/L$); a vertical bar gives the same panel rotated by 90°. A plus is the sum of a horizontal and a vertical bar that share one pixel: $|F|$ looks like a bright cross. Two pixels $d$ apart give $2|\\cos(\\pi kd/18)|$ stripes. A square gives a 2D sinc, bright near the center.`,
      _: { N, items: imgsL.map((it) => [...it.f]), panels: order.map((idx, i) => ({ label: LET(i), M: [...panels[idx].M] })) },
    };
  }

  // ================================================================ Scenes and their DFTs
  function rollBy(f, N, dr, dc) { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[md(r + dr, N) * N + md(c + dc, N)] = f[r * N + c]; return o; }
  function blur(f, N, s) { // separable Gaussian, circular
    const w = []; for (let d = -Math.ceil(3 * s); d <= Math.ceil(3 * s); d++) w.push([d, Math.exp(-(d * d) / (2 * s * s))]);
    const tot = w.reduce((a, [, v]) => a + v, 0), t = new Float64Array(N * N), o = new Float64Array(N * N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { let v = 0; for (const [d, x] of w) v += x * f[r * N + md(c + d, N)]; t[r * N + c] = v / tot; }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { let v = 0; for (const [d, x] of w) v += x * t[md(r + d, N) * N + c]; o[r * N + c] = v / tot; }
    return o;
  }
  const SCENE_OPS = [
    { id: "orig", say: "the original", fn: (f) => f, why: "This is the reference: find it first." },
    { id: "shift", say: "the original shifted (wrapping around)", fn: (f, N, R) => rollBy(f, N, R.int(5, N / 2 - 4), R.int(5, N / 2 - 4)), why: "A shift changes only the phase, so its magnitude is the **same panel as the original**." },
    { id: "rot", say: "the original rotated 90° counterclockwise", fn: (f, N) => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[md(-c, N) * N + r] = f[r * N + c]; return o; }, why: "Rotating an image rotates its DFT by the same angle: the original panel turned 90°." },
    { id: "flipc", say: "the original mirrored left to right", fn: (f, N) => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[r * N + md(-c, N)] = f[r * N + c]; return o; }, why: "Mirroring $c\\to-c$ mirrors the DFT $k_c\\to-k_c$: the original panel mirrored left to right (for a real image this is also the panel flipped top to bottom)." },
    { id: "blur", say: "the original blurred", fn: (f, N) => blur(f, N, 1.5), why: "Blurring is a low-pass filter: the DFT is multiplied by a Gaussian, so the outer part of the panel goes dark." },
    { id: "edge", say: "the edges of the original (original minus its blur)", fn: (f, N) => { const b = blur(f, N, 1.5); return Float64Array.from(f, (v, i) => v - b[i]); }, why: "Original minus blur is a high-pass filter: the center (DC and low frequencies) goes dark and the outer part stays." },
    { id: "stripe", say: "the original plus fine diagonal stripes", fn: (f, N, R, st) => Float64Array.from(f, (v, i) => v + 0.15 * Math.cos((2 * PI * (st[0] * Math.floor(i / N) + st[1] * (i % N))) / N)), why: "Adding a sinusoid adds two bright dots at its frequency $\\pm(k_r,k_c)$, symmetric through the center; the rest of the panel stays the same." },
    { id: "zoom", say: "the center of the original enlarged 2×", fn: (f, N) => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const rr = r < N / 2 ? r : r - N, cc = c < N / 2 ? c : c - N; o[r * N + c] = f[md(Math.floor(rr / 2), N) * N + md(Math.floor(cc / 2), N)]; } return o; }, why: "Stretching an image by 2 squeezes its DFT toward the center by 2 (and the blocky pixels add faint copies)." },
    { id: "chk", say: "the original times $(-1)^{r+c}$", fn: (f, N) => Float64Array.from(f, (v, i) => v * ((Math.floor(i / N) + (i % N)) % 2 ? -1 : 1)), why: "$(-1)^{r+c}=e^{j\\pi(r+c)}$ shifts the DFT by $(\\frac N2,\\frac N2)$: the bright DC moves to the corners." },
  ];
  function scenes(R) {
    const N = 48, f = scene(R, N), st = R.pick([[5, 9], [8, -6], [-7, 10], [10, 4]]);
    const ops = ["orig", "shift", ...R.shuffle(["rot", "flipc", "blur", "edge", "stripe", "zoom", "chk"]).slice(0, 4)];
    const res = SCENE_OPS.map((o) => ({ o, v: o.fn(f, N, R, st) }));
    res.forEach((x) => { x.M = mag(dft2(x.v, null, N, -1)); x.view = logView(x.M); });
    const asked = R.shuffle(res.filter((x) => ops.includes(x.o.id)));
    const panels = [];
    for (const x of asked) if (!panels.some((p) => maxdiff(p.view, x.view) < 0.02)) panels.push(x);
    for (const x of R.shuffle(res.filter((x) => !ops.includes(x.o.id)))) { if (panels.length >= 8) break; if (!panels.some((p) => maxdiff(p.view, x.view) < 0.05)) panels.push(x); }
    const order = R.shuffle(panels.map((_, i) => i));
    const ans = asked.map((x) => LET(order.indexOf(panels.findIndex((p) => maxdiff(p.view, x.view) < 0.02))));
    return {
      title: "2D DFT matching: a photo and edited copies",
      statement: `**Photos and their DFTs.** Image $g_1$–$g_${asked.length}$ are ${N}×${N} versions of one synthetic photo: the original and edited copies (black is the smallest value, white the largest). Panels A–${LET(panels.length - 1)} show 2D DFT magnitudes on a **log scale** (brightness $\\log_{10}(1+1000|F|/|F|_{\\max})/3$), with $k_r=k_c=0$ at the center. Which panel belongs to each image? A panel can match more than one image, and some match none.

${fig(imgs(asked.map((x, i) => ({ label: `g${i + 1}`, src: graySrc(roll(x.v, N), N) })), 4, 120))}

${fig(imgs(order.map((idx, i) => ({ label: LET(i), src: graySrc(roll(panels[idx].view, N), N, 0, 1) })), 4, 120))}`,
      grids: [{ id: "m", caption: "DFT panel letter for each image", rowLabels: asked.map((_, i) => `g${i + 1}`), colLabels: ["DFT"], answer: ans.map((a) => [a]), kind: "text" }],
      parts: [],
      solution: asked.map((x, i) => `- $g_${i + 1}$ is ${x.o.say}: **${ans[i]}**. ${x.o.why}`).join("\n")
        + "\n\n**How to start.** Find the original first: the panel with the bright center and the streaks that cross the edges of the shapes (a straight edge in the image gives a bright streak at 90° to it in the DFT). Then each edit acts on that panel: shift, no change; rotate or mirror, the same move; blur, darker outside; edges, darker center; stripes, two extra dots; zoom, squeezed toward the center; $(-1)^{r+c}$, moved by half the frame.",
      _: { N, items: asked.map((x) => [...x.v]), panels: order.map((idx, i) => ({ label: LET(i), view: [...panels[idx].view] })) },
    };
  }

  // ================================================================ Edit the DFT (HW12 "Cats" style)
  const EDITS = [
    { id: "re", say: "the real part of $X$", fn: (X) => ({ re: X.re, im: X.re.map(() => 0) }), why: "$\\text{Re}\\,X=\\frac12(X[k]+X^*[k])$, and $X^*[k_r,k_c]$ is the DFT of $f[-r,-c]$: half the image plus half of it turned 180° about the center." },
    { id: "im", say: "the imaginary part of $X$ (as a real array)", fn: (X) => ({ re: X.im, im: X.im.map(() => 0) }), why: "$\\text{Im}\\,X=\\frac1{2j}(X-X^*)$ synthesizes $\\frac1{2j}(f[r,c]-f[-r,-c])$: purely imaginary, so the answer is **X**." },
    { id: "jim", say: "$j$ times the imaginary part of $X$", fn: (X) => ({ re: X.re.map(() => 0), im: X.im }), why: "$j\\,\\text{Im}\\,X=\\frac12(X-X^*)$ synthesizes $\\frac12(f[r,c]-f[-r,-c])$: real, half positive (gray) and half negative (red)." },
    { id: "dc0", say: "$X$ with $X[0,0]$ set to 0", fn: (X) => { const re = X.re.slice(), im = X.im.slice(); re[0] = 0; im[0] = 0; return { re, im }; }, why: "$X[0,0]$ is the mean of the image, so the result is the image minus its mean: dark parts become negative (red)." },
    { id: "one0", say: "$X$ with one coefficient $X[3,5]$ set to 0", fn: (X, N) => { const re = X.re.slice(), im = X.im.slice(); re[3 * N + 5] = 0; im[3 * N + 5] = 0; return { re, im }; }, why: "$X[-3,-5]$ is no longer the conjugate of $X[3,5]$, so the result is complex: **X**." },
    { id: "neg", say: "$-X$", fn: (X) => ({ re: X.re.map((v) => -v), im: X.im.map((v) => -v) }), why: "Linearity: the image times $-1$, all red." },
    { id: "negac", say: "$-X$ except $X[0,0]$, which is kept", fn: (X) => { const re = X.re.map((v) => -v), im = X.im.map((v) => -v); re[0] = X.re[0]; im[0] = X.im[0]; return { re, im }; }, why: "$-f$ plus twice the mean: a photographic negative (bright and dark swap), shifted by twice the mean." },
    { id: "conj", say: "$X^*$ (the phase of every value negated)", fn: (X) => ({ re: X.re, im: X.im.map((v) => -v) }), why: "For a real image $X^*[k_r,k_c]=X[-k_r,-k_c]$, the DFT of $f[-r,-c]$: the image turned 180° about the center." },
    { id: "alt", say: "$(-1)^{k_r+k_c}X$", fn: (X, N) => ({ re: X.re.map((v, i) => v * ((Math.floor(i / N) + (i % N)) % 2 ? -1 : 1)), im: X.im.map((v, i) => v * ((Math.floor(i / N) + (i % N)) % 2 ? -1 : 1)) }), why: "$(-1)^{k}=e^{-j2\\pi k(N/2)/N}$ is a shift by $\\frac N2$ in each direction: the image moved by half the frame, wrapping around." },
    { id: "low", say: "$X$ with every value with $|k_r|>6$ or $|k_c|>6$ set to 0", fn: (X, N) => { const ok = (k) => Math.min(k, N - k) <= 6; return { re: X.re.map((v, i) => (ok(Math.floor(i / N)) && ok(i % N) ? v : 0)), im: X.im.map((v, i) => (ok(Math.floor(i / N)) && ok(i % N) ? v : 0)) }; }, why: "An ideal low-pass filter: a blurred image, with faint ringing (small red bands) next to sharp edges." },
    { id: "high", say: "$X$ with every value with $|k_r|\\le6$ and $|k_c|\\le6$ set to 0", fn: (X, N) => { const ok = (k) => Math.min(k, N - k) <= 6; return { re: X.re.map((v, i) => (ok(Math.floor(i / N)) && ok(i % N) ? 0 : v)), im: X.im.map((v, i) => (ok(Math.floor(i / N)) && ok(i % N) ? 0 : v)) }; }, why: "A high-pass filter: only edges and fine texture stay, positive on one side of each edge and negative (red) on the other." },
    { id: "abs", say: "$|X|$ (every phase set to 0)", fn: (X) => ({ re: X.re.map((v, i) => Math.hypot(v, X.im[i])), im: X.re.map(() => 0) }), why: "Without the phase the image is lost: $|X|$ is real and even, so the result is real and symmetric about the center, mostly a bright spot at $r=c=0$ (the energy of the image)." },
    { id: "sh", say: "$e^{-j2\\pi\\cdot8k_r/N}X$", fn: (X, N) => { const re = new Float64Array(N * N), im = new Float64Array(N * N); for (let i = 0; i < N * N; i++) { const k = Math.floor(i / N), a = (-2 * PI * 8 * k) / N, c = Math.cos(a), s = Math.sin(a); re[i] = X.re[i] * c - X.im[i] * s; im[i] = X.re[i] * s + X.im[i] * c; } return { re, im }; }, why: "A linear phase in $k_r$ is a shift: the image moved down by 8 rows, wrapping around." },
  ];
  function edits(R) {
    const N = 48, f = scene(R, N), X0 = dft2(f, null, N, -1);
    X0.re = X0.re.map((v) => v / (N * N)); X0.im = X0.im.map((v) => v / (N * N));
    const res = EDITS.map((e) => { const Y = e.fn(X0, N), y = dft2(Y.re, Y.im, N, 1); let mi = 0, mr = 0; for (let i = 0; i < N * N; i++) { mi = Math.max(mi, Math.abs(y.im[i])); mr = Math.max(mr, Math.abs(y.re[i])); } return { e, v: y.re, complex: mi > 1e-6 * Math.max(1, mr) }; });
    const askIds = R.shuffle(EDITS.map((e) => e.id)).slice(0, 7);
    if (!askIds.some((id) => res.find((x) => x.e.id === id).complex) && R.chance(0.6)) askIds[0] = R.pick(["im", "one0"]);
    const asked = askIds.map((id) => res.find((x) => x.e.id === id));
    const extra = [ // look-alike wrong images
      { v: Float64Array.from(f, (v) => -v + 1), say: "one minus the image" },
      { v: (() => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[c * N + r] = f[r * N + c]; return o; })(), say: "the image transposed" },
      { v: (() => { const o = new Float64Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[r * N + md(-c, N)] = f[r * N + c]; return o; })(), say: "the image mirrored left to right" },
    ];
    const pool = [...res.filter((x) => !x.complex), ...extra.map((x) => ({ v: x.v, e: { say: x.say } }))];
    const shown = [];
    for (const x of asked) if (!x.complex && !shown.some((s) => maxdiff(s.v, x.v) < 0.03)) shown.push(x);
    for (const x of R.shuffle(pool)) { if (shown.length >= 12) break; if (!shown.some((s) => maxdiff(s.v, x.v) < 0.05)) shown.push(x); }
    const order = R.shuffle(shown.map((_, i) => i));
    const ans = asked.map((x) => (x.complex ? "X" : LET(order.indexOf(shown.findIndex((s) => maxdiff(s.v, x.v) < 0.03)))));
    return {
      title: "Edit the 2D DFT: which image?",
      statement: `**Editing a DFT (HW12 "Cats" style).** $f[r,c]$ is the ${N}×${N} synthetic photo below (values from 0 to 1), with $r=c=0$ at the center and indices mod ${N}. Its DFT is $X[k_r,k_c]=\\frac1{N^2}\\sum_r\\sum_c f[r,c]e^{-j2\\pi(k_rr+k_cc)/N}$, and the inverse DFT is $\\sum_{k_r}\\sum_{k_c}X[k_r,k_c]e^{j2\\pi(k_rr+k_cc)/N}$. Each line below changes $X$ and then takes the inverse DFT. Which image (A–${LET(shown.length - 1)}) results? Gray shows positive values (black 0, white 1) and red negative values (black 0, bright red $-1$). If the result has nonzero imaginary parts, enter **X**.

${asked.map((x, i) => `${i + 1}. Inverse DFT of ${x.e.say}.`).join("\n")}

${fig(imgs([{ label: "f[r,c]", src: signedSrc(roll(f, N), N) }], 1, 144))}

${fig(imgs(order.map((idx, i) => ({ label: LET(i), src: signedSrc(roll(shown[idx].v, N), N) })), 4, 120))}`,
      grids: [{ id: "m", caption: "Image letter (or X)", rowLabels: asked.map((_, i) => String(i + 1)), colLabels: ["image"], answer: ans.map((a) => [a]), kind: "text" }],
      parts: [],
      solution: asked.map((x, i) => `${i + 1}. **${ans[i]}.** ${x.e.why}`).join("\n")
        + "\n\n**Rules.** Conjugate symmetry $X[-k]=X^*[k]$ is what makes an image real: any edit that keeps it gives a real image, and any edit that breaks it (changing one coefficient without its partner, or taking only the imaginary part) does not. Conjugating $X$ turns the image 180°. $X[0,0]$ is the mean. A linear phase is a shift, and $(-1)^{k_r+k_c}$ is a shift by half the frame. The magnitude alone does not keep the image; the phase carries where things are.",
      _: { N, f: [...f], asked: asked.map((x) => ({ id: x.e.id, complex: x.complex })), ans, shown: order.map((idx) => [...shown[idx].v]) },
    };
  }

  Object.assign(D.DRILLS, {
    s_2dplaid: { name: "2D DFT → image: plaids", blurb: "Read a small real 2D DFT as constants, (−1)^k, and cosines, and find the image pixels it makes (Fall 2022 final \"Plaids\" style).", gen: plaid },
    s_2dmystery: { name: "Mystery object from its 2D DFT", blurb: "Find the size in cm and the angle of a rectangle from the zeros of its 2D DFT magnitude (Fall 2023 final \"Mystery Photograph\" style).", gen: mystery },
    s_2dcombine: { name: "Combining images: multiply and convolve", blurb: "Multiply and circularly convolve a letter image with checkerboards, stripes, and impulse pairs given in space or by their DFTs (Fall 2023 and Spring 2025 final style).", gen: combine },
    s_2dpm: { name: "2D DFT matching: pluses and minuses", blurb: "Bars, pluses, squares, and pixel pairs at different places on an 18×18 grid: shifted copies share a DFT panel (Spring 2025 final style).", gen: pm },
    s_2dscene: { name: "2D DFT matching: a photo and edited copies", blurb: "A synthetic photo shifted, rotated, mirrored, blurred, edge-filtered, striped, zoomed, or checkerboarded: match each to its log-scale DFT magnitude.", gen: scenes },
    s_2dedit: { name: "Edit the 2D DFT: which image?", blurb: "Take the real part, conjugate, remove DC, negate, shift, filter, or drop the phase of a photo's DFT, and pick the image that results (HW12 \"Cats\" style).", gen: edits },
  });
  const gen0 = D.generate;
  D.generate = (type, seed) => { figSeq = 0; return gen0(type, seed); };
  D._2d = { dft2, KERN, kernelSpace, EDITS, scene, letters };
})(typeof window !== "undefined" ? window : globalThis);
