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

fim({ ok: falhas.length === 0, detalhes: falhas, resumo: "cartão Agora, \"também começou\" e fileiras conferidos" });
