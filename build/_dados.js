/* ---------- dados no banco (DADOS.md) ----------
   O banco é a fonte da verdade; o aparelho guarda a cópia em que os jogos
   trabalham. A página inicial salva e lê sozinha: ao abrir, ao voltar para
   ela, ao entrar na conta e uns segundos depois de cada mudança. Os jogos
   mandam a partida assim que ela termina (motor/envio.js); o que não subir
   espera aqui.

   Ordem de cada vez: (1) os alunos (quem foi apagado ou renomeado em outro
   aparelho vale aqui), (2) as partidas deste aparelho sobem, (3) o progresso
   (a parte deste aparelho sobe; a dos outros desce), (4) as provas, (5) as
   partidas que chegaram de outros aparelhos. */
const APAGADOS_CHAVE = "jogos_apagados_v1";      // [{id, apagado}]: apagar/trazer de volta a subir
const REVER_CHAVE = "jogos_rever_v1";            // alunos a ler inteiros (novos aqui, ou trazidos de volta)
const MIGRADO_CHAVE = "jogos_migrado_v1";        // + ":" + conta: o bloco antigo já foi aberto
const LEU_ATE_CHAVE = "jogos_leu_ate_v1";        // + ":" + conta: até onde já leu as partidas (recebida)
const PROVAS_SUJAS_CHAVE = "jogos_provas_sujas_v1";
const SINC_CHAVE = "jogos_sinc_v1";              // + ":" + conta: quando salvou pela última vez
const LOTE_PARTIDAS = 400;

let _sinc = {rodando: false, deNovo: false, erro: "", timer: null};

/* O banco em cinco verbos. O teste troca por um banco de mentira. */
const bancoDados = {
  async ler(tabela, f = {}){
    const sb = await _cliente();
    let q = sb.from(tabela).select("*");
    Object.entries(f.eq || {}).forEach(([k, v]) => { q = q.eq(k, v); });
    if(f.gt) q = q.gt(f.gt[0], f.gt[1]);
    if(f.ordem) q = q.order(f.ordem[0], {ascending: f.ordem[1] !== false});
    if(f.limite) q = q.limit(f.limite);
    const {data, error} = await q;
    if(error) throw error;
    return data || [];
  },
  async gravar(tabela, linhas, conflito, soNovas){
    if(!linhas.length) return;
    const sb = await _cliente();
    const {error} = await sb.from(tabela).upsert(linhas, {onConflict: conflito, ignoreDuplicates: !!soNovas});
    if(error) throw error;
  },
  async mudar(tabela, valores, eq){
    const sb = await _cliente();
    let q = sb.from(tabela).update(valores);
    Object.entries(eq).forEach(([k, v]) => { q = q.eq(k, v); });
    const {error} = await q;
    if(error) throw error;
  },
  async apagarAntigos(tabela, coluna, antesDe){
    const sb = await _cliente();
    const {error} = await sb.from(tabela).delete().lt(coluna, antesDe);
    if(error) throw error;
  },
  async rpc(nome){
    const sb = await _cliente();
    const {data, error} = await sb.rpc(nome);
    if(error) throw error;
    return data;
  },
};

const _lerLista = k => { const v = ler(k); return Array.isArray(v) ? v : []; };
const _iso = ms => new Date(ms || Date.now()).toISOString();
const _ms = iso => iso ? Date.parse(iso) : 0;

/* Chamado a cada mudança: junta as mudanças de uns segundos numa ida só. */
function agendarSincronizar(){
  if(_sinc.rodando || typeof _sessao === "undefined" || !_sessao) return;
  clearTimeout(_sinc.timer);
  _sinc.timer = setTimeout(sincronizar, 4000);
}

async function sincronizar(){
  if(typeof _sessao === "undefined" || !_sessao) return;
  if(_sinc.rodando){ _sinc.deNovo = true; return; }
  clearTimeout(_sinc.timer);
  _sinc.rodando = true; pintarStatusConta();
  let mudou = false;
  try{
    const conta = _sessao.user.id, aparelho = idDoAparelho();
    // O bloco antigo (familias), uma vez por conta neste aparelho.
    if(!localStorage.getItem(MIGRADO_CHAVE + ":" + conta)){
      await bancoDados.rpc("migrar_minha_familia");
      localStorage.setItem(MIGRADO_CHAVE + ":" + conta, "1");
      mudou = true;
    }
    mudou = await _sincAlunos(conta) || mudou;
    await _subirPartidas(conta);
    mudou = await _sincProgresso(conta, aparelho) || mudou;
    mudou = await _sincProvas(conta) || mudou;
    mudou = await _baixarPartidas(conta) || mudou;
    // A lixeira do banco: o apagado há mais de 60 dias sai de vez.
    await bancoDados.apagarAntigos("alunos", "apagado", _iso(Date.now() - LIXO_DIAS * 864e5));
    localStorage.setItem(SINC_CHAVE + ":" + conta, String(Date.now()));
    _sinc.erro = "";
  }catch(e){
    _sinc.erro = navigator.onLine === false ? "offline" : "falhou";
  }finally{
    _sinc.rodando = false;
    if(mudou) desenhar(); else pintarStatusConta();
    if(_sinc.deNovo){ _sinc.deNovo = false; sincronizar(); }
  }
}

/* ---- 1. alunos ---- */
async function _sincAlunos(conta){
  let mudou = false;
  // Apagar e trazer de volta, feitos aqui, primeiro: senão a leitura abaixo
  // desfaria o que acabou de acontecer.
  const pend = _lerLista(APAGADOS_CHAVE);
  for(const x of pend) await bancoDados.mudar("alunos", {apagado: x.apagado ? _iso(x.apagado) : null, atualizado: _iso()}, {conta, id: x.id});
  if(pend.length) gravar(APAGADOS_CHAVE, []);

  const doBanco = await bancoDados.ler("alunos", {eq: {conta}});
  const porId = Object.fromEntries(doBanco.map(a => [a.id, a]));
  let perfis = lerPerfis();
  const lixo = _lerLista(LIXO_CHAVE);
  const rever = new Set(_lerLista(REVER_CHAVE));

  // Apagado em outro aparelho: vai para a lixeira daqui também.
  for(const a of doBanco.filter(a => a.apagado)){
    const p = perfis.find(x => x.id === a.id);
    if(p){ _moverParaLixeira(p, _ms(a.apagado)); perfis = lerPerfis(); mudou = true; }
  }
  // Trazido de volta em outro aparelho: sai da lixeira daqui.
  for(const a of doBanco.filter(a => !a.apagado)){
    const i = lixo.findIndex(l => l.id === a.id);
    if(i >= 0 && !perfis.some(p => p.id === a.id)){ _restaurarLocal(i); perfis = lerPerfis(); rever.add(a.id); mudou = true; }
  }
  // Novo ou mudado em outro aparelho: vale aqui; mudado aqui: sobe.
  const subir = [];
  for(const a of doBanco.filter(a => !a.apagado)){
    const p = perfis.find(x => x.id === a.id);
    if(!p){
      perfis.push({id: a.id, nome: a.nome, cor: a.cor, bicho: a.bicho || undefined, criado: _ms(a.criado), atualizado: _ms(a.atualizado)});
      rever.add(a.id); mudou = true;
    }else if(_ms(a.atualizado) > (p.atualizado || p.criado || 0)){
      Object.assign(p, {nome: a.nome, cor: a.cor, bicho: a.bicho || p.bicho, atualizado: _ms(a.atualizado)}); mudou = true;
    }else if((p.atualizado || 0) > _ms(a.atualizado)) subir.push(p);
  }
  perfis.filter(p => !porId[p.id]).forEach(p => subir.push(p));
  if(mudou) gravar(PERFIS_CHAVE, perfis);
  gravar(REVER_CHAVE, [...rever]);
  await bancoDados.gravar("alunos", subir.map(p => ({conta, id: p.id, nome: String(p.nome || "Aluno").slice(0, 16), cor: p.cor || "--alt-1",
    bicho: p.bicho || null, criado: _iso(p.criado), atualizado: _iso(p.atualizado || p.criado), apagado: null})), "conta,id");
  return mudou;
}

/* ---- 2. partidas que sobem ---- */
async function _subirPartidas(conta){
  for(const p of lerPerfis()){
    const h = _lerLista(HIST_CHAVE + ":" + p.id);
    const ate = Number(localStorage.getItem(SUBIU_CHAVE + ":" + p.id)) || 0;
    const novas = h.filter(x => x && x.q > ate && x.n > 0 && x.j);
    for(let i = 0; i < novas.length; i += LOTE_PARTIDAS){
      const lote = novas.slice(i, i + LOTE_PARTIDAS);
      await bancoDados.gravar("partidas", await Promise.all(lote.map(x => linhaDaPartida(conta, p.id, x))), "id", true);
      localStorage.setItem(SUBIU_CHAVE + ":" + p.id, String(Math.max(...lote.map(x => x.q))));
    }
  }
}
function partidasEsperando(){
  return lerPerfis().reduce((t, p) => {
    const ate = Number(localStorage.getItem(SUBIU_CHAVE + ":" + p.id)) || 0;
    return t + _lerLista(HIST_CHAVE + ":" + p.id).filter(x => x && x.q > ate && x.n > 0).length;
  }, 0);
}

/* ---- 3. progresso ---- */
async function _sincProgresso(conta, aparelho){
  const linhas = await bancoDados.ler("progresso", {eq: {conta}});
  let mudou = false;
  const subir = [];
  for(const p of lerPerfis()){
    const minhasChaves = chavesDeProgresso(p.id, BASES);
    const doAluno = linhas.filter(l => l.aluno === p.id);
    const jogos = new Set([...Object.keys(minhasChaves), ...doAluno.map(l => l.jogo)]);
    // null: este aparelho nunca leu os outros para este aluno (primeira vez aqui).
    const outrosAntes = ler(OUTROS_CHAVE + ":" + p.id);
    const outrosAgora = {};
    for(const j of jogos){
      const deOutros = doAluno.filter(l => l.jogo === j && l.aparelho !== aparelho)
        .sort((a, b) => _ms(a.atualizado) - _ms(b.atualizado)).map(l => l.dados);
      const outros = deOutros.length ? combinarProgresso(deOutros) : null;
      if(outros) outrosAgora[j] = outros;
      const chave = minhasChaves[j] || (PAGINA[j] ? BASES[j] + ":" + p.id : chaveDoJogoCriado(j, p.id));
      const local = ler(chave);
      // Na primeira vez neste aparelho, o que veio dos outros "antes" é o de
      // agora: senão o que já chegou pelo bloco antigo contaria duas vezes.
      // Depois, é o que leu da última vez (nada, se nenhum outro tinha o jogo).
      const antes = outrosAntes ? outrosAntes[j] : outros;
      const minha = local ? parteDoAparelho(local, antes) : null;
      const daqui = doAluno.find(l => l.jogo === j && l.aparelho === aparelho);
      if(minha && JSON.stringify(minha) !== JSON.stringify(daqui ? daqui.dados : null))
        subir.push({conta, aluno: p.id, jogo: j, aparelho, dados: minha, atualizado: _iso()});
      const novo = combinarProgresso([outros, minha].filter(Boolean));
      if(outros || local){
        if(JSON.stringify(novo) !== JSON.stringify(local)){ gravar(chave, novo); mudou = mudou || !!outros; }
      }
    }
    gravar(OUTROS_CHAVE + ":" + p.id, outrosAgora);
  }
  await bancoDados.gravar("progresso", subir, "conta,aluno,jogo,aparelho");
  return mudou;
}

/* ---- 4. provas ----
   Cada prova é uma linha (conta, aluno, id): matéria, o que cai e o dia;
   dia null é a prova tirada. Mudou aqui: sobe o daqui. Não mudou: vale o
   do banco. */
function _provasDoAluno(id){
  const l = ler(PROVAS_CHAVE + ":" + id);
  if(Array.isArray(l)) return l;
  const v1 = ler(PROVAS_V1 + ":" + id) || {};      // as antigas, um jogo e um dia
  return Object.entries(v1).filter(([, d]) => d).map(([j, d]) => ({id: "jogo:" + j, materia: "", conteudos: {[j]: []}, nota: "", dia: d}));
}
async function _sincProvas(conta){
  let mudou = false;
  const linhas = await bancoDados.ler("provas", {eq: {conta}});
  const subir = [];
  for(const p of lerPerfis()){
    const chave = PROVAS_CHAVE + ":" + p.id, sujas = PROVAS_SUJAS_CHAVE + ":" + p.id;
    const local = _provasDoAluno(p.id);
    if(localStorage.getItem(sujas)){
      local.forEach(x => subir.push({conta, aluno: p.id, id: x.id, materia: String(x.materia || "").slice(0, 60),
        conteudos: {jogos: x.conteudos || {}, nota: String(x.nota || "").slice(0, 200)}, dia: x.dia || null,
        jogo: null, atualizado: _iso(x.atualizado)}));
      gravar(chave, local.filter(x => x.dia));
      localStorage.removeItem(sujas);
    }else{
      const doBanco = linhas.filter(l => l.aluno === p.id && l.dia).map(l => ({id: l.id, materia: l.materia || "",
        conteudos: (l.conteudos && l.conteudos.jogos) || (l.jogo ? {[l.jogo]: []} : {}), nota: (l.conteudos && l.conteudos.nota) || "",
        dia: l.dia, atualizado: _ms(l.atualizado)}));
      const chaveDe = l => JSON.stringify(l.map(x => [x.id, x.materia, x.conteudos, x.nota, x.dia]).sort());
      if(chaveDe(doBanco) !== chaveDe(local.filter(x => x.dia))){ gravar(chave, doBanco); mudou = true; }
    }
  }
  await bancoDados.gravar("provas", subir, "conta,aluno,id");
  return mudou;
}

/* ---- 5. partidas de outros aparelhos ---- */
function _juntarHistorico(aluno, linhas){
  if(!linhas.length) return false;
  const k = HIST_CHAVE + ":" + aluno, h = _lerLista(k);
  const vistos = new Set(h.map(x => x.id || x.q + "|" + x.j + "|" + x.m));
  let novas = 0;
  for(const l of linhas){
    const x = {id: l.id, q: _ms(l.quando), j: l.jogo, m: l.missao, t: l.trilha || null, a: l.acertos, n: l.total, p: l.pontos, c: l.combo};
    if(vistos.has(x.id) || vistos.has(x.q + "|" + x.j + "|" + x.m)) continue;
    vistos.add(x.id); h.push(x); novas++;
  }
  if(!novas) return false;
  h.sort((a, b) => a.q - b.q);
  gravar(k, h.slice(-LOTE_PARTIDAS));
  // O que veio do banco não sobe de novo.
  const ate = Number(localStorage.getItem(SUBIU_CHAVE + ":" + aluno)) || 0;
  localStorage.setItem(SUBIU_CHAVE + ":" + aluno, String(Math.max(ate, ...h.map(x => x.q))));
  return true;
}
async function _baixarPartidas(conta){
  let mudou = false;
  // Aluno novo aqui (ou trazido de volta): as últimas partidas dele, inteiras.
  for(const id of _lerLista(REVER_CHAVE)){
    const linhas = await bancoDados.ler("partidas", {eq: {conta, aluno: id}, ordem: ["quando", false], limite: LOTE_PARTIDAS});
    mudou = _juntarHistorico(id, linhas) || mudou;
  }
  gravar(REVER_CHAVE, []);
  // As que chegaram ao banco desde a última leitura, de qualquer aparelho.
  const k = LEU_ATE_CHAVE + ":" + conta;
  const desde = localStorage.getItem(k) || "1970-01-01T00:00:00Z";
  const linhas = await bancoDados.ler("partidas", {eq: {conta}, gt: ["recebida", desde], ordem: ["recebida", true], limite: 1000});
  const porAluno = {};
  linhas.forEach(l => (porAluno[l.aluno] = porAluno[l.aluno] || []).push(l));
  const daqui = new Set(lerPerfis().map(p => p.id));
  Object.entries(porAluno).forEach(([a, ls]) => { if(daqui.has(a)) mudou = _juntarHistorico(a, ls) || mudou; });
  if(linhas.length) localStorage.setItem(k, linhas[linhas.length - 1].recebida);
  return mudou;
}

/* ---- a tela Conta: o estado, no lugar do botão ---- */
function textoDoStatus(){
  if(typeof _sessao === "undefined" || !_sessao) return "";
  if(_sinc.rodando) return "Salvando na conta…";
  const n = partidasEsperando();
  const esperando = n ? (n === 1 ? "1 partida esperando" : n + " partidas esperando") : "";
  if(_sinc.erro === "offline") return (esperando || "Sem internet") + (esperando ? " a internet voltar." : ": salva quando voltar.");
  if(_sinc.erro) return "Não deu para salvar agora" + (esperando ? " (" + esperando + ")" : "") + ". Tenta de novo sozinho.";
  const ult = Number(localStorage.getItem(SINC_CHAVE + ":" + _sessao.user.id)) || 0;
  return ult ? "Tudo salvo na conta · " + haQuanto(ult) : "";
}
function pintarStatusConta(){
  const e = document.getElementById("contaStatus");
  if(e) e.textContent = textoDoStatus();
}
addEventListener("online", () => sincronizar());
