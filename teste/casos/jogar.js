/* O jogo criado na conta, montado no navegador pelo mesmo motor dos jogos
   feitos à mão. O caso guarda um jogo no aparelho (como se já tivesse sido
   aberto uma vez) e cobra que ele monte, mostre as missões, rode a trilha
   inteira, e que texto vindo do modelo não vire HTML nem feche o script. */
const falhas = [];
const ID = "0f8e9a2b-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
const q = (missao, n, extra = {}) => ({tipo: "escolha", missao, icone: "lupa", origem: "derivada",
  enunciado: "Pergunta " + missao + n + "?", certa: "Certa " + n, erradas: ["Errada um", "Errada dois", "Errada três"],
  explicacao: "Porque sim.", fonte: {tipo: "foto", detalhe: "IMG_1.jpg, p.1"}, trecho: "um trecho qualquer", ...extra});
const JOGO = {id: "teste-4-ano", materia: "Ciências", titulo: "Mundo <b>teste</b>", motor: "ceu",
  missoes: [{id: "celula", nome: "A célula"}, {id: "fungos", nome: "Os \"fungos\""}],
  trilhas: [{id: "tudo", nome: "Todas as missões", etapas: ["celula", "fungos", "all"]}],
  questoes: [q("celula", 1), q("celula", 2, {enunciado: "Fecha <\/script><img src=x onerror=window.__xss=1> aqui?"}),
             q("celula", 3), q("fungos", 1), q("fungos", 2), q("fungos", 3, {icone: "planta"})],
  licao: [
    {missao: "celula", titulo: "A menor parte", ideia: "A célula é a <b>menor unidade</b> dos seres vivos.",
     trecho: "x", revs: [{titulo: "Núcleo", resposta: "guarda a informação"}, {titulo: "Membrana", resposta: "envolve a célula"}],
     revs_cap: "Toque cada parte.", maq: [], maq_cap: "", alerta: "<img src=x onerror=window.__xss=2>Não confunda.",
     quiz: {pergunta: "O que é a célula?", certa: "A menor unidade", erradas: ["Um órgão", "Um tecido", "Um osso"],
            retorno: "É a menor parte viva."}},
    {missao: "fungos", titulo: "Fungo não é planta", ideia: "Fungos <b>não fazem</b> fotossíntese.",
     trecho: "x", revs: [], revs_cap: "", alerta: "",
     maq: [{rotulo: "fungo", saida: "absorve alimento", nota: "Não tem <b>clorofila</b>."},
           {rotulo: "planta", saida: "faz o próprio alimento", nota: "Tem clorofila."}], maq_cap: "Toque um.",
     quiz: {pergunta: "O fungo faz fotossíntese?", certa: "Não", erradas: ["Sim", "Só de dia", "Só no verão"],
            retorno: "Ele absorve o alimento."}}]};

/* o link de jogar sem conta, antes de montar de verdade: o que chega da
   função é montado com o link no lugar do id; link desligado não abre nem
   pelo que ficou guardado no aparelho */
const LINK = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const montarDeVerdade = window.montar;
let montado = null, respostaLink = {jogo: JOGO};
window.montar = (jogo, id) => { montado = {jogo, id}; };
window.buscarPorLink = async l => { if (l !== LINK) throw new Error("link errado: " + l); return respostaLink; };
history.replaceState(null, "", location.pathname + "?l=" + LINK);
await abrir();
if (!montado || montado.id !== LINK || montado.jogo.titulo !== JOGO.titulo) falhas.push("o link não montou o jogo");
if (!localStorage.getItem("jogo_gerado_l_" + LINK)) falhas.push("o jogo do link não ficou guardado no aparelho");
montado = null; respostaLink = {jogo: null};
await abrir();
if (montado) falhas.push("link desligado ainda abriu o jogo guardado");
if (!/não abre mais/.test(document.getElementById("espera").innerText)) falhas.push("link desligado sem aviso: " + document.getElementById("espera").innerText);
if (localStorage.getItem("jogo_gerado_l_" + LINK)) falhas.push("link desligado continuou guardado no aparelho");
history.replaceState(null, "", location.pathname + "?l=nada");
await abrir();
if (!/incompleto/.test(document.getElementById("espera").innerText)) falhas.push("link truncado sem aviso");
window.montar = montarDeVerdade;

localStorage.setItem("jogo_gerado_" + ID, JSON.stringify(JOGO));
history.replaceState(null, "", location.pathname + "?id=" + ID);
await abrir();
await espere(() => typeof trails !== "undefined" && document.getElementById("gradeMissoes"));

if (window.__xss || document.querySelector("img[src=x]")) falhas.push("texto do jogo virou HTML");
if (!/Mundo <b>teste<\/b>/.test(document.title)) falhas.push("título do jogo: " + document.title);
const cats = [...document.querySelectorAll("#gradeMissoes [data-cat]")].map(b => b.dataset.cat);
if (cats.join() !== "review,all,celula,fungos") falhas.push("cartões das missões: " + cats.join());
if (!/Os "fungos"/.test(document.getElementById("gradeMissoes").innerText)) falhas.push("nome da missão com aspas se perdeu");
if (!document.querySelector('[data-cat="fungos"] use[href="#i-planta"], [data-cat="fungos"] use[href="#i-lupa"]'))
  falhas.push("a missão ficou sem desenho");
if (!document.querySelector("#i-planta")) falhas.push("o sprite não tem os desenhos que uma questão gerada pode pedir");

/* a lição: dois passos, os botões na capa, as três mecânicas, o resumo */
if (!document.querySelector('#start [onclick*="lesson1"]')) falhas.push("a capa não oferece a lição");
openLesson("lesson1");
await espere(() => !document.getElementById("lesson").hidden || getComputedStyle(document.getElementById("lesson")).display !== "none");
const p1 = document.getElementById("lesson1"), p2 = document.getElementById("lesson2");
if (!p1 || !p2 || document.getElementById("lesson3")) falhas.push("a lição não tem os dois passos");
else {
  if (p1.querySelector(".mic-ideia b")?.textContent !== "menor unidade") falhas.push("o negrito da ideia não veio");
  const rev = p1.querySelector(".mic-rev"); rev.click();
  if (rev.querySelector("i").textContent !== "guarda a informação") falhas.push("o cartão não revelou");
  const certa = p1.querySelector('.mic-ops button[data-ok="1"]'); certa.click();
  if (!certa.classList.contains("certo") || p1.querySelector(".mic-fb").hidden) falhas.push("a checagem não respondeu");
  if (p1.querySelector(".mic-ops button") !== certa) falhas.push("no primeiro passo a certa devia vir primeiro, como em licao.py");
  await espere(() => p2.querySelector(".mic-res").textContent !== "—");
  if (p2.querySelector(".mic-res").textContent !== "absorve alimento") falhas.push("a máquina não abriu na primeira opção");
  p2.querySelectorAll(".mic-eixo button")[1].click();
  if (p2.querySelector(".mic-res").textContent !== "faz o próprio alimento") falhas.push("a máquina não trocou");
  if (!/Treinar isto agora/.test(p2.innerText) || !p2.querySelector('[onclick="startCategory(\'fungos\')"]'))
    falhas.push("o passo não leva à missão dele");
  const res = document.getElementById("resumo");
  if (!res || !/A célula/.test(res.innerText) || !/Núcleo/.test(res.innerText)) falhas.push("o resumo não junta os passos");
}
if (window.__xss || document.querySelector("img[src=x]")) falhas.push("texto da lição virou HTML");
goHome();

let vistas = 0;
_startTrail("tudo");
for (let k = 0; k < 40; k++) {
  if (index >= questions.length) {
    const antes = trailStep;
    renderQuestion();
    if (trailStep === antes) break;
    continue;
  }
  vistas++;
  if (document.body.innerText.includes("undefined")) falhas.push("'undefined' na tela: " + questions[index].q);
  index++;
  if (index < questions.length) renderQuestion();
}
if (vistas < 6) falhas.push("a trilha passou por só " + vistas + " questões");
if (!/^gerado_0f8e9a2b1c3d_progress_v1/.test(STORE)) falhas.push("chave do progresso: " + STORE);

/* O cenário: sem tema no título, o lugar é o da matéria. Cada um dos 14 vem
   com chapéu e moldura, cresce só com acertos e vai para o fim. */
if (document.getElementById("cena")?.dataset.lugar !== "ciencias") falhas.push("o jogo não ganhou o lugar da matéria");
if (mjCena({materia: "História", titulo: "Migração"}, null) !== "")
  falhas.push("cenário onde não devia haver");
const LUGARES = [["História", "Migração", "cais"], ["Ciências", "Vírus", "microbios"], ["Ciências", "Floresta", "floresta"],
  ["Matemática", "Medidas de massa", "feira"], ["Língua Portuguesa", "O mágico de Oz", "reino"], ["Língua Portuguesa", "Produção do texto dramático", "palco"],
  ["Ciências", "Plantas", "ciencias"], ["História", "Primeiros povos", "historia"], ["Geografia", "Relevo do Brasil", "geografia"],
  ["Matemática", "Frações", "matematica"], ["Língua Portuguesa", "Pronomes", "portugues"], ["Inglês", "Unit 8", "ingles"],
  ["Arte", "Cores e formas", "arte"], ["Robótica", "Robôs em ação", "outras"]];
if (Object.keys(CENAS).sort().join() !== LUGARES.map(x => x[2]).sort().join()) falhas.push("lugares sem teste ou sem desenho: " + Object.keys(CENAS));
for (const [m, t, l] of LUGARES) {
  document.getElementById("cena")?.remove();
  document.body.insertAdjacentHTML("afterbegin", mjCena({materia: m, titulo: t}, CENAS));
  const c = document.getElementById("cena"), p = () => parseFloat(getComputedStyle(c).getPropertyValue("--p"));
  if (c?.dataset.lugar !== l) { falhas.push("lugar de " + t + ": " + c?.dataset.lugar); continue; }
  _goHome();
  if (document.body.dataset.cena !== "start" || p() !== 1) falhas.push(l + ": a entrada não mostra o lugar inteiro");
  if (!c.querySelector(".cena-bicho .mascote.vestido .m-corpo > g:last-child path")) falhas.push(l + ": o bichinho ficou sem chapéu");
  _startCategory("celula");
  if (document.body.dataset.cena !== "quiz" || p() !== 0) falhas.push(l + ": a partida não começa do zero");
  if (getComputedStyle(document.querySelector(".question-card")).backgroundImage === "none") falhas.push(l + ": o cartão ficou sem moldura");
  const desenho = () => getComputedStyle(document.getElementById("illustration"), "::after").animationName;   // a opacidade, no primeiro instante, ainda é 0
  if (document.body.dataset.lugar !== l || desenho() !== "none") falhas.push(l + ": o cartão já nasce carimbado");
  resolve(true, ""); const um = p();
  if (desenho() !== "c-carimba") falhas.push(l + ": o acerto não carimbou o cartão");
  resolve(false, "");
  if (desenho() !== "none") falhas.push(l + ": o erro carimbou o cartão");
  if (!(um > 0) || p() !== um) falhas.push(l + ": acerto " + um + ", depois do erro " + p());
  hits = 99; updateHud(); if (p() !== 1) falhas.push(l + ": passou do fim: " + p());
  endGame();
  if (c.parentElement !== document.querySelector("#end .result") || !c.querySelector(".mascote-fala").textContent) falhas.push(l + ": o lugar não foi para o resultado");
  show("categories");
  if (document.body.dataset.cena || getComputedStyle(c).display !== "none") falhas.push(l + ": o cenário apareceu na lista de missões");
}

fim({ok: !falhas.length, detalhes: falhas, resumo: vistas + " questões e a lição montadas no navegador"});
