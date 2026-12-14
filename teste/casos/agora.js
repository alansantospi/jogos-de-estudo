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
if (!/Prova de História/.test(document.querySelector("#agora .provas").innerText)) falhas.push("a linha das provas não diz a matéria: " + document.querySelector("#agora .provas").innerText);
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
/* Nova prova: a matéria, o que cai, quando, o plano. */
lerTodasProvas().forEach(p => tirarProvaPorId(p.id));
abrirProvas();
const dlg = document.getElementById("dlgProvas");
if (!dlg.open) falhas.push("a janela de provas não abriu");
if (document.getElementById("formProva").hidden) falhas.push("sem provas, a janela não abre direto em Nova prova");
if (!document.getElementById("passoConteudos").hidden) falhas.push("o que cai apareceu antes da matéria");
if (!document.getElementById("botaoMarcar").disabled) falhas.push("Marcar ligado sem nada escolhido");
document.querySelector(".prova-materia.ciencias").click();
const blocos = [...document.querySelectorAll("#provaConteudos .prova-bloco b")].map(b => b.textContent);
if (blocos.join() !== "Exploradores do Céu,Mundo Microscópico") falhas.push("os jogos de Ciências: " + blocos.join());
if (!document.getElementById("passoData").hidden) falhas.push("quando apareceu antes do que cai");
document.querySelector('.prova-missao[data-j="micro"]').click();
document.querySelector(".prova-bloco .prova-tudo").click();
const nCeu = Object.keys(MISSOES.cien).filter(m => m !== "all" && m !== "review").length;
if (document.getElementById("contaConteudos").textContent !== (nCeu + 1) + " conteúdos") falhas.push("a conta do que cai: " + document.getElementById("contaConteudos").textContent);
if (!document.querySelector('.prova-missao.boa[data-j="cien"]')) falhas.push("a missão com 2 estrelas não aparece como boa");
const datas = [...document.querySelectorAll(".prova-data b")].map(b => b.textContent);
if (datas[0] !== "Amanhã" || !datas.includes("Daqui a uma semana") || !datas.includes("Daqui a um mês") || datas[datas.length - 1] !== "No calendário")
  falhas.push("atalhos de data: " + datas.join());
[...document.querySelectorAll(".prova-data")].find(b => /Daqui a uma semana/.test(b.textContent)).click();
const plano = document.getElementById("provaPlano").textContent;
if (!/Prova de Ciências/.test(plano) || !/Faltam 7 dias/.test(plano) || !/\d+ por dia|um por dia/.test(plano)) falhas.push("o plano: " + plano);
const nota = document.getElementById("provaNota"); nota.value = "capítulo 3"; nota.dispatchEvent(new Event("input"));
if (document.getElementById("botaoMarcar").disabled) falhas.push("Marcar desligado com tudo escolhido");
document.getElementById("botaoMarcar").click();
const pr = lerTodasProvas()[0];
if (!pr || pr.materia !== "Ciências" || pr.dia !== daqui(7) || !pr.conteudos.cien || pr.conteudos.cien.length !== 0
    || !pr.conteudos.micro || pr.conteudos.micro.length !== 1 || pr.nota !== "capítulo 3") falhas.push("a prova guardada: " + JSON.stringify(pr));
const cartaoProva = [...document.querySelectorAll("#listaProvas .prova-editar")].find(b => /Prova de Ciências/.test(b.textContent));
if (!cartaoProva || !/prontos/.test(cartaoProva.textContent) || !/capítulo 3/.test(cartaoProva.textContent)) falhas.push("a prova marcada não virou cartão com o preparo");
else {
  cartaoProva.click();
  if (document.getElementById("formProva").hidden || !document.querySelector('.prova-materia.ciencias[aria-checked="true"]'))
    falhas.push("tocar na prova não a abre para mudar");
  const excluir = document.querySelector(".prova-excluir");
  if (!excluir) falhas.push("mudando a prova, não há como tirar");
  else { excluir.click(); if (lerTodasProvas().length) falhas.push("tirar a prova não tirou"); }
}
/* Pelo jogo, como na tela de jogo pronto: continua valendo. */
marcarProva("mat", daqui(5));
if (lerProvas().mat !== daqui(5)) falhas.push("marcar pelo jogo não guardou");
tirarProva("mat");
if (lerProvas().mat) falhas.push("tirar pelo jogo não tirou");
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
  if (document.getElementById("secProvas").hidden || pv.join() !== "Ciências,História") falhas.push("Para a prova: " + pv.join());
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

/* A capa do jogo criado: o cenário da matéria (o neutro para o que não
   conhece) e até três adesivos, só de desenho que existe. */
{
  const casos = [["Ciências", "", "ciencias"], ["Língua Portuguesa", "", "portugues"], ["", "Sistema solar", "ciencias"],
                 ["Robótica", "", "outras"], ["Espanhol", "", "outras"], ["", "", "outras"]];
  casos.forEach(([m, t, c]) => { if (cenarioDe(m, t) !== c) falhas.push("cenário de " + (m || t || "nada") + ": " + cenarioDe(m, t)); });
  // O lugar do tema: só pelo título, e só dentro da matéria.
  [["História", "Movimentos migratórios", "cais"], ["Ciências", "Como o ser humano usa os microrganismos", "microbios"],
   ["Ciências", "Vírus, bactérias - Revisão", "microbios"], ["Geografia", "Climas e biomas do Brasil", "floresta"],
   ["Matemática", "Medidas de massa, de capacidade e de temperatura", "feira"], ["Língua Portuguesa", "O mágico de Oz", "reino"],
   ["Língua Portuguesa", "As Crônicas de Nárnia", "reino"], ["Língua Portuguesa", "Produção do texto dramático", "palco"],
   ["", "Mundo dos vírus", "microbios"], ["Ciências", "Migração das aves", "ciencias"], ["Robótica", "Vírus de computador", "outras"],
   ["Língua Portuguesa", "Gramática", "portugues"], ["Língua Portuguesa", "Pronomes", "portugues"], ["Inglês", "Unit 8", "ingles"],
   ["História", null, "historia"]
  ].forEach(([m, t, c]) => { if (cenarioDe(m, t) !== c) falhas.push("lugar de " + m + " / " + t + ": " + cenarioDe(m, t)); });
  [...Object.keys(GRUPOS), ..._LUGARES.map(l => l[0])].forEach(g => ["", "-frente"].forEach(f => { if (!document.getElementById("cenario-" + g + f)) falhas.push("falta o cenário " + g + f); }));
  if (desenhosDaCapa(["livro", "foguete", "nao-existe", '"><img src=x>', "planeta", "lua", "gota"]).join() !== "foguete,planeta,lua")
    falhas.push("adesivos: " + desenhosDaCapa(["livro", "foguete", "nao-existe", "planeta", "lua", "gota"]).join());
  if (desenhosDaCapa(["livro", "foguete"]).join() !== "foguete,livro" || desenhosDaCapa(null).length) falhas.push("adesivos com poucos desenhos");
  const d = document.createElement("div"); d.innerHTML = capaCriada({materia: "História", desenhos: ["castelo", '"><img src=x>']});
  if (d.querySelectorAll(".adesivo").length !== 1 || d.querySelector("img")) falhas.push("capa criada com desenho que não existe");
  if (contarDesenhos([{icone: "lua"}, {icone: "sol"}, {icone: "sol"}, {}]).join() !== "sol,lua") falhas.push("contarDesenhos fora de ordem");
}

fim({ ok: falhas.length === 0, detalhes: falhas, resumo: "cartão Agora, prova, selos, matérias, ver todos, fileiras de missões, \"também começou\" e fileiras conferidos" });
