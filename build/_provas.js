/* ---------- provas ----------
   Uma prova tem matéria, o que cai (missões de um ou mais jogos daquela
   matéria; lista vazia = o jogo todo), uma anotação opcional ("capítulo 3")
   e o dia. Fica no aparelho, por aluno (irmãos têm provas diferentes), e vai
   para a conta (build/_dados.js). O jogo é a chave do histórico: "hist",
   "mat"... ou "g_" + 12 caracteres do id, para os criados.

   Usado pela página inicial e pela tela de criar. As provas da versão
   anterior (um jogo e um dia) viram provas deste formato na primeira leitura. */
const PROVAS_CHAVE = "jogos_provas_v2";
const PROVAS_V1 = "jogos_provas_v1";
const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function _sufixoProva(){
  try{
    const l = JSON.parse(localStorage.getItem("jogos_perfis_v1")) || [];
    if(!l.length) return "";
    const id = localStorage.getItem("jogos_perfil_atual");
    return ":" + (l.find(p => p.id === id) || l[0]).id;
  }catch(e){ return ""; }
}
const chaveDoCriado = id => "g_" + String(id).replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase();
/* O dia de hoje no fuso de quem joga, como "AAAA-MM-DD". */
function hojeIso(d){
  d = d || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/* Quantos dias até a data (0 = hoje, negativo = já passou). */
function diasAte(iso, hoje){
  const [a, m, d] = String(iso).split("-").map(Number);
  const [ha, hm, hd] = (hoje || hojeIso()).split("-").map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 864e5);
}
const _ehDia = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

/* ---- guardar e ler ---- */
function _provasCruas(){
  const suf = _sufixoProva();
  let l = null;
  try{ l = JSON.parse(localStorage.getItem(PROVAS_CHAVE + suf)); }catch(e){}
  if(Array.isArray(l)) return l;
  // A versão anterior: jogo -> dia. Cada uma vira a prova daquele jogo todo.
  let v1 = {};
  try{ v1 = JSON.parse(localStorage.getItem(PROVAS_V1 + suf)) || {}; }catch(e){}
  l = Object.entries(v1).filter(([, d]) => _ehDia(d))
        .map(([j, d]) => ({id: "jogo:" + j, materia: "", conteudos: {[j]: []}, nota: "", dia: d, atualizado: Date.now()}));
  try{ localStorage.setItem(PROVAS_CHAVE + suf, JSON.stringify(l)); }catch(e){}
  return l;
}
function _gravarProvas(l){
  const suf = _sufixoProva();
  try{
    localStorage.setItem(PROVAS_CHAVE + suf, JSON.stringify(l));
    // "sujas": há mudança daqui para levar à conta (build/_dados.js).
    localStorage.setItem("jogos_provas_sujas_v1" + suf, "1");
  }catch(e){}
  if(typeof agendarSincronizar === "function") agendarSincronizar();
}
/* As provas de hoje em diante, a mais perto primeiro. A tirada (dia null) e
   a que já passou não contam. */
function lerTodasProvas(hoje){
  return _provasCruas().filter(p => p && _ehDia(p.dia) && diasAte(p.dia, hoje) >= 0)
    .sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0);
}
function guardarProva(p){
  const l = _provasCruas().filter(x => x.id !== p.id);
  l.push({...p, id: p.id || "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), atualizado: Date.now()});
  _gravarProvas(l);
  return l[l.length - 1];
}
/* Tirada fica marcada (dia null) até ir para a conta; depois sai. */
function tirarProvaPorId(id){
  _gravarProvas(_provasCruas().map(p => p.id === id ? {...p, dia: null, atualizado: Date.now()} : p));
}
const jogosDaProva = p => Object.keys(p.conteudos || {});
const provasDoJogo = (j, hoje) => lerTodasProvas(hoje).filter(p => j in (p.conteudos || {}));

/* ---- o jeito antigo, um jogo e um dia: a tela de jogo pronto e quem só
   quer saber "este jogo tem prova?" ---- */
function lerProvas(hoje){
  const m = {};
  lerTodasProvas(hoje).forEach(p => jogosDaProva(p).forEach(j => { if(!m[j]) m[j] = p.dia; }));
  return m;
}
function marcarProva(j, iso, materia){
  const id = "jogo:" + j, existe = _provasCruas().find(p => p.id === id);
  if(!iso){
    if(existe) tirarProvaPorId(id);
    else lerTodasProvas().filter(p => j in (p.conteudos || {})).forEach(p => tirarProvaPorId(p.id));
    return;
  }
  guardarProva({id, materia: (existe && existe.materia) || materia || "", conteudos: (existe && existe.conteudos) || {[j]: []},
                nota: (existe && existe.nota) || "", dia: iso});
}

/* ---- as datas, em palavras ---- */
/* "hoje", "amanhã", "sexta" (até 6 dias) ou "12/12". */
function quandoProva(iso, hoje){
  const n = diasAte(iso, hoje);
  if(n === 0) return "hoje";
  if(n === 1) return "amanhã";
  const [a, m, d] = iso.split("-").map(Number);
  if(n < 7) return DIAS_SEMANA[new Date(a, m - 1, d).getDay()];
  return String(d).padStart(2, "0") + "/" + String(m).padStart(2, "0");
}
const faltamDias = (iso, hoje) => { const n = diasAte(iso, hoje);
  return n === 0 ? "É hoje" : n === 1 ? "Falta 1 dia" : "Faltam " + n + " dias"; };
/* "sexta, 11 de dezembro". */
function diaPorExtenso(iso){
  const [a, m, d] = iso.split("-").map(Number), dt = new Date(a, m - 1, d);
  return DIAS_SEMANA[dt.getDay()] + ", " + d + " de " + MESES[m - 1];
}
/* Os atalhos de data, do jeito que se fala: amanhã, depois de amanhã, a
   próxima sexta, daqui a uma semana, 15 dias, um mês. Cada um com o dia que
   dá; sem repetir o mesmo dia. */
function datasRapidas(hoje){
  const base = hoje ? new Date(hoje + "T12:00:00") : new Date();
  const mais = n => { const d = new Date(base); d.setDate(d.getDate() + n); return hojeIso(d); };
  const umMes = (() => { const d = new Date(base); const dia = d.getDate(); d.setMonth(d.getMonth() + 1);
                         if(d.getDate() !== dia) d.setDate(0); return hojeIso(d); })();
  const sexta = (() => { const dd = (5 - base.getDay() + 7) % 7 || 7; return dd > 2 ? mais(dd) : null; })();
  const l = [["Amanhã", mais(1)], ["Depois de amanhã", mais(2)], sexta && ["Sexta", sexta],
             ["Daqui a uma semana", mais(7)], ["Daqui a 15 dias", mais(15)], ["Daqui a um mês", umMes]].filter(Boolean);
  const vistos = new Set();
  return l.filter(([, iso]) => !vistos.has(iso) && vistos.add(iso))
    .map(([rotulo, iso]) => ({rotulo, iso, dia: DIAS_CURTOS[new Date(iso + "T12:00:00").getDay()] + ", " + iso.slice(8) + "/" + iso.slice(5, 7)}));
}
/* Amanhã e os dias seguintes, em fichas ("Amanhã", "sex 11"). */
function diasProximos(n){
  const r = [];
  for(let i = 1; i <= n; i++){
    const d = new Date(); d.setDate(d.getDate() + i);
    r.push({iso: hojeIso(d), rotulo: i === 1 ? "Amanhã" : DIAS_CURTOS[d.getDay()] + " " + d.getDate()});
  }
  return r;
}
/* O que acontece com a prova marcada, numa frase. */
function oQueAcontece(iso){
  const n = diasAte(iso);
  if(n <= 7) return "Até lá, o cartão do topo leva a estudar o que cai.";
  const [a, m, d] = iso.split("-").map(Number), ini = new Date(a, m - 1, d - 7);
  return "A partir de " + String(ini.getDate()).padStart(2, "0") + "/" + String(ini.getMonth() + 1).padStart(2, "0")
    + ", uma semana antes, o que cai vira o destaque da página inicial.";
}

/* ---- o plano: o que falta e quanto por dia ----
   conteudos: lista de {j, m, nome, acc, comecou}. "Pronto" é 2 estrelas
   (70% ou mais) na missão. */
function planoDaProva(dia, conteudos, hoje){
  const n = Math.max(0, diasAte(dia, hoje));
  const prontos = conteudos.filter(c => c.acc >= 70);
  const faltam = conteudos.filter(c => c.acc < 70)
    .sort((a, b) => (b.comecou - a.comecou) || (a.acc - b.acc));
  const diasDeEstudo = Math.max(1, n);
  const porDia = faltam.length ? Math.ceil(faltam.length / diasDeEstudo) : 0;
  let frase;
  if(!conteudos.length) frase = "";
  else if(!faltam.length) frase = "Tudo pronto! Até lá, vale jogar tudo misturado.";
  else if(n === 0) frase = "É hoje: dá para revisar " + (faltam.length === 1 ? "o que falta." : "os " + faltam.length + " que faltam.");
  else frase = (faltam.length === 1 ? "Falta 1 conteúdo" : "Faltam " + faltam.length + " conteúdos")
    + (porDia <= 1 ? (faltam.length < n ? ": um por dia, com folga para revisar." : ": um por dia.") : ": " + porDia + " por dia.");
  return {prontos: prontos.length, total: conteudos.length, faltam, porDia, frase, proximo: faltam[0] || null};
}
