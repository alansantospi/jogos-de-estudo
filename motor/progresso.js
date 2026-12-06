/* ---------- o progresso entre aparelhos (DADOS.md) ----------
   O banco guarda o progresso de cada jogo em linhas, uma por aparelho: cada
   aparelho só escreve a sua, e o total é a combinação delas. O aparelho
   guarda a cópia combinada (é o que os jogos leem e gravam, sem saber de
   nada disto) e, à parte, a soma do que veio dos outros aparelhos. A parte
   dele é a cópia menos os outros.

   Usado pela página inicial (que lê e grava no banco) e pelos jogos (que
   mandam a partida assim que ela termina). */
const APARELHO_CHAVE = "jogos_aparelho";
const OUTROS_CHAVE = "jogos_outros_v1";      // + ":" + aluno: {jogo: progresso dos outros aparelhos}
const SUBIU_CHAVE = "jogos_subiu_v1";        // + ":" + aluno: o "q" da última partida que subiu
const HISTORICO_CHAVE = "jogos_historico_v1";

function idDoAparelho(){
  let a = null;
  try{ a = localStorage.getItem(APARELHO_CHAVE); }catch(e){}
  if(!a){
    a = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try{ localStorage.setItem(APARELHO_CHAVE, a); }catch(e){}
  }
  return a;
}

const _num = v => typeof v === "number" && isFinite(v) ? v : 0;
const _CAMPOS = ["items", "missions", "trails", "best"];
const _NA_MISSAO = ["iniciada", "concluidas", "melhorAcc"];

/* A combinação: acertos, erros e missões concluídas somam; o melhor acerto
   e o recorde ficam com o maior; "começou" e trilha feita valem se valem em
   algum. Campo que não está nesta lista fica com o da última da lista
   (quem chama põe a mais recente, ou a deste aparelho, por último). */
function combinarProgresso(lista){
  const r = {items: {}, missions: {}, trails: {}, best: {score: 0, acc: 0}};
  for(const p of lista){
    if(!p || typeof p !== "object") continue;
    for(const [k, v] of Object.entries(p)) if(!_CAMPOS.includes(k)) r[k] = v;
    for(const [q, s] of Object.entries(p.items || {})){
      const t = r.items[q] || (r.items[q] = {e: 0, h: 0});
      t.e += _num(s && s.e); t.h += _num(s && s.h);
    }
    for(const [m, s] of Object.entries(p.missions || {})){
      if(!s) continue;
      const t = r.missions[m] || (r.missions[m] = {iniciada: false, concluidas: 0, melhorAcc: 0});
      for(const [k, v] of Object.entries(s)) if(!_NA_MISSAO.includes(k)) t[k] = v;
      t.iniciada = t.iniciada || !!s.iniciada;
      t.concluidas += _num(s.concluidas);
      t.melhorAcc = Math.max(t.melhorAcc, _num(s.melhorAcc));
    }
    for(const [k, v] of Object.entries(p.trails || {})) if(v) r.trails[k] = v;
    const b = p.best || {};
    r.best.score = Math.max(r.best.score, _num(b.score));
    r.best.acc = Math.max(r.best.acc, _num(b.acc));
  }
  return r;
}

/* A parte deste aparelho: a cópia menos o que veio dos outros. Só as
   contagens se subtraem (nunca abaixo de zero); o maior e o "ou" não mudam
   ao combinar de novo, então ficam como estão na cópia. */
function parteDoAparelho(local, outros){
  const r = JSON.parse(JSON.stringify(local || {}));
  const o = outros || {};
  for(const [q, s] of Object.entries(r.items || {})){
    const x = (o.items || {})[q] || {};
    s.e = Math.max(0, _num(s.e) - _num(x.e));
    s.h = Math.max(0, _num(s.h) - _num(x.h));
    if(!s.e && !s.h) delete r.items[q];
  }
  for(const [m, s] of Object.entries(r.missions || {})){
    const x = (o.missions || {})[m] || {};
    if(s) s.concluidas = Math.max(0, _num(s.concluidas) - _num(x.concluidas));
  }
  return r;
}

/* O id de uma partida sem id (as antigas): o mesmo cálculo do banco
   (id_da_partida): sha-256 de conta|aluno|q|jogo|missão. */
async function idDaPartida(conta, aluno, x){
  const txt = conta + "|" + aluno + "|" + x.q + "|" + x.j + "|" + (x.m || "all");
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)));
  const hex = [...h.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20, 32);
}
function novoIdDePartida(){
  try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
  return null;   // sem randomUUID, o id é calculado ao subir
}
async function linhaDaPartida(conta, aluno, x){
  return {id: x.id || await idDaPartida(conta, aluno, x), conta, aluno, jogo: x.j, missao: x.m || "all",
          trilha: x.t || null, acertos: x.a, total: x.n, pontos: x.p || 0, combo: x.c || 0,
          quando: new Date(x.q).toISOString()};
}

/* As chaves de progresso de um aluno neste aparelho: os jogos prontos
   (pelas bases conhecidas) e os criados ("gerado_<id>_progress_v1"), que
   viram o jogo "g_<id>", o mesmo nome do histórico. */
function chavesDeProgresso(aluno, bases){
  const r = {};
  Object.entries(bases || {}).forEach(([j, b]) => { r[j] = b + ":" + aluno; });
  try{
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i), m = /^gerado_([a-z0-9]{1,12})_progress_v1:(.+)$/.exec(k || "");
      if(m && m[2] === aluno) r["g_" + m[1]] = k;
    }
  }catch(e){}
  return r;
}
const chaveDoJogoCriado = (jogo, aluno) => "gerado_" + jogo.slice(2) + "_progress_v1:" + aluno;
