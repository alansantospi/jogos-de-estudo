/* O lugar de cada jogo feito à mão: inteiro na entrada, cresce só com os
   acertos, o cartão vira um objeto do tema e o desenho vai para o resultado. */
const falhas = [];
await espere(() => typeof endGame === "function" && typeof cena === "function" && document.querySelector("#cena .cena-bicho svg"));
const c = document.getElementById("cena"), p = () => parseFloat(getComputedStyle(c).getPropertyValue("--p"));
const placar = () => (typeof updateHud === "function" ? updateHud : updateHUD)();

if (!/^jogo-/.test(c.dataset.lugar)) falhas.push("lugar: " + c.dataset.lugar);
if (document.body.dataset.cena !== "start" || p() !== 1) falhas.push("a entrada não mostra o lugar inteiro");
if (!c.querySelector(".mascote.vestido .m-corpo > g:last-child")?.querySelector("path, circle")) falhas.push("o bichinho ficou sem chapéu");
if (!c.querySelector(".surge")) falhas.push("nada surge com os acertos");

startCategory("all");
await espere(() => document.body.dataset.cena === "quiz");
hits = 0; placar();
if (p() !== 0) falhas.push("a partida não começa do zero: " + p());
hits = 3; placar();
if (!(p() > 0 && p() < 1)) falhas.push("três acertos não moveram o lugar: " + p());
hits = 999; placar();
if (p() !== 1) falhas.push("passou do fim: " + p());

const estilo = (s, antes) => getComputedStyle(document.querySelector(s), antes);
if (estilo(".question-card").backgroundImage === "none") falhas.push("o cartão ficou sem moldura");
if (estilo("#illustration", "::before").content === "none") falhas.push("o desenho da questão ficou sem quadro");
if (!/url\(/.test(estilo("#quiz .fill", "::after").backgroundImage)) falhas.push("ninguém anda na barra");
const marca = () => estilo("#illustration", "::after").animationName;
const aviso = document.getElementById("feedback");
aviso.className = "feedback show bad"; if (marca() !== "none") falhas.push("o erro carimbou o cartão");
aviso.className = "feedback show good"; if (marca() !== "c-carimba") falhas.push("o acerto não carimbou o cartão");

endGame();
if (c.parentElement !== document.querySelector("#end .result")) falhas.push("o lugar não foi para o resultado");
show("categories");
if (document.body.dataset.cena || getComputedStyle(c).display !== "none") falhas.push("o cenário apareceu na lista de missões");

/* A busca já ficou colada nos botões Treino e Desafio, por cima da borda deles. */
const vao = document.querySelector("#categories .busca").getBoundingClientRect().top - document.querySelector("#categories .mode-opt").getBoundingClientRect().bottom;
if (!(vao >= 8)) falhas.push("a busca está colada nos botões de modo: " + vao + "px");

/* As formas do fundo: só onde não há cenário, e com o texto mais claro ainda
   legível (4,5:1) por cima delas, nos dois temas. */
const formas = () => getComputedStyle(document.body, "::after").display;
if (formas() === "none") falhas.push("a lista de missões ficou sem as formas do fundo");
const tela = Object.assign(document.createElement("canvas"), {width: 1, height: 1}).getContext("2d", {willReadFrequently: true});
const luz = (...cores) => { tela.clearRect(0, 0, 1, 1); cores.forEach(x => { tela.fillStyle = x; tela.fillRect(0, 0, 1, 1); });
  const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b; };
const prova = document.body.appendChild(document.createElement("i"));
const cor = v => { prova.style.color = v; return getComputedStyle(prova).color; };
for (const tema of ["claro", "escuro"]) {
  document.documentElement.dataset.tema = tema;
  for (const n of [1, 2, 3]) for (const t of ["--texto-2", "--texto-3"]) {
    const [x, y] = [luz(cor("var(" + t + ")")), luz(cor("var(--fundo)"), cor("var(--tom-" + n + ")"))].sort((a, b) => b - a);
    const c = (x + .05) / (y + .05);
    if (!(c >= 4.5)) falhas.push(t + " sobre a forma " + n + " no " + tema + ": " + c.toFixed(2));
  }
}
prova.remove(); delete document.documentElement.dataset.tema;
show("start");
if (formas() !== "none") falhas.push("as formas do fundo apareceram junto do cenário");

fim({ok: !falhas.length, detalhes: falhas, resumo: c.dataset.lugar.slice(5) + ": entrada, partida, cartão e fim conferidos"});
