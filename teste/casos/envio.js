/* A partida sobe assim que termina (motor/envio.js, DADOS.md): com a sessão
   que a página inicial deixou, o jogo manda a partida e a parte deste
   aparelho no progresso. Sem sessão, ou com ela vencida, não manda nada. */
const falhas = [];
await espere(() => typeof registrarPartida === "function" && typeof enviarPartida === "function");

const pedidos = [];
const fetchDeVerdade = window.fetch;
window.fetch = async (url, op) => { pedidos.push({url: String(url), op}); return {ok: true, status: 201}; };
const ref = new URL(CONTA_ENVIO.url).hostname.split(".")[0];
const SESSAO = "sb-" + ref + "-auth-token";

localStorage.clear();
localStorage.setItem("jogos_perfis_v1", JSON.stringify([{id: "p1", nome: "Ana", cor: "--alt-1"}]));
localStorage.setItem("jogos_perfil_atual", "p1");

/* Sem sessão: a partida fica no histórico e nada vai para a rede. */
registrarPartida(4, 5, 10);
await new Promise(r => setTimeout(r, 200));
if (pedidos.length) falhas.push("sem sessão, o jogo mandou algo: " + pedidos.map(p => p.url).join());
const h = JSON.parse(localStorage.getItem("jogos_historico_v1:p1") || "[]");
if (h.length !== 1 || !h[0].id) falhas.push("a partida não ficou no histórico com id: " + JSON.stringify(h));

/* Com sessão: manda a partida; o progresso só depois que a página inicial leu os outros aparelhos. */
localStorage.setItem(SESSAO, JSON.stringify({access_token: "tk", expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: "c1"}}));
registrarPartida(5, 5, 20);
await espere(() => pedidos.length >= 1, 3000);
const p1 = pedidos[0];
if (!/\/rest\/v1\/partidas\?on_conflict=id$/.test(p1.url)) falhas.push("a partida foi para outro lugar: " + p1.url);
else {
  const corpo = JSON.parse(p1.op.body)[0];
  if (corpo.conta !== "c1" || corpo.aluno !== "p1" || corpo.acertos !== 5 || corpo.total !== 5 || !corpo.id)
    falhas.push("a linha da partida: " + p1.op.body);
  if (p1.op.headers.Authorization !== "Bearer tk") falhas.push("sem a sessão no pedido");
  if (!/ignore-duplicates/.test(p1.op.headers.Prefer)) falhas.push("reenviar duplicaria a partida");
}
await new Promise(r => setTimeout(r, 200));
if (pedidos.some(p => /progresso/.test(p.url))) falhas.push("mandou o progresso antes de a página inicial ler os outros aparelhos");

localStorage.setItem("jogos_outros_v1:p1", JSON.stringify({}));
// O progresso está na chave que o jogo usa (STORE no motor do céu, STORE_KEY no de inglês).
const CHAVE = typeof STORE !== "undefined" ? STORE : STORE_KEY;
localStorage.setItem(CHAVE, JSON.stringify({items: {q1: {h: 1, e: 0}}, missions: {}, trails: {}, best: {score: 0, acc: 0}}));
pedidos.length = 0;
registrarPartida(3, 5, 5);
await espere(() => pedidos.length >= 2, 3000);
const prog = pedidos.find(p => /progresso\?on_conflict=conta,aluno,jogo,aparelho$/.test(p.url));
if (!prog) falhas.push("com os outros lidos, o progresso não subiu: " + pedidos.map(p => p.url).join());
else {
  const l = JSON.parse(prog.op.body)[0];
  if (l.aluno !== "p1" || l.jogo !== h[0].j || !l.aparelho || l.dados.items.q1.h !== 1) falhas.push("a linha do progresso: " + prog.op.body);
}

/* Sessão vencida: não manda (a página inicial renova e manda depois). */
localStorage.setItem(SESSAO, JSON.stringify({access_token: "tk", expires_at: Math.floor(Date.now() / 1000) - 10, user: {id: "c1"}}));
pedidos.length = 0;
registrarPartida(2, 5, 0);
await new Promise(r => setTimeout(r, 200));
if (pedidos.length) falhas.push("com a sessão vencida, mandou mesmo assim");

window.fetch = fetchDeVerdade;
localStorage.clear();
fim({ ok: falhas.length === 0, detalhes: falhas, resumo: "a partida sobe ao terminar, com sessão; sem ela, espera" });
