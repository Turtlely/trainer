// 6.3000 Fall 2026 material after Thanksgiving, for the final exam: recitation problems (2D DFT,
// 2D convolution, filtering images, DCT, MRI), the lecture "Check Yourself" questions of L14-L22, and
// the new HW12 problems (Two-Dimensional Convolution, Cats; HW12's Impulsive Images, Plusses and
// Minuses, and Tetra are the Spring 2025 final problems 3633, 3636, and 3635). Answers come from the
// recitation answer slides, the lecture slides, and the official HW12 solutions; the bar-image DFT
// values of 3801 were also computed (scratchpad mkrec.py). Figures: js/figs-6300-rec.js.
// Load after figs-6300-rec.js.
(function (root) {
  const t = String.raw;
  const P = [];
  const part = (q, answer, more = {}) => Object.assign({ q, answer }, more);
  const tpart = (q, answer, hint = "letter", more = []) => ({ q, answer, accept: [answer, ...more], hint });
  const pairs = (q, answer, more = []) => ({ q, answer, accept: [answer, ...more], pairs: true, hint: "e.g. (0,1), (0,-1), (0,0) or None" });
  const mk = (real, source) => (id, lec, title, topics, statement, solution, parts) => P.push({
    id, course: "6.3000", lec, title, diff: "Medium", topics, parts, real, source, text: true, statement, hints: [], solution,
  });
  const rec = (n, date) => mk("recitation", `Fall 2026 Recitation ${n} (${date})`);
  const lecq = (name) => mk("lecture", `Fall 2026 lecture "${name}", Check Yourself`);
  const hw12 = mk("homework", "Fall 2026 Homework 12 (ungraded)");

  // ================================================================ recitations
  rec("11A, Two-Dimensional DFT", "Nov 17")(3801, 17, "Simple shapes: 2D DFTs of vertical bars", ["2D DFT"],
    t`Each image below is $32\times32$ pixels; white is 1 and black is 0. Rows $r$ and columns $c$ run from 0 to 31. The 2D DFT is
$$F[k_r,k_c]=\frac1{RC}\sum_{r=0}^{R-1}\sum_{c=0}^{C-1}f[r,c]\,e^{-j\left(\frac{2\pi k_r}{R}r+\frac{2\pi k_c}{C}c\right)},\qquad R=C=32.$$

- (a) one vertical bar at $c=8$;
- (b) two bars, at $c=0$ and $c=16$;
- (c) four bars, at $c=0,8,16,24$;
- (d) eight bars, at $c=0,4,8,\dots,28$.

@fig r11a-f`,
    t`Each bar is constant down the rows, so every DFT is zero unless $k_r=0$.

**(a)** $f[r,c]=\delta[c-8]$:
$$F[k_r,k_c]=\frac1{32^2}\sum_{r=0}^{31}e^{-j\frac{2\pi k_r}{32}r}\sum_{c=0}^{31}\delta[c-8]e^{-j\frac{2\pi k_c}{32}c}=\delta[k_r]\,\frac1{32}e^{-j\frac{2\pi k_c}{32}8}.$$
So $|F[0,k_c]|=\frac1{32}$ for all 32 values of $k_c$, and $\angle F[0,1]=-\frac{2\pi\cdot8}{32}=-\frac\pi2$.

**(b)** $\delta[c]+\delta[c-16]\to\frac1{32}\delta[k_r]\left(1+e^{-j\pi k_c}\right)=\frac1{32}\delta[k_r]\left(1+(-1)^{k_c}\right)$: $\frac1{16}$ for even $k_c$ and 0 for odd $k_c$, so 16 nonzero values.

**(c)** $\sum_{m=0}^{3}\delta[c-8m]\to\frac1{32}\delta[k_r]\sum_{m=0}^{3}e^{-j\frac{2\pi k_c}{4}m}=\frac18\,\delta[k_r]\,\delta[k_c \bmod 4]$: 8 nonzero values.

**(d)** $\sum_{m=0}^{7}\delta[c-4m]\to\frac14\,\delta[k_r]\,\delta[k_c\bmod 8]$: 4 nonzero values.

A period of $P$ pixels in space gives spikes every $32/P$ bins in frequency. Closer bars in space give spikes that are farther apart.

@fig r11a-F`,
    [part("(a) $|F[0,k_c]|$", "1/32"), part("(a) $\\angle F[0,1]$ (radians)", "-pi/2", { anyOf: ["-pi/2", "3*pi/2"] }), part("(a) Number of nonzero $F[k_r,k_c]$", "32"),
      part("(b) $F[0,1]$", "0"), part("(b) $F[0,2]$", "1/16"), part("(b) Number of nonzero $F[k_r,k_c]$", "16"),
      part("(c) $F[0,4]$", "1/8"), part("(c) Number of nonzero $F[k_r,k_c]$", "8"),
      part("(d) $F[0,8]$", "1/4"), part("(d) Number of nonzero $F[k_r,k_c]$", "4")]);

  rec("11B, 2D Convolution", "Nov 19")(3802, 18, "Which images are convolutions of two others?", ["2D Convolution"],
    t`The eight images below are A, B, C, D (top row, left to right) and E, F, G, H (bottom row). Each pixel's brightness is shown by the color bar beside the image. Which of the images can be constructed by (conventional) convolution of two of the other images? For each image below, enter the two images whose convolution gives it (for example "A C").

@fig r11b-lin`,
    t`**E = A ∗ C**, **G = B ∗ E**, **H = C ∗ D**.

Convolution puts a copy of one image at every nonzero pixel of the other, scaled by that pixel's value. C is a few single pixels on a diagonal, so convolving with C makes shifted copies: A (a vertical column of dots) placed at each pixel of C gives the dot pattern E, and the square outline D placed at each pixel of C gives the overlapping squares H. B (three dots in a row) convolved with E spreads each dot of E into three; where copies overlap the values add, which gives the brighter pixels of G.`,
    [tpart("Image E is the convolution of", "A C", "two letters"), tpart("Image G is the convolution of", "B E", "two letters"), tpart("Image H is the convolution of", "C D", "two letters")]);

  rec("11B, 2D Convolution", "Nov 19")(3803, 18, "Which images are circular convolutions of two others?", ["2D Convolution", "Circular Convolution"],
    t`The eight images below are A, B, C, D (top row, left to right) and E, F, G, H (bottom row), each the same size. Which of the images can be constructed by **circularly** convolving two of the other images? For each image below, enter the two images whose circular convolution gives it.

@fig r11b-circ

Two views of circular convolution: (1) do the conventional convolution, then move any part of the result that falls outside the frame back in by shifting it a whole number of frame widths or heights; (2) extend the input periodically so that it tiles the plane, then do conventional convolution and keep one frame.`,
    t`**E = A ⊛ C**, **G = A ⊛ B**, **H = D ⊛ F**.

Copies that would fall off one edge wrap around to the opposite edge. That is why E and G show parts of squares at the frame edges, and why H has its block split between the top and bottom edges.`,
    [tpart("Image E is the circular convolution of", "A C", "two letters"), tpart("Image G is the circular convolution of", "A B", "two letters"), tpart("Image H is the circular convolution of", "D F", "two letters")]);

  rec("11B, 2D Convolution", "Nov 19")(3804, 18, "Picture convolutions: shifts with and without wrap-around", ["2D Convolution", "Circular Convolution"],
    t`Six images are made from the photo $f[r,c]$ ($r$ increases downward, $c$ to the right; black is 0):

- $g_1[r,c]=f[r,c]*\delta[r-20,\,c+50]$
- $g_2[r,c]=f[r,c]*\delta[r+20,\,c-50]$
- $g_3[r,c]=f[r,c]*\delta[r-50,\,c+20]$
- $g_4[r,c]=f[r,c]\circledast\delta[r-20,\,c+50]$
- $g_5[r,c]=f[r,c]\circledast\delta[r+20,\,c-50]$
- $g_6[r,c]=f[r,c]\circledast\delta[r-50,\,c+20]$

The figure shows $f$ (top left) and three of the results, labeled $g_a$ (top right), $g_b$ (bottom left), and $g_c$ (bottom right). Enter the number (1–6) of the expression that gives each.

@fig r11b-pic`,
    t`$f*\delta[r-r_0,c-c_0]$ shifts $f$ down by $r_0$ and right by $c_0$. With $*$ the part that leaves the frame is lost and the gap is black; with $\circledast$ it wraps around to the other side.

- $g_a$: the photo moved **up** by 20 and **right** by 50, with the cut-off parts wrapped around (no black band): $g_5$.
- $g_b$: moved **down** by 50 and **left** by 20, wrapped (the bottom of the photo appears at the top): $g_6$.
- $g_c$: moved **down** by 20 and **left** by 50, with black bands at the top and the right: $g_1$.`,
    [part("$g_a$ is expression number", "5"), part("$g_b$ is expression number", "6"), part("$g_c$ is expression number", "1")]);

  rec("12A, Filtering Images", "Nov 24")(3805, 19, "Filtering images: circular convolution two ways", ["2D DFT", "Circular Convolution", "Filtering"],
    t`In the four images A–D below, black pixels are 0 and white pixels are greater than 0. All white pixels of one image have the same brightness, but the brightness can differ between images.

@fig r12a-abcd

Which image can be constructed (up to a scale factor) by circularly convolving two of the other images, which is the same as inverse transforming the product of their DFTs? How many different pairs of the other images give it?

Filter model: $y[r,c]=\frac1{RC}(x\circledast h)[r,c]$ in space, $Y[k_r,k_c]=X[k_r,k_c]\,H[k_r,k_c]$ in frequency.`,
    t`**D**, from all three pairs: $D\propto A\circledast B$, $D\propto A\circledast C$, and $D\propto B\circledast C$.

The transform method makes this easy (second row of the figure). A and B are constant along each row, so their DFTs are nonzero only on the column $k_c=0$; the DFT of C (a diagonal of dots) is nonzero on diagonal lines; D's DFT is nonzero at only a few points of the column $k_c=0$. The product of any two of DFT(A), DFT(B), DFT(C) is nonzero only where both factors are nonzero, and in each case those are the points where DFT(D) is nonzero:
$\text{DFT}(D)\propto\text{DFT}(A)\times\text{DFT}(B)\propto\text{DFT}(A)\times\text{DFT}(C)\propto\text{DFT}(B)\times\text{DFT}(C)$.

@fig r12a-dft`,
    [tpart("Image that can be constructed", "D"), part("Number of pairs that give it", "3")]);

  rec("12A, Filtering Images", "Nov 24")(3806, 19, "Stickmen: changing the DFT of a real image", ["2D DFT", "DFT Properties"],
    t`Let $X[k_r,k_c]$ be the 2D DFT of the stickman image at the top of the figure (real, values 0 to 1). In panels A–F, gray shows positive values and red shows negative values. For each operation, which panel (A–F) shows the inverse DFT of the result? Enter **None** if no panel does.

@fig r12a-stick`,
    t`- **Real part of $X$: C.** $\text{Re}\,X[k]=\frac12(X[k]+X^*[k])$, and $X^*[k_r,k_c]$ is the DFT of $f[-r,-c]$. So the result is half the image plus half the image flipped about $r=0$ and $c=0$ (a second, upside-down stickman).
- **Imaginary part of $X$: None.** $\text{Im}\,X=\frac1{2j}(X-X^*)$ gives $\frac1{2j}\left(f[r,c]-f[-r,-c]\right)$, which is purely imaginary, so it is not any of the real panels.
- **$j$ times the imaginary part: E.** $\frac12\left(f[r,c]-f[-r,-c]\right)$: the stickman in gray and the flipped stickman in red.
- **Set $X[0,0]=0$: A.** Removing the mean shifts every pixel down by the same amount, so the black background becomes slightly negative (dark red).
- **Multiply every value by $e^{j\pi}=-1$: D.** The image is negated: the stickman becomes red.
- **Multiply every value except $X[0,0]$ by $e^{j\pi}$: B.** This negates the image and then adds back twice the mean, so the background becomes gray and the stickman red.
- **Negate the phase of each value: F.** $X^*$ is the DFT of $f[-r,-c]$: the stickman flipped about $r=0$ and $c=0$.`,
    [tpart("Inverse DFT of the real part of $X$", "C", "letter or None"), tpart("Inverse DFT of the imaginary part of $X$", "None", "letter or None"),
      tpart("Inverse DFT of $j$ times the imaginary part of $X$", "E", "letter or None"), tpart("Inverse DFT of $X$ with $X[0,0]=0$", "A", "letter or None"),
      tpart("Inverse DFT of $X$ times $e^{j\\pi}$", "D", "letter or None"), tpart("Inverse DFT after multiplying every value except $X[0,0]$ by $e^{j\\pi}$", "B", "letter or None"),
      tpart("Inverse DFT after negating the phase of every value", "F", "letter or None")]);

  rec("13A, Discrete Cosine Transform", "Dec 1")(3807, 20, "DFT magnitudes and DCT amplitudes of six signals (N = 8)", ["DCT", "DFT"],
    t`The DCT and its inverse for a signal of length $N$:
$$X_C[k]=\frac1N\sum_{n=0}^{N-1}x[n]\cos\left(\frac{\pi k}{N}\left(n+\tfrac12\right)\right),\qquad x[n]=X_C[0]+2\sum_{k=1}^{N-1}X_C[k]\cos\left(\frac{\pi k}{N}\left(n+\tfrac12\right)\right).$$
For each signal in the left column ($N=8$), find its DFT magnitude (panels a–f) and its DCT amplitude (panels A–F).

@fig r13a-dct

The $k$-th DCT basis function is $\phi_k[n]=\cos\left(\frac{\pi k}{N}\left(n+\frac12\right)\right)$. Also answer: how many of these four symmetries are true? $\phi_k[n+2N]=\phi_k[n]$; $\phi_k[n+N]=(-1)^k\phi_k[n]$; $\phi_k[n-N]=(-1)^k\phi_k[n]$; $\phi_k[(N-1)-n]=(-1)^k\phi_k[n]$. Then use them to evaluate the sums below for $N=8$.`,
    t`| signal | DFT | DCT | why |
|---|---|---|---|
| $f_1=\delta[n]$ | b | B | DFT is $\frac1N$ everywhere; DCT is $\frac1N\cos\frac{\pi k}{2N}$ |
| $f_2=\delta[n-1]$ | b | C | same DFT magnitude; DCT is $\frac1N\cos\left(\frac{\pi k}{N}\cdot\frac32\right)$: time shifts are not simple for the DCT |
| $f_3=\cos(2\pi n/8)$ | a | F | DFT only at $k=\pm1$; not a DCT basis function (the last sample is not $\pm$ the first) |
| $f_4=\cos(2\pi n/8+\pi/8)$ | a | E | same frequency, so the same DFT magnitude; $f_4[7]=f_4[0]$, so it **is** the DCT basis function $k=2$ |
| $f_5=\cos(3\pi n/8)$ | e | D | 1.5 cycles: periodic extension has a jump, so all DFT bins; nonzero DC; not a DCT basis function |
| $f_6=\cos(3\pi n/8+3\pi/16)$ | c | A | same as $f_5$ with zero DC; it is the DCT basis function $k=3$ |

**Symmetries: all 4 are true.** $\phi_k[n+2N]=\phi_k[n]$ (period $2N$, not $N$); $\phi_k[n+N]=\cos(\pi k+\dots)=(-1)^k\phi_k[n]$; the third follows from the first two; and $\phi_k[(N-1)-n]=\cos\left(\pi k-\frac{\pi k}N\left(n+\frac12\right)\right)=(-1)^k\phi_k[n]$.

**Sums.** $\sum_{n=0}^{N-1}\phi_k[n]=N\delta[k]$: 8 for $k=0$ and 0 for $k=3$ (odd $k$ cancels by the fourth symmetry; even $k$ is the real part of a closed geometric sum). Orthogonality: $\sum_n\phi_k[n]\phi_l[n]=N$ if $k=l=0$, $\frac N2$ if $k=l\ne0$, and 0 otherwise, so 4 for $k=l=2$ and 0 for $k=1$, $l=2$.`,
    [tpart("$f_1$: DFT panel (a–f)", "b"), tpart("$f_1$: DCT panel (A–F)", "B"), tpart("$f_2$: DFT panel", "b"), tpart("$f_2$: DCT panel", "C"),
      tpart("$f_3$: DFT panel", "a"), tpart("$f_3$: DCT panel", "F"), tpart("$f_4$: DFT panel", "a"), tpart("$f_4$: DCT panel", "E"),
      tpart("$f_5$: DFT panel", "e"), tpart("$f_5$: DCT panel", "D"), tpart("$f_6$: DFT panel", "c"), tpart("$f_6$: DCT panel", "A"),
      part("How many of the four symmetries are true?", "4"), part("$\\sum_{n=0}^{7}\\phi_0[n]$", "8"), part("$\\sum_{n=0}^{7}\\phi_3[n]$", "0"),
      part("$\\sum_{n=0}^{7}\\phi_2[n]\\,\\phi_2[n]$", "4"), part("$\\sum_{n=0}^{7}\\phi_1[n]\\,\\phi_2[n]$", "0")]);

  const COS = [["A", "(0,1), (0,-1), (0,0)"], ["B", "(-2,-4), (2,4), (0,0)"], ["C", "(-1,0), (1,0), (0,0), (0,-3), (0,3)"], ["D", "(12,0), (0,0), (0,12)"],
    ["E", "(-1,-1), (1,1), (0,0)"], ["F", "(-4,-2), (4,2), (0,0)"], ["G", "(0,0)"], ["H", "(-2,0), (2,0), (0,-4), (0,0), (0,4)"],
    ["I", "(12,0), (0,0)"], ["J", "(-3,0), (3,0), (0,0)"], ["K", "(0,1), (0,-1), (0,0), (0,12)"], ["L", "(-3,0), (3,0), (0,0), (0,-8), (0,8)"]];
  rec("13B, MRI", "Dec 3")(3808, 21, "MRI: fewer samples of the DFT, and reading 2D DFTs from images", ["2D DFT", "MRI"],
    t`An MRI machine measures samples of the 2D DFT $X[k_r,k_c]$ of an image $x[r,c]$, which is recovered with an inverse DFT. Unlike most images in this class, $x[r,c]$ is in general **complex**. The $256\times256$ example image $|x[r,c]|$:

@fig r13b-brain

**(A)** Ben samples only the rows $0\le k_r\le128$ and fills in the rest with conjugate symmetry, $X[k_r,k_c]=X^*[-k_r,-k_c]$ for $-127\le k_r<0$. He says this recovers $x$ exactly from half the samples. Is he right?

**(B)** Sampling only half the rows gives $X_2[k_r,k_c]=X[k_r,k_c]$ if $k_r$ is odd and 0 otherwise. Which image below most closely matches $|x_2[r,c]|$?

**(C)** Instead, fill the missing rows by linear interpolation: $X_3[k_r,k_c]=X[k_r,k_c]$ if $k_r$ is odd, and $\frac12\left(X[k_r+1,k_c]+X[k_r-1,k_c]\right)$ otherwise. Which image most closely matches $|x_3[r,c]|$?

@fig r13b-recon

**(D)** Each image A–L below is the inverse DFT of a $24\times24$ array of DFT coefficients with at most 5 nonzero values. Black is 0 and white is 1. The origin of each image is at its center, $n_x$ increases to the right and $n_y$ downward. For each image, enter the locations $(k_x,k_y)$ of all nonzero DFT values (for example "(0,1), (0,-1), (0,0)"), or **None** if the image could not have been made this way.

@fig r13b-cos`,
    t`**(A) No.** $X[k_r,k_c]=X^*[-k_r,-k_c]$ holds if and only if $x[r,c]$ is real. It would work for a real image, but the MRI image is complex, so its DFT does not have this symmetry and Ben's method does not reconstruct it.

**(B) N.** Zeroing the even rows multiplies the DFT by $\frac12\left(1-(-1)^{k_r}\right)$. In space that is $\frac12$ of the image minus $\frac12$ of the image shifted by half the frame vertically: two overlapping copies, offset by half the height.

**(C) S.** The filled rows are $\frac12\left(X[k_r+1,k_c]+X[k_r-1,k_c]\right)$, the DFT of $x[r,c]\cos\frac{2\pi r}{R}$. Putting the kept odd rows and the filled even rows together gives $x_3[r,c]=\frac12\left(1+\cos\frac{2\pi r}{R}\right)\left(x[r,c]-x[r-\frac R2,c]\right)$: the same two copies as in (B), now weighted by a smooth window that fades toward the top and bottom edges.

**(D)** ${COS.map(([L, a]) => `${L}: ${a}`).join("; ")}. Every image is real, so the nonzero values come in pairs $(k_x,k_y)$ and $(-k_x,-k_y)$, plus $(0,0)$ for the gray offset that keeps the values between 0 and 1. A value at 12 (half of 24) is the fastest alternation, $(-1)^n$, which is its own pair.`,
    [tpart("(A) Is Ben right?", "No", "Yes or No"), tpart("(B) Image for $|x_2|$", "N"), tpart("(C) Image for $|x_3|$", "S"),
      ...COS.map(([L, a]) => pairs(`(D) Image ${L}`, a))]);

  // ================================================================ lecture Check Yourself questions
  lecq("Short-Time Fourier Transform")(3831, 14, "Choosing the DFT length for a music spectrogram", ["STFT", "Spectrograms"],
    t`A recording is sampled at 44,100 samples/s. To separate musical notes, frequency errors must be at most 5 Hz (to resolve middle C, 261.63 Hz, from C♯, 277.18 Hz), and frequencies must be computed separately for windows of 1/8 second (to tell whether two notes sound together or one after the other). Which DFT analysis length $N$ works best?

1. $N>4410$  2. $N<4410$  3. $N<5512$  4. $4410<N<5512$  5. none of the above`,
    t`**4.** Errors of at most 5 Hz need bins at most 10 Hz wide. A DFT splits 44,100 Hz into $N$ bins of width $44100/N\le10$, so $N\ge4410$. Each window lasts $N/f_s$ seconds, and $N/44100<\frac18$ gives $N<5512$. So $4410<N<5512$.`,
    [part("Choice (1–5)", "4"), part("Smallest allowed $N$", "4410"), part("Largest allowed $N$ (≈ $44100/8$)", "5512", { tol: 0.001 })]);

  lecq("Fast Fourier Transform")(3832, 16, "Saving work on real inputs, and an inverse FFT", ["FFT", "DFT"],
    t`The direct-form DFT $F[k]=\frac1N\sum_{n=0}^{N-1}f[n]e^{-j2\pi kn/N}$ works for complex inputs. (1) How could the algorithm use fewer computations when $f[n]$ is real? By about what factor does the work go down?

(2) The recursive FFT below computes the DFT (with the $\frac1N$ factor). What changes make it compute the inverse DFT?

~~~
def FFT(x):
    N = len(x)
    if N == 1: return x
    Xe = FFT(x[::2]); Xo = FFT(x[1::2])
    X = []
    for k in range(N//2): X.append((Xe[k] + e**(-2j*pi*k/N)*Xo[k])/2)
    for k in range(N//2): X.append((Xe[k] - e**(-2j*pi*k/N)*Xo[k])/2)
    return X
~~~`,
    t`**(1)** A real $f[n]$ has a conjugate-symmetric DFT, $F[-k]=F^*[k]$. Compute $F[k]$ only for $0\le k<N/2$ and set $F[N-k]=F^*[k]$: about a **factor of 2** fewer operations.

**(2)** Two changes: negate the exponents ($e^{+j2\pi k/N}$), and remove the divisions by 2 (the inverse DFT has no $\frac1N$ factor; each of the $\log_2N$ levels divided by 2).`,
    [part("(1) Factor of reduction in work", "2")]);

  lecq("2D Fourier Transforms 1")(3833, 17, "Which images are 2D Fourier basis functions?", ["2D DFT", "Basis Functions"],
    t`The 2D Fourier basis functions are $\phi_{k_x,k_y}[n_x,n_y]=e^{j\left(\frac{2\pi k_x}{N_x}n_x+\frac{2\pi k_y}{N_y}n_y\right)}$. Which of the images A–D show the real part of a basis function? For each one that does, give $(k_x,k_y)$; enter **None** for one that does not.

@fig l17-basis`,
    t`The real part $\cos\left(\frac{2\pi k_x}{N_x}n_x+\frac{2\pi k_y}{N_y}n_y\right)$ is constant along straight lines, so a basis function is a set of straight parallel stripes. Count the periods across a row ($|k_x|$) and down a column ($|k_y|$), and read the sign from the slope.

- **A**: $k_x=\pm3$ and $k_y=\mp4$: $(3,-4)$ or $(-3,4)$ (the same real part).
- **B**: $(4,-3)$ or $(-4,3)$.
- **C** and **D** are checkerboard-like sums of two cosines, not single basis functions: None.`,
    [pairs("A", "(3,-4)", ["(-3,4)", "(3,-4), (-3,4)"]), pairs("B", "(4,-3)", ["(-4,3)", "(4,-3), (-4,3)"]), pairs("C", "None"), pairs("D", "None")]);

  lecq("2D Fourier Transforms 1")(3834, 17, "Digits and their DFT magnitudes", ["2D DFT", "Matching"],
    t`The left column shows the digits 1–5; the right column shows DFT magnitudes. Call the right-hand panels A–E from top to bottom. Which panel is the DFT magnitude of each digit?

@fig l17-digits`,
    t`**1: D**, **2: E**, **3: B**, **4: A**, **5: C**.

Straight edges in an image give lines through the origin of the transform, perpendicular to the edges; curved strokes give rings. Match the straight strokes of each digit (vertical, horizontal, diagonal) to the lines through the center of each panel, and its round parts to rings.`,
    ["D", "E", "B", "A", "C"].map((L, i) => tpart(`Digit ${i + 1}`, L)));

  lecq("2D Fourier Transforms 2")(3835, 18, "Convolving a vertical bar with a horizontal bar", ["2D Convolution"],
    t`White represents 1 and black 0. $f_a$ is a vertical bar of 3 pixels and $f_b$ a horizontal bar of 3 pixels. Which of A–D is the convolution $f_a*f_b$ (black and white are the smallest and largest value)?

@fig l18-conv`,
    t`**D.** Placing a copy of the 3-pixel horizontal bar at each of the 3 pixels of the vertical bar fills a $3\times3$ square; no copies overlap, so all 9 pixels are equal.`,
    [tpart("Convolution", "D")]);

  lecq("DCT and JPEG")(3836, 20, "How many real numbers does a sparse 2D DFT need?", ["2D DFT", "DCT", "Compression"],
    t`An $8\times8$ image $f'[r,c]$ (a smooth ramp) has the DFT magnitude shown, on a log scale; black pixels are (nearly) zero. The DFT coefficients are complex numbers. How many real-valued numbers are needed to represent the information in the non-black pixels of the right image?

1. 15  2. 16  3. 17  4. 34  5. none of the above

@fig l20-dct`,
    t`**15.** The non-black pixels are the row $k_r=0$ and the column $k_c=0$. Because $f'$ is real, $F'[-k_r,-k_c]=F'^*[k_r,k_c]$, so only half of them are independent:

| $k_r$ | $k_c$ | real numbers |
|---|---|---|
| 0 | 0 | 1 (real) |
| 0 | 1 to 3 | 6 (3 complex) |
| 1 to 3 | 0 | 6 (3 complex) |
| 4 | 0 | 1 (real) |
| 0 | 4 | 1 (real) |

Total 15, compared with 64 numbers in the space domain. The DCT does even better: it is real and has no wrap-around discontinuity at the edges.`,
    [part("Number of real values", "15")]);

  lecq("MRI")(3837, 21, "Reconstructing from only the even-numbered DFT columns", ["2D DFT", "MRI", "Aliasing"],
    t`A full MRI reconstruction uses all samples $-128<k_x,k_y<128$. Which image A–F is reconstructed from just the even-numbered columns (the odd columns set to 0)?

@fig l21-mri`,
    t`**E.** Keeping the even columns multiplies the DFT by $H[k_r,k_c]=\frac12\left(1+(-1)^{k_c}\right)=\frac12\left(1+e^{-j\pi k_c}\right)$. In space that is convolution with $h[r,c]=\frac{RC}2\left(\delta[r,c]+\delta\!\left[r,c-\frac C2\right]\right)$: the image plus a copy circularly shifted by half the frame width. Two overlapping heads side by side is panel E.`,
    [tpart("Reconstruction from even columns", "E")]);

  lecq("Synthetic Aperture Optics")(3838, 22, "Wavelength of a traveling wave", ["Waves", "Synthetic Aperture"],
    t`Sinusoidal excitation at frequency $\omega$ (rad/s) launches a traveling wave with velocity $V$ and wavelength $\lambda$. What is $\lambda$?

1. $\lambda=V\omega$  2. $\lambda=\frac{2\pi V}{\omega}$  3. $\lambda=\frac1{\omega V}$  4. $\lambda=\frac{2\pi}{V}$  5. none of the above

A string of length $L$ driven at one end shows large displacements only at some frequencies. Why?`,
    t`**2.** The wavelength is the distance traveled in one period $T$: $V=\lambda/T=\lambda f=\lambda\omega/2\pi$, so $\lambda=2\pi V/\omega$.

Large displacements happen when the round-trip travel time is a whole number of periods of the excitation: then every pass interferes constructively. Only a discrete set of frequencies (with $L/\lambda$ a multiple of $\frac12$) does this.`,
    [part("Choice (1–5)", "2")]);

  // ================================================================ Homework 12
  hw12(3721, 18, "Two-dimensional convolution: conventional and circular (HW12)", ["2D Convolution", "Circular Convolution"],
    t`Images A, B, C, and D are shown below (black is 0, white +1; the axes give $r$ and $c$). The numbered panels give options for each part; $N_x$ and $N_y$ give the panel size.

- **Part a.** Which option (1–3) is the conventional (non-circular) convolution of A and B?
- **Part b.** Which option (4–6) is the circular convolution of A and B with an analysis window 7 pixels wide and 7 pixels high?
- **Part c.** Which option (7–9) is the conventional convolution of C and D?
- **Part d.** Which option (10–12) is the circular convolution of C and D with a $7\times7$ analysis window?

@fig hw12-conv1

@fig hw12-conv2`,
    t`**a: 3.** Convolving the left white pixel of A with the two white pixels of B gives white pixels at $(r,c)=(-2,2)$ and $(-2,-2)$; the right pixel of A gives $(2,2)$ and $(2,-2)$. The sum is the four pixels of option 3.

**b: 6.** The conventional result lies inside $-2\le r\le2$, $-2\le c\le2$, which fits in the $7\times7$ window, so nothing wraps: the same pattern, option 6.

**c: 7.** Convolving C with the white pixel of D at $(2,2)$ gives a square the size of C whose lower-left corner is at the origin; the pixel at $(-2,-2)$ gives a square whose upper-right corner is at the origin. The sum has a bright pixel (value 2) at the origin where the two squares overlap: option 7.

**d: 12.** With a $7\times7$ window the result of part c aliases into $-2\le r,c\le2$: pixels at $r=4$ move to $r=4-7=-3$, pixels at $r=-4$ to $-4+7=3$, and the same for $c$. That gives option 12.`,
    [part("a", "3"), part("b", "6"), part("c", "7"), part("d", "12")]);

  const CATS = [["the real part of $X$", "M"], ["the imaginary part of $X$", "X"], ["$j$ times the imaginary part of $X$", "I"], ["$X$ after setting $X[0,0]=0$", "S"],
    ["$X$ after setting $X[25,38]=0$", "X"], ["$X$ after subtracting $\\frac1{51\\times77}$ from every value", "P"], ["$X$ after multiplying every value by $e^{j\\pi}$", "Q"],
    ["$X$ after multiplying every value except $X[0,0]$ by $e^{j\\pi}$", "B"], ["$X$ after negating the phase of every value", "G"]];
  hw12(3722, 19, "Cats: recovering an image from modified DFT coefficients (HW12)", ["2D DFT", "DFT Properties", "Images"],
    t`Ben photographed his cat but saved only the 2D DFT coefficients $X[k_r,k_c]$ of the $77\times51$ image below:

@fig hw12-cat

He tries several ways to recover the image from $X$. For each, which image (A–T) results? In these images gray shows positive values (black 0, white 1) and red negative values (black 0, bright red $-1$). $r=c=0$ is the upper-left corner. If an approach gives an image with nonzero imaginary parts (so it could not be saved), enter **X**.

${CATS.map(([d], i) => `${i + 1}. Apply the inverse DFT to ${d}.`).join("\n")}

@fig hw12-cats`,
    t`With $X[k_r,k_c]=\frac1{RC}\sum_r\sum_c x[r,c]e^{-j2\pi k_rr/R}e^{-j2\pi k_cc/C}$:

1. **M.** $\text{Re}\,X=\frac12\left(X[k_r,k_c]+X[-k_r,-k_c]\right)$: half the image plus half the image flipped about $r=0$ and $c=0$.
2. **X.** The inverse DFT of $\text{Im}\,X$ is $\frac1{2j}$ times the image minus its flipped version: purely imaginary.
3. **I.** $j\,\text{Im}\,X$ gives a real image: half the difference between the image and its flipped version (positive and red parts).
4. **S.** Setting $X[0,0]=0$ subtracts the mean, so darker pixels become negative (red) and brighter pixels darker gray.
5. **X.** The imaginary part of $X[-25,-38]$ is cancelled by the equal and opposite imaginary part of $X[25,38]$. Zeroing only $X[25,38]$ leaves it uncancelled, so the result has an imaginary part.
6. **P.** Subtracting $\frac1{51\times77}$ from every $X$ value subtracts a unit sample of the right size at $r=c=0$: only the upper-left pixel becomes darker.
7. **Q.** Multiplying by $e^{j\pi}=-1$ negates the image: bright pixels become deep red and black pixels faint red.
8. **B.** Negating every value except the DC value negates the image and then adds twice its mean: black and white swap (a negative image).
9. **G.** Negating the phase gives $X^*$, the DFT of $x[-r,-c]$: the image flipped about $r=0$ and $c=0$ (circularly).`,
    CATS.map(([d, L], i) => tpart(`${i + 1}. Inverse DFT of ${d}`, L, "letter or X")));

  for (const p of P) for (const q of p.parts) if (!q.accept && q.tol === undefined && !q.anyOf && Number.isInteger(root.Expr.evaluate(q.answer))) q.tol = 0;
  root.PROBLEMS = (root.PROBLEMS || []).concat(P);
})(typeof window !== "undefined" ? window : globalThis);
