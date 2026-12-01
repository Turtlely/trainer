// Study guides: follow the site's theme (stored by the main app) and render math with KaTeX.
(function () {
  try {
    const s = JSON.parse(localStorage.getItem("probtrainer.v1") || "{}");
    if (s.theme === "light") document.documentElement.dataset.theme = "light";
  } catch (e) { /* storage can be blocked; the dark default is fine */ }
  window.renderNotesMath = function () {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(document.body, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
      throwOnError: false,
    });
  };
})();
