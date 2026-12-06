/* Os dados no banco (build/_dados.js, DADOS.md), com um banco de mentira e
   dois aparelhos (o tablet e o celular), trocando o localStorage entre eles.
   O que se cobra: o que se faz num aparelho chega ao outro, nada conta duas
   vezes, apagar e trazer de volta valem nos dois, e a prova também. */
const falhas = [];
await espere(() => typeof sincronizar === "function" && typeof bancoDados === "object");

/* ---- o banco de mentira ---- */
const db = {alunos: [], partidas: [], progresso: [], provas: []};
let relogio = Date.parse("2026-12-06T10:00:00Z"), rpcs = 0, quebrado = false;
const casa = (l, f) => Object.entries(f.eq || {}).every(([k, v]) => l[k] === v) && (!f.gt || String(l[f.gt[0]]) > String(f.gt[1]));
const copia = x => JSON.parse(JSON.stringify(x));
Object.assign(bancoDados, {
  async ler(t, f = {}){
    if (quebrado) throw new Error("sem rede");
    let r = db[t].filter(l => casa(l, f)).map(copia);
    if (f.ordem) r.sort((a, b) => (a[f.ordem[0]] < b[f.ordem[0]] ? -1 : 1) * (f.ordem[1] === false ? -1 : 1));
    return f.limite ? r.slice(0, f.limite) : r;
  },
  async gravar(t, linhas, conflito, soNovas){
    if (quebrado) throw new Error("sem rede");
    const ks = conflito.split(",");
    for (const l of linhas.map(copia)) {
      if (t !== "alunos" && !db.alunos.some(a => a.conta === l.conta && a.id === l.aluno)) throw new Error("aluno não existe: " + l.aluno);
      const i = db[t].findIndex(x => ks.every(k => x[k] === l[k]));
      if (i >= 0) { if (!soNovas) Object.assign(db[t][i], l); }
      else { if (t === "partidas") l.recebida = new Date(relogio += 1000).toISOString(); db[t].push(l); }
    }
  },
  async mudar(t, v, eq){ db[t].filter(l => casa(l, {eq})).forEach(l => Object.assign(l, copia(v))); },
  async apagarAntigos(t, col, antes){ db[t] = db[t].filter(l => !(l[col] && l[col] < antes)); },
  async rpc(){ rpcs++; return 0; },
});
// As mudanças não disparam salvar sozinhas no meio do teste: aqui se chama sincronizar().
window.agendarSincronizar = () => {};
window.prompt = () => "Ana"; window.alert = () => {};
_sessao = {user: {id: "c1", email: "familia@exemplo"}};

const foto = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; };
const usar = o => { localStorage.clear(); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); };
const daAna = () => lerPerfis().find(p => p.nome === "Ana");
const progCeu = id => JSON.parse(localStorage.getItem("sky_progress_v1:" + id) || "null");
const hist = id => JSON.parse(localStorage.getItem(HIST_CHAVE + ":" + id) || "[]");
const m0 = Object.keys(MISSOES.cien).filter(m => m !== "all" && m !== "review")[0];
const daqui = n => hojeIso(new Date(Date.now() + n * 864e5));

/* ---- o tablet: tudo começa aqui ---- */
localStorage.clear();
const ana = criarPerfil("Ana");
localStorage.setItem("sky_progress_v1:" + ana.id, JSON.stringify({items: {q1: {h: 3, e: 1}},
  missions: {[m0]: {iniciada: true, concluidas: 1, melhorAcc: 80}}, trails: {}, best: {score: 10, acc: 80}}));
localStorage.setItem(HIST_CHAVE + ":" + ana.id, JSON.stringify([
  {id: "11111111-1111-4111-8111-111111111111", q: Date.now() - 2000, j: "cien", m: m0, a: 4, n: 5},
  {q: Date.now() - 1000, j: "cien", m: m0, a: 5, n: 5}]));   // antiga, sem id: o id é calculado
marcarProva("cien", daqui(3));
guardarProva({id: "pcien", materia: "Ciências", conteudos: {cien: [m0], micro: []}, nota: "capítulo 3", dia: daqui(5)});
await sincronizar();
if (rpcs !== 1) falhas.push("o bloco antigo não foi aberto uma vez: " + rpcs);
if (db.alunos.length !== 1 || db.alunos[0].nome !== "Ana") falhas.push("o aluno não subiu: " + JSON.stringify(db.alunos));
if (db.partidas.length !== 2) falhas.push("as partidas não subiram: " + db.partidas.length);
if (db.progresso.length !== 1 || db.progresso[0].dados.items.q1.h !== 3) falhas.push("o progresso não subiu: " + JSON.stringify(db.progresso));
if (!db.provas.some(p => p.id === "jogo:cien" && p.dia === daqui(3) && p.conteudos.jogos.cien)) falhas.push("a prova não subiu: " + JSON.stringify(db.provas));
if (!/^Tudo salvo na conta/.test(textoDoStatus())) falhas.push("status depois de salvar: " + textoDoStatus());
await sincronizar();
if (db.partidas.length !== 2) falhas.push("salvar de novo duplicou partidas: " + db.partidas.length);
const tablet = foto();

/* ---- o celular, vazio: recebe tudo ---- */
localStorage.clear();
await sincronizar();
const anaC = daAna();
if (!anaC || anaC.id !== ana.id) falhas.push("o aluno não chegou ao celular: " + JSON.stringify(lerPerfis()));
else {
  if (hist(ana.id).length !== 2) falhas.push("as partidas não chegaram ao celular: " + hist(ana.id).length);
  if (!progCeu(ana.id) || progCeu(ana.id).items.q1.h !== 3) falhas.push("o progresso não chegou ao celular: " + JSON.stringify(progCeu(ana.id)));
  if (lerProvas().cien !== daqui(3)) falhas.push("a prova não chegou ao celular: " + JSON.stringify(lerProvas()));
  const pc = lerTodasProvas().find(x => x.id === "pcien");
  if (!pc || pc.materia !== "Ciências" || pc.nota !== "capítulo 3" || !pc.conteudos.cien || pc.conteudos.cien[0] !== m0 || !pc.conteudos.micro)
    falhas.push("a prova com matéria e conteúdos não chegou inteira ao celular: " + JSON.stringify(pc));
}
/* No celular ela joga: mais uma partida, 2 acertos a mais na q1, a missão de novo. */
const p = progCeu(ana.id);
p.items.q1.h += 2; p.missions[m0].concluidas += 1;
localStorage.setItem("sky_progress_v1:" + ana.id, JSON.stringify(p));
localStorage.setItem(HIST_CHAVE + ":" + ana.id, JSON.stringify([...hist(ana.id),
  {id: "22222222-2222-4222-8222-222222222222", q: Date.now(), j: "cien", m: m0, a: 3, n: 5}]));
await sincronizar();
const doCelular = db.progresso.find(l => l.aparelho !== db.progresso[0].aparelho);
if (db.partidas.length !== 3) falhas.push("a partida do celular não subiu: " + db.partidas.length);
if (!doCelular || doCelular.dados.items.q1.h !== 2 || doCelular.dados.missions[m0].concluidas !== 1)
  falhas.push("a parte do celular não é só o que ele fez: " + JSON.stringify(doCelular && doCelular.dados));
const celular = foto();

/* ---- de volta ao tablet: soma, sem contar duas vezes ---- */
usar(tablet);
await sincronizar(); await sincronizar();
if (progCeu(ana.id).items.q1.h !== 5) falhas.push("no tablet, 3 + 2 acertos não deram 5: " + progCeu(ana.id).items.q1.h);
if (progCeu(ana.id).missions[m0].concluidas !== 2) falhas.push("missões concluídas no tablet: " + progCeu(ana.id).missions[m0].concluidas);
if (hist(ana.id).length !== 3) falhas.push("a partida do celular não chegou ao tablet: " + hist(ana.id).length);

/* ---- apagar no tablet vale no celular; trazer de volta no celular vale no tablet ---- */
apagarPerfil(ana.id);
await sincronizar();
if (!db.alunos[0].apagado) falhas.push("apagar não marcou o aluno no banco");
const tabletSemAna = foto();
usar(celular);
await sincronizar();
if (daAna()) falhas.push("o aluno apagado no tablet continua no celular");
const lixo = ler(LIXO_CHAVE) || [];
const i = lixo.findIndex(l => l.id === ana.id);
if (i < 0) falhas.push("o aluno apagado no tablet não foi para a lixeira do celular");
else {
  restaurarDaLixeira(i);
  await sincronizar();
  if (db.alunos[0].apagado) falhas.push("trazer de volta não desmarcou no banco");
}
usar(tabletSemAna);
await sincronizar();
if (!daAna()) falhas.push("trazido de volta no celular, o aluno não voltou ao tablet");
else if (hist(ana.id).length !== 3 || progCeu(ana.id).items.q1.h !== 5)
  falhas.push("de volta, sem o que tinha: " + hist(ana.id).length + " partidas, " + JSON.stringify(progCeu(ana.id)));

/* ---- a prova tirada no tablet sai do celular ---- */
marcarProva("cien", null);
await sincronizar();
if (db.provas.some(p => p.id === "jogo:cien" && p.dia)) falhas.push("tirar a prova não chegou ao banco");
usar(celular);
await sincronizar();
if (lerTodasProvas().some(p => p.id === "jogo:cien")) falhas.push("a prova tirada no tablet continua no celular");
if (!lerTodasProvas().some(p => p.id === "pcien")) falhas.push("tirar uma prova levou a outra junto");

/* ---- sem rede: a partida espera, e o estado diz ---- */
localStorage.setItem(HIST_CHAVE + ":" + ana.id, JSON.stringify([...hist(ana.id),
  {id: "33333333-3333-4333-8333-333333333333", q: Date.now() + 5000, j: "cien", m: m0, a: 1, n: 5}]));
quebrado = true;
await sincronizar();
if (!/1 partida esperando/.test(textoDoStatus())) falhas.push("sem rede, o estado não diz o que espera: " + textoDoStatus());
quebrado = false;
await sincronizar();
if (!db.partidas.some(p => p.id === "33333333-3333-4333-8333-333333333333")) falhas.push("a partida que esperava não subiu quando a rede voltou");
if (/esperando/.test(textoDoStatus())) falhas.push("depois de subir, o estado ainda diz que espera: " + textoDoStatus());

/* ---- o menu não tem mais "Recuperar progresso" ---- */
document.getElementById("chipPerfil").click();
if (/Recuperar progresso/.test(document.getElementById("menuAluno").textContent)) falhas.push("o menu ainda oferece Recuperar progresso");
fecharMenuAluno();

_sessao = null; localStorage.clear();
fim({ ok: falhas.length === 0, detalhes: falhas,
      resumo: "dois aparelhos: aluno, partidas, progresso somado, apagar e trazer de volta, prova e sem rede" });
