// Course structure for MIT 6.3000 Signal Processing, Fall 2026.
// Lecture titles and order follow the Fall 2026 calendar on sigproc.mit.edu/fall26.
// Quiz 2 (Tue Nov 10) covered L1-L13 here. The final (Mon Dec 14) covers everything: L1-L22 here,
// with L14-L22 the post-Quiz 2 lectures (STFT, speech, FFT, 2D Fourier transforms, image filtering,
// DCT and JPEG, MRI, synthetic aperture optics).
// Load this file after course.js.
(function (root) {
  root.addCourse({
    code: "6.3000",
    name: "Signal Processing",
    term: "Fall 2026",
    source: "https://sigproc.mit.edu/fall26",
    blurb: `Problems sorted by lecture. Lecture titles follow the
      <a class="link" href="https://sigproc.mit.edu/fall26" target="_blank" rel="noopener">Fall 2026 course site</a>.
      <b>The final exam (Mon Dec 14, 1:30-4:30pm, DuPont Gym) covers all lectures, recitations, and homework</b>;
      you may bring three handwritten 8.5"×11" sheets (six sides). The past finals are timed 3-hour exams below.
      Quiz 2 (Nov 10) covered everything up to Oct 29 and Homework 8.
      Conventions follow 6.3000: Fourier series and DFT analysis equations carry the 1/T or 1/N factor;
      ω is CT angular frequency (rad/s) and Ω is DT angular frequency (rad/sample).
      Answers can be expressions such as <code>pi/4</code>, <code>sqrt(2)/2</code>, or <code>1/(1-0.5)</code>.`,
    answerPlaceholder: "e.g. 3, -1/2, pi/4, sqrt(2), 2/pi",
    guides: [{ name: "Final study guide", href: "notes/6300-final.html" }],
    units: [
      { name: "Quiz 1 background: Fourier series and transforms", lectures: [
        { n: 1, title: "Signal Processing (CT Fourier series, trig form)" },
        { n: 2, title: "Sinusoids and Series (complex form)" },
        { n: 3, title: "Fourier Series" },
        { n: 4, title: "Sampling and Aliasing" },
        { n: 5, title: "DT Fourier Series" },
        { n: 6, title: "CT Fourier Transform" },
        { n: 7, title: "DT Fourier Transform" },
      ] },
      { name: "Quiz 2: systems, filtering, and the DFT", lectures: [
        { n: 8, title: "Systems" },
        { n: 9, title: "Unit-Sample Response and Convolution" },
        { n: 10, title: "Frequency Response and Filtering" },
        { n: 11, title: "Communication Systems" },
        { n: 12, title: "Discrete Fourier Transform 1" },
        { n: 13, title: "Discrete Fourier Transform 2 (circular convolution)" },
      ], exam: { id: "quiz2", name: "Quiz 2" } },
      { name: "After Quiz 2 (final exam): STFT, FFT, 2D Fourier, image filtering, DCT, MRI", lectures: [
        { n: 14, title: "Short-Time Fourier Transform" },
        { n: 15, title: "Speech" },
        { n: 16, title: "Fast Fourier Transform" },
        { n: 17, title: "2D Fourier Transforms 1" },
        { n: 18, title: "2D Fourier Transforms 2 (2D convolution)" },
        { n: 19, title: "Filtering and Inverse Filtering" },
        { n: 20, title: "DCT and JPEG" },
        { n: 21, title: "MRI" },
        { n: 22, title: "Synthetic Aperture Optics" },
      ] },
    ],
    // The drawn quiz uses single-answer practice problems. The past quizzes are the real
    // problems (some link to the official PDF for hand-drawn figures).
    exams: {
      quiz2: { name: "Quiz 2 (drawn)", from: 1, to: 13, count: 14, minutes: 110 },
      sp25: { name: "Spring 2025 Quiz 2", ids: [3501, 3502, 3503, 3504], minutes: 110 },
      fa23: { name: "Fall 2023 Quiz 2", ids: [3511, 3512, 3513, 3514], minutes: 110 },
      fa22: { name: "Fall 2022 Quiz 2", ids: [3521, 3522, 3523, 3524], minutes: 110 },
      sp22: { name: "Spring 2022 Quiz 2", ids: [3531, 3535, 3532, 3533, 3534], minutes: 110 },
      fa26: { name: "Fall 2026 Quiz 2", ids: [3541, 3542, 3543, 3544], minutes: 110 },
      fin22s: { name: "Spring 2022 Final", ids: [3601, 3602, 3603, 3604, 3605], minutes: 180 },
      fin22f: { name: "Fall 2022 Final", ids: [3611, 3612, 3613, 3614, 3615], minutes: 180 },
      fin23f: { name: "Fall 2023 Final", ids: [3621, 3622, 3623, 3624, 3625, 3626], minutes: 180 },
      fin25s: { name: "Spring 2025 Final", ids: [3631, 3632, 3633, 3634, 3635, 3636], minutes: 180 },
      review: { name: "Final review questions", ids: [3651, 3652, 3653, 3654], minutes: 60 },
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
