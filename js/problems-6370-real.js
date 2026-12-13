// 6.3700 Fall 2026 course materials from Canvas: the Fall 2026 Quiz 2 (with official solutions), the
// Quiz 2 review problems, problem sets, recitations, and the past finals posted as practice.
// Text is transcribed. Answers with symbols are checked at stated parameter values. The Fall 2023 and
// Fall 2024 final keys were worked out here first and then compared with the official solutions
// (posted Dec 11): all parts match. Where a recitation solution only cites the textbook, the answers
// were worked out here and checked by simulation or exact computation; the source pill says so.
// `lec` uses the Fall 2026 lecture numbers. Load after fig.js and before course.js.
(function (root) {
  const t = String.raw;
  const P = [];
  const F = root.Fig;
  const part = (q, answer, more = {}) => Object.assign({ q, answer }, more);
  const tpart = (q, answer, hint = "text", more = []) => ({ q, answer, accept: [answer, ...more], hint });
  const SRC = {
    q2: ["quiz", "Fall 2026 Quiz 2", "Quiz 2 P"],
    rev: ["worksheet", "Fall 2026 Quiz 2 review", "Quiz 2 review P"],
    ps7: ["homework", "Fall 2026 Problem Set 7", "PS7 P"],
    ps8: ["homework", "Fall 2026 Problem Set 8", "PS8 P"],
    ps9: ["homework", "Fall 2026 Problem Set 9", "PS9 P"],
    r14: ["worksheet", "Fall 2026 Recitation 14 (answers worked out here; the posted solutions point to the textbook)", "Rec 14 P"],
    r15: ["worksheet", "Fall 2026 Recitation 15", "Rec 15 P"],
    r16: ["worksheet", "Fall 2026 Recitation 16 (answers worked out here; the posted solutions point to the textbook)", "Rec 16 P"],
    r17: ["worksheet", "Fall 2026 Recitation 17", "Rec 17 P"],
    r18: ["worksheet", "Fall 2026 Recitation 18", "Rec 18 P"],
    r19: ["worksheet", "Fall 2026 Recitation 19+20", "Rec 19+20 P"],
    r21: ["worksheet", "Fall 2026 Recitation 21 (the posted solutions point to the textbook)", "Rec 21 P"],
    r22: ["worksheet", "Fall 2026 Recitation 22 (the posted solutions point to the textbook)", "Rec 22 P"],
    r23: ["worksheet", "Fall 2026 Recitation 23 (P3: the posted solution points to the textbook)", "Rec 23 P"],
    ps10: ["homework", "Fall 2026 Problem Set 10 (never due)", "PS10 P"],
    l20: ["lecture", "Fall 2026 Lecture 20 example", "L20 "],
    l22: ["lecture", "Fall 2026 Lecture 22 example", "L22 "],
    l23: ["lecture", "Fall 2026 Lecture 23 example", "L23 "],
    f23: ["quiz", "Fall 2023 Final (practice; official solutions)", "Fall 2023 Final P"],
    f24: ["quiz", "Fall 2024 Final (practice; official solutions)", "Fall 2024 Final P"],
  };
  const yn = (q, a) => tpart(q, a, "yes or no", a === "yes" ? ["y", "true"] : ["n", "false"]);
  const add = (id, src, n, lec, title, topics, statement, solution, parts, extra = {}) => {
    const [real, name, short] = SRC[src];
    P.push(Object.assign({
      id, course: "6.3700", lec, title: `${title} (${short}${n})`, diff: "Hard", topics, parts, real,
      source: `${name}, Problem ${n}`, text: true, statement, hints: [], solution,
    }, extra));
  };

  // ---------------------------------------------------------------- figures
  F.def("q2f26-disk", `<svg class="fig" viewBox="0 0 200 170" width="200" role="img">
    <circle cx="90" cy="85" r="70" class="ln"/><circle cx="90" cy="85" r="3" class="fill"/>
    <circle cx="131" cy="57" r="3" class="fill"/><path d="M90,85L131,57" class="ln"/><path d="M90,85L160,85" class="ln" stroke-dasharray="3 3"/>
    <text x="104" y="64">R</text><text x="58" y="104">Receiver</text><text x="138" y="52">Sensor</text><text x="150" y="100">1</text></svg>`);
  F.def("q2f26-tri", `<svg class="fig" viewBox="0 0 200 180" width="200" role="img">
    <path d="M30,150H180M30,150V10" class="ln"/><path d="M30,150L160,20H30Z" style="fill:var(--accent);opacity:.25"/>
    <path d="M30,150L160,20" class="ln"/><path d="M30,20H160V150" class="ln" stroke-dasharray="3 3"/>
    <text x="184" y="154">t</text><text x="22" y="12">d</text><text x="156" y="166">1</text><text x="18" y="24">1</text><text x="20" y="164">0</text>
    <text x="52" y="60">0 &lt; t &lt; d &lt; 1</text><text x="112" y="100">d = t</text></svg>`);
  F.def("q2f26-buoy", `<svg class="fig" viewBox="0 0 420 90" width="420" role="img">
    <path d="M20,50H400" class="ln"/><path d="M394,46L400,50L394,54M26,46L20,50L26,54" class="ln"/>
    <circle cx="180" cy="50" r="5" class="fill"/><circle cx="300" cy="50" r="5" class="ln"/>
    <path d="M180,72H300M294,68L300,72L294,76" class="ln"/><text x="40" y="40">West, x &lt; 0</text><text x="320" y="40">East, x &gt; 0</text>
    <text x="140" y="34">release at 0</text><text x="262" y="34">buoy at time T</text><text x="200" y="88">D = d &gt; 0 (example)</text></svg>`);

  // ================================================================ Fall 2026 Quiz 2 (Nov 4)
  add(4001, "q2", 1, 11, "Signal strength: a sensor placed uniformly on a disk", ["Derived Distributions", "Continuous Random Variables"],
    t`A sensor is placed uniformly at random on a disk of radius 1, with a receiver at the center (the probability of a region is its area divided by $\pi$). $R$ is the sensor's distance from the receiver, and the normalized signal strength is $G=\dfrac{1}{1+R^2}$.

@fig q2f26-disk

**(a)** Find the CDF $F_{R^2}(u)$ for all $u$. (Hint: use areas; no integration is needed.)

**(b)** Find the PDF $f_G(g)$ for all $g$.`,
    t`**(a)** $R^2\le u$ is a disk of radius $\sqrt u$, with probability $\frac{\pi u}{\pi}=u$ for $0\le u\le1$. So $F_{R^2}(u)=0$ for $u<0$, $u$ on $[0,1]$, and 1 for $u>1$: **$R^2$ is uniform on $(0,1)$** (but $R$ is not).

**(b)** $G\in[\frac12,1]$. For $\frac12<g<1$: $F_G(g)=P\left(R^2\ge\frac1g-1\right)=1-\left(\frac1g-1\right)=2-\frac1g$, so **$f_G(g)=\dfrac1{g^2}$ on $(\frac12,1)$** and 0 otherwise.`,
    [part("$F_{R^2}(0.3)$", "0.3"), part("$P(R\\le0.5)$", "1/4"), part("$f_G(0.8)$", "1/0.64"), part("$F_G(0.8)$", "2-1/0.8"), part("$f_G(0.4)$", "0")], { diff: "Medium" });

  add(4002, "q2", 2, 10, "A random sign change: D = (2Z − 1)X", ["Total Probability", "Normal Distribution"],
    t`$X\sim N(\mu,1)$ and $Z\sim\text{Bernoulli}(1/3)$ are independent. Define $D=(2Z-1)X$.

**(a)** Find the PDF of $D$.

**(b)** For $\mu=0$, simplify and identify the distribution of $D$.`,
    t`**(a)** Condition on $Z$. If $Z=1$, $D=X\sim N(\mu,1)$; if $Z=0$, $D=-X\sim N(-\mu,1)$. By total probability,
$$f_D(d)=\frac13\cdot\frac{e^{-(d-\mu)^2/2}}{\sqrt{2\pi}}+\frac23\cdot\frac{e^{-(d+\mu)^2/2}}{\sqrt{2\pi}}.$$

**(b)** With $\mu=0$ both terms are the same normal density, so **$D\sim N(0,1)$**.`,
    [part("$\\mu=1$: $E[D]$", "1/3-2/3"), part("$\\mu=1$: $E[D^2]$", "2"), part("$\\mu=0$: $\\operatorname{Var}(D)$", "1"), part("$\\mu=0$: $P(D>0)$", "1/2")], { diff: "Medium" });

  add(4003, "q2", 3, 13, "A random sum of Bernoullis with a binomial count", ["Random Sums", "Iterated Expectations", "Covariance"],
    t`$N\sim\text{Binomial}(m,p)$, and $X_1,X_2,\dots$ are independent Bernoulli($q$), independent of $N$. Let $S=\sum_{i=1}^NX_i$ ($S=0$ if $N=0$).

**(a)** Find $E[S]$ and $\operatorname{Var}(S)$.

**(b)** Find $\operatorname{Cov}(N,N-S)$.

Enter the values for $m=10$, $p=\frac12$, $q=\frac13$.`,
    t`**(a)** Given $N$, $S\sim\text{Binomial}(N,q)$: $E[S\mid N]=Nq$ and $\operatorname{Var}(S\mid N)=Nq(1-q)$. So $E[S]=mpq$ and
$$\operatorname{Var}(S)=E[Nq(1-q)]+\operatorname{Var}(Nq)=mpq(1-q)+q^2mp(1-p)=mpq(1-pq).$$
(Also: $S$ is Binomial($m,pq$), because each of the $m$ trials succeeds with probability $pq$.)

**(b)** $\operatorname{Cov}(N,S)=E[N\,E[S\mid N]]-E[N]E[S]=q\operatorname{Var}(N)$, so $\operatorname{Cov}(N,N-S)=(1-q)\operatorname{Var}(N)=$ **$mp(1-p)(1-q)$**.

With $m=10,p=\frac12,q=\frac13$: $E[S]=\frac53$, $\operatorname{Var}(S)=\frac53\cdot\frac56=\frac{25}{18}$, $\operatorname{Cov}=\frac{10}4\cdot\frac23=\frac53$.`,
    [part("$E[S]$", "5/3"), part("$\\operatorname{Var}(S)$", "25/18"), part("$\\operatorname{Cov}(N,N-S)$", "5/3")], { diff: "Medium" });

  add(4004, "q2", 4, 13, "Café Lowered Expectations: arrival, departure, and a chance meeting", ["Joint PDFs", "Conditioning", "Bayes", "Iterated Expectations"],
    t`The café is open during $(0,1)$ (hours after noon). Pip arrives at $T\sim U(0,1)$. Given $T=t$, he leaves at $D\sim U(t,1)$. Answers may use $\ln$.

**(a)** Find $f_{T,D}(t,d)$ and sketch its support.
**(b)** Find $f_D(d)$ and $F_D(d)$.
**(c)** Given $D=\frac34$, what is the probability that he arrived before $\frac12$?
**(d)** What is $E[D-T]$?
**(e)** Find $P(T\le\frac12\le D)$.

Estella arrives at $U\sim U(0,1)$, independent of $(T,D)$, and leaves at once if Pip is not there. $H=1$ if $T\le U\le D$.

**(f)** Find $P(H=1)$.
**(g)** For each $t$, find $P(T\le t\mid H=1)-P(T\le t)$ and interpret its sign.
**(h)** (bonus) Find $E[D-T\mid H=1]$ and compare with (d).`,
    t`**(a)** $f_{T,D}=\frac1{1-t}$ on $0<t<d<1$ (the triangle above $d=t$).

@fig q2f26-tri

**(b)** $f_D(d)=\int_0^d\frac{dt}{1-t}=-\ln(1-d)$, and $F_D(d)=d+(1-d)\ln(1-d)$ on $(0,1)$.

**(c)** $f_{T\mid D}(t\mid d)=\frac{1}{(1-t)(-\ln(1-d))}$, so $P(T<\frac12\mid D=\frac34)=\frac{\ln2}{\ln4}=$ **$\frac12$**.

**(d)** Given $T=t$, the visit is $U(0,1-t)$ long: $E[D-T]=E\left[\frac{1-T}2\right]=$ **$\frac14$** hour.

**(e)** $\int_0^{1/2}\frac{1/2}{1-t}dt=$ **$\frac{\ln2}2\approx0.347$**.

**(f)** $P(H=1\mid T,D)=D-T$, so $P(H=1)=E[D-T]=$ **$\frac14$**.

**(g)** $f_{T\mid H}(t\mid1)=\frac{(1-t)/2}{1/4}=2(1-t)$, so $F_{T\mid H}=2t-t^2$ and the difference is **$t(1-t)>0$**: meeting Pip makes an early arrival more likely, because early arrivals have longer visits.

**(h)** $f_{T,D\mid H}=\frac{4(d-t)}{1-t}$, so $E[D-T\mid H=1]=\frac43\int_0^1(1-t)^2dt=$ **$\frac49$** hour, more than $\frac14$: a visit of length $s$ is found with probability $s$, so long visits are over-represented.`,
    [part("(a) $f_{T,D}(0.5,0.75)$", "2"), part("(b) $f_D(0.5)$", "ln(2)"), part("(b) $F_D(0.5)$", "0.5+0.5*ln(0.5)"), part("(c)", "1/2"), part("(d) $E[D-T]$", "1/4"), part("(e)", "ln(2)/2"), part("(f) $P(H=1)$", "1/4"), part("(g) at $t=0.3$", "0.21"), part("(h) $E[D-T\\mid H=1]$", "4/9")]);

  add(4005, "q2", 5, 13, "The drifting buoy: a normal displacement at an exponential time", ["Iterated Expectations", "Total Variance", "Exponential Distribution", "Covariance"],
    t`A buoy starts at 0. Its displacement after $t$ hours is $D\mid\{T=t\}\sim N(vt,\sigma^2t)$. A satellite observes it at $T\sim\text{Exp}(\lambda)$, independent of the motion.

@fig q2f26-buoy

**(a)** Find $E[D]$ and $\operatorname{Var}(D)$.
**(b)** Find $\operatorname{Cov}(D,T)$. Are $D$ and $T$ independent when $v=0$?
**(c)** The satellite reports $R=D+W$, $W\sim N(0,\eta^2)$ independent of $(T,D)$. Find the distribution of $R$ given $T=t$, and $\operatorname{Var}(R)$.
**(d)** By time $s$ the first satellite has not observed. A backup with waiting time $B\sim\text{Exp}(\lambda)$, independent of $T$, starts at $s$. (i) Find $P(T<s+B\mid T>s)$. (ii) For $r>0$, find the probability that at least one satellite observes within the next $r$ hours, given $T>s$.
**(e)** $A=D/T$ has $A\mid T=t\sim N(v,\sigma^2/t)$. (i) Find $E[A]$. (ii) Is $\operatorname{Var}(A)$ finite?

Enter values for $v=2$, $\sigma^2=3$, $\lambda=\frac12$, $\eta^2=1$, $r=1$.`,
    t`**(a)** $E[D]=E[vT]=\frac v\lambda$. $\operatorname{Var}(D)=E[\sigma^2T]+\operatorname{Var}(vT)=\frac{\sigma^2}\lambda+\frac{v^2}{\lambda^2}$. Values: 4 and $6+16=22$.

**(b)** $E[DT]=vE[T^2]=\frac{2v}{\lambda^2}$, so $\operatorname{Cov}(D,T)=\frac{v}{\lambda^2}$ (= 8). With $v=0$ the covariance is 0, but **they are dependent**: $E[D^2\mid T]=\sigma^2T$ is not constant.

**(c)** $R\mid T=t\sim N(vt,\sigma^2t+\eta^2)$, and $\operatorname{Var}(R)=\frac{\sigma^2}\lambda+\eta^2+\frac{v^2}{\lambda^2}$ (= 23).

**(d)** (i) Memorylessness: $T-s$ and $B$ are i.i.d. Exp($\lambda$), so **$\frac12$**. (ii) $1-e^{-2\lambda r}$ $(=1-e^{-1})$.

**(e)** (i) $E[A]=v$. (ii) $\operatorname{Var}(A)=\sigma^2E[1/T]=\sigma^2\lambda\int_0^\infty\frac{e^{-\lambda t}}tdt=\infty$: **not finite**.`,
    [part("$E[D]$", "4"), part("$\\operatorname{Var}(D)$", "22"), part("$\\operatorname{Cov}(D,T)$", "8"), part("$\\operatorname{Var}(R)$", "23"), part("(d)(i)", "1/2"), part("(d)(ii)", "1-exp(-1)"), part("(e) $E[A]$", "2"), tpart("(e) Is Var(A) finite? (yes/no)", "no", "yes or no", ["infinite"])]);

  // ================================================================ Quiz 2 review
  add(4011, "rev", 1, 9, "Joint density on the region x² < y < 1", ["Joint PDFs", "Marginal PDFs", "Conditional Expectation"],
    t`$f_{X,Y}(x,y)=c$ for $0<x<1$, $x^2<y<1$, and 0 otherwise.

**(a)** Find $c$, $f_X$, and $f_Y$. Are $X$ and $Y$ independent?
**(b)** Find $f_{X\mid Y}(x\mid y)$ and $E[X\mid Y]$.
**(c)** Let $A=\{Y>2X\}$. Find $P(A)$.
**(d)** Find $E[X\mid A]$.`,
    t`**(a)** $1=c\int_0^1(1-x^2)dx=\frac{2c}3$, so $c=\frac32$. $f_X(x)=\frac32(1-x^2)$ on $(0,1)$; $f_Y(y)=\frac32\sqrt y$ on $(0,1)$. **Not independent**: the rectangle $\{\frac34<X<1,0<Y<\frac14\}$ has probability 0, but both marginal probabilities are positive.

**(b)** $f_{X\mid Y}(x\mid y)=\frac1{\sqrt y}$ on $(0,\sqrt y)$: uniform, so $E[X\mid Y]=\frac{\sqrt Y}2$.

**(c)** $y>2x$ is stronger than $y>x^2$ for $x<\frac12$: $P(A)=\frac32\int_0^{1/2}(1-2x)dx=$ **$\frac38$**.

**(d)** $E[X\mathbf 1_A]=\frac32\int_0^{1/2}x(1-2x)dx=\frac1{16}$, so $E[X\mid A]=\frac{1/16}{3/8}=$ **$\frac16$**.`,
    [part("$c$", "3/2"), part("$f_Y(0.25)$", "3/4"), part("$E[X\\mid Y=0.36]$", "0.3"), part("$P(A)$", "3/8"), part("$E[X\\mid A]$", "1/6")]);

  add(4012, "rev", 2, 10, "Calibration scale: continuous Bayes with a uniform reading", ["Bayes", "Continuous Random Variables"],
    t`$\Theta$ has density $f_\Theta(\theta)=\theta e^{-\theta}$ for $\theta>0$. Given $\Theta=\theta$, the reading $T$ is uniform on $[0,\theta]$.

**(a)** Write $f_{\Theta,T}(\theta,t)$ and its support.
**(b)** Find $f_T(t)$.
**(c)** Find $f_{\Theta\mid T}(\theta\mid t)$.
**(d)** Compute $E[\Theta\mid T=3]$ and $P(\Theta>4\mid T=3)$.`,
    t`**(a)** $f_{\Theta,T}=\frac1\theta\cdot\theta e^{-\theta}=e^{-\theta}$ on $0<t<\theta$.

**(b)** $f_T(t)=\int_t^\infty e^{-\theta}d\theta=e^{-t}$ for $t>0$: Exp(1).

**(c)** $f_{\Theta\mid T}(\theta\mid t)=e^{-(\theta-t)}$ for $\theta>t$: given $T=t$, $\Theta-t\sim$ Exp(1).

**(d)** $E[\Theta\mid T=3]=3+1=$ **4**, and $P(\Theta>4\mid T=3)=$ **$e^{-1}$**.`,
    [part("$f_T(1)$", "exp(-1)"), part("$f_{\\Theta\\mid T}(5\\mid 3)$", "exp(-2)"), part("$E[\\Theta\\mid T=3]$", "4"), part("$P(\\Theta>4\\mid T=3)$", "exp(-1)")], { diff: "Medium" });

  add(4013, "rev", 3, 11, "Y = e^(−X) for an exponential X", ["Derived Distributions"],
    t`$X\sim\text{Exp}(2)$ and $Y=e^{-X}$.

**(a)** Find the range of $Y$ and its CDF.
**(b)** Find the density of $Y$.
**(c)** Compute $E[Y]$ directly from $X$.`,
    t`**(a)** $Y\in(0,1]$. For $0<y<1$: $F_Y(y)=P(X\ge-\ln y)=e^{2\ln y}=$ **$y^2$**.

**(b)** $f_Y(y)=2y$ on $(0,1)$.

**(c)** $E[e^{-X}]=\int_0^\infty e^{-x}2e^{-2x}dx=$ **$\frac23$**.`,
    [part("$F_Y(0.5)$", "1/4"), part("$f_Y(0.5)$", "1"), part("$E[Y]$", "2/3")], { diff: "Medium" });

  add(4014, "rev", 4, 13, "Random sums with independent and with shared noise", ["Random Sums", "Total Variance", "Covariance"],
    t`$P(N=n)=2^{-n}$, $n\ge1$ ($E[N]=2$, $\operatorname{Var}(N)=2$).

**Model A:** $X_1,X_2,\dots$ i.i.d. with mean 2 and variance 2, independent of $N$; $S_A=\sum_{i=1}^NX_i$.

**Model B:** $C=\pm1$ with equal probabilities, $\epsilon_i$ i.i.d. $N(0,1)$, all independent of $N$; $X_i=2+C+\epsilon_i$ (mean 2, variance 2); $S_B=\sum_{i=1}^NX_i$.

**(a)** Model A: find $E[S_A\mid N]$, $\operatorname{Var}(S_A\mid N)$, $E[S_A]$, $\operatorname{Var}(S_A)$.
**(b)** Model B: the same four quantities. Why does the variance differ?
**(c)** Find $\operatorname{Cov}(N,S_B)$.`,
    t`**(a)** $E[S_A\mid N]=2N$, $\operatorname{Var}(S_A\mid N)=2N$, $E[S_A]=4$, $\operatorname{Var}(S_A)=E[2N]+\operatorname{Var}(2N)=4+8=$ **12**.

**(b)** Given $N=n$, $S_B=2n+nC+\sum\epsilon_i$: $E[S_B\mid N]=2N$, $\operatorname{Var}(S_B\mid N)=N^2+N$. With $E[N^2]=6$: $E[S_B]=4$, $\operatorname{Var}(S_B)=(6+2)+8=$ **16**. The shared $C$ makes the summands correlated ($\operatorname{Cov}(X_i,X_j)=1$), so it does not average out; the extra $E[N(N-1)]=4$ is the difference.

**(c)** $E[NS_B]=E[2N^2]=12$, so $\operatorname{Cov}(N,S_B)=12-8=$ **4**.`,
    [part("$\\operatorname{Var}(S_A)$", "12"), part("$\\operatorname{Var}(S_B\\mid N=3)$", "12"), part("$\\operatorname{Var}(S_B)$", "16"), part("$\\operatorname{Cov}(N,S_B)$", "4")]);

  // ================================================================ Problem Set 7 (official solutions)
  add(4201, "ps7", 1, 12, "Correlation of X and X² for a symmetric uniform", ["Covariance and Correlation"],
    t`$X$ is uniform on $[-1,1]$ and $Y=X^2$. They are dependent. Find their correlation.`,
    t`$E[X]=0$ and $E[XY]=E[X^3]=\int_{-1}^1\frac{x^3}2dx=0$, so $\operatorname{Cov}(X,Y)=0$ and the correlation is **0**. Dependence does not imply correlation.`,
    [part("$\\rho(X,Y)$", "0")], { diff: "Easy" });
  add(4202, "ps7", 2, 12, "Die face counts are negatively correlated", ["Covariance and Correlation", "Indicator Variables"],
    t`A fair $k$-sided die is rolled $n$ times. $X_i$ is the number of rolls showing $i$. Show that $X_1$ and $X_2$ are negatively correlated, and find $\operatorname{Cov}(X_1,X_2)$. Enter it for $n=10$, $k=6$.`,
    t`With indicators $Y_i$ (roll $i$ is a 1) and $Z_j$ (roll $j$ is a 2): $Y_iZ_i=0$, and $Y_i$, $Z_j$ are independent for $i\ne j$. So $E[X_1X_2]=\sum_{i\ne j}\frac1{k^2}=\frac{n(n-1)}{k^2}$ and **$\operatorname{Cov}(X_1,X_2)=\frac{n(n-1)}{k^2}-\frac{n^2}{k^2}=-\frac n{k^2}$**.`,
    [part("$\\operatorname{Cov}(X_1,X_2)$", "-10/36")], { diff: "Medium" });
  add(4203, "ps7", 3, 12, "A random sign: Y = ±X is normal but not independent of X", ["Normal Distribution", "Independence", "Covariance and Correlation"],
    t`$X$ is standard normal and $Z\sim$ Bernoulli$(\frac12)$, independent. $Y=X$ if $Z=1$ and $Y=-X$ if $Z=0$.

**(a)** Show that $Y$ is standard normal. **(b)** Are $X$ and $Y$ independent? **(c)** Are $Y$ and $Z$ independent? **(d)** Show that $\operatorname{Cov}(X,Y)=0$.`,
    t`**(a)** $P(Y\le y)=\frac12P(-X\le y)+\frac12P(X\le y)=P(X\le y)$.

**(b)** **No.** $P(X\le-1,Y\le-1)=\frac12P(X\le-1)=\frac12\Phi(-1)\approx0.079$, but $P(X\le-1)P(Y\le-1)=\Phi(-1)^2\approx0.025$.

**(c)** **Yes.** $P(Y\le y,Z=z)=P(Y\le y)P(Z=z)$ for both $z$, because $X$ and $-X$ have the same distribution.

**(d)** $\operatorname{Cov}(X,Y)=E[X^2(2Z-1)]=E[X^2]E[2Z-1]=0$.`,
    [part("$P(X\\le-1,Y\\le-1)$", "0.0793", { tol: 0.01 }), yn("(b) Are $X$ and $Y$ independent?", "no"), yn("(c) Are $Y$ and $Z$ independent?", "yes"), part("$\\operatorname{Cov}(X,Y)$", "0")], { diff: "Medium" });
  add(4204, "ps7", 4, 13, "Coin flips counted by a die roll", ["Random Sums", "Total Variance"],
    t`**(a)** Roll a fair 6-sided die, then flip a fair coin as many times as the die shows. $X$ is the number of heads. Find $E[X]$ and $\operatorname{Var}(X)$.

**(b)** Repeat, but the number of flips is the sum of two independent die rolls.`,
    t`$X=Y_1+\dots+Y_N$ with $Y_i\sim$ Bernoulli$(\frac12)$: $E[X]=\frac{E[N]}2$ and $\operatorname{Var}(X)=\frac{E[N]}4+\frac{\operatorname{Var}(N)}4$.

**(a)** $E[N]=\frac72$, $\operatorname{Var}(N)=\frac{35}{12}$: **$E[X]=\frac74$, $\operatorname{Var}(X)=\frac{77}{48}$**.

**(b)** Both moments of $N$ double: **$\frac72$ and $\frac{77}{24}$**.`,
    [part("(a) $E[X]$", "7/4"), part("(a) $\\operatorname{Var}(X)$", "77/48"), part("(b) $E[X]$", "7/2"), part("(b) $\\operatorname{Var}(X)$", "77/24")], { diff: "Medium" });
  add(4205, "ps7", 5, 13, "X given X + Y for two standard normals", ["Conditional Expectation", "Normal Distribution", "Iterated Expectations"],
    t`$X$ and $Y$ are i.i.d. standard normal, and $Z=X+Y$.

**(a)** Find $E[X\mid Z]$ and $\operatorname{Var}(X\mid Z)$. **(b)** Find $E[XZ]$. **(c)** Let $W=Z^2$. Find $E[X\mid W]$.`,
    t`**(a)** $f_{X\mid Z}(x\mid z)\propto e^{-(z-x)^2/2}e^{-x^2/2}\propto e^{-(x-z/2)^2}$: normal with **mean $\frac Z2$ and variance $\frac12$**.

**(b)** $E[XZ]=E[X^2]+E[XY]=$ **1** (or $E[\frac12Z^2]=\frac12\cdot2$).

**(c)** $E[X\mid W]=E[E[X\mid Z]\mid Z^2]=\frac12E[Z\mid Z^2]=$ **0**, because $Z=\pm\sqrt W$ with equal probabilities.`,
    [part("$E[X\\mid Z=3]$", "3/2"), part("$\\operatorname{Var}(X\\mid Z)$", "1/2"), part("$E[XZ]$", "1"), part("$E[X\\mid W=4]$", "0")], { diff: "Medium" });
  add(4206, "ps7", 6, 12, "Uniform on the triangle 0 ≤ v ≤ u ≤ 1", ["Joint PDFs", "Covariance and Correlation", "Derived Distributions"],
    t`$f_{U,V}(u,v)=2$ for $0\le v\le u\le1$.

**(a)** Are $U$ and $V$ independent? **(b)** Compute $\operatorname{Cov}(V-U,U)$. (Hint: $g(\alpha,\beta)=\int_0^1\int_0^uu^\alpha v^\beta\,dv\,du$.) **(c)** Find the PDF of $X=V-U$.`,
    t`**(a)** **No**: $f_{V\mid U}(v\mid u)=\frac1u$ on $[0,u]$ depends on $u$.

**(b)** $g(\alpha,\beta)=\frac1{(\alpha+\beta+2)(\beta+1)}$ and $E[U^\alpha V^\beta]=2g$. Then $\operatorname{Cov}(V-U,U)=\frac28-\frac24-\frac4{18}+\frac49=$ **$-\frac1{36}$**.

**(c)** For $-1\le x\le0$: $F_X(x)=\int_{-x}^12(u+x)du=(1+x)^2$, so **$f_X(x)=2(1+x)$** on $[-1,0]$.`,
    [yn("(a) Independent?", "no"), part("(b) $\\operatorname{Cov}(V-U,U)$", "-1/36"), part("(c) $f_X(-0.5)$", "1"), part("(c) $F_X(-0.5)$", "1/4")]);
  add(4207, "ps7", 7, 14, "Moving averages of i.i.d. variables still obey the WLLN", ["Limit Theorems", "Variance"],
    t`$X_1,X_2,\dots$ are i.i.d. with mean $\mu$ and variance $\sigma^2>0$, and $Y_i=\frac13X_i+\frac23X_{i+1}$.

**(a)** Show that $\operatorname{Var}(Y_i+Y_{i+1})\ne\operatorname{Var}(Y_i)+\operatorname{Var}(Y_{i+1})$. **(b)** Are the $Y_i$ identically distributed? **(c)** Show that $M_n=\frac1n\sum_{i=1}^nY_i\to\mu$ in probability.

Enter values for $\sigma^2=9$.`,
    t`**(a)** $Y_i+Y_{i+1}=\frac13X_i+X_{i+1}+\frac23X_{i+2}$, with variance $\frac{14}9\sigma^2$; but $\operatorname{Var}(Y_i)=\frac59\sigma^2$, so the sum of the two is $\frac{10}9\sigma^2$.

**(b)** **Yes**: each $(X_i,X_{i+1})$ pair has the same distribution.

**(c)** $\sum Y_i=\frac13X_1+X_2+\dots+X_n+\frac23X_{n+1}$, so $E[M_n]=\mu$ and $\operatorname{Var}(M_n)=\frac{\sigma^2}{n^2}\left(n-\frac49\right)\to0$. Chebyshev finishes it.`,
    [part("$\\operatorname{Var}(Y_i)$", "5"), part("$\\operatorname{Var}(Y_i+Y_{i+1})$", "14"), yn("(b) Identically distributed?", "yes"), part("$\\operatorname{Var}(M_{10})$", "9*(10-4/9)/100")], { diff: "Medium" });
  add(4208, "ps7", 8, 14, "Mystery box rewards: Chebyshev versus the exact normal answer", ["Limit Theorems", "Normal Distribution", "Random Sums"],
    t`Each press of a button gives an independent reward with mean 6 and variance 4. Press it 4 times and add the rewards.

**(a)** Chebyshev's inequality says the total is between 16 and 32 with probability at least $p$. Find $p$.
**(b)** If each reward is Gaussian, find the exact probability.
**(c)** Instead, roll a fair $n$-sided die and press the button that many times. Find the mean and variance of the total in terms of $n$. Enter them for $n=6$.`,
    t`**(a)** $E[S]=24$, $\operatorname{Var}(S)=16$: $P(|S-24|\le8)\ge1-\frac{16}{64}=$ **0.75**.

**(b)** $S\sim N(24,16)$: $2\Phi(2)-1\approx$ **0.9544**.

**(c)** $E[S]=\frac{n+1}2\cdot6=3(n+1)$; $\operatorname{Var}(S)=\frac{n+1}2\cdot4+\frac{n^2-1}{12}\cdot36=3n^2+2n-1$. For $n=6$: 21 and 119.`,
    [part("(a) $p$", "0.75"), part("(b)", "0.9544", { tol: 0.002 }), part("(c) $E$, $n=6$", "21"), part("(c) Var, $n=6$", "119")], { diff: "Medium" });
  add(4209, "ps7", 9, 15, "Bacterial growth: the CLT on a log scale", ["Limit Theorems", "Normal Distribution"],
    t`The colony grows by factor $X_i$ on day $i$, with $X_i$ i.i.d.: $e$ w.p. $\frac13$, 1 w.p. $\frac12$, $e^{-2}$ w.p. $\frac16$. $V=Y_n/Y_0=X_1\cdots X_n$.

**(a)** For $U=\ln X$, find $E[U]$ and $\operatorname{Var}(U)$.
**(b)** Approximate $P(V\le v)$ for $v>1$ with the CLT.
**(c)** For $n=25$, find the $v$ for which $P(V\le v^{-1}\text{ or }V\ge v)\le0.05$.`,
    t`**(a)** $E[U]=\frac13-\frac26=0$ and $E[U^2]=\frac13+\frac46=1$, so $\operatorname{Var}(U)=1$.

**(b)** $\ln V=\sum U_i\approx N(0,n)$: $P(V\le v)\approx\Phi\left(\frac{\ln v}{\sqrt n}\right)$.

**(c)** $2\Phi\left(\frac{\ln v}5\right)-1\ge0.95$ gives $\ln v\ge1.96\cdot5=$ **9.8**: $v\ge e^{9.8}\approx18{,}000$.`,
    [part("$E[U]$", "0"), part("$\\operatorname{Var}(U)$", "1"), part("(b) $P(V\\le e^5)$, $n=25$", "0.8413", { tol: 0.002 }), part("(c) smallest $\\ln v$", "9.8", { tol: 0.01 })], { diff: "Medium" });
  add(4210, "ps7", 10, 12, "Graduate: how negative can a common correlation be?", ["Covariance and Correlation"],
    t`$X_1,\dots,X_n$ have unit variance and $\operatorname{Cov}(X_i,X_j)=\rho$ for all $i\ne j$.

**(a)** Show that $\rho\ge-\frac1{n-1}$. **(b)** For $n=3$, construct an example with $\rho=-\frac12$ (hint: use i.i.d. $X,Y,Z$ with mean 0 and variance 1).`,
    t`**(a)** $0\le\operatorname{Var}(\sum X_i)=n+n(n-1)\rho$.

**(b)** Take $X_1=\frac{X-Y}{\sqrt2}$, $X_2=\frac{Z+Y}{\sqrt2}$, $X_3=\frac{-X-Z}{\sqrt2}$, which all have unit variance and pairwise covariance $-\frac12$ (their sum is 0).`,
    [part("Lower bound for $n=3$", "-1/2"), part("Lower bound for $n=11$", "-1/10")], { diff: "Medium" });

  // ================================================================ Recitations 14-18
  add(4101, "r14", 1, 14, "Chebyshev for a bounded random variable", ["Limit Theorems", "Variance"],
    t`$X$ takes values in $[a,b]$. Show that $P(|X-\mu|\ge c)\le\frac{(b-a)^2}{4c^2}$ for all $c>0$. (B&T Example 5.3.)`,
    t`For any constant $\gamma$, $E[(X-\gamma)^2]\ge\operatorname{Var}(X)$. With $\gamma=\frac{a+b}2$: $\operatorname{Var}(X)\le E\left[\left(X-\frac{a+b}2\right)^2\right]\le\frac{(b-a)^2}4$, because $|X-\frac{a+b}2|\le\frac{b-a}2$. Then apply Chebyshev.`,
    [part("Largest possible $\\operatorname{Var}(X)$ for $X\\in[0,2]$", "1")], { diff: "Easy" });
  add(4102, "r14", 2, 14, "Polling with Chebyshev's inequality", ["Limit Theorems", "Classical Inference"],
    t`We estimate the fraction $p$ of supporters by the sample mean $M_n$ of $n$ independent Bernoulli($p$) interviews.

**(a)** Bound $P(|M_n-p|\ge\epsilon)$ with Chebyshev. **(b)** Find a bound that does not depend on $p$. **(c)** For $n=100$, bound the probability of an error of 0.1 or more. **(d)** Find the smallest $n$ that the worst-case bound guarantees $P(|M_n-p|<0.01)\ge0.95$.`,
    t`**(a)** $\frac{p(1-p)}{n\epsilon^2}$. **(b)** $p(1-p)\le\frac14$: $\frac1{4n\epsilon^2}$. **(c)** $\frac1{4\cdot100\cdot0.01}=$ **0.25**. **(d)** $\frac1{4n(0.0001)}\le0.05$ gives **$n\ge50{,}000$**.`,
    [part("(a) bound, $p=0.3$, $n=100$, $\\epsilon=0.1$", "0.21"), part("(c)", "1/4"), part("(d) $n$", "50000")], { diff: "Easy" });
  add(4103, "r14", 3, 14, "The minimum of n uniforms converges to 0", ["Limit Theorems"],
    t`$X_1,X_2,\dots$ are i.i.d. uniform on $[0,1]$ and $Y_n=\min\{X_1,\dots,X_n\}$. Show that $Y_n\to0$ in probability.`,
    t`For $0<\epsilon<1$: $P(|Y_n-0|\ge\epsilon)=P(X_1\ge\epsilon,\dots,X_n\ge\epsilon)=(1-\epsilon)^n\to0$.`,
    [part("$P(Y_{10}\\ge0.1)$", "0.9^10")], { diff: "Easy" });
  add(4104, "r14", 4, 14, "Mean-square convergence versus convergence in probability", ["Limit Theorems"],
    t`$X_n\to c$ in mean square if $E[(X_n-c)^2]\to0$.

**(a)** Show that mean-square convergence implies convergence in probability. **(b)** Give an example that converges in probability but not in mean square.`,
    t`**(a)** Markov on $(X_n-c)^2$: $P(|X_n-c|\ge\epsilon)\le\frac{E[(X_n-c)^2]}{\epsilon^2}\to0$.

**(b)** $X_n=n$ with probability $\frac1n$ and 0 otherwise: $P(|X_n|\ge\epsilon)=\frac1n\to0$, but $E[X_n^2]=n\to\infty$.`,
    [part("For that example, $E[X_{100}^2]$", "100"), part("$P(|X_{100}|\\ge0.5)$", "0.01")], { diff: "Easy" });

  add(4111, "r15", 1, 15, "Sample size for estimating mean height", ["Limit Theorems", "Classical Inference"],
    t`A statistician estimates the mean height $h$ by the mean $M_n$ of $n$ independent samples, with a guess of 1.0 m for the standard deviation.

**(a)** How large must $n$ be for the standard deviation of $M_n$ to be at most 1 cm?
**(b)** How large must $n$ be for Chebyshev to guarantee $|M_n-h|\le5$ cm with probability at least 0.99?
**(c)** All heights are in $[1.4,2.0]$ m, so $\operatorname{Var}(X)\le\frac{(b-a)^2}4$. Revise (a) and (b).
**(d)** Repeat (b) and the revised (b) with the CLT.`,
    t`**(a)** $\frac{1}{\sqrt n}\le0.01$: $n\ge$ **10,000**. **(b)** $\frac{1}{n(0.05)^2}\le0.01$: $n\ge$ **40,000**.

**(c)** $\sigma^2\le0.09$: (a) becomes **900** and (b) **3600**.

**(d)** $\frac{0.05\sqrt n}\sigma\ge\Phi^{-1}(0.995)=2.576$: $n\ge2653.96$, so **2654** ($\sigma=1$) and **239** ($\sigma^2=0.09$). Far fewer than Chebyshev's.`,
    [part("(a)", "10000"), part("(b)", "40000"), part("(c) revised (a)", "900"), part("(c) revised (b)", "3600"), part("(d) with $\\sigma=1$", "2654"), part("(d) with $\\sigma^2=0.09$", "239")], { diff: "Medium" });
  add(4112, "r15", 2, 15, "Gadgets per day: CLT approximations", ["Limit Theorems", "Normal Distribution"],
    t`A factory makes $X_n$ gadgets on day $n$, i.i.d. with mean 5 and variance 9.

**(a)** Approximate the probability that 100 days give fewer than 440 gadgets.
**(b)** Find (approximately) the largest $n$ with $P(X_1+\dots+X_n\ge200+5n)\le0.05$.
**(c)** $N$ is the first day on which the total exceeds 1000. Approximate $P(N\ge220)$.`,
    t`**(a)** $S_{100}\approx N(500,900)$: $\Phi\left(\frac{440-500}{30}\right)=\Phi(-2)\approx$ **0.0228**.

**(b)** $1-\Phi\left(\frac{200}{3\sqrt n}\right)\le0.05$ needs $\frac{200}{3\sqrt n}\ge1.645$: $n\le1642.7$, so **$n=1642$**.

**(c)** $N\ge220$ means $S_{219}\le1000$: $\Phi\left(\frac{1000-1095}{3\sqrt{219}}\right)=\Phi(-2.14)\approx$ **0.0162**.`,
    [part("(a)", "0.0228", { tol: 0.06 }), part("(b)", "1642", { tol: 0.002 }), part("(c)", "0.0162", { tol: 0.06 })], { diff: "Medium" });
  add(4113, "r15", 3, 15, "A tiny interval around the mean of a difference of sums", ["Limit Theorems", "Normal Distribution"],
    t`$X_1,Y_1,X_2,Y_2,\dots$ are independent uniform on $[0,1]$, and $W=\frac{(X_1+\dots+X_{16})-(Y_1+\dots+Y_{16})}{16}$. Approximate $P(|W-E[W]|<0.001)$.`,
    t`$E[W]=0$ and $\operatorname{Var}(W)=\frac{32/12}{256}=\frac1{96}$, so $\sigma_W\approx0.102$. CLT: $P\approx2\Phi\left(\frac{0.001}{0.102}\right)-1\approx$ **0.0078**.`,
    [part("$P$", "0.0078", { tol: 0.05 })], { diff: "Medium" });

  add(4121, "r16", 1, 16, "Fresh start after two successes in a row", ["Bernoulli Process"],
    t`In a Bernoulli($p$) process, $N$ is the first time with a success right after a success ($X_{N-1}=X_N=1$). Find $P(X_{N+1}=X_{N+2}=0)$.`,
    t`$N$ is determined by the past, so the process starts fresh after $N$: the answer is **$(1-p)^2$**.`,
    [part("$p=0.3$", "0.49")], { diff: "Easy" });
  add(4122, "r16", 2, 16, "Alicia fouls out: playing time PMF", ["Bernoulli Process", "Pascal Distribution"],
    t`In each minute Alicia commits a foul with probability $p$, independently. She fouls out at her sixth foul and otherwise plays 30 minutes. Find the PMF of her playing time $Y$.`,
    t`$Y=k$ for $6\le k\le29$ means the sixth foul is in minute $k$ (Pascal of order 6): $p_Y(k)=\binom{k-1}5p^6(1-p)^{k-6}$. Then $p_Y(30)=1-\sum_{k=6}^{29}p_Y(k)$.`,
    [part("$p=0.1$: $p_Y(6)$", "0.1^6"), part("$p=0.1$: $p_Y(10)$", "C(9,5)*0.1^6*0.9^4")], { diff: "Medium" });
  add(4123, "r16", 3, 16, "Packet errors: Poisson approximation", ["Poisson Approximation"],
    t`Each of $n$ symbols has error probability $p=0.0001$, independently. How large can $n$ be for the probability of at least one error to stay below 0.001?`,
    t`$1-(1-p)^n\approx1-e^{-np}<0.001$ gives $np<-\ln0.999\approx0.0010005$, so $n<10.005$: **$n\le10$**.`,
    [part("Largest $n$", "10")], { diff: "Easy" });
  add(4124, "r16", 4, 16, "A geometric number of geometrics is geometric", ["Bernoulli Process", "Random Sums"],
    t`$Y=X_1+\dots+X_N$, with $X_i$ geometric($p$), $N$ geometric($q$), all independent. Show that $Y$ is geometric($pq$). (Hint: split a Bernoulli process.)`,
    t`Run a Bernoulli($p$) process. At each success, flip a $q$-coin, and call the success "special" if it comes up heads. $X_i$ are the gaps between successes, and $N$ counts the successes up to the first special one. $Y$ is the time of the first special success, and specials form a Bernoulli($pq$) process: **$Y\sim$ geometric$(pq)$**.`,
    [part("$p=0.5$, $q=0.2$: $E[Y]$", "10"), part("$p=0.5$, $q=0.2$: $P(Y=1)$", "0.1")], { diff: "Medium" });

  add(4131, "r17", 1, 17, "Waiting for the IRS hotline", ["Poisson Process", "Erlang Distribution"],
    t`You are 56th in line, not counting the person being served. Callers leave as a Poisson process with rate 2 per minute. Find the expected wait until your service starts and the probability that it is more than 30 minutes.`,
    t`You wait for 56 departures: $Y_{56}$ is Erlang of order 56 with rate 2. **$E[Y_{56}]=28$ minutes.** $P(Y_{56}>30)=P(\text{at most 55 departures in 30 min})=\sum_{k=0}^{55}e^{-60}\frac{60^k}{k!}\approx$ **0.285**.`,
    [part("Expected wait (min)", "28"), part("$P(\\text{wait}>30)$", "0.2855", { tol: 0.03 })], { diff: "Medium" });
  add(4132, "r17", 2, 17, "Fishing for at least two hours", ["Poisson Process", "Memorylessness"],
    t`Fish are caught as a Poisson process with rate 0.6 per hour. You fish for 2 hours; if you caught at least one fish by then you stop, otherwise you continue until your first catch. $T$ is the total fishing time and $K$ the number of fish.

**(a)** $P(T>2)$. **(b)** $P(2<T<5)$. **(c)** $P(K\ge2)$. **(d)** $E[K]$. **(e)** $E[T-4\mid T>4]$. **(f)** $E[T]$.`,
    t`**(a)** $e^{-1.2}\approx0.301$. **(b)** $e^{-1.2}-e^{-3}\approx0.251$. **(c)** At least 2 in the first two hours: $1-2.2e^{-1.2}\approx0.337$. **(d)** $1.2+e^{-1.2}\approx1.501$. **(e)** Memoryless: $\frac1{0.6}=\frac53$. **(f)** $2+\frac{e^{-1.2}}{0.6}\approx2.502$.`,
    [part("(a)", "exp(-1.2)"), part("(b)", "exp(-1.2)-exp(-3)"), part("(c)", "1-2.2*exp(-1.2)"), part("(d)", "1.2+exp(-1.2)"), part("(e)", "5/3"), part("(f)", "2+exp(-1.2)/0.6")], { diff: "Medium" });
  add(4133, "r17", 3, 17, "Waiting for a tennis court", ["Poisson Process", "Exponential Distribution"],
    t`There are 5 courts. Each pair uses a court for an exponential time with mean 40 minutes. A pair arrives, finds all courts busy and $k$ pairs waiting. What is its expected wait for a court?`,
    t`While all 5 courts are busy, departures form a merged process with rate $\frac5{40}=\frac18$ per minute. The pair needs $k+1$ departures: **$8(k+1)$ minutes**.`,
    [part("$k=2$ (minutes)", "24")], { diff: "Easy" });
  add(4134, "r17", 4, 17, "One arrival in [0, t] is uniform", ["Poisson Process"],
    t`For a Poisson process, given exactly one arrival in $[0,t]$, show that its arrival time is uniform on $[0,t]$.`,
    t`$P(T_1\le s\mid N_t=1)=\frac{P(N_s=1,N_t-N_s=0)}{P(N_t=1)}=\frac{\lambda se^{-\lambda s}e^{-\lambda(t-s)}}{\lambda te^{-\lambda t}}=\frac st$.`,
    [part("$P(T_1\\le t/4\\mid N_t=1)$", "1/4")], { diff: "Easy" });

  F.def("r18-fly", `<svg class="fig" viewBox="0 0 400 115" width="400" role="img">
    <defs><marker id="r18a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8Z" class="fill"/></marker></defs>
    ${[1, 2, 3, 4].map((s, i) => `<circle cx="${50 + i * 100}" cy="60" r="18" class="ln"/><text x="${50 + i * 100}" y="65" text-anchor="middle">${s}</text>`).join("")}
    <g class="ln" marker-end="url(#r18a)"><path d="M166,52Q200,34 234,52"/><path d="M266,52Q300,34 334,52"/><path d="M134,68Q100,86 66,68"/><path d="M234,68Q200,86 166,68"/>
    <path d="M42,44C30,14 70,14 58,44"/><path d="M142,44C130,14 170,14 158,44"/><path d="M242,44C230,14 270,14 258,44"/><path d="M342,44C330,14 370,14 358,44"/></g>
    <text x="50" y="14" text-anchor="middle">1</text><text x="150" y="14" text-anchor="middle">0.4</text><text x="250" y="14" text-anchor="middle">0.4</text><text x="350" y="14" text-anchor="middle">1</text>
    <text x="200" y="36" text-anchor="middle">0.3</text><text x="300" y="36" text-anchor="middle">0.3</text><text x="100" y="98" text-anchor="middle">0.3</text><text x="200" y="98" text-anchor="middle">0.3</text></svg>`);
  add(4141, "r18", 1, 18, "Spiders and fly (m = 4)", ["Markov Chains", "Absorption"],
    t`A fly moves on $\{1,\dots,m\}$: each period one step left w.p. 0.3, one step right w.p. 0.3, stays w.p. 0.4. Spiders at 1 and $m$ capture it (absorbing states).

**(a)** Write the transition probabilities. **(b)** For $m=4$, compute $P(X_1=2,X_2=2,X_3=3,X_4=4\mid X_0=2)$. **(c)** For $m=4$, what happens to $r_{ij}(n)$ for large $n$?`,
    t`**(a)** $p_{11}=p_{mm}=1$; for $1<i<m$: $p_{i,i-1}=p_{i,i+1}=0.3$, $p_{ii}=0.4$. For $m=4$:

@fig r18-fly

**(b)** $p_{22}p_{22}p_{23}p_{34}=0.4\cdot0.4\cdot0.3\cdot0.3=$ **0.0144**.

**(c)** $r_{ij}(n)\to0$ for the transient $j=2,3$. From 2 the fly is caught at 1 with probability $\frac23$ and at 4 with probability $\frac13$ (and the reverse from 3). These are the limits of $r_{21}(n)$ and $r_{24}(n)$.`,
    [part("(b)", "0.0144"), part("$\\lim r_{21}(n)$", "2/3"), part("$\\lim r_{24}(n)$", "1/3"), part("$\\lim r_{22}(n)$", "0")], { diff: "Medium" });
  add(4142, "r18", 2, 18, "A Markov chain for arrivals with gaps of 1, 3, or 4", ["Markov Chains"],
    t`Interarrival times are i.i.d. with $p(1)=0.2$, $p(3)=0.3$, $p(4)=0.5$. Build a four-state Markov chain, with one state for "an arrival occurs now".`,
    t`Use the time since the last arrival as the state: 1 (arrival now), 2, 3, 4. From 1: arrive again next period w.p. 0.2 (stay at 1), else go to 2. From 2: go to 3 w.p. 1. From 3: arrive w.p. $\frac{0.3}{0.8}=0.375$ (to 1), else to 4. From 4: to 1 w.p. 1. In steady state the arrival state has probability $\frac1{E[\text{gap}]}=\frac1{3.1}$.`,
    [part("$P(3\\to1)$", "0.375"), part("Long-run fraction of periods with an arrival", "1/3.1")], { diff: "Medium" });
  add(4143, "r18", 3, 18, "The bus waiting paradox", ["Random Incidence", "Expected Value"],
    t`Bus interarrival times are i.i.d.: $\frac12$ minute w.p. $1-\frac1n$ and $\frac{n+1}2$ minutes w.p. $\frac1n$ ($n\ge2$). You arrive at a random time.

**(a)** What is the expected time between buses? **(b)** What is your expected wait for the next bus?`,
    t`**(a)** $\frac12\left(1-\frac1n\right)+\frac{n+1}{2n}=$ **1 minute**.

**(b)** You land in an interval with probability proportional to its length: $P(\text{short})=\frac{n-1}{2n}$, $P(\text{long})=\frac{n+1}{2n}$. You wait half the interval: $E[W]=\frac14\cdot\frac{n-1}{2n}+\frac{n+1}4\cdot\frac{n+1}{2n}=$ **$\frac{n+3}8$**. For $n=100$ that is 12.875 minutes.`,
    [part("(a)", "1"), part("(b), $n=100$", "103/8"), part("(b), $n=5$", "1")], { diff: "Medium" });

  // ================================================================ Problem Set 8 (answers worked out here)
  add(4221, "ps8", 1, 16, "Mosquito and tick bites as split Bernoulli processes", ["Bernoulli Process", "Splitting and Merging"],
    t`Each second a mosquito lands w.p. 0.5 and then bites w.p. 0.2, independently.

**(a)** Find the mean and variance of the number of seconds between bites.

Also, each second a tick lands w.p. 0.1 and then bites w.p. 0.7, independently of everything else.

**(b)** Find the mean and variance of the number of seconds between bug bites (either kind).`,
    t`**(a)** A mosquito bite happens each second w.p. $0.5\cdot0.2=0.1$: the gap is geometric(0.1), with **mean 10 and variance $\frac{0.9}{0.01}=90$**.

**(b)** A tick bite happens w.p. 0.07, independently, so some bite happens w.p. $1-0.9\cdot0.93=0.163$. The gap is geometric(0.163): **mean $\frac1{0.163}\approx6.13$, variance $\frac{0.837}{0.163^2}\approx31.5$**.`,
    [part("(a) mean", "10"), part("(a) variance", "90"), part("(b) mean", "1/0.163"), part("(b) variance", "0.837/0.163^2")], { diff: "Easy" });
  add(4222, "ps8", 2, 17, "Shuttles and passengers: merged Poisson processes", ["Poisson Process", "Splitting and Merging"],
    t`Passengers arrive as a Poisson process with rate $\lambda$ per hour.

**(a)** Shuttles leave every hour on the hour. What is the expected number of passengers on a shuttle?

From now on, shuttle inter-departure times are i.i.d. Exp($\mu$), independent of the passengers.

**(b)** Are the shuttle departures a Poisson process? **(c)** An "event" is an arrival or a departure. Expected number of events in one hour? **(d)** A passenger arrives and sees 7 people waiting. Expected wait until the next shuttle? **(e)** For $\lambda=20$, $\mu=2$, find the PMF of the number $N$ of people on a shuttle.`,
    t`**(a)** $\lambda$. **(b)** **Yes** (i.i.d. exponential gaps). **(c)** The merged process has rate $\lambda+\mu$. **(d)** Memoryless: **$\frac1\mu$** hour; the 7 people do not matter.

**(e)** After a departure, each next event is a passenger w.p. $\frac{\lambda}{\lambda+\mu}=\frac{10}{11}$ and a shuttle w.p. $\frac1{11}$. So $p_N(n)=\left(\frac{10}{11}\right)^n\frac1{11}$ for $n=0,1,2,\dots$`,
    [part("(a), $\\lambda=20$", "20"), yn("(b) Poisson?", "yes"), part("(c), $\\lambda=20,\\mu=2$", "22"), part("(d), $\\mu=2$ (hours)", "1/2"), part("(e) $p_N(0)$", "1/11"), part("(e) $p_N(3)$", "(10/11)^3/11")], { diff: "Medium" });
  add(4223, "ps8", 3, 16, "Maya's coffee shop: memorylessness and the CLT", ["Exponential Distribution", "Memorylessness", "Limit Theorems"],
    t`Customers arrive with exponential interarrival times, rate 4 per hour; service times are exponential with rate 6 per hour.

**(a)** A customer was served at 2:00 PM. At 2:10 nobody new has arrived. What is the probability that the next customer arrives at 2:30 or later? (Form $c_1+c_2e^{c_3}$.)
**(b)** With the CLT, approximate the probability that 100 service times add up to more than 18 hours.`,
    t`**(a)** Memoryless: the remaining wait is Exp(4), so $P=e^{-4\cdot\frac13}=$ **$e^{-4/3}\approx0.264$** ($c_1=0$, $c_2=1$, $c_3=-\frac43$).

**(b)** The total has mean $\frac{100}6\approx16.67$ and standard deviation $\frac{10}6\approx1.667$. $P\approx1-\Phi\left(\frac{18-16.67}{1.667}\right)=1-\Phi(0.8)\approx$ **0.212**.`,
    [part("(a)", "exp(-4/3)"), part("(b)", "0.2119", { tol: 0.02 })], { diff: "Easy" });
  add(4224, "ps8", 4, 17, "Soccer injuries: time until forfeit", ["Poisson Process", "Erlang Distribution", "Splitting and Merging"],
    t`The coach keeps 8 players on the field. Each active player is injured after an Exp($\lambda$) time, and an injured player is replaced at once. With fewer than 8 healthy players left, the team forfeits.

**(a)** Expected time until the first substitution? **(b)** With $n$ players in total, what is the distribution of the playing time before forfeit?`,
    t`**(a)** The first of 8 independent Exp($\lambda$) injuries: Exp($8\lambda$), mean **$\frac1{8\lambda}$**.

**(b)** Each injury removes one player, and by memorylessness each gap is Exp($8\lambda$) while 8 play. The team forfeits at injury number $n-7$: **Erlang of order $n-7$ with rate $8\lambda$**, mean $\frac{n-7}{8\lambda}$.`,
    [part("(a), $\\lambda=1$", "1/8"), part("(b) mean, $\\lambda=1$, $n=10$", "3/8")], { diff: "Medium" });
  add(4225, "ps8", 5, 17, "Three calls in 90 minutes", ["Poisson Process"],
    t`A phone rings as a Poisson process. Exactly 3 calls arrive in the first 90 minutes.

**(a)** Probability that all 3 arrived in the first 30 minutes? **(b)** Probability that at least one arrived in the first 30 minutes?`,
    t`Given 3 arrivals in $[0,90]$, the times are i.i.d. uniform on $[0,90]$. **(a)** $\left(\frac13\right)^3=\frac1{27}$. **(b)** $1-\left(\frac23\right)^3=\frac{19}{27}$.`,
    [part("(a)", "1/27"), part("(b)", "19/27")], { diff: "Easy" });
  add(4226, "ps8", 6, 17, "Graduate: E[min(T₁ + T₂, S)] for exponentials", ["Exponential Distribution"],
    t`$T_1,T_2\sim$ Exp($\lambda$) and $S\sim$ Exp($\mu$), all independent. Find $E[\min\{T_1+T_2,S\}]$.`,
    t`$E[\min]=\int_0^\infty P(T_1+T_2>x)P(S>x)dx=\int_0^\infty(1+\lambda x)e^{-(\lambda+\mu)x}dx=$ **$\frac1{\lambda+\mu}+\frac{\lambda}{(\lambda+\mu)^2}$**.

Another view: the first event is at mean $\frac1{\lambda+\mu}$; with probability $\frac\lambda{\lambda+\mu}$ it is $T_1$, and then one more race adds $\frac1{\lambda+\mu}$.`,
    [part("$\\lambda=1$, $\\mu=2$", "1/3+1/9")]);

  // ================================================================ Problem Set 9 (answers worked out here)
  add(4231, "ps9", 1, 18, "Swapping balls between two urns: counting states", ["Markov Chains"],
    t`4 red and 4 blue balls are split so each urn holds 4. Each step, one ball is drawn at random from each urn and the two are swapped.

**(a)** What is the minimum number of states that captures the color configuration? **(b)** Draw the transition graph. **(c)** With 12 balls (4 red, 4 blue, 4 white), 6 per urn, how many states are needed?`,
    t`**(a)** The number of red balls in urn 1 (0 to 4) determines everything: **5 states**.

**(b)** With $k$ reds in urn 1 (and $4-k$ in urn 2): $k\to k-1$ w.p. $\frac k4\cdot\frac k4$ (red out of urn 1, blue out of urn 2), $k\to k+1$ w.p. $\left(\frac{4-k}4\right)^2$, and otherwise $k$ stays.

**(c)** The counts $(r,b,w)$ in urn 1 with $r+b+w=6$ and each at most 4: $\binom82-3\cdot3=$ **19 states**.`,
    [part("(a)", "5"), part("(b) $P(2\\to1)$", "1/4"), part("(b) $P(2\\to2)$", "1/2"), part("(c)", "19")], { diff: "Medium" });
  F.def("ps9-chain", `<svg class="fig" viewBox="0 0 480 150" width="480" role="img">
    <defs><marker id="ps9a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8Z" class="fill"/></marker></defs>
    ${[[1, 40, 40], [3, 140, 40], [2, 90, 120], [4, 240, 40], [5, 340, 40], [6, 440, 40], [7, 390, 120]].map(([s, x, y]) => `<circle cx="${x}" cy="${y}" r="16" class="ln"/><text x="${x}" y="${y + 5}" text-anchor="middle">${s}</text>`).join("")}
    <g class="ln" marker-end="url(#ps9a)"><path d="M56,40H122"/><path d="M130,54L100,105"/><path d="M80,105L50,55"/><path d="M156,40H222"/><path d="M256,40H322"/><path d="M356,40H422"/><path d="M350,54L380,105"/><path d="M430,54L400,105"/><path d="M376,110L352,56"/></g>
    <text x="85" y="32">1</text><text x="122" y="90">0.5</text><text x="52" y="90">1</text><text x="182" y="32">0.5</text><text x="285" y="32">1</text><text x="383" y="32">0.5</text><text x="336" y="96">0.5</text><text x="425" y="96">1</text><text x="372" y="78">1</text></svg>`);
  add(4232, "ps9", 2, 19, "A seven-state chain: accessibility, classes, periodicity", ["Markov Chains", "Classification of States"],
    t`A 7-state chain has $p_{32}=p_{34}=p_{56}=p_{57}=0.5$ and $p_{13}=p_{21}=p_{45}=p_{67}=p_{75}=1$ (all others 0).

@fig ps9-chain

**(a)** Draw the chain. **(b)** For which $n$ is $r_{15}(n)>0$? **(c)** Find the set $A(i)$ of states accessible from each $i$. **(d)** Which states are recurrent and which transient? Give the period of each recurrent class. **(e)** What is the minimum number of nonzero transitions to add so that all 7 states form one recurrent class?`,
    t`**(b)** The shortest path is $1\to3\to4\to5$ (3 steps). The loop $1\to3\to2\to1$ adds multiples of 3 before it, and the class $\{5,6,7\}$ returns to 5 in 2 steps ($5\to7\to5$) or 3 steps ($5\to6\to7\to5$), so any return length except 1. So $r_{15}(n)>0$ for **$n=3$ and all $n\ge5$** (not $n=1,2,4$).

**(c)** $A(1)=A(2)=A(3)=\{1,\dots,7\}$; $A(4)=A(5)=A(6)=A(7)=\{5,6,7\}$.

**(d)** Recurrent: $\{5,6,7\}$, **aperiodic** (cycle lengths 2 and 3). Transient: 1, 2, 3, 4.

**(e)** **One**: for example $7\to1$ (with its probability split from $7\to5$) lets every state reach every other.`,
    [yn("$r_{15}(4)>0$?", "no"), yn("$r_{15}(5)>0$?", "yes"), part("Smallest $n$ with $r_{15}(n)>0$", "3"), part("Number of transient states", "4"), part("Period of the recurrent class", "1"), part("(e)", "1")], { diff: "Medium" });
  add(4233, "ps9", 3, 19, "Attending study sessions: two-state steady state", ["Markov Chains", "Steady State"],
    t`After attending a session the student attends the next w.p. 0.9. After skipping, the student skips the next w.p. 0.6. In the long run, what fraction of sessions does the student attend?`,
    t`$A\to S$ w.p. 0.1 and $S\to A$ w.p. 0.4. Balance: $0.1\pi_A=0.4\pi_S$, so **$\pi_A=\frac{0.4}{0.5}=0.8$**.`,
    [part("Fraction attended", "0.8")], { diff: "Easy" });
  add(4234, "ps9", 4, 19, "Parking gate replacement frequency", ["Markov Chains", "Steady State", "Renewal"],
    t`Each day a car crashes the gate w.p. $p$ (then a new gate goes in). A gate that has survived for **more than** $m$ days must be replaced as periodic maintenance. What is the steady-state expected frequency of gate replacements?`,
    t`Let the state be the number of days the current gate has survived, $0,1,\dots,m$. Each day: $i\to0$ w.p. $p$ (crash), $i\to i+1$ w.p. $1-p$, and $m\to0$ always (it has now survived more than $m$ days). Balance: $\pi_i=(1-p)^i\pi_0$, and normalization gives $\pi_0\frac{1-(1-p)^{m+1}}{p}=1$. A replacement happens on each visit to state 0, so the frequency is **$\pi_0=\frac{p}{1-(1-p)^{m+1}}$** per day.`,
    [part("$p=0.1$, $m=5$", "0.1/(1-0.9^6)")], { diff: "Medium" });
  add(4235, "ps9", 5, 19, "Mr. Mean Variance and the door of Building 59", ["Markov Chains", "Steady State", "First Passage"],
    t`Each hour: if the door is unlocked he locks it w.p. 0.3; if locked he unlocks it w.p. 0.8.

**(a)** In steady state, is he more likely to lock or to unlock the door on a visit?
**(b)** In steady state, Joe arrives two hours ahead of Harry. Probability they find the door in the same condition?
**(c)** The door was unlocked when he was hired. Expected number of visits up to and including the first one in which he unlocks it?`,
    t`$\pi_U=\frac{0.8}{1.1}=\frac8{11}$, $\pi_L=\frac3{11}$.

**(a)** $P(\text{lock})=\frac8{11}\cdot0.3=\frac{2.4}{11}$ and $P(\text{unlock})=\frac3{11}\cdot0.8=\frac{2.4}{11}$: **equally likely** (in steady state, locks and unlocks must balance).

**(b)** $\sum_i\pi_ir_{ii}(2)$ with $r_{UU}(2)=0.73$, $r_{LL}(2)=0.28$: $\frac{8(0.73)+3(0.28)}{11}=$ **0.607**.

**(c)** First he must lock it (geometric, mean $\frac1{0.3}$), then unlock it (mean $\frac1{0.8}$): **$\frac{10}3+\frac54=\frac{55}{12}$**.`,
    [tpart("(a) lock, unlock, or equal?", "equal", "lock / unlock / equal", ["equally likely", "same", "neither"]), part("(b)", "6.68/11"), part("(c)", "55/12")], { diff: "Medium" });
  add(4236, "ps9", 6, 18, "Graduate: which processes are Markov?", ["Markov Chains"],
    t`Decide whether each $X_1,X_2,\dots$ has the Markov property.

**(a)** A fair die is rolled repeatedly. (i) $X_k$ = largest roll in the first $k$. (ii) $X_k$ = number of 6s in the first $k$ rolls, capped at 10. (iii) $Y_k$ is roll $k$; $X_1=Y_1$, $X_k=Y_k+Y_{k-1}$. (iv) $Y_k=1$ if roll $k$ is odd, else 0; $X_1=Y_1$, $X_k=Y_kX_{k-1}$.

**(b)** $Y_k$ is a Markov chain. (i) $X_k=Y_{r+k}$. (ii) $X_k=Y_{2k}$. (iii) $X_k=(Y_k,Y_{k+1})$.`,
    t`**(a)** (i) **yes**: the new max depends only on the old max and the new roll. (ii) **yes**. (iii) **no**: $X_k$ alone does not fix $Y_k$, and the past tells more about it (for example $X_{k-1}=2$ forces $Y_{k-1}=1$, which changes the distribution of $Y_k$ given $X_k$). (iv) **yes**: $X_k$ is 1 only if all rolls so far are odd, and the next value depends only on $X_k$ and the next roll.

**(b)** (i) **yes** (a time shift). (ii) **yes** (two-step transitions $P^2$). (iii) **yes** (the pair moves by $P$ in its second entry).`,
    [yn("(a)(i)", "yes"), yn("(a)(ii)", "yes"), yn("(a)(iii)", "no"), yn("(a)(iv)", "yes"), yn("(b)(i)", "yes"), yn("(b)(ii)", "yes"), yn("(b)(iii)", "yes")]);
  add(4237, "ps9", 7, 20, "Gambler's ruin: expected duration", ["Markov Chains", "Absorption"],
    t`A gambler wins or loses \$1 each round with probability $\frac12$ each. He stops at \$0 or \$$m$. Find the expected duration $\mu_i$ from \$$i$.`,
    t`$\mu_0=\mu_m=0$ and $\mu_i=1+\frac12\mu_{i-1}+\frac12\mu_{i+1}$. The second difference is $-2$, so **$\mu_i=i(m-i)$**.`,
    [part("$m=10$, $i=3$", "21"), part("$m=10$, $i=5$", "25")], { diff: "Medium" });
  add(4238, "ps9", 8, 20, "HHT versus HTT", ["Markov Chains", "Absorption"],
    t`A fair coin is tossed until HHT or HTT appears. Alice wins on HHT, Bob on HTT. What is the probability that Alice wins?`,
    t`Use the last relevant tosses as the state: $\emptyset$, H, HH, HT. Let $a_s$ be Alice's win probability. $a_{HH}=1$ (HH is followed by H's until a T, which gives HHT). $a_{HT}=\frac12a_H+\frac12\cdot0$ and $a_H=\frac12a_{HH}+\frac12a_{HT}$. So $a_H=\frac12+\frac14a_H$, which gives $a_H=\frac23$, and $a_\emptyset=a_H$: **$\frac23$**.`,
    [part("$P(\\text{Alice wins})$", "2/3")], { diff: "Medium" });
  add(4239, "ps9", 9, 20, "Flips until n heads, and until n heads in a row", ["Markov Chains", "Expected Value"],
    t`**(a)** Expected number of fair-coin flips to get $n$ heads? **(b)** To get $n$ heads in a row?`,
    t`**(a)** A sum of $n$ geometric(1/2): **$2n$**.

**(b)** $E_n=E_{n-1}+1+\frac12E_n$ (after $n-1$ in a row, one more flip; a tail restarts everything): $E_n=2E_{n-1}+2$, so **$E_n=2^{n+1}-2$**.`,
    [part("(a), $n=5$", "10"), part("(b), $n=3$", "14"), part("(b), $n=5$", "62")], { diff: "Medium" });
  add(4240, "ps9", 10, 20, "Random walk: time to visit n distinct nodes", ["Markov Chains", "Absorption"],
    t`A walk on the integers moves left or right w.p. $\frac12$ each. What is the expected time to visit $n$ distinct nodes?`,
    t`After visiting $k$ nodes (an interval), the walk is at one end. The next new node is the first exit from the interval: a gambler's ruin from 1 on $\{0,\dots,k+1\}$, with duration $1\cdot k=k$. Sum: $\sum_{k=1}^{n-1}k=$ **$\frac{n(n-1)}2$**.`,
    [part("$n=10$", "45")], { diff: "Medium" });

  // ================================================================ Fall 2023 final (keys match the official solutions)
  add(4301, "f23", 1, 14, "Two sequences: same convergence in probability, different means", ["Limit Theorems", "Convergence in Probability"],
    t`$X_n=1$ w.p. $\frac1n$ and 0 otherwise. $Y_n=n$ w.p. $\frac1n$ and 0 otherwise.

**(a)** Find $\lim E[X_n]$ and $\lim E[Y_n]$.
**(b)** Fix $\epsilon>0$. Use Chebyshev to bound $\lim P(|X_n-\frac1n|\ge\epsilon)$, and find that limit.
**(c)** Does Chebyshev give a nontrivial bound on $\lim P(|Y_n-1|\ge\epsilon)$?
**(d)** Use Markov's inequality on $\lim P(|X_n|\ge\epsilon)$. For which $\epsilon$ is Markov's bound on $\lim P(|Y_n|\ge\epsilon)$ nontrivial?
**(e)** Does $X_n$ converge to 0 in probability? Does $Y_n$?`,
    t`**(a)** $E[X_n]=\frac1n\to0$ and $E[Y_n]=1\to1$.

**(b)** $\operatorname{Var}(X_n)=\frac1n\left(1-\frac1n\right)$, so the bound $\frac{\operatorname{Var}(X_n)}{\epsilon^2}\to0$ and the limit is **0**.

**(c)** **No**: $\operatorname{Var}(Y_n)=n-1$, so the bound $\frac{n-1}{\epsilon^2}\to\infty$.

**(d)** $P(X_n\ge\epsilon)\le\frac1{n\epsilon}\to0$. For $Y_n$: $\frac{E[Y_n]}\epsilon=\frac1\epsilon$, nontrivial **for $\epsilon>1$**.

**(e)** **Both do**: $P(|X_n|\ge\epsilon)\le\frac1n$ and $P(|Y_n|\ge\epsilon)=\frac1n$ (for $\epsilon\le n$), both going to 0. $Y_n\to0$ in probability even though $E[Y_n]=1$: the rare large value keeps the mean up.`,
    [part("$\\lim E[X_n]$", "0"), part("$\\lim E[Y_n]$", "1"), part("(b) limit", "0"), yn("(c) nontrivial?", "no"), part("(d) Markov is nontrivial for $\\epsilon>$", "1"), yn("(e) $X_n\\to0$?", "yes"), yn("(e) $Y_n\\to0$?", "yes")], { diff: "Medium" });
  add(4302, "f23", 2, 21, "Binary hypothesis test from a linear combination of two Gaussians", ["Hypothesis Testing", "Bayesian Inference", "Normal Distribution"],
    t`$P(H_+)=P(H_-)=\frac12$. Under $H_\pm$: $X_1\sim N(\pm\mu_1,\sigma_1^2)$ and $X_2\sim N(\pm\mu_2,\sigma_2^2)$, independent, with $\mu_1=3$, $\mu_2=1$, $\sigma_1^2=4$, $\sigma_2^2=1$. The decision uses $Y=a_1X_1+a_2X_2$.

**(a)** Find $f_{Y\mid H}(y\mid H_\pm)$.
**(b)** Write the MAP rule based on $Y$ and its error probability.
**(c)** With $a_1=1$, find the $a_2$ that minimizes the error probability.
**(d)** Another student uses $Z=\pm1$ for $H_\pm$ and picks $a_2$ (with $a_1=1$) to maximize the correlation of $Y$ and $Z$, then decides by the sign of $Y$. Does he get the same $a_2$?`,
    t`**(a)** $Y\mid H_\pm\sim N\left(\pm(3a_1+a_2),\,4a_1^2+a_2^2\right)$.

**(b)** Equal priors and symmetric means: decide $H_+$ if $y>0$ (when $3a_1+a_2>0$). $P_e=\Phi\left(-\frac{|3a_1+a_2|}{\sqrt{4a_1^2+a_2^2}}\right)=Q(\cdot)$.

**(c)** Maximize $g(a)=\frac{3+a}{\sqrt{4+a^2}}$: $g'=0$ gives $4-3a=0$, so **$a_2=\frac43$** (the matched filter $\frac{\mu_2/\sigma_2^2}{\mu_1/\sigma_1^2}$). Then $g=\sqrt{13}$ and $P_e=Q(\sqrt{13})\approx1.6\times10^{-4}$.

**(d)** **Yes.** $E[YZ]=3+a_2$ and $\operatorname{Var}(Y)=4+a_2^2+(3+a_2)^2$, so $\rho^2=\frac{s}{1+s}$ with $s=g(a_2)^2$. This increases with $s$, so the same $a_2=\frac43$ maximizes it.`,
    [part("(a) mean under $H_+$, $a_1=1,a_2=2$", "5"), part("(a) variance, $a_1=1,a_2=2$", "8"), part("(c) $a_2$", "4/3"), part("(c) $P_e$ at the optimum", "0.000156", { tol: 0.03 }), yn("(d) same $a_2$?", "yes")]);
  add(4303, "f23", 3, 21, "Random walk start: MLE and MAP estimates of X₀", ["Classical Inference", "Bayesian Inference"],
    t`$X_t=X_{t-1}+S_t$. In (a) and (b), $S_t=+1$ w.p. $p$ and $-1$ w.p. $1-p$, independent.

**(a)** Given $X_2=2.5$, find the MLE of $X_0$ (all cases of $p$).
**(b)** With prior $X_0\sim N(0,1)$ and $X_2=2.5$, for which $p$ is the MAP estimate $X_0=0.5$?
**(c)** With $S_t\sim N(0,1)$ and prior $X_0\sim N(0,1)$, find the MAP estimate of $X_0$ given $X_2=2.5$.`,
    t`**(a)** $S_1+S_2\in\{2,0,-2\}$ with probabilities $p^2,2p(1-p),(1-p)^2$, so $X_0\in\{0.5,2.5,4.5\}$. $p^2>2p(1-p)\iff p>\frac23$ and $(1-p)^2>2p(1-p)\iff p<\frac13$. **MLE: 0.5 if $p>\frac23$, 2.5 if $\frac13<p<\frac23$, 4.5 if $p<\frac13$** (ties at the boundaries).

**(b)** Weigh by the prior: $\phi(0.5)p^2\ge\phi(2.5)2p(1-p)$ means $\frac p{1-p}\ge2e^{-3}$. The comparison with 4.5 is weaker ($\frac p{1-p}\ge e^{-5}$). So **$p\ge\frac{2}{e^3+2}\approx0.0906$**.

**(c)** $X_2=X_0+N(0,2)$; for jointly normal variables MAP = posterior mean: $\frac{1}{1+2}\cdot2.5=$ **$\frac56$**.`,
    [part("(a) MLE for $p=0.5$", "2.5"), part("(a) MLE for $p=0.9$", "0.5"), part("(a) boundary between 0.5 and 2.5", "2/3"), part("(b) smallest $p$", "2/(exp(3)+2)", { tol: 0.002 }), part("(c)", "5/6")]);
  add(4304, "f23", 4, 13, "Red Line riders: don't-cares, socialites, and the Fano factor", ["Random Sums", "Total Variance", "Binomial Distribution"],
    t`Riders come in pairs and go to Alewife or South Station.

**(a)** $n$ pairs of "don't-cares": each rider picks independently with probability $\frac12$. $A_i$ is the number from pair $i$ going to Alewife and $N_A$ the total. Find $p_{A_i}$, $E[N_A]$, $\operatorname{Var}(N_A)$, and the Fano factor $F=\frac{\operatorname{Var}}{E}$.
**(b)** $n$ pairs of "socialites": each pair picks together, w.p. $\frac12$. Same questions for $B_i$ and $N_B$.
**(c)** Now the number of pairs $N$ is random with known $E[N]$ and $\operatorname{Var}(N)$. Find the mean and variance of $N_A$ and $N_B$.
**(d)** Can the Fano factor tell the two hypotheses apart? How would daily counts over many days help?`,
    t`**(a)** $A_i\sim$ Bin(2, ½): $\frac14,\frac12,\frac14$. $N_A\sim$ Bin($2n$, ½): $E=n$, $\operatorname{Var}=\frac n2$, **$F=\frac12$**.

**(b)** $B_i=0$ or 2 w.p. ½ each: $E[B_i]=1$, $\operatorname{Var}(B_i)=1$. $E[N_B]=n$, $\operatorname{Var}(N_B)=n$, **$F=1$**.

**(c)** $E[N_A]=E[N_B]=E[N]$. $\operatorname{Var}(N_A)=\frac{E[N]}2+\operatorname{Var}(N)$ and $\operatorname{Var}(N_B)=E[N]+\operatorname{Var}(N)$.

**(d)** **Yes**: $F_A=\frac12+\frac{\operatorname{Var}(N)}{E[N]}$ and $F_B=1+\frac{\operatorname{Var}(N)}{E[N]}$ always differ by $\frac12$. (The posted solution writes the ratio upside down, $\frac{E[N]}{\operatorname{var}(N)}$; total variance gives $\frac{\operatorname{Var}(N)}{E[N]}$.) Daily counts give i.i.d. samples of $N_A$ or $N_B$; by the WLLN their sample mean and sample variance converge, so the estimated Fano factor converges to the true one and the error probability goes to 0.`,
    [part("(a) $p_{A_i}(1)$", "1/2"), part("(a) $\\operatorname{Var}(N_A)$, $n=10$", "5"), part("(a) $F$", "1/2"), part("(b) $\\operatorname{Var}(N_B)$, $n=10$", "10"), part("(b) $F$", "1"),
      part("(c) $\\operatorname{Var}(N_A)$, $E[N]=10$, $\\operatorname{Var}(N)=4$", "9"), part("(c) $\\operatorname{Var}(N_B)$, same", "14"), yn("(d) Can $F$ decide?", "yes")]);

  // ================================================================ Fall 2024 final (keys match the official solutions)
  add(4311, "f24", 1, 13, "A mailman's two days of deliveries", ["Iterated Expectations", "Total Variance", "Covariance", "Binomial Distribution"],
    t`Each package is delivered w.p. $p$, independently. Day 1: $N_1=4$ attempts and $W_1$ successes. Day 2: $N_2=N_1-W_1+2$ attempts and $W_2$ successes.

**(a)** Find the distribution of $N_2$. **(b)** Find $E[S]$ for $S=W_1+W_2$. **(c)** Find $\operatorname{Var}(W_2)$. **(d)** Find $\operatorname{Cov}(W_1,W_2)$.

Enter values for $p=\frac12$.`,
    t`**(a)** $N_2=6-W_1$ with $W_1\sim$ Bin(4, $p$): $P(N_2=6-k)=\binom4kp^k(1-p)^{4-k}$, $k=0..4$.

**(b)** $E[N_2]=6-4p$, so $E[S]=4p+p(6-4p)=$ **$10p-4p^2$** (= 4).

**(c)** $\operatorname{Var}(W_2)=E[N_2]p(1-p)+p^2\operatorname{Var}(N_2)=p(1-p)(6-4p+4p^2)$ (= $\frac54$).

**(d)** $\operatorname{Cov}(W_1,W_2)=\operatorname{Cov}(W_1,p(6-W_1))=-p\operatorname{Var}(W_1)=$ **$-4p^2(1-p)$** (= $-\frac12$). The posted solution gets $E[W_1W_2]=20p^2-12p^3$ and $E[W_1]E[W_2]=24p^2-16p^3$ but drops the minus sign in the last line. The sign is negative: more deliveries on day 1 leave fewer attempts on day 2.`,
    [part("(a) $P(N_2=4)$", "3/8"), part("(a) $P(N_2=2)$", "1/16"), part("(b) $E[S]$", "4"), part("(c) $\\operatorname{Var}(W_2)$", "5/4"), part("(d) $\\operatorname{Cov}(W_1,W_2)$", "-1/2")], { diff: "Medium" });
  add(4312, "f24", 2, 22, "Random versus non-random unknowns: plugging the ML estimate into LMS", ["Classical Inference", "Bayesian Inference", "Normal Distribution"],
    t`$Y=\theta+X+W$ with unknown constant $\theta$, $X\sim N(0,\sigma_X^2)$, $W\sim N(0,\sigma_W^2)$ independent.

**(a)** (i) Find $\hat\theta_{ML}(y)$. (ii) Plug it in ($Y=\hat\theta_{ML}+X+W$) and find the LMS estimate of $X$.
**(b)** Two days, the same $X$: $Y_i=\theta+X+W_i$ ($W_1,W_2$ i.i.d.). (i) Is $Y_1+Y_2$ a sufficient statistic? (ii) Find $\hat\theta_{ML}$ and the plug-in LMS estimate of $X$.
**(c)** Two days, different $X_1,X_2$ i.i.d.: $Y_i=\theta+X_i+W_i$. (i) Find $\hat\theta_{ML}$. (ii) Find the plug-in LMS estimate of $X_1$.

Enter values for $\sigma_X^2=2$, $\sigma_W^2=1$, $y=y_1=5$, $y_2=3$.`,
    t`**(a)** (i) $Y\sim N(\theta,\sigma_X^2+\sigma_W^2)$, maximized at **$\hat\theta=y$**. (ii) $\hat X=\frac{\sigma_X^2}{\sigma_X^2+\sigma_W^2}(y-\hat\theta)=$ **0**: $\theta$ explains the whole observation.

**(b)** (i) **Yes**: $Y_1-Y_2=W_1-W_2$ does not depend on $\theta$, and the likelihood depends on $\theta$ only through $y_1+y_2$. (ii) $\hat\theta=\frac{y_1+y_2}2$; then $Y_1-\hat\theta$ and $Y_2-\hat\theta$ are $\pm\frac{y_1-y_2}2$, whose average is 0, so **$\hat X=0$** again.

**(c)** (i) The $Y_i$ are i.i.d. $N(\theta,\sigma_X^2+\sigma_W^2)$: **$\hat\theta=\frac{y_1+y_2}2$**. (ii) $\hat X_1=\frac{\sigma_X^2}{\sigma_X^2+\sigma_W^2}\cdot\frac{y_1-y_2}2$ (= $\frac23$).`,
    [part("(a)(i) $\\hat\\theta$", "5"), part("(a)(ii) $\\hat X$", "0"), yn("(b)(i) sufficient?", "yes"), part("(b)(ii) $\\hat X$", "0"), part("(c)(i) $\\hat\\theta$", "4"), part("(c)(ii) $\\hat X_1$", "2/3")]);
  F.def("f24-chain", `<svg class="fig" viewBox="0 0 400 160" width="400" role="img">
    <defs><marker id="f24a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8Z" class="fill"/></marker></defs>
    <circle cx="50" cy="80" r="18" class="ln"/><circle cx="200" cy="80" r="18" class="ln"/><circle cx="350" cy="80" r="18" class="ln"/>
    <text x="50" y="85" text-anchor="middle">0</text><text x="200" y="85" text-anchor="middle">1</text><text x="350" y="85" text-anchor="middle">2</text>
    <g class="ln" marker-end="url(#f24a)"><path d="M62,66Q200,0 338,66"/><path d="M182,78Q125,62 68,76"/><path d="M216,70Q275,50 333,72"/><path d="M334,90Q275,108 216,90"/><path d="M338,94Q200,170 62,94"/></g>
    <text x="200" y="28" text-anchor="middle">1</text><text x="125" y="62" text-anchor="middle">1/2</text><text x="275" y="50" text-anchor="middle">1/2</text><text x="275" y="122" text-anchor="middle">1/2</text><text x="200" y="152" text-anchor="middle">1/2</text></svg>`);
  add(4313, "f24", 3, 19, "Sean's two umbrellas", ["Markov Chains", "Steady State"],
    t`Sean walks between his dorm and Stata and owns two umbrellas, both in the dorm at first. If it rains and an umbrella is where he is, he takes it; otherwise he carries none. Each trip has rain w.p. $p$, independently. What fraction of trips (in steady state) are in the rain without an umbrella?

**(a)** Build a Markov chain (state = umbrellas at his current location) and classify the states.

For (b)-(d) the exam gives the chain below (it is **not** the correct answer to (a)) and $p=\frac12$; you may use either chain.

@fig f24-chain

**(b)** Write the steady-state equations. **(c)** Solve them. **(d)** Find the fraction of trips in the rain without an umbrella.`,
    t`**(a)** From 0 he goes to the location with both: $0\to2$ w.p. 1. From 1: rain ($p$) $\to2$, no rain $\to1$. From 2: rain $\to1$, no rain $\to0$. All three states are recurrent (one aperiodic class).

With the correct chain and $p=\frac12$: $\pi_0=\frac{\pi_2}2$, $\pi_1=\pi_2$, so $\pi=(0.2,0.4,0.4)$. He gets wet when he is at state 0 and it rains: **$0.2\cdot\frac12=0.1$**.

**(b)-(c)** With the given chain: $\pi_0=\frac12\pi_1+\frac12\pi_2$, $\pi_1=\frac12\pi_2$, $\pi_2=\pi_0+\frac12\pi_1$, with sum 1. This gives $\pi=\left(\frac13,\frac29,\frac49\right)$.

**(d)** With the given chain: $\pi_0\cdot p=$ **$\frac16$** (the hint: the $0\to2$ transition is a trip without an umbrella; it rains on half of those).`,
    [part("Correct chain: $\\pi_0$", "0.2"), part("Correct chain: wet fraction", "0.1"), part("Given chain: $\\pi_0$", "1/3"), part("Given chain: $\\pi_2$", "4/9"), part("Given chain: wet fraction", "1/6")], { diff: "Medium" });
  add(4314, "f24", 4, 14, "Weighted laws of large numbers", ["Limit Theorems", "Convergence in Probability", "Chernoff Bounds"],
    t`$X_1,X_2,\dots$ are i.i.d. with mean 0 and finite variance, and $S_n=\frac{\sum_{k=1}^na_kX_k}{\sum_{k=1}^na_k}$ with $a_k\ge0$.

**(a)** $a_k=1$. Does $S_n$ converge in probability, and to what?
**(b)** $a_k=2^k$, $X_k$ standard normal. Show $P(S_n\ge\frac12)\ge\frac12P\left(X_n\ge\frac{2^n-1}{2^n-2}\right)$ for $n\ge2$.
**(c)** Same setting: does $S_n\to0$ in probability?
**(d)** $X_k$ uniform on $[-1,1]$ (so $E[e^{sX}]\le e^{s^2/2}$). Show $P(S_n\ge\epsilon)\le e^{-r_n\epsilon^2/2}$ with $r_n=\frac{(\sum a_k)^2}{\sum a_k^2}$, and so $P(|S_n|\ge\epsilon)\le2e^{-r_n\epsilon^2/2}$.
**(e)** $a_k=k$, $X_k$ uniform on $[-1,1]$: does $S_n\to0$ in probability?`,
    t`**(a)** **Yes, to 0** (the WLLN).

**(b)** $S_n=\frac{2^nX_n+R}{2^{n+1}-2}$, where $R=\sum_{k<n}2^kX_k$ is symmetric and independent of $X_n$, so $P(R\ge0)=\frac12$. On $\{X_n\ge\frac{2^n-1}{2^n-2}\}\cap\{R\ge0\}$, $S_n\ge\frac{2^n}{2^{n+1}-2}\cdot\frac{2^n-1}{2^n-2}\ge\frac12$.

**(c)** **No**: the bound tends to $\frac12P(X\ge1)=\frac12Q(1)\approx0.079>0$. The last term carries about half the weight, so it never averages out.

**(d)** Chernoff: $P(S_n\ge\epsilon)\le e^{-s\epsilon\sum a_k}\prod E[e^{sa_kX_k}]\le\exp\left(-s\epsilon\sum a_k+\frac{s^2}2\sum a_k^2\right)$. The best $s=\frac{\epsilon\sum a_k}{\sum a_k^2}$ gives $e^{-r_n\epsilon^2/2}$. The same bound holds for $-S_n$ by symmetry.

**(e)** $r_n=\frac{(n(n+1)/2)^2}{n(n+1)(2n+1)/6}=\frac{3n(n+1)}{2(2n+1)}\to\infty$, so **yes**.`,
    [part("(a) limit", "0"), yn("(c) $S_n\\to0$?", "no"), part("(c) limit of the lower bound", "0.0793", { tol: 0.01 }), part("(e) $r_3$", "18/7"), yn("(e) $S_n\\to0$?", "yes")]);

  // ---------------------------------------------------------------- Markov chains III (L20)
  F.def("r19-robot", `<svg class="fig" viewBox="0 0 420 175" width="420" role="img">
    <defs><marker id="r19a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" class="fill"/></marker></defs>
    <circle cx="70" cy="80" r="22" class="ln"/><text x="64" y="86">L</text><circle cx="170" cy="80" r="22" class="ln"/><text x="164" y="86">B</text>
    <circle cx="270" cy="80" r="22" class="ln"/><text x="264" y="86">A</text><circle cx="370" cy="80" r="22" class="ln"/><text x="364" y="86">R</text>
    <path d="M148,80L94,80" class="ln" marker-end="url(#r19a)"/><text x="112" y="74">5/8</text>
    <path d="M190,70Q220,52 250,70" class="ln" marker-end="url(#r19a)"/><text x="210" y="52">1/4</text>
    <path d="M250,90Q220,108 190,90" class="ln" marker-end="url(#r19a)"/><text x="210" y="120">1/3</text>
    <path d="M292,80L346,80" class="ln" marker-end="url(#r19a)"/><text x="308" y="74">1/6</text>
    <path d="M178,102Q265,185 352,96" class="ln" marker-end="url(#r19a)"/><text x="258" y="168">1/8</text>
    <path d="M258,60Q270,20 284,60" class="ln" marker-end="url(#r19a)"/><text x="262" y="22">1/2</text>
    <path d="M58,60Q70,20 84,60" class="ln" marker-end="url(#r19a)"/><text x="66" y="22">1</text>
    <path d="M358,60Q370,20 384,60" class="ln" marker-end="url(#r19a)"/><text x="366" y="22">1</text></svg>`);

  add(4151, "r19", 1, 20, "The absent-minded professor's two umbrellas", ["Markov Chains", "Steady State"],
    t`A professor has two umbrellas that she uses when commuting from home to office and back. If it rains and an umbrella is available where she is, she takes it. If it is not raining, she always forgets to take an umbrella. It rains with probability $p$ on each commute, independently. What is the steady-state probability that she gets drenched during a commute? (Textbook Example 7.6.)`,
    t`Let the state be the number of umbrellas at her current location: 0, 1, or 2. From 0 she moves to a place with 2 umbrellas (prob. 1). From 2: the other place has 0 umbrellas; if it rains she carries one there, so $2\to1$ w.p. $p$ and $2\to0$ w.p. $1-p$. From 1: $1\to2$ w.p. $p$ (she carries it), $1\to1$ w.p. $1-p$.

Balance: $\pi_0=(1-p)\pi_2$, $\pi_2=\pi_0+p\pi_1$, so $\pi_1=\pi_2$. Normalizing gives $\pi_0=\frac{1-p}{3-p}$, $\pi_1=\pi_2=\frac1{3-p}$.

She is drenched when she has no umbrella and it rains: **$P=p\,\pi_0=\frac{p(1-p)}{3-p}$**. For $p=0.2$: $\frac{0.16}{2.8}=\frac2{35}$.`,
    [part("$\\pi_0$ for $p=0.2$", "0.8/2.8"), part("$P(\\text{drenched})$ for $p=0.2$", "2/35")], { diff: "Medium" });

  add(4152, "r19", 2, 20, "A packet buffer of capacity m: birth–death steady state", ["Markov Chains", "Steady State", "Birth-Death"],
    t`Packets arrive at a network node, are stored in a buffer, and are then sent. The buffer holds at most $m$ packets; when it is full, new packets are discarded. In each small time period exactly one of these occurs:

- one new packet arrives, with probability $b>0$;
- one stored packet finishes transmission, with probability $d>0$ if there is at least one packet, and 0 otherwise;
- nothing changes, with probability $1-b-d$ if there is at least one packet, and $1-b$ otherwise.

Find the steady-state probabilities of the number of packets. Then evaluate them for $b=0.1$, $d=0.2$, $m=3$. (Textbook Example 7.9.)`,
    t`This is a birth–death chain on $0,\dots,m$. The local balance equations across each cut give $\pi_ib=\pi_{i+1}d$, so $\pi_i=\rho^i\pi_0$ with $\rho=b/d$. Normalization:
$$\pi_0=\frac1{1+\rho+\dots+\rho^m}=\frac{1-\rho}{1-\rho^{m+1}}\ (\rho\ne1),\qquad \pi_i=\frac1{m+1}\ (\rho=1).$$
For $b=0.1$, $d=0.2$: $\rho=\frac12$, $\pi_0=\frac{1/2}{1-1/16}=\frac8{15}$, $\pi_1=\frac4{15}$, $\pi_2=\frac2{15}$, $\pi_3=\frac1{15}$.`,
    [part("$\\pi_0$", "8/15"), part("$\\pi_3$ (the buffer is full)", "1/15")], { diff: "Medium" });

  add(4153, "r19", 3, 20, "A robot with two exits: absorption probabilities and times", ["Markov Chains", "Absorption"],
    t`A robot moves between rooms A and B and stops when it reaches exit L or exit R. The diagram gives the one-step transition probabilities; staying in a room for one step counts as a step.

@fig r19-robot

**(a)** For each starting room, find the probability that the robot reaches R before L.

**(b)** Combine L and R into one absorbing state E. Find the expected number of steps until the robot reaches an exit, from each starting room.`,
    t`From either room the chance of exiting on the next step is at least $\frac16$, so the robot exits with probability 1 and the exit time has a finite mean.

**(a)** With $a_L=0$, $a_R=1$: $a_A=\frac12a_A+\frac13a_B+\frac16$ and $a_B=\frac14a_A+\frac18$. Substituting, $\frac5{12}a_A=\frac5{24}$, so **$a_A=\frac12$** and **$a_B=\frac14$**.

**(b)** From B the robot moves to E w.p. $\frac58+\frac18=\frac34$. With $t_E=0$: $t_A=1+\frac12t_A+\frac13t_B$, $t_B=1+\frac14t_A$. Substituting, $\frac5{12}t_A=\frac43$, so **$t_A=\frac{16}5$** and **$t_B=\frac95$**.`,
    [part("(a) $a_A$", "1/2"), part("(a) $a_B$", "1/4"), part("(b) $t_A$", "16/5"), part("(b) $t_B$", "9/5")], { diff: "Medium" });

  add(4250, "l20", "", 20, "Two-state chain: joint probabilities far in the future", ["Markov Chains", "Steady State"],
    t`A chain has states 1 and 2 with $p_{11}=0.5$, $p_{12}=0.5$, $p_{21}=0.2$, $p_{22}=0.8$. Its steady-state probabilities are $\pi_1=\frac27$, $\pi_2=\frac57$. The process starts at state 1. Find, to a very good approximation,

**(a)** $P(X_1=1,\ X_{100}=1\mid X_0=1)$;

**(b)** $P(X_{100}=1,\ X_{101}=2\mid X_0=1)$.`,
    t`**(a)** $P(X_1=1\mid X_0=1)\,r_{11}(99)=p_{11}\,r_{11}(99)\approx0.5\cdot\frac27=\frac17$.

**(b)** $r_{11}(100)\,p_{12}\approx\frac27\cdot0.5=\frac17$. This is the long-run frequency of $1\to2$ transitions, $\pi_1p_{12}$.`,
    [part("(a)", "1/7", { tol: 0.001 }), part("(b)", "1/7", { tol: 0.001 })], { diff: "Easy", title: "Two-state chain: joint probabilities far in the future (L20 example)", source: "Fall 2026 Lecture 20 slides, example" });

  add(4251, "l22", "", 21, "LMS versus linear LMS: uniform prior, uniform noise", ["LMS Estimation", "Linear LMS", "Bayesian Inference"],
    t`$\Theta$ is uniform on $[4,10]$, $U$ is uniform on $[-1,1]$, independent, and $X=\Theta+U$. The LMS estimator is the midpoint of the conditional range: $\frac{X+5}2$ on $[3,5]$, $X$ on $[5,9]$, $\frac{X+9}2$ on $[9,11]$.

**(a)** Find the linear LMS estimator $\hat\Theta_L=aX+b$.
**(b)** Find its mean squared error.
**(c)** Find the mean squared error of the LMS estimator, $E[\operatorname{var}(\Theta\mid X)]$.`,
    t`**(a)** $E[\Theta]=E[X]=7$, $\operatorname{var}(\Theta)=\frac{6^2}{12}=3$, $\operatorname{var}(U)=\frac13$, so $\operatorname{var}(X)=\frac{10}3$ and $\operatorname{cov}(\Theta,X)=\operatorname{var}(\Theta)=3$. So $a=\frac{3}{10/3}=$ **$\frac9{10}$** and $\hat\Theta_L=7+\frac9{10}(X-7)$, so $b=\frac7{10}$.

**(b)** $\rho^2=\frac{\operatorname{cov}^2}{\operatorname{var}(\Theta)\operatorname{var}(X)}=\frac{9}{10}$, so MSE $=(1-\rho^2)\operatorname{var}(\Theta)=$ **$\frac3{10}$**.

**(c)** On $[5,9]$, $f_X=\frac16$ and $\Theta\mid X$ is uniform with width 2, so $\operatorname{var}=\frac13$: this part contributes $4\cdot\frac16\cdot\frac13=\frac29$. On $[3,5]$, $f_X(x)=\frac{x-3}{12}$ and the width is $x-3$: $\int_3^5\frac{(x-3)^3}{144}dx=\frac1{36}$. The edge $[9,11]$ gives the same. Total **$\frac29+\frac1{18}=\frac5{18}\approx0.278$**, a little below the linear $0.3$.`,
    [part("(a) $a$", "9/10"), part("(a) $b$", "7/10"), part("(b) linear LMS MSE", "3/10"), part("(c) LMS MSE", "5/18")],
    { diff: "Medium", title: "LMS versus linear LMS: uniform prior, uniform noise (L22 example)", source: "Fall 2026 Lecture 22 slides, example (part (c) worked out here; checked by simulation)" });

  add(4252, "l23", "", 21, "Linear normal model: estimate and mean squared error", ["Bayesian Inference", "Normal Distribution", "LMS Estimation"],
    t`$X_i=\Theta+W_i$ for $i=1,\dots,n$, with $\Theta\sim N(x_0,\sigma_0^2)$ and $W_i\sim N(0,\sigma_i^2)$, all independent.

**(a)** $n=1$, $x_0=0$, $\sigma_0^2=\sigma_1^2=1$. Find the MAP (= LMS) estimate for $X=x$ and its conditional mean squared error.
**(b)** All variances equal $\sigma^2$. Find the mean squared error.
**(c)** $x_0=0$, $\sigma_0^2=4$, $n=2$, $\sigma_1^2=1$, $\sigma_2^2=4$, $x_1=2$, $x_2=6$. Find the estimate and its mean squared error.`,
    t`The posterior is normal, so MAP = LMS = the precision-weighted average
$$\hat\theta=\frac{\sum_{i=0}^n x_i/\sigma_i^2}{\sum_{i=0}^n1/\sigma_i^2},\qquad \text{MSE}=\Big(\sum_{i=0}^n\frac1{\sigma_i^2}\Big)^{-1}.$$
The MSE does not depend on $x$.

**(a)** $\hat\theta=\frac x2$ and MSE **$\frac12$**.

**(b)** $\left(\frac{n+1}{\sigma^2}\right)^{-1}=$ **$\frac{\sigma^2}{n+1}$**.

**(c)** Precisions $\frac14,1,\frac14$ sum to $\frac32$. $\hat\theta=\frac{0+2+\frac64}{3/2}=$ **$\frac73$** and MSE **$\frac23$**.`,
    [part("(a) estimate for $x=3$", "3/2"), part("(a) MSE", "1/2"), part("(b) MSE for $\\sigma^2=6$, $n=2$", "2"), part("(c) estimate", "7/3"), part("(c) MSE", "2/3")],
    { diff: "Easy", title: "Linear normal model: estimate and mean squared error (L23 example)", source: "Fall 2026 Lecture 23 slides (linear models), example; (c) added here" });

  // ---------------------------------------------------------------- Bayesian inference (L21)
  add(4154, "r21", 1, 21, "Common mean of normal observations: posterior and MAP", ["Bayesian Inference", "Normal Distribution"],
    t`Given $\Theta=\theta$, the observations $X_1,\dots,X_n$ are independent normal with mean $\theta$ and known variances $\sigma_1^2,\dots,\sigma_n^2$. The prior is $\Theta\sim N(x_0,\sigma_0^2)$. Given $X=(x_1,\dots,x_n)$, find **(a)** the posterior PDF of $\Theta$ and **(b)** the MAP estimate. Evaluate for $x_0=0$, $\sigma_0^2=1$, $n=2$, $\sigma_1^2=1$, $\sigma_2^2=2$, $x_1=3$, $x_2=6$. (Textbook Example 8.3.)`,
    t`The posterior is proportional to $\exp\left(-\sum_{i=0}^n\frac{(\theta-x_i)^2}{2\sigma_i^2}\right)$, a quadratic in $\theta$ in the exponent, so it is **normal** with
$$m=\frac{\sum_{i=0}^n x_i/\sigma_i^2}{\sum_{i=0}^n1/\sigma_i^2},\qquad v=\frac1{\sum_{i=0}^n1/\sigma_i^2}.$$
**(b)** A normal PDF peaks at its mean, so $\hat\theta_{\text{MAP}}=m$ (this is also the LMS estimate).

Numbers: $\sum1/\sigma_i^2=1+1+\frac12=\frac52$; $\sum x_i/\sigma_i^2=0+3+3=6$. So $m=\frac{12}5=2.4$, $v=\frac25$.`,
    [part("Posterior mean (= MAP)", "12/5"), part("Posterior variance", "2/5")], { diff: "Medium" });

  add(4155, "r21", 2, 21, "Signal detection and the matched filter", ["Hypothesis Testing", "Bayesian Inference", "Normal Distribution"],
    t`A transmitter sends message $\Theta=1$ or $\Theta=2$, each with probability $\frac12$, as a signal $S=(a_1,\dots,a_n)$ or $(b_1,\dots,b_n)$ with equal energy $\sum a_i^2=\sum b_i^2$. The receiver observes $X_i=S_i+W_i$ with $W_i$ i.i.d. standard normal. Given $(x_1,\dots,x_n)$, which message was most likely sent? Apply the rule with $a=(1,1,-1)$, $b=(1,-1,1)$, $x=(0.5,\,1.2,\,-0.3)$. (Textbook Example 8.10.)`,
    t`MAP with equal priors compares the likelihoods: choose 1 if $\sum(x_i-a_i)^2<\sum(x_i-b_i)^2$. Expanding and using equal energies, this is
$$\text{choose }\Theta=1\iff\sum_i a_ix_i>\sum_i b_ix_i.$$
The receiver correlates $x$ with each candidate signal (a **matched filter**) and picks the larger.

Numbers: $\sum a_ix_i=0.5+1.2+0.3=2.0$ and $\sum b_ix_i=0.5-1.2-0.3=-1.0$, so choose **message 1**.`,
    [part("$\\sum a_ix_i$", "2"), part("$\\sum b_ix_i$", "-1"), part("Chosen message (1 or 2)", "1")], { diff: "Medium" });

  add(4156, "r21", 3, 21, "LMS estimate from a uniform observation with uniform noise", ["Bayesian Inference", "LMS Estimation"],
    t`$\Theta$ is uniform on $[4,10]$ and we observe $X=\Theta+W$, where $W$ is uniform on $[-1,1]$ and independent of $\Theta$. Find the LMS estimator $E[\Theta\mid X=x]$. (Textbook Example 8.11.)`,
    t`The joint PDF is constant on the parallelogram $4\le\theta\le10$, $\theta-1\le x\le\theta+1$. Given $X=x$, $\Theta$ is uniform on $[\max(4,x-1),\ \min(10,x+1)]$, so the LMS estimate is the midpoint:
$$E[\Theta\mid X=x]=\begin{cases}\frac{x+5}2,&3\le x\le5,\\ x,&5\le x\le9,\\ \frac{x+9}2,&9\le x\le11.\end{cases}$$`,
    [part("$x=4.5$", "4.75"), part("$x=7$", "7"), part("$x=10.5$", "9.75")], { diff: "Medium" });

  // ---------------------------------------------------------------- LMS and linear LMS (L21-L22)
  add(4157, "r22", 1, 21, "Linear LMS estimate of a coin's bias", ["Linear LMS", "Bayesian Inference"],
    t`The probability of heads of a coin is $\Theta$, uniform on $[0,1]$. Given $\Theta=\theta$, the coin is tossed $n$ times independently and $X$ is the number of heads. Find the linear LMS estimator of $\Theta$ based on $X$. (Textbook Example 8.16.)`,
    t`$\hat\Theta_L=E[\Theta]+\frac{\text{cov}(\Theta,X)}{\text{var}(X)}(X-E[X])$.

- $E[\Theta]=\frac12$, $E[X]=\frac n2$, $\text{var}(\Theta)=\frac1{12}$.
- $\text{cov}(\Theta,X)=E[\Theta X]-E[\Theta]E[X]=nE[\Theta^2]-\frac n4=\frac n3-\frac n4=\frac n{12}$.
- $\text{var}(X)=E[\text{var}(X\mid\Theta)]+\text{var}(E[X\mid\Theta])=nE[\Theta(1-\Theta)]+\frac{n^2}{12}=\frac n6+\frac{n^2}{12}=\frac{n(n+2)}{12}$.

So $\hat\Theta_L=\frac12+\frac1{n+2}\left(X-\frac n2\right)=$ **$\frac{X+1}{n+2}$** (here it equals the LMS estimate).`,
    [part("$n=10$, $X=7$", "2/3")], { diff: "Medium" });

  add(4158, "r22", 2, 21, "LMS estimate of a normal mean and its mean squared error", ["LMS Estimation", "Bayesian Inference", "Normal Distribution"],
    t`$X_i=\Theta+W_i$ for $i=1,\dots,n$, with $\Theta,W_1,\dots,W_n$ independent normal, $\Theta\sim N(x_0,\sigma_0^2)$, $W_i\sim N(0,\sigma_i^2)$. Find the LMS estimator of $\Theta$ and its mean squared error. Evaluate the MSE for $\sigma_0^2=1$, $n=2$, $\sigma_1^2=1$, $\sigma_2^2=2$, and for $\sigma_0^2=\sigma_1^2=\dots=\sigma_n^2=\sigma^2$ with $n=9$.`,
    t`The posterior is normal (Recitation 21 P1), so the LMS estimator is its mean, $\hat\Theta=\frac{\sum_{i=0}^nX_i/\sigma_i^2}{\sum_{i=0}^n1/\sigma_i^2}$ (with $X_0=x_0$). The posterior variance does not depend on the observed values, so the MSE equals it:
$$\text{MSE}=\frac1{\sum_{i=0}^n1/\sigma_i^2}.$$
Numbers: $\frac1{5/2}=\frac25$; with equal variances, $\frac{\sigma^2}{n+1}=\frac{\sigma^2}{10}$.`,
    [part("MSE, first case", "2/5"), part("MSE with equal variances, $n=9$, as a multiple of $\\sigma^2$", "1/10")], { diff: "Medium" });

  add(4159, "r22", 3, 21, "E[Y₁ | Y] = Y/n, and estimators by splitting into sums", ["LMS Estimation", "Normal Distribution", "Poisson Distribution"],
    t`**(a)** Let $Y_1,\dots,Y_n$ be i.i.d. and $Y=Y_1+\dots+Y_n$. Show that $E[Y_1\mid Y]=Y/n$.

**(b)** $\Theta$ and $W$ are independent zero-mean normals with integer variances $k$ and $m$. Use (a) to find $E[\Theta\mid\Theta+W]$.

**(c)** Repeat (b) when $\Theta$ and $W$ are independent Poisson with integer means $\lambda$ and $\mu$. (Textbook Exercise 8.13; also PS10 P4.)`,
    t`**(a)** By symmetry $E[Y_1\mid Y]=\dots=E[Y_n\mid Y]$; they add to $E[Y\mid Y]=Y$, so each is $Y/n$.

**(b)** Write $\Theta=Z_1+\dots+Z_k$ and $W=Z_{k+1}+\dots+Z_{k+m}$ with $Z_i$ i.i.d. $N(0,1)$. Then $E[Z_i\mid\Theta+W]=\frac{\Theta+W}{k+m}$, so **$E[\Theta\mid\Theta+W]=\frac k{k+m}(\Theta+W)$**, the same as the normal formula $\frac{\sigma_\Theta^2}{\sigma_\Theta^2+\sigma_W^2}x$.

**(c)** Same argument with $Z_i$ i.i.d. Poisson(1): **$E[\Theta\mid\Theta+W]=\frac\lambda{\lambda+\mu}(\Theta+W)$**.`,
    [part("(b) $k=2$, $m=3$, $\\Theta+W=5$", "2"), part("(c) $\\lambda=1$, $\\mu=4$, $\\Theta+W=10$", "2")], { diff: "Medium" });

  // ---------------------------------------------------------------- Recitation 23 (L22-L23)
  add(4160, "r23", 1, 22, "Can a noise-only observation help?", ["LMS Estimation", "Linear LMS", "Normal Distribution"],
    t`$\Theta$, $W$, $V$ are independent standard normal. We observe $X=\Theta+W$ and $Y=W+V$: $X$ measures $\Theta$, and $Y$ is a noisy measurement of the disturbance $W$.

**(a)** Show that $f_{\Theta\mid X,Y}(\theta\mid x,y)\propto\exp(-Q(\theta;x,y))$ with $Q$ a strictly convex quadratic in $\theta$, so the posterior is normal.

**(b)** Find the MAP, LMS, and LLMS estimators.

**(c)** Find the minimum MSE using $(X,Y)$ and compare it with the minimum MSE using only $X$.`,
    t`**(a)** Integrate out $W$: $f(\theta,x,y)=\int\phi(\theta)\phi(w)\phi(x-\theta-w)\phi(y-w)\,dw$. Every factor is the exponential of a quadratic, and integrating a Gaussian in $w$ leaves the exponential of a quadratic in $(\theta,x,y)$; the coefficient of $\theta^2$ is positive. So the posterior is normal.

**(b)** $(\Theta,X,Y)$ is jointly normal with zero means, so MAP = LMS = LLMS $=\Sigma_{\Theta Z}\Sigma_{ZZ}^{-1}Z$ with $Z=(X,Y)$: $\text{var}X=\text{var}Y=2$, $\text{cov}(X,Y)=1$, $\text{cov}(\Theta,X)=1$, $\text{cov}(\Theta,Y)=0$. $\Sigma_{ZZ}^{-1}=\frac13\begin{pmatrix}2&-1\\-1&2\end{pmatrix}$, so
$$\hat\Theta=\frac{2X-Y}3.$$
**(c)** $\text{MSE}=1-(1,0)\Sigma_{ZZ}^{-1}(1,0)^T=1-\frac23=\frac13$. With $X$ alone, $\hat\Theta=X/2$ and $\text{MSE}=\frac12$. $Y$ carries no information about $\Theta$ by itself, but it estimates part of the noise in $X$, which is then subtracted.

Note: $X$ and $Y$ are not conditionally independent given $\Theta$ (they share $W$), so the likelihood is $f_{X\mid\Theta}\,f_{Y\mid X,\Theta}$. The MSE drops by $\frac16$, a one-third reduction.`,
    [part("Coefficient of $X$", "2/3"), part("Coefficient of $Y$", "-1/3"), part("Estimate for $x=3$, $y=1$", "5/3"), part("MSE using $(X,Y)$", "1/3"), part("MSE using $X$ only", "1/2")]);

  add(4161, "r23", 2, 22, "Confidence interval with a shared random offset", ["Classical Inference", "Confidence Intervals"],
    t`$\theta$ is an unknown constant. We observe $X_i=\theta+U+W_i$, $i=1,\dots,n$, with $U\sim N(0,\tau^2)$ and $W_i$ i.i.d. $N(0,v)$, all independent; $v,\tau^2>0$ are known. The **same** $U$ appears in every observation. Build a 95% confidence interval for $\theta$ from the sample mean $\bar X_n$. Find its length and the limit of the length as $n\to\infty$.`,
    t`$\bar X_n=\theta+U+\bar W_n$ is normal with mean $\theta$ and variance $\tau^2+\frac vn$ (the common $U$ does not average out). So
$$\left[\bar X_n-1.96\sqrt{\tau^2+\tfrac vn},\ \bar X_n+1.96\sqrt{\tau^2+\tfrac vn}\right],\qquad \text{length }3.92\sqrt{\tau^2+\tfrac vn}\ \to\ 3.92\,\tau.$$
More data cannot remove the shared offset, so the interval does not shrink to zero.`,
    [part("Length for $\\tau^2=1$, $v=4$, $n=16$", "3.92*sqrt(1.25)", { tol: 0.002 }), part("Limit of the length for $\\tau^2=1$", "3.92", { tol: 0.002 })]);

  add(4162, "r23", 3, 22, "MLE of an exponential rate", ["Classical Inference", "Maximum Likelihood"],
    t`Interarrival times $X_1,\dots,X_n$ are i.i.d. exponential with unknown rate $\theta$. Find the ML estimate of $\theta$ from $x_1,\dots,x_n$. (Textbook Example 9.3.)`,
    t`$\log f=n\log\theta-\theta\sum x_i$. Setting the derivative $\frac n\theta-\sum x_i$ to zero gives **$\hat\theta_{\text{ML}}=\frac n{\sum_ix_i}=\frac1{\bar x}$**: the reciprocal of the average interarrival time.`,
    [part("$x=(1,\\,2,\\,0.5,\\,0.5)$", "1")], { diff: "Easy" });

  // ---------------------------------------------------------------- Problem Set 10 (never due)
  add(4241, "ps10", 1, 21, "Signal plus i.i.d. noise: LMS by symmetry", ["LMS Estimation"],
    t`We receive $Y=X+W$, where $X$ and $W$ are i.i.d. Find the LMS estimate $\hat x$ of $X$ given $Y=y$.`,
    t`By symmetry $E[X\mid Y]=E[W\mid Y]$, and $E[X\mid Y]+E[W\mid Y]=E[Y\mid Y]=Y$. So **$\hat x=y/2$**, whatever the common distribution.`,
    [part("$y=3$", "3/2")], { diff: "Easy" });

  add(4242, "ps10", 2, 21, "A coin-minting machine with prior 2(1 − θ)", ["Bayesian Inference", "Beta Distribution", "MAP Estimation"],
    t`A machine makes coins whose probability of heads $\Theta$ has PDF $f_\Theta(\theta)=2(1-\theta)$ on $[0,1]$. One coin is tossed repeatedly, independently.

**(a)** $P(\text{first toss is heads})$. **(b)** The conditional PDF of $\Theta$ given heads on the first toss. **(c)** The conditional probability of heads on the second toss given heads on the first. **(d)** The first $n$ tosses gave $k$ heads: find the MAP estimate of $\Theta$. (Hint: $\int_0^1\theta^{\alpha-1}(1-\theta)^{\beta-1}d\theta=\frac{(\alpha-1)!(\beta-1)!}{(\alpha+\beta-1)!}$.)`,
    t`**(a)** $\int_0^12\theta(1-\theta)\,d\theta=\frac13$.

**(b)** $f_{\Theta\mid A}(\theta)=\frac{\theta\cdot2(1-\theta)}{1/3}=6\theta(1-\theta)$ on $[0,1]$.

**(c)** $\int_0^1\theta\cdot6\theta(1-\theta)\,d\theta=\frac12$.

**(d)** The posterior is $\propto\theta^k(1-\theta)^{n-k+1}$. Setting $\frac k\theta-\frac{n-k+1}{1-\theta}=0$ gives **$\hat\theta_{\text{MAP}}=\frac k{n+1}$**.`,
    [part("(a)", "1/3"), part("(b) posterior density at $\\theta=1/2$", "3/2"), part("(c)", "1/2"), part("(d) $n=10$, $k=4$", "4/11")], { diff: "Medium" });

  add(4243, "ps10", 3, 21, "Particle counts with a gamma prior", ["Bayesian Inference", "Poisson Distribution", "Conjugate Priors"],
    t`The number of particles in one hour is $X$, Poisson with rate $\Theta$: $p_{X\mid\Theta}(x\mid\theta)=e^{-\theta}\theta^x/x!$. The prior is $f_\Theta(\theta;\alpha,\beta)=\theta^\alpha e^{-\beta\theta}/C(\alpha,\beta)$ for $\theta>0$, with $E[\Theta]=\frac{\alpha+1}\beta$ and $\text{var}(\Theta)=\frac{\alpha+1}{\beta^2}$.

**(a)** Find $\alpha',\beta'$ with $f_{\Theta\mid X}(\theta\mid x)=f_\Theta(\theta;\alpha',\beta')$.

**(b)** No particles were seen in the first hour. Given $\Theta$, the hours are i.i.d. What is the probability of exactly one particle in the second hour? (Use $\frac{C(\alpha+1,\beta)}{C(\alpha,\beta)}=\frac{\alpha+1}\beta$ and $\frac{C(\alpha,\beta+1)}{C(\alpha,\beta)}=\left(\frac\beta{\beta+1}\right)^{\alpha+1}$.)

**(c)** Find $\hat\theta_{\text{LMS}}$ given $X=x$ and its conditional MSE.`,
    t`**(a)** Posterior $\propto\theta^{\alpha+x}e^{-(\beta+1)\theta}$: **$\alpha'=\alpha+x$, $\beta'=\beta+1$**.

**(b)** $p_{X'\mid X}(x'\mid x)=\frac{C(\alpha+x+x',\beta+2)}{x'!\,C(\alpha+x,\beta+1)}$, so
$$p_{X'\mid X}(1\mid0)=\frac{C(\alpha+1,\beta+2)}{C(\alpha,\beta+1)}=\frac{(\alpha+1)(\beta+1)^{\alpha+1}}{(\beta+2)^{\alpha+2}}.$$
**(c)** The posterior is gamma$(\alpha+x,\beta+1)$, so $\hat\theta_{\text{LMS}}=\frac{\alpha+x+1}{\beta+1}$ and the conditional MSE is the posterior variance $\frac{\alpha+x+1}{(\beta+1)^2}$.`,
    [part("(b) $\\alpha=2$, $\\beta=1$", "8/27"), part("(c) $\\hat\\theta_{\\text{LMS}}$ for $\\alpha=2$, $\\beta=1$, $x=3$", "3"), part("(c) conditional MSE, same values", "3/2")]);

  add(4244, "ps10", 5, 21, "k coins with a common uniform bias: geometric tosses", ["Bayesian Inference", "Geometric Distribution", "MAP Estimation"],
    t`$k$ coins share a probability of heads $q$, the value of $Q\sim$ uniform$[0,1]$; given $Q=q$, all tosses are independent. $T_i$ is the number of tosses of coin $i$ until its first heads (inclusive). Use $\int_0^1q^k(1-q)^m\,dq=\frac{k!\,m!}{(k+m+1)!}$.

**(a)** Find the PMF of $T_1$. **(b)** Find the LMS estimate of $Q$ given $T_1=t$. **(c)** Find the MAP estimate of $Q$ given $T_1=t_1,\dots,T_k=t_k$.`,
    t`**(a)** $p_{T_1}(t)=\int_0^1(1-q)^{t-1}q\,dq=\frac{1}{t(t+1)}$, $t=1,2,\dots$

**(b)** $E[Q\mid T_1=t]=t(t+1)\int_0^1q^2(1-q)^{t-1}dq=\frac{2t(t+1)(t-1)!}{(t+2)!}=\frac2{t+2}$.

**(c)** Posterior $\propto q^k(1-q)^{\sum t_i-k}$. The derivative is zero at **$\hat q=\frac k{\sum_it_i}$**.`,
    [part("(a) $p_{T_1}(3)$", "1/12"), part("(b) $t=3$", "2/5"), part("(c) $k=3$, $t=(2,4,6)$", "1/4")], { diff: "Medium" });

  add(4245, "ps10", 6, 22, "MLE of a coin's bias from the number of tosses to l heads", ["Classical Inference", "Maximum Likelihood", "Pascal Distribution"],
    t`A coin with unknown bias $\theta$ is tossed until $l>0$ heads appear ($l$ fixed in advance). $N$ is the number of tosses. Find the MLE of $\theta$ given $N=n$.`,
    t`$P_\theta(N=n)=\binom{n-1}{l-1}\theta^l(1-\theta)^{n-l}$ (the last toss is the $l$-th head). Setting the derivative of $l\log\theta+(n-l)\log(1-\theta)$ to zero gives **$\hat\theta=\frac ln$**, the fraction of heads.`,
    [part("$l=3$, $n=12$", "1/4")], { diff: "Easy" });

  for (const p of P) for (const q of p.parts) if (!q.accept && q.tol === undefined && Number.isInteger(root.Expr.evaluate(q.answer))) q.tol = 0;
  root.PROBLEMS = (root.PROBLEMS || []).concat(P);
})(typeof window !== "undefined" ? window : globalThis);
