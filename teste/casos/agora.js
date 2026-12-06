/* O cartão "Agora" da página inicial: um próximo passo só, e o certo para
   cada situação. Quem nunca jogou não vê cartão; quem parou no meio de uma
   missão é chamado de volta a ela; com 1 estrela, buscar a segunda; com o
   jogo todo feito, o tudo misturado. */
const falhas = [];
localStorage.clear();
await espere(() => typeof sugestaoAgora === "function");

const CHAVE = "sky_progress_v1";
const com = (missions, hist) => {
  localStorage.setItem(CHAVE, JSON.stringify({items: {}, missions, trails: {}}));
  localStorage.setItem("jogos_historico_v1", JSON.stringify(hist || [{j: "cien", m: "earth", a: 9, n: 10, q: Date.now()}]));
  return sugestaoAgora();
};
const nomes = Object.keys(MISSOES.cien).filter(m => m !== "all" && m !== "review");

if (sugestaoAgora()) falhas.push("quem nunca jogou ganhou cartão");

let s = com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}, [nomes[1]]: {iniciada: true, concluidas: 0}});
if (!s || !/^Terminar /.test(s.acao) || !s.href.endsWith("#missao/" + nomes[1]))
  falhas.push("missão começada não foi a sugestão: " + JSON.stringify(s));

s = com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}, [nomes[1]]: {iniciada: true, concluidas: 1, melhorAcc: 30}});
if (!s || !/^Buscar 2 estrelas/.test(s.acao)) falhas.push("1 estrela não pediu a segunda: " + JSON.stringify(s));

s = com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}});
if (!s || !/^Próxima missão: /.test(s.acao) || !s.href.endsWith("#missao/" + nomes[1]))
  falhas.push("não sugeriu a próxima missão: " + JSON.stringify(s));

const todas = {}; nomes.forEach(m => todas[m] = {iniciada: true, concluidas: 1, melhorAcc: 95});
s = com(todas);
if (!s || s.acao !== "Tudo misturado") falhas.push("jogo todo feito não sugeriu o tudo misturado: " + JSON.stringify(s));

/* Desenhado: um cartão só, com o nome do jogo e um link de verdade. */
com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}});
pintarAgora();
const cartoes = document.querySelectorAll("#agora a.agora");
if (cartoes.length !== 1) falhas.push(cartoes.length + " cartões Agora em vez de 1");
else {
  if (!/Exploradores do Céu/.test(cartoes[0].innerText)) falhas.push("o cartão não diz o jogo: " + cartoes[0].innerText);
  if (!/^exploradores-do-ceu\.html#missao\//.test(cartoes[0].getAttribute("href"))) falhas.push("link errado: " + cartoes[0].getAttribute("href"));
  if (/undefined/.test(cartoes[0].innerText)) falhas.push("'undefined' no cartão");
}
/* Fileiras: o que ela já jogou vai para Continuar, o mais recente primeiro;
   o resto fica em Para começar; nenhum cartão some nem se repete. */
localStorage.setItem("historia_progress_v1", JSON.stringify({items: {}, missions: {imprensa: {iniciada: true, concluidas: 1, melhorAcc: 80}}, trails: {}}));
com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}},
    [{j: "hist", m: "imprensa", a: 8, n: 10, q: Date.now() - 864e5}, {j: "cien", m: nomes[0], a: 9, n: 10, q: Date.now()}]);
pintarJogos();
const nomesDe = id => [...document.querySelectorAll("#" + id + " .nome")].map(n => n.textContent);
const cont = nomesDe("filaContinuar"), comecar = nomesDe("filaComecar");
if (cont.join("/") !== "Exploradores do Céu/Linhas do Tempo") falhas.push("Continuar fora de ordem: " + cont.join("/"));
if (cont.length + comecar.length !== 9 || new Set([...cont, ...comecar]).size !== 9)
  falhas.push("cartões sumiram ou se repetiram: " + cont.length + " + " + comecar.length);
if (comecar.includes("Linhas do Tempo")) falhas.push("jogo já jogado ficou em Para começar");
localStorage.clear(); pintarJogos();
if (!document.getElementById("secContinuar").hidden) falhas.push("Continuar apareceu vazio");
if (nomesDe("filaComecar").length !== 9) falhas.push("sem progresso, Para começar não tem os nove");

/* Trocar de aba esconde os jogos: no desktop a grade da entrada já venceu
   o hidden e o Histórico aparecia embaixo dos jogos. */
for (const v of ["historico", "album", "conta"]) {
  ir(v);
  const vistas = [...document.querySelectorAll(".vista")].filter(x => getComputedStyle(x).display !== "none").map(x => x.id);
  if (vistas.join() !== "v-" + v) falhas.push("na aba " + v + " aparecem: " + vistas.join());
}
ir("jogos");

/* Missão começada em outro jogo: a linha "Também começou", sem repetir a do cartão. */
localStorage.setItem("historia_progress_v1", JSON.stringify({items: {}, missions: {imprensa: {iniciada: true, concluidas: 0}}, trails: {}}));
com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}, [nomes[1]]: {iniciada: true, concluidas: 0}});
pintarAgora();
const tambem = document.querySelector("#agora .tambem");
if (!tambem) falhas.push("não mostrou a missão começada em outro jogo");
else {
  if (!/Linhas do Tempo/.test(tambem.innerText)) falhas.push("a linha não diz o jogo: " + tambem.innerText);
  if (tambem.querySelector('a[href$="#missao/' + nomes[1] + '"]')) falhas.push("a linha repetiu a missão do cartão");
}
localStorage.clear();

/* Prova: a datas e os rótulos, e a prova perto passando na frente. */
if (quandoProva("2026-12-07", "2026-12-07") !== "hoje" || quandoProva("2026-12-08", "2026-12-07") !== "amanhã"
    || quandoProva("2026-12-11", "2026-12-07") !== "sexta" || quandoProva("2026-12-25", "2026-12-07") !== "25/12")
  falhas.push("rótulo da prova: " + ["2026-12-07", "2026-12-08", "2026-12-11", "2026-12-25"].map(d => quandoProva(d, "2026-12-07")).join(","));
if (diasAte("2027-01-02", "2026-12-30") !== 3) falhas.push("dias até a prova na virada do ano: " + diasAte("2027-01-02", "2026-12-30"));
const daqui = n => hojeIso(new Date(Date.now() + n * 864e5));
localStorage.setItem("jogos_provas_v1", JSON.stringify({geo: daqui(-1)}));
if (Object.keys(lerProvas()).length) falhas.push("prova que já passou continuou valendo");
com({[nomes[0]]: {iniciada: true, concluidas: 1, melhorAcc: 95}});
marcarProva("hist", daqui(10));
if (sugestaoAgora().j !== "cien") falhas.push("prova a 10 dias já tomou o cartão");
marcarProva("hist", daqui(2));
s = sugestaoAgora();
if (!s || s.j !== "hist" || s.prova !== daqui(2) || !/^historia\.html#missao\//.test(s.href))
  falhas.push("a prova perto não passou na frente: " + JSON.stringify(s));
pintarJogos();
const agoraTxt = document.querySelector("#agora a.agora").innerText;
if (!/prova/i.test(agoraTxt) || !/faltam 2 dias/i.test(agoraTxt)) falhas.push("o cartão não mostra a prova: " + agoraTxt);
if (!/Linhas do Tempo/.test(document.querySelector("#agora .provas").innerText)) falhas.push("a linha das provas não diz o jogo");
/* Selos: um por cartão; a prova vence o "falta 1 missão". */
const selo = h => { const e = document.querySelector('a.jogo[href="' + h + '"] .selo'); return e ? e.textContent : ""; };
if (!/^Prova /.test(selo("historia.html"))) falhas.push("o cartão do jogo com prova sem selo: " + selo("historia.html"));
const quase = {}; nomes.slice(0, -1).forEach(m => quase[m] = {iniciada: true, concluidas: 1, melhorAcc: 95});
com(quase); pintarJogos();
if (selo("exploradores-do-ceu.html") !== "Falta 1 missão") falhas.push("a uma missão do fim, sem selo: " + selo("exploradores-do-ceu.html"));
if (document.querySelectorAll('a.jogo[href="historia.html"] .selo').length > 1) falhas.push("mais de um selo no cartão");
/* A barra: só no que começou, com o texto para quem ouve a tela. */
const mini = document.querySelector('a.jogo[href="exploradores-do-ceu.html"] .mini');
if (!/\d+ de \d+ missões/.test(mini.textContent)) falhas.push("a barra sem texto: " + mini.textContent);
if (document.querySelector('a.jogo[href="matematica.html"] .mini').textContent) falhas.push("barra em jogo que nem começou");
/* Marcar e tirar pela janela. */
abrirProvas();
if (!document.getElementById("dlgProvas").open) falhas.push("a janela de provas não abriu");
document.getElementById("provaJogo").value = "mat";
document.getElementById("provaData").value = daqui(5);
salvarProva();
if (lerProvas().mat !== daqui(5)) falhas.push("marcar pela janela não guardou");
tirarProva("mat");
if (lerProvas().mat) falhas.push("tirar pela janela não tirou");
/* O jeito de quem usa: o cartão do jogo, a ficha do dia, a prévia, Marcar. */
abrirProvas();
if (!document.getElementById("botaoMarcar").disabled) falhas.push("Marcar ligado sem jogo e dia");
const cartaoGeo = document.querySelector('.prova-jogo[data-jogo="geo"]');
if (!cartaoGeo) falhas.push("a janela não mostra o cartão de cada jogo");
else {
  cartaoGeo.click();
  const fichas = [...document.querySelectorAll(".prova-dia")];
  if (fichas[0].textContent !== "Amanhã" || fichas[fichas.length - 1].textContent !== "Outro dia") falhas.push("fichas de dia: " + fichas.map(f => f.textContent).join());
  fichas[2].click();
  const previa = document.getElementById("provaPrevia").textContent;
  if (!/^Prova .* · Faltam 3 dias/.test(previa.replace(/^\s+/, "")) || !/Campo e Cidade/.test(previa)) falhas.push("a prévia: " + previa);
  if (document.getElementById("botaoMarcar").disabled) falhas.push("Marcar continua desligado com jogo e dia");
  document.getElementById("botaoMarcar").click();
  if (lerProvas().geo !== daqui(3)) falhas.push("marcar pelas fichas não guardou: " + JSON.stringify(lerProvas()));
  const marcada = [...document.querySelectorAll("#listaProvas .prova-editar")].find(b => /Campo e Cidade/.test(b.textContent));
  if (!marcada || !/Campo e Cidade/.test(marcada.textContent)) falhas.push("a prova marcada não virou cartão na janela");
  else {
    marcada.click();
    if (document.getElementById("provaJogo").value !== "geo" || document.getElementById("provaData").value !== daqui(3))
      falhas.push("tocar na prova marcada não a abre para mudar");
    marcada.parentElement.querySelector(".prova-tirar").click();
    if (lerProvas().geo) falhas.push("o × não tirou a prova");
  }
}
document.getElementById("dlgProvas").close();
localStorage.clear(); pintarJogos();

/* Matérias: grafias parecidas se juntam, o resto vai para Outras. */
const grupos = ["Língua Portuguesa", "Gramática", "Português", "Inglês", "english", "Ciências", "Matemática", "Filosofia", ""].map(grupoDe);
if (grupos.join() !== "portugues,portugues,portugues,ingles,ingles,ciencias,matematica,outras,outras")
  falhas.push("grupos de matéria: " + grupos.join());
/* Até 8 por fileira: com os 9 jogados, 8 à vista, "Ver todos (9)" e o cartão do fim. */
const todos = Object.keys(PAGINA).map((j, i) => ({j, m: "x", a: 8, n: 10, q: Date.now() - i * 1000}));
localStorage.setItem("jogos_historico_v1", JSON.stringify(todos));
pintarJogos();
const fila = document.getElementById("filaContinuar");
const vistos = [...fila.children].filter(li => li.querySelector("a.jogo") && !li.classList.contains("alem")).length;
if (vistos !== 8) falhas.push("Continuar mostra " + vistos + " cartões em vez de 8");
if (!fila.querySelector(".ver-todos a[href='#ver/continuar']")) falhas.push("sem o cartão Ver todos no fim da fileira");
const link = document.querySelector("#secContinuar .ver-link");
if (link.hidden || link.textContent !== "Ver todos (9)") falhas.push("link do título: " + link.hidden + " " + link.textContent);
if (!document.querySelector("#secComecar").hidden) falhas.push("Para começar apareceu com tudo jogado");
/* A fileira de matérias e a página de cada uma. */
const mats = [...document.querySelectorAll("#filaMaterias .nome")].map(e => e.textContent);
if (mats.join() !== "Arte,Ciências,Geografia,História,Inglês,Matemática,Português") falhas.push("matérias: " + mats.join());
ir("materia/ciencias");
if (document.getElementById("v-ver").hidden || !document.getElementById("v-jogos").hidden) falhas.push("a matéria não abriu a página");
const naMateria = [...document.querySelectorAll("#verGrade .nome")].map(e => e.textContent).sort();
if (naMateria.join() !== "Exploradores do Céu,Mundo Microscópico") falhas.push("jogos de Ciências: " + naMateria.join());
ir("ver/continuar");
if (document.querySelectorAll("#verGrade a.jogo").length !== 9) falhas.push("Ver todos não mostra os 9");
if (document.getElementById("verTitulo").textContent !== "Continuar") falhas.push("título do Ver todos: " + document.getElementById("verTitulo").textContent);
ir("jogos");
/* Continuar diz o próximo passo; a prévia leva a ele. */
const cartaoCeu = document.querySelector('#filaContinuar a.jogo[href="exploradores-do-ceu.html"]');
if (!cartaoCeu.querySelector(".prox") || !/^Próxima missão: /.test(cartaoCeu.querySelector(".prox").textContent))
  falhas.push("Continuar sem o próximo passo: " + (cartaoCeu.querySelector(".prox") || {}).textContent);
if (document.querySelector("#filaComecar .prox")) falhas.push("próximo passo em jogo que nem começou");
abrirPrevia(cartaoCeu);
const prev = document.querySelector(".previa");
if (!prev || !/^exploradores-do-ceu\.html#missao\//.test(prev.getAttribute("href")) || !/Exploradores do Céu/.test(prev.textContent))
  falhas.push("prévia: " + (prev ? prev.getAttribute("href") + " " + prev.textContent : "não abriu"));
ir("historico");
if (document.querySelector(".previa")) falhas.push("a prévia ficou aberta ao trocar de aba");
ir("jogos");
localStorage.clear(); pintarJogos();
if (fila.querySelector(".ver-todos")) falhas.push("o Ver todos ficou sem ter o que ver");

/* Fileiras de missões: cada missão numa fileira só, cada uma no lugar certo. */
{
  localStorage.clear();
  const ms = Object.keys(MISSOES.cien).filter(m => m !== "all" && m !== "review");
  localStorage.setItem("sky_progress_v1", JSON.stringify({items: {}, trails: {}, missions: {
    [ms[0]]: {iniciada: true, concluidas: 1, melhorAcc: 50},
    [ms[1]]: {iniciada: true, concluidas: 1, melhorAcc: 80},
    [ms[2]]: {iniciada: true, concluidas: 0},
    [ms[3]]: {iniciada: true, concluidas: 1, melhorAcc: 95}}}));
  pintarJogos();
  const nomes = id => [...document.querySelectorAll("#" + id + " .nome")].map(e => e.textContent);
  const erros = nomes("filaErros"), quase = nomes("filaQuase");
  if (erros.join() !== MISSOES.cien[ms[0]]) falhas.push("Revisar o que errou: " + erros.join());
  if (quase.join() !== [MISSOES.cien[ms[2]], MISSOES.cien[ms[1]]].join()) falhas.push("Quase lá (parou no meio primeiro): " + quase.join());
  if ([...erros, ...quase].includes(MISSOES.cien[ms[3]])) falhas.push("missão com 3 estrelas apareceu para revisar");
  if (!/50% de acerto/.test(document.querySelector("#filaErros .metrica").textContent)) falhas.push("o cartão não diz o acerto");
  if (!document.querySelector('#filaErros a[href="exploradores-do-ceu.html#missao/' + encodeURIComponent(ms[0]) + '"]')) falhas.push("o cartão não leva à missão");
  /* Para a prova: só com duas provas ou mais. */
  const daqui = n => hojeIso(new Date(Date.now() + n * 864e5));
  marcarProva("cien", daqui(2)); pintarJogos();
  if (!document.getElementById("secProvas").hidden) falhas.push("com uma prova só, a fileira Para a prova apareceu");
  marcarProva("hist", daqui(9)); pintarJogos();
  const pv = nomes("filaProvas");
  if (document.getElementById("secProvas").hidden || pv.join() !== "Exploradores do Céu,Linhas do Tempo") falhas.push("Para a prova: " + pv.join());
  if (!/Faltam 2 dias/.test(document.querySelector("#filaProvas .metrica").textContent)) falhas.push("o cartão da prova não diz quanto falta");
  /* A ordem das fileiras na página. */
  const ordem = [...document.querySelectorAll("#v-jogos > .secao-fila:not([hidden])")].map(x => x.id);
  if (ordem.indexOf("secProvas") > ordem.indexOf("secErros") || ordem.indexOf("secErros") > ordem.indexOf("secQuase") || ordem.indexOf("secQuase") > ordem.indexOf("secMaterias"))
    falhas.push("ordem das fileiras: " + ordem.join());
  ir("ver/erros");
  if (document.getElementById("verTitulo").textContent !== "Revisar o que errou" || !document.querySelector("#verGrade .cartao-missao"))
    falhas.push("Ver todos de Revisar o que errou");
  ir("jogos");
  localStorage.clear(); pintarJogos();
  if (!document.getElementById("secErros").hidden || !document.getElementById("secQuase").hidden) falhas.push("fileira de missões vazia apareceu");
}

fim({ ok: falhas.length === 0, detalhes: falhas, resumo: "cartão Agora, prova, selos, matérias, ver todos, fileiras de missões, \"também começou\" e fileiras conferidos" });
