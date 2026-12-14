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

fim({ok: !falhas.length, detalhes: falhas, resumo: c.dataset.lugar.slice(5) + ": entrada, partida, cartão e fim conferidos"});
