/* ---------- perfis ---------- */
const PERFIS_CHAVE = "jogos_perfis_v1";
const PERFIL_ATUAL = "jogos_perfil_atual";
const HIST_CHAVE = "jogos_historico_v1";
const CORES_PERFIL = ["--alt-1", "--alt-2", "--alt-3", "--alt-4"];
const BASES = {ing: "ttg_progress_v1", cien: "sky_progress_v1",
               hist: "historia_progress_v1", arte: "artes_progress_v1",
               mat: "matematica_progress_v1",
               gram: "gramatica_progress_v1",
               geo: "geografia_progress_v1",
               rest: "restaurante_progress_v1",
               micro: "microscopico_progress_v1"};
const MATERIA = {ing: "Inglês", cien: "Ciências", hist: "História", arte: "Arte",
                 mat: "Matemática", gram: "Gramática", geo: "Geografia",
                 rest: "Inglês (Eating Out)",
                 micro: "Ciências (Mundo microscópico)"};
const PAGINA = {ing: "time-travel-english.html", cien: "exploradores-do-ceu.html",
                hist: "historia.html", arte: "artes.html", mat: "matematica.html",
                gram: "gramatica.html", geo: "geografia.html",
                rest: "restaurante.html", micro: "microscopico.html"};

const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } };
/* Toda mudança daqui agenda salvar na conta (build/_dados.js). */
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {}
                           if(typeof agendarSincronizar === "function") agendarSincronizar(); };

function lerPerfis(){ return ler(PERFIS_CHAVE) || []; }
function perfilAtual(){
  const l = lerPerfis(); if(!l.length) return null;
  let id; try{ id = localStorage.getItem(PERFIL_ATUAL); }catch(e){}
  return l.find(p => p.id === id) || l[0];
}
function trocarPerfil(id){ try{ localStorage.setItem(PERFIL_ATUAL, id); }catch(e){} desenhar(); }
/* Tocar no aluno é escolher quem vai jogar: troca e já leva aos jogos, em
   vez de ficar parado na lista sem sinal de que algo mudou. */
function escolherPerfil(id){ trocarPerfil(id); ir("jogos"); }
function inicialDe(n){ return (n || "?").trim().charAt(0).toUpperCase(); }
function criarPerfil(nome){
  const l = lerPerfis();
  const p = {id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
             nome: String(nome).trim().slice(0, 16) || "Aluno",
             cor: CORES_PERFIL[l.length % CORES_PERFIL.length], criado: Date.now(), atualizado: Date.now(),
             // Cada aluno novo começa com um bicho diferente (entre os abertos):
             // dois irmãos não ficam com o mesmo rosto.
             bicho: BICHOS_ABERTOS[l.length % BICHOS_ABERTOS.length]};
  l.push(p); gravar(PERFIS_CHAVE, l); trocarPerfil(p.id); return p;
}
function adicionarPerfil(){
  const c = document.getElementById("novoNome");
  if(!c.value.trim()) return c.focus();
  criarPerfil(c.value); c.value = ""; ir("jogos");
}
function renomearPerfil(id){
  const l = lerPerfis(); const p = l.find(x => x.id === id);
  if(!p) return;
  const novo = prompt("Nome do aluno:", p.nome);
  if(novo === null) return;
  p.nome = String(novo).trim().slice(0, 16) || p.nome;
  p.atualizado = Date.now();
  gravar(PERFIS_CHAVE, l); desenhar();
}
/* Apagar não destrói: guarda na lixeira. Meses de estudo não podem sumir
   atrás de um clique e um "ok" — foi exatamente o que aconteceu uma vez. */
const LIXO_CHAVE = "jogos_lixeira_v1";
const LIXO_DIAS = 60;

function apagarPerfil(id){
  const p = lerPerfis().find(x => x.id === id);
  if(!p) return;
  const resumo = _quantoTem(id);
  const pergunta = "Apagar o perfil de " + p.nome + "?\n\n" + resumo
    + "\n\nFica na lixeira por " + LIXO_DIAS + " dias e dá para trazer de volta."
    + "\n\nPara confirmar, escreva o nome do aluno:";
  const digitado = prompt(pergunta, "");
  if(digitado === null) return;
  if(digitado.trim().toLowerCase() !== p.nome.trim().toLowerCase()){
    alert("O nome não confere. Nada foi apagado.");
    return;
  }
  _moverParaLixeira(p, Date.now());
  // Com conta, o apagado vale em todos os aparelhos (build/_dados.js).
  gravar(APAGADOS_CHAVE, [...(ler(APAGADOS_CHAVE) || []).filter(x => x.id !== id), {id, apagado: Date.now()}]);
  desenhar();
}

/* Leva os dados do aluno para a lixeira deste aparelho e o tira da lista.
   Também quando ele foi apagado em outro aparelho. */
function _moverParaLixeira(p, quando){
  const id = p.id, guardado = {};
  try{
    const chaves = [...Object.values(chavesDeProgresso(id, BASES)), HIST_CHAVE + ":" + id, PROVAS_CHAVE + ":" + id];
    chaves.forEach(k => {
      const v = localStorage.getItem(k);
      if(v !== null){ guardado[k] = v; localStorage.removeItem(k); }
    });
    const lixo = (ler(LIXO_CHAVE) || [])
      .filter(l => Date.now() - l.quando < LIXO_DIAS * 864e5 && l.id !== id);
    lixo.push({id, nome: p.nome, cor: p.cor, bicho: p.bicho, quando: quando || Date.now(), dados: guardado});
    gravar(LIXO_CHAVE, lixo);
  }catch(e){}
  gravar(PERFIS_CHAVE, lerPerfis().filter(x => x.id !== id));
}

/* Diz em português o que se perde, antes de perguntar. */
function _quantoTem(id){
  let missoes = 0, questoes = 0;
  Object.values(BASES).forEach(b => {
    const p = ler(b + ":" + id);
    if(!p) return;
    missoes += Object.values(p.missions || {}).filter(m => m && m.concluidas).length;
    questoes += Object.keys(p.items || {}).length;
  });
  const partidas = (ler(HIST_CHAVE + ":" + id) || []).length;
  const partes = [];
  if(missoes) partes.push(missoes + (missoes === 1 ? " missão concluída" : " missões concluídas"));
  if(questoes) partes.push(questoes + (questoes === 1 ? " questão" : " questões") + " com histórico");
  if(partidas) partes.push(partidas + (partidas === 1 ? " partida" : " partidas"));
  return partes.length ? "Tem " + partes.join(", ") + "." : "Não há progresso guardado.";
}

function _restaurarLocal(i){
  const lixo = ler(LIXO_CHAVE) || [];
  const l = lixo[i];
  if(!l) return null;
  const perfis = lerPerfis();
  if(!perfis.some(p => p.id === l.id))
    perfis.push({id: l.id, nome: l.nome, cor: l.cor, bicho: l.bicho, criado: l.quando, atualizado: Date.now()});
  gravar(PERFIS_CHAVE, perfis);
  Object.entries(l.dados || {}).forEach(([k, v]) => { try{ localStorage.setItem(k, v); }catch(e){} });
  gravar(LIXO_CHAVE, lixo.filter((_, n) => n !== i));
  return l;
}
function restaurarDaLixeira(i){
  const l = _restaurarLocal(i);
  if(!l) return;
  // Com conta: desmarca no banco e lê de volta o que ficou lá.
  gravar(APAGADOS_CHAVE, [...(ler(APAGADOS_CHAVE) || []).filter(x => x.id !== l.id), {id: l.id, apagado: null}]);
  gravar(REVER_CHAVE, [...new Set([...(ler(REVER_CHAVE) || []), l.id])]);
  trocarPerfil(l.id);
}

/* ---------- leitura do que os jogos salvaram ---------- */
/* Mesma origem, então a página inicial lê o progresso dos quatro. */
function sufixo(){ const p = perfilAtual(); return p ? ":" + p.id : ""; }
function progressoDe(jogo){ return ler(BASES[jogo] + sufixo()) || {items:{}, missions:{}, trails:{}}; }
function historico(){ return ler(HIST_CHAVE + sufixo()) || []; }

let DIAS = 30;
function periodo(d){ DIAS = d; desenhar(); }
function noPeriodo(l){
  if(!DIAS) return l;
  const corte = Date.now() - DIAS * 864e5;
  return l.filter(x => x.q >= corte);
}
const pct = (a, n) => n ? Math.round(a / n * 100) : 0;
/* De que jogo é uma linha do histórico. Os prontos estão nas tabelas de
   cima; o criado na conta grava "g_" + os 12 primeiros caracteres do id (o
   mesmo corte de `montarJogo`) e é achado na lista de jogos criados. Jogo
   que não se acha (apagado, ou de outra conta) devolve null, e quem lista
   o deixa de fora em vez de mostrar "undefined". */
const ATALHOS = {all: "Tudo misturado", review: "Revisar meus erros"};
function jogoDe(j){
  if(PAGINA[j]) return {materia: MATERIA[j], pagina: PAGINA[j], missoes: MISSOES[j] || {}};
  if(!/^g_/.test(j)) return null;
  const c = (ler(CRIADOS) || []).find(x =>
    String(x.id).replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase() === j.slice(2));
  if(!c) return null;
  const missoes = {};
  (Array.isArray(c.missoes) ? c.missoes : []).forEach(m => { if(m && m.id) missoes[m.id] = m.nome; });
  return {materia: c.titulo || c.materia || "Meu jogo", pagina: "jogar.html?id=" + encodeURIComponent(c.id), missoes};
}
const nomeMissao = (j, m) => { const g = jogoDe(j); return (g && g.missoes[m]) || ATALHOS[m] || m; };
const materiaDe = j => { const g = jogoDe(j); return g ? g.materia : "Jogo apagado"; };

/* ---------- desenho ---------- */
function desenhar(){
  const p = perfilAtual();
  const chip = document.getElementById("chipPerfil");
  // Sem aluno, o "+" vai em traço sobre a carta: branco sobre o cinza claro
  // do escuro dava 1,9:1.
  if(p){ chip.innerHTML = rostoDoPerfil(p, "rostoChip"); chip.style.setProperty("--cor-perfil", "var(" + p.cor + ")"); }
  else { chip.textContent = "+"; chip.style.removeProperty("--cor-perfil"); }
  chip.classList.toggle("com-rosto", !!p);
  chip.classList.toggle("vazio-perfil", !p);
  chip.title = p ? p.nome : "Escolher aluno";
  chip.setAttribute("aria-label", p ? p.nome + ": trocar de aluno e conta" : "Escolher aluno e conta");
  document.getElementById("subtitulo").textContent = p ? "Jogando como " + p.nome : "";
  pintarPerfis(); pintarDias(); pintarJogos(); pintarHistorico(); pintarAlbum(); pintarConta();
}

function pintarPerfis(){
  const c = document.getElementById("listaPerfis");
  const atual = perfilAtual();
  const l = lerPerfis();
  c.innerHTML = l.map(p =>
    '<div class="perfil' + (atual && atual.id === p.id ? " atual" : "") + '">'
    + '<button class="avatar com-rosto" style="--cor-perfil:var(' + p.cor + ')" onclick="escolherPerfil(\'' + p.id + '\')"'
    + ' aria-label="Jogar como ' + esc(p.nome) + '">'
    + rostoDoPerfil(p, "rosto-" + p.id) + "</button>"
    + '<button class="perfil-nome" onclick="renomearPerfil(\'' + p.id + '\')"'
    + ' aria-label="Renomear ' + esc(p.nome) + '">' + esc(p.nome) + "</button>"
    + '<button class="apagar" onclick="apagarPerfil(\'' + p.id + '\')" aria-label="Apagar ' + esc(p.nome) + '">remover</button>'
    + "</div>").join("")
    || '<p class="vazio">Nenhum aluno ainda. Crie o primeiro abaixo.</p>';

  const lixo = (ler(LIXO_CHAVE) || []).filter(l => Date.now() - l.quando < LIXO_DIAS * 864e5);
  const cx = document.getElementById("lixeira");
  cx.innerHTML = lixo.length
    ? "<h3>Na lixeira</h3>" + lixo.map((l, i) =>
        '<div class="lixo-item"><b>' + esc(l.nome) + "</b>"
        + "<span>apagado " + haQuanto(l.quando) + "</span>"
        + '<button class="fantasma" onclick="restaurarDaLixeira(' + i + ')">Trazer de volta</button>'
        + "</div>").join("")
    : "";
}
function esc(t){ return String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

/* ---------- dias seguidos e álbum (conquistas.js) ---------- */
const _ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
/* O bichinho com uma frase só: os dias seguidos e o que falta no álbum
   eram dois blocos; na entrada cabe uma fala curta, e o resto é o cartão
   "Agora". */
function falaDaSaudacao(d, nFig, jogou, temSugestao){
  const prox = ACESSORIOS.find(a => nFig < a.min);
  const falta = prox ? prox.min - nFig : 0;
  const album = prox && falta <= 2
    ? (falta === 1 ? "Falta 1 figurinha para " : "Faltam " + falta + " figurinhas para ") + prox.nome + "!" : "";
  if(!jogou) return temSugestao ? "Oi! Que tal começar por aqui?" : "Oi! Escolha um jogo para começar.";
  if(d.jogouHoje && d.atual >= 2) return d.atual + " dias seguidos!" + (album ? " " + album : "");
  if(!d.jogouHoje && d.atual >= 1) return "Jogue hoje para manter " + (d.atual > 1 ? "os seus " + d.atual + " dias" : "a sequência") + "!";
  return album || "Que bom te ver de novo!";
}
function _saudacao(){
  const h = historico(), d = diasSeguidos(h), n = figurinhasDe(h).length;
  const jogou = h.length > 0 || Object.keys(BASES).some(j => Object.keys(progressoDe(j).missions || {}).length);
  return {n, fala: falaDaSaudacao(d, n, jogou, !!sugestaoAgora())};
}
function pintarDias(){
  const c = document.getElementById("saudacao"), s = _saudacao();
  c.innerHTML = '<div class="saudacao">' + bichoSvg("mascoteInicio", bichoEscolhido(s.n), nivelDoMascote(s.n), "feliz")
    + '<p class="fala">' + esc(s.fala) + "</p></div>";
}
/* O álbum primeiro (a aba se chama Álbum): a conta e o próximo prêmio, as
   figurinhas, e no fim os prêmios que elas abrem, os bichos e os enfeites.
   Escolher o bicho fecha o álbum em vez de abri-lo; trocar também se faz
   pelo menu do aluno (o bicho é o rosto dele). */
function _proximoPremio(n){
  const b = BICHOS.filter(x => n < x.min).sort((a, c) => a.min - c.min)[0];
  const a = ACESSORIOS.find(x => n < x.min);
  const p = [b && {min: b.min, txt: "o bicho " + b.nome}, a && {min: a.min, txt: a.nome}].filter(Boolean).sort((x, y) => x.min - y.min)[0];
  return p ? "Com " + p.min + ", você ganha " + p.txt + "!" : "Você já ganhou todos os prêmios!";
}
function pintarAlbum(){
  const tem = new Set(figurinhasDe(historico()));
  document.getElementById("albumConta").textContent =
    tem.size + " de " + FIGURINHAS.length + " figurinhas" + (perfilAtual() ? " de " + perfilAtual().nome : "") + ". " + _proximoPremio(tem.size);
  document.querySelector("#albumBarra span").style.width = Math.round(tem.size / FIGURINHAS.length * 100) + "%";
  const nivel = nivelDoMascote(tem.size), meu = bichoEscolhido(tem.size);
  document.getElementById("enfeites").innerHTML = ACESSORIOS.map((a, i) => {
    const ok = tem.size >= a.min;
    return '<li class="enfeite' + (ok ? " ganho" : "") + '">'
      + '<span class="enfeite-arte">' + bichoSvg("enfeite-" + a.id, meu, i + 1, ok ? "feliz" : "") + "</span>"
      + "<b>" + a.nome.replace(/^(um|uma) /, "") + "</b>"
      + "<small>" + (ok ? "Ganho" : "com " + a.min + " figurinhas") + "</small></li>";
  }).join("");
  document.getElementById("album").innerHTML = FIGURINHAS.map(f =>
    figurinhaHtml(f, tem.has(f.id), '<span class="fig-desc">' + esc(f.desc) + "</span>")).join("");
  pintarBichos(tem.size);
}

/* Na moldura das figurinhas: fundo de raios na cor do bicho, selo da
   raridade; o trancado é a silhueta, como a figurinha que falta. */
function _botaoBicho(b, n, nivel, atual, prefixo, acao){
  const aberto = n >= b.min, eu = b.id === atual;
  return '<button type="button" class="bicho fig ' + (aberto ? "r-" + b.raridade : "fig-falta") + (eu ? " escolhido" : "") + '"'
    + ' style="--c1:' + b.cor[0] + ";--c2:" + b.cor[1] + '"'
    + (aberto ? ' onclick="' + acao + "('" + b.id + "')\"" : " disabled")
    + ' aria-pressed="' + eu + '">'
    + '<span class="fig-arte">' + bichoSvg(prefixo + b.id, b.id, nivel, eu ? "feliz" : "") + "</span>"
    + "<b>" + (aberto ? b.nome : "?") + "</b>"
    + (aberto ? "<small>" + (eu ? "Escolhido" : RARIDADE_NOME[b.raridade]) + "</small>"
              : '<span class="fig-desc">abre com ' + b.min + " figurinhas</span>") + "</button>";
}
function pintarBichos(n){
  const atual = bichoEscolhido(n), nivel = nivelDoMascote(n);
  document.getElementById("bichos").innerHTML = BICHOS.map(b => _botaoBicho(b, n, nivel, atual, "bicho-", "escolherBicho")).join("");
}

function escolherBicho(id){ guardarBicho(id); desenhar(); }

/* Trocar o bichinho pelo menu do aluno: só os abertos, e um aviso de
   quantos faltam abrir, que leva ao álbum. */
function pintarTrocaBicho(){
  const n = figurinhasDe(historico()).length, atual = bichoEscolhido(n), nivel = nivelDoMascote(n);
  const abertos = BICHOS.filter(b => n >= b.min), faltam = BICHOS.length - abertos.length;
  document.getElementById("bichosAbertos").innerHTML = abertos.map(b => _botaoBicho(b, n, nivel, atual, "troca-", "escolherNaTroca")).join("");
  document.getElementById("maisBichos").innerHTML = faltam
    ? (faltam === 1 ? "Falta abrir 1 bicho" : "Faltam abrir " + faltam + " bichos") + ' com figurinhas. <a href="#album" onclick="document.getElementById(\'dlgBicho\').close()">Ver o álbum</a>'
    : "Você já abriu todos os bichos!";
}
function abrirTrocaBicho(){ fecharMenuAluno(); pintarTrocaBicho(); document.getElementById("dlgBicho").showModal(); }
function escolherNaTroca(id){ guardarBicho(id); desenhar(); pintarTrocaBicho(); }

/* Quem aparece nas capas é o bichinho do aluno. Todas as cenas apontam para a
   mesma peça do sprite (`build/capas/_bichos.svg`): trocar aqui troca em todas. */
function pintarCapas(){
  const u = document.getElementById("capaBicho");
  if(u) u.setAttribute("href", "#capa-" + bichoEscolhido(figurinhasDe(historico()).length));
}

function pintarJogos(){
  pintarCapas();
  /* Selo por matéria: quantas missões já foram concluídas. */
  /* A barra na base do cartão, de ponta a ponta, como num streaming: só
     para o que já começou. O texto fica para quem ouve a tela. */
  const provas = lerProvas();
  document.querySelectorAll(".mini[data-jogo]").forEach(e => {
    const g = e.dataset.jogo, ms = progressoDe(g).missions || {};
    const lista = Object.keys(MISSOES[g] || {}).filter(m => !_ATALHO(m));
    const feitas = lista.filter(m => ms[m] && ms[m].concluidas).length;
    const comecou = feitas || lista.some(m => ms[m] && ms[m].iniciada);
    e.innerHTML = comecou ? '<span class="so-leitor">' + feitas + " de " + lista.length + " missões</span>" : "";
    e.style.setProperty("--p", Math.max(feitas / (lista.length || 1) * 100, 4) + "%");
    porSelo(e.closest("a.jogo"), seloDoJogo(g, provas, feitas, lista.length));
    // "Ciências · 8 missões": a conta entra pelo CSS, para o texto da matéria
    // continuar sendo só a matéria (é por ele que os jogos se agrupam).
    e.closest("a.jogo").querySelector(".materia").dataset.missoes = lista.length + (lista.length === 1 ? " missão" : " missões");
  });

  pintarFileiras();
  pintarMissoes();
  pintarMaterias();
  pintarAgora();
  if(_vendo) pintarVer(_vendo);
}

/* ---------- selo no canto do cartão ----------
   No máximo um, para não poluir: a prova marcada; o jogo a uma missão do
   fim; o jogo criado que ainda não foi aberto. */
function seloDoJogo(j, provas, feitas, total, novo){
  if(provas[j]) return {cls: "prova", txt: "Prova " + quandoProva(provas[j])};
  if(total > 1 && feitas === total - 1) return {cls: "quase", txt: "Falta 1 missão"};
  if(novo) return {cls: "novo", txt: "Novo"};
  return null;
}
function porSelo(a, selo){
  if(!a) return;
  const velho = a.querySelector(".selo"); if(velho) velho.remove();
  if(!selo) return;
  const s = document.createElement("span");
  s.className = "selo " + selo.cls; s.textContent = selo.txt;
  a.querySelector(".marca").after(s);
}

/* ---------- fileiras, como num streaming ----------
   A grade de nove cartões ocupava umas quatro telas no celular. Agora são
   fileiras que correm para o lado, por situação: Continuar (o que ela já
   jogou, o mais recente primeiro), Meus jogos e Para começar (o que ainda
   não abriu, por matéria). Fileira vazia não aparece. Com uma matéria
   passando de uns três jogos, ela ganha fileira própria. */
let _ordemEscola = null;
function pintarFileiras(){
  const cont = document.getElementById("filaContinuar"), com = document.getElementById("filaComecar");
  if(!cont || !com) return;
  if(!_ordemEscola) _ordemEscola = [...com.children];       // a ordem do HTML: por matéria
  const jogoDe_ = li => Object.keys(PAGINA).find(j => PAGINA[j] === li.querySelector("a.jogo").getAttribute("href"));
  const quando = {};
  historico().forEach(x => { if(PAGINA[x.j]) quando[x.j] = Math.max(quando[x.j] || 0, x.q || 0); });
  const jogou = j => quando[j] || Object.keys(progressoDe(j).missions || {}).length;
  const ja = _ordemEscola.filter(li => jogou(jogoDe_(li)))
    .sort((a, b) => (quando[jogoDe_(b)] || 0) - (quando[jogoDe_(a)] || 0));
  const nao = _ordemEscola.filter(li => !jogou(jogoDe_(li)));
  cont.replaceChildren(...ja); com.replaceChildren(...nao);
  /* Em Continuar, o cartão diz o próximo passo naquele jogo. */
  _ordemEscola.forEach(li => {
    const velho = li.querySelector(".prox"); if(velho) velho.remove();
    if(!ja.includes(li)) return;
    const p = document.createElement("span");
    p.className = "prox"; p.textContent = _passoNoJogo(jogoDe_(li)).acao;
    li.querySelector(".nome").after(p);
  });
  document.getElementById("secContinuar").hidden = !ja.length;
  document.getElementById("secComecar").hidden = !nao.length;
  limitar(document.getElementById("secContinuar"), "continuar");
  limitar(document.getElementById("secComecar"), "comecar");
  document.querySelectorAll(".secao-fila").forEach(_setas);
}
/* Até 8 cartões por fileira. O que passa disso fica na página inteira:
   "Ver todos (N)" no título e um último cartão que leva para lá. */
const LIMITE_FILA = 8;
function limitar(sec, rota){
  const ul = sec && sec.querySelector(".fila"); if(!ul) return;
  ul.querySelectorAll(".ver-todos").forEach(x => x.remove());
  const itens = [...ul.children].filter(li => li.querySelector("a.jogo"));
  itens.forEach((li, i) => li.classList.toggle("alem", i >= LIMITE_FILA));
  const sobra = itens.length > LIMITE_FILA;
  const link = sec.querySelector(".ver-link");
  if(link){ link.hidden = !sobra; link.textContent = "Ver todos (" + itens.length + ")"; }
  if(sobra) ul.insertAdjacentHTML("beforeend", '<li class="ver-todos"><a href="#ver/' + rota + '">'
    + "<b>Ver todos</b><span>mais " + (itens.length - LIMITE_FILA) + "</span></a></li>");
}

/* ---------- matérias ----------
   Uma fileira só, com um cartão por matéria: os jogos prontos e os criados
   juntos. A matéria do jogo criado é texto livre, então as grafias parecidas
   se juntam ("Língua Portuguesa" e "Gramática" vão para Português) e o que
   não casar com nenhuma vai para Outras. */
const GRUPOS = {
  arte: {nome: "Arte", cls: "arte", ic: "nota"},
  ciencias: {nome: "Ciências", cls: "ciencias", ic: "terra"},
  geografia: {nome: "Geografia", cls: "geografia", ic: "globo"},
  historia: {nome: "História", cls: "historia", ic: "prensa"},
  ingles: {nome: "Inglês", cls: "ingles", ic: "livro"},
  matematica: {nome: "Matemática", cls: "matematica", ic: "regua"},
  portugues: {nome: "Português", cls: "gramatica", ic: "letras"},
  outras: {nome: "Outras", cls: "outras", ic: "livro"}};
function grupoDe(texto){
  const t = String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if(/^(lingua portuguesa|portugues|gramatica|redacao|literatura|ortografia)/.test(t)) return "portugues";
  if(/^(ingles|english)/.test(t)) return "ingles";
  if(/^cienc/.test(t)) return "ciencias";
  if(/^matem/.test(t)) return "matematica";
  if(/^hist/.test(t)) return "historia";
  if(/^geog/.test(t)) return "geografia";
  if(/^arte/.test(t)) return "arte";
  return "outras";
}
/* Todos os cartões de jogo das fileiras (prontos e criados), sem repetir. */
function _todosOsCartoes(){
  return ["filaContinuar", "gradeMeus", "filaComecar"].flatMap(id => [...document.getElementById(id).children])
    .filter(li => li.querySelector("a.jogo") && !li.classList.contains("criando"));
}
const _grupoDoCartao = li => grupoDe((li.querySelector(".materia") || {}).textContent);
function pintarMaterias(){
  const ul = document.getElementById("filaMaterias"); if(!ul) return;
  const por = {};
  _todosOsCartoes().forEach(li => (por[_grupoDoCartao(li)] = por[_grupoDoCartao(li)] || []).push(li));
  const chaves = Object.keys(por).sort((a, b) => a === "outras" ? 1 : b === "outras" ? -1
    : GRUPOS[a].nome.localeCompare(GRUPOS[b].nome, "pt-BR"));
  ul.innerHTML = chaves.map(k => {
    const g = GRUPOS[k], lis = por[k];
    let feitas = 0, total = 0;
    lis.forEach(li => { const m = li.querySelector(".mini[data-jogo]"); if(!m) return;
      const ms = progressoDe(m.dataset.jogo).missions || {};
      Object.keys(MISSOES[m.dataset.jogo] || {}).filter(x => !_ATALHO(x)).forEach(x => { total++; if(ms[x] && ms[x].concluidas) feitas++; }); });
    return '<li class="' + g.cls + '"><a class="jogo cartao-materia' + (lis.length > 1 ? " pilha" : "") + (lis.length > 2 ? " pilha-2" : "")
      + '" href="#materia/' + k + '">'
      + '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + g.ic + '"/></svg>'
      + '<span class="nome">' + g.nome + "</span>"
      + '<span class="conta-materia">' + lis.length + (lis.length === 1 ? " jogo" : " jogos")
      + (feitas ? " · " + feitas + " de " + total + " missões" : "") + "</span>"
      + (feitas ? '<span class="mini" style="--p:' + Math.max(feitas / total * 100, 4) + '%"></span>' : "")
      + "</a></li>";
  }).join("");
  const sec = document.getElementById("secMaterias");
  sec.hidden = chaves.length < 2;
  _setas(sec);
}

/* O padrão de fundo de um jogo criado: um de cinco, sempre o mesmo para ele. */
const padraoDe = id => "p-" + [...String(id)].reduce((t, c) => t + c.charCodeAt(0), 0) % 5;

/* ---------- fileiras de missões ----------
   Cartões de missão, não de jogo, com a cor e o desenho do jogo dela e o
   número que importa. Só aparecem com conteúdo, na ordem da urgência:
   Para a prova (com duas provas ou mais; uma só, o cartão Agora já cuida),
   Revisar o que errou (1 estrela, abaixo de 70%, a pior primeiro) e Quase lá
   (parou no meio; 2 estrelas, a uma da terceira). Uma missão não aparece em
   duas fileiras. */
function _vistaDoJogo(j){
  if(PAGINA[j]){
    const a = document.querySelector('#v-jogos a.jogo[href="' + PAGINA[j] + '"]');
    return {cls: a ? [...a.parentElement.classList].filter(c => c !== "alem").join(" ") : "",
            ic: a ? a.querySelector(".marca use").getAttribute("href").slice(3) : "livro",
            nome: a ? a.querySelector(".nome").textContent : MATERIA[j]};
  }
  const c = (ler(CRIADOS) || []).find(x => _idHist(x.id) === j);
  return {cls: "gerado " + padraoDe(c ? c.id : j), ic: "livro", nome: c ? c.titulo : "Meu jogo",
          cor: c && typeof corDoJogo === "function" ? CORES_JOGO[corDoJogo(c)].valor : ""};
}
function cartaoMissao(j, titulo, metrica, href, pct, rotulo){
  const v = _vistaDoJogo(j);
  return '<li class="' + v.cls + '"' + (v.cor ? ' style="--cor-jogo:' + v.cor + '"' : "") + '>'
    + '<a class="jogo cartao-missao" href="' + href + '">'
    + '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + v.ic + '"/></svg>'
    + '<span class="jogo-da-missao">' + esc(rotulo || v.nome) + "</span>"
    + '<span class="nome">' + esc(titulo) + "</span>"
    + '<span class="metrica">' + metrica + "</span>"
    + (pct != null ? '<span class="mini" style="--p:' + Math.max(pct, 4) + '%"></span>' : "")
    + "</a></li>";
}
function _pintarFila(secId, ulId, rota, itens){
  const sec = document.getElementById(secId), ul = document.getElementById(ulId);
  if(!sec || !ul) return;
  ul.innerHTML = itens.join("");
  sec.hidden = !itens.length;
  limitar(sec, rota);
  _setas(sec);
}
function pintarMissoes(){
  /* Para a prova: uma por cartão, com o preparo (conteúdos prontos). Com
     uma só, o cartão Agora já cuida dela. */
  const provas = lerTodasProvas().filter(p => conteudosDaProva(p).length);
  _pintarFila("secProvas", "filaProvas", "provas", provas.length < 2 ? [] : provas.map(p => {
    const conts = conteudosDaProva(p), plano = planoDaProva(p.dia, conts), c = plano.proximo || conts[0];
    const titulo = materiaDaProva(p);
    return cartaoMissao(c.j, titulo, faltamDias(p.dia) + " · " + plano.prontos + " de " + plano.total + " prontos",
                        plano.proximo ? c.href : jogoDe(c.j).pagina + "#missao/all", plano.total ? plano.prontos / plano.total * 100 : null,
                        "Prova " + quandoProva(p.dia));
  }));
  /* Missões dos jogos prontos (os criados ainda não guardam o andamento aqui). */
  const fracas = [], quase = [];
  Object.keys(PAGINA).forEach(j => {
    const st = progressoDe(j).missions || {};
    Object.keys(MISSOES[j] || {}).filter(m => !_ATALHO(m)).forEach(m => {
      const d = st[m]; if(!d) return;
      const href = PAGINA[j] + "#missao/" + encodeURIComponent(m), acc = d.melhorAcc || 0;
      if(d.concluidas && acc && _estrelas(acc) === 1) fracas.push({j, m, acc, href});
      else if(d.iniciada && !d.concluidas) quase.push({j, m, acc, href, ordem: 0});
      else if(d.concluidas && _estrelas(acc) === 2) quase.push({j, m, acc, href, ordem: 1});
    });
  });
  fracas.sort((a, b) => a.acc - b.acc);
  _pintarFila("secErros", "filaErros", "erros", fracas.map(x =>
    cartaoMissao(x.j, MISSOES[x.j][x.m], x.acc + "% de acerto · 1 estrela", x.href, x.acc)));
  quase.sort((a, b) => a.ordem - b.ordem || b.acc - a.acc);
  _pintarFila("secQuase", "filaQuase", "quase", quase.map(x =>
    cartaoMissao(x.j, MISSOES[x.j][x.m], x.ordem ? "2 estrelas · falta 1" : "Parou no meio", x.href, x.ordem ? x.acc : null)));
}

/* ---------- a página inteira: "Ver todos" e cada matéria ----------
   Os mesmos cartões, copiados das fileiras, numa grade com a descrição. */
let _vendo = null;
const _FILAS = {provas: ["filaProvas", "Para a prova"], erros: ["filaErros", "Revisar o que errou"],
                quase: ["filaQuase", "Quase lá"], continuar: ["filaContinuar", "Continuar"], meus: ["gradeMeus", "Meus jogos"], comecar: ["filaComecar", "Para começar"]};
function pintarVer(rota){
  _vendo = rota;
  const [tipo, chave] = rota.split("/");
  let titulo = "", lis = [];
  if(tipo === "materia" && GRUPOS[chave]){
    titulo = GRUPOS[chave].nome;
    lis = _todosOsCartoes().filter(li => _grupoDoCartao(li) === chave);
  }else if(tipo === "ver" && _FILAS[chave]){
    titulo = _FILAS[chave][1];
    lis = [...document.getElementById(_FILAS[chave][0]).children].filter(li => li.querySelector("a.jogo"));
  }
  document.getElementById("verTitulo").textContent = titulo || "Nada por aqui";
  document.getElementById("verSub").textContent = lis.length ? lis.length + (lis.length === 1 ? " jogo" : " jogos") : "";
  const g = document.getElementById("verGrade");
  g.replaceChildren(...lis.map(li => { const c = li.cloneNode(true); c.classList.remove("alem"); return c; }));
  if(!lis.length) g.innerHTML = '<li class="vazio">Nenhum jogo aqui ainda.</li>';
}

/* No desktop, setas: mouse não arrasta para o lado. Só aparecem quando a
   fileira não cabe, e apagam na ponta. */
const _suave = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
function _setas(sec){
  const fila = sec.querySelector(".fila"), b = sec.querySelectorAll(".seta");
  if(!fila || b.length < 2) return;
  const atualizar = () => {
    const max = fila.scrollWidth - fila.clientWidth;
    sec.classList.toggle("rola", max > 4);
    b[0].disabled = fila.scrollLeft <= 2;
    b[1].disabled = fila.scrollLeft >= max - 2;
  };
  if(!fila.dataset.setas){
    fila.dataset.setas = "1";
    fila.addEventListener("scroll", atualizar, {passive: true});
    addEventListener("resize", atualizar);
    b.forEach(x => x.onclick = () => fila.scrollBy({left: +x.dataset.dir * fila.clientWidth * 0.85, behavior: _suave()}));
  }
  requestAnimationFrame(atualizar);
}

/* ---------- prévia ao passar o mouse (só no computador) ----------
   O cartão da fileira é curto: arte, matéria e nome. Parado em cima dele,
   abre por cima uma prévia maior, como num streaming: a descrição, o
   andamento, o próximo passo e Jogar. No toque não existe "passar por cima":
   o cartão leva direto ao jogo, e a descrição está na página da matéria. */
const _comMouse = () => matchMedia("(hover:hover) and (pointer:fine)").matches;
let _previaTimer = null, _previa = null;
function fecharPrevia(){ clearTimeout(_previaTimer); if(_previa){ _previa.remove(); _previa = null; } }
function abrirPrevia(a){
  fecharPrevia();
  const r = a.getBoundingClientRect(); if(!r.width) return;
  const css = getComputedStyle(a), mini = a.querySelector(".mini[data-jogo]"), j = mini && mini.dataset.jogo;
  let href = a.getAttribute("href"), passo = "", prog = "";
  if(j){
    const ms = progressoDe(j).missions || {}, lista = Object.keys(MISSOES[j] || {}).filter(m => !_ATALHO(m));
    const feitas = lista.filter(m => ms[m] && ms[m].concluidas).length;
    const p = _passoNoJogo(j); passo = p.acao; href = p.href;
    prog = '<span class="previa-prog"><span class="agora-barra" style="--p:' + Math.round(feitas / (lista.length || 1) * 100) + '%"></span>'
      + (feitas ? feitas + " de " + lista.length + " missões" : lista.length + " missões") + "</span>";
  }
  const txt = sel => { const e = a.querySelector(sel); return e ? esc(e.textContent) : ""; };
  const v = document.createElement("a");
  v.className = "previa"; v.href = href; v.tabIndex = -1; v.setAttribute("aria-hidden", "true");
  v.style.cssText = ["--sol", "--cor", "--pa", "--pt", "--acento"].map(k => k + ":" + css.getPropertyValue(k)).join(";");
  v.innerHTML = '<span class="previa-arte">' + (a.querySelector(".capa") || a.querySelector(".marca")).outerHTML + (a.querySelector(".selo") ? a.querySelector(".selo").outerHTML : "") + "</span>"
    + '<span class="materia">' + txt(".materia") + "</span>"
    + '<span class="nome">' + txt(".nome") + "</span>"
    + (txt(".desc") ? '<span class="desc">' + txt(".desc") + "</span>" : "") + prog
    + '<span class="previa-pe">' + (passo ? '<span class="previa-passo">' + esc(passo) + "</span>" : "<span></span>")
    + '<span class="agora-ir">Jogar →</span></span>';
  const w = Math.max(r.width * 1.35, 16 * 18);
  v.style.width = w + "px";
  v.style.left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8) + "px";
  v.style.top = Math.max(8, r.top - 16) + "px";
  document.body.append(v);
  const h = v.offsetHeight;
  if(r.top - 16 + h > innerHeight - 8) v.style.top = Math.max(8, innerHeight - h - 8) + "px";
  v.addEventListener("mouseleave", fecharPrevia);
  _previa = v;
}
document.addEventListener("mouseover", e => {
  if(!_comMouse()) return;
  const a = e.target.closest && e.target.closest(".grade.fila a.jogo:not(.cartao-materia):not(.cartao-missao)");
  if(!a || a.contains(e.relatedTarget)) return;
  clearTimeout(_previaTimer);
  _previaTimer = setTimeout(() => abrirPrevia(a), 380);
});
document.addEventListener("mouseout", e => {
  const a = e.target.closest && e.target.closest(".grade.fila a.jogo");
  if(!a || a.contains(e.relatedTarget) || (_previa && _previa.contains(e.relatedTarget))) return;
  fecharPrevia();
});
addEventListener("scroll", fecharPrevia, {capture: true, passive: true});
addEventListener("resize", fecharPrevia);

/* ---------- agora: o próximo passo, um só ----------
   A página inicial era uma lista de jogos; a pergunta de quem abre é "o que
   eu faço agora?". O cartão responde com uma coisa só, olhando para onde
   ela está estudando (o jogo da última partida):
   jogo em criação > jogo criado e ainda não jogado > missão começada e não
   terminada > missão com 1 estrela > a próxima missão por fazer > tudo
   misturado. Quem nunca jogou não vê cartão: escolhe pela lista. */
const _ATALHO = m => m === "all" || m === "review";
const _estrelas = acc => acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
const _idHist = chaveDoCriado;
/* ---------- provas: o que cai, como está, o que estudar ---------- */
/* As missões de um jogo e como ela foi em cada uma (prontos e criados). */
function _missoesDoJogo(j){
  const g = jogoDe(j); if(!g) return null;
  const st = PAGINA[j] ? (progressoDe(j).missions || {}) : ((ler(chaveDoJogoCriado(j, (perfilAtual() || {}).id || "")) || ler("gerado_" + j.slice(2) + "_progress_v1") || {}).missions || {});
  return {g, st, todas: Object.keys(g.missoes).filter(m => !_ATALHO(m))};
}
/* O que cai na prova, missão por missão (lista vazia = o jogo todo). */
function conteudosDaProva(p){
  const out = [];
  Object.entries(p.conteudos || {}).forEach(([j, ms]) => {
    const x = _missoesDoJogo(j); if(!x) return;
    (ms && ms.length ? ms.filter(m => x.g.missoes[m]) : x.todas).forEach(m => {
      const d = x.st[m] || {};
      out.push({j, m, nome: x.g.missoes[m] || m, acc: d.concluidas ? d.melhorAcc || 0 : 0, comecou: !!d.iniciada,
                href: x.g.pagina + "#missao/" + encodeURIComponent(m)});
    });
  });
  return out;
}
/* "Prova de Ciências". A prova antiga (só o jogo) fica com a matéria do jogo. */
function materiaDaProva(p){
  if(p.materia) return p.materia;
  const j = jogosDaProva(p)[0], mat = _jogosPorMateria(), g = Object.keys(mat).find(k => mat[k].includes(j));
  return g ? GRUPOS[g].nome : _nomeDoJogo(j || "");
}
const tituloDaProva = p => "Prova de " + materiaDaProva(p);
/* A prova mais perto, até uma semana, que tenha o que estudar. */
function provaPerto(){
  return lerTodasProvas().filter(p => diasAte(p.dia) <= 7 && conteudosDaProva(p).length)[0] || null;
}
function sugestaoAgora(){
  /* Prova chegando passa na frente de tudo: o cartão leva ao próximo
     conteúdo dela que ainda não está bom (o começado primeiro). */
  const pv = provaPerto();
  if(pv){
    const conts = conteudosDaProva(pv), plano = planoDaProva(pv.dia, conts), c = plano.proximo || conts[0];
    const base = {prova: pv.dia, provaTitulo: tituloDaProva(pv), prontos: plano.prontos, total: plano.total, j: c.j,
                  gerado: PAGINA[c.j] ? undefined : (ler(CRIADOS) || []).find(x => _idHist(x.id) === c.j)};
    if(!plano.proximo) return {...base, acao: "Revisar tudo para a prova", jogo: jogoDe(c.j).materia,
                               motivo: "Tudo pronto", href: jogoDe(c.j).pagina + "#missao/all"};
    return {...base, acao: (c.comecou ? "Estudar " : "Começar ") + c.nome, jogo: _nomeDoJogo(c.j),
            motivo: c.comecou ? "Você parou no meio" : plano.faltam.length === 1 ? "o último que falta" : "", href: c.href};
  }
  if(emCriacao && !contaSemSessao)
    return {acao: "Seu jogo está ficando pronto", jogo: emCriacao.titulo || "Jogo novo",
            href: "gerar.html#criando", gerado: emCriacao, criando: true};
  const h = historico();
  const jogados = new Set(h.map(x => x.j));
  // Sem sessão, a lista pede para entrar na conta: não sugerir o que ela esconde.
  const novo = (contaSemSessao ? [] : ler(CRIADOS) || []).filter(c => !jogados.has(_idHist(c.id))
    && (!c.criado || Date.now() - new Date(c.criado).getTime() < 14 * 864e5))[0];
  if(novo) return {acao: "Jogo novo: " + novo.titulo, jogo: "Feito com o seu material",
                   href: "jogar.html?id=" + encodeURIComponent(novo.id), gerado: novo};
  const ult = h.filter(x => jogoDe(x.j)).pop();
  let j = ult && ult.j;
  if(!j) j = Object.keys(BASES).find(k => Object.values(progressoDe(k).missions || {}).some(m => m && m.iniciada));
  if(!j) return null;
  const g = jogoDe(j);
  if(!PAGINA[j]) return {acao: "Jogar de novo: " + g.materia, jogo: "Feito com o seu material", href: g.pagina,
                         gerado: (ler(CRIADOS) || []).find(c => _idHist(c.id) === j)};
  return _passoNoJogo(j);
}
/* O próximo passo dentro de um jogo pronto. */
function _passoNoJogo(j){
  const g = jogoDe(j);
  const ms = Object.keys(MISSOES[j] || {}).filter(m => !_ATALHO(m));
  const st = progressoDe(j).missions || {};
  const nome = m => MISSOES[j][m] || m;
  const ir = m => g.pagina + "#missao/" + encodeURIComponent(m);
  const base = {jogo: g.materia, j};
  let m = ms.find(k => st[k] && st[k].iniciada && !st[k].concluidas);
  if(m) return {...base, acao: "Terminar " + nome(m), motivo: "Você parou no meio", href: ir(m)};
  m = ms.filter(k => st[k] && st[k].concluidas && _estrelas(st[k].melhorAcc || 0) === 1)
        .sort((a, b) => (st[a].melhorAcc || 0) - (st[b].melhorAcc || 0))[0];
  if(m) return {...base, acao: "Buscar 2 estrelas em " + nome(m), motivo: "Você tem 1 estrela", href: ir(m)};
  m = ms.find(k => !(st[k] && st[k].concluidas));
  if(m) return {...base, acao: "Próxima missão: " + nome(m), href: ir(m)};
  return {...base, acao: "Tudo misturado", motivo: "Todas as missões feitas", href: ir("all")};
}
/* O cartão olha só o jogo da última partida. A missão começada em outro jogo
   (o antigo "Continuar de onde parou" mostrava) aparece numa linha discreta
   embaixo: até duas, das partidas mais recentes para as mais antigas, sem
   repetir a que o cartão já sugere. */
function tambemComecou(evitar){
  const h = historico();
  const ordem = [...new Set(h.map(x => x.j).reverse())].filter(j => PAGINA[j]);
  Object.keys(BASES).forEach(j => { if(!ordem.includes(j)) ordem.push(j); });
  const l = [];
  ordem.forEach(j => {
    const st = progressoDe(j).missions || {};
    Object.keys(MISSOES[j] || {}).forEach(m => {
      if(_ATALHO(m) || !(st[m] && st[m].iniciada && !st[m].concluidas)) return;
      const href = PAGINA[j] + "#missao/" + encodeURIComponent(m);
      if(href !== evitar) l.push({j, m, href, nome: MISSOES[j][m]});
    });
  });
  return l.slice(0, 2);
}
function pintarAgora(){
  const c = document.getElementById("agora"); if(!c) return;
  const s = sugestaoAgora();
  const linha = linhaDasProvas();
  // Quem nunca jogou e não marcou prova fica só com a lista (e a saudação).
  if(!s){ c.innerHTML = lerTodasProvas().length ? linha : ""; return; }
  const outras = tambemComecou(s.href);
  const sd = _saudacao();
  const nomeJogo = j => { const a = document.querySelector('.grade a.jogo[href="' + PAGINA[j] + '"] .nome');
                          return a ? a.textContent : MATERIA[j]; };
  const tambem = outras.length
    ? '<p class="tambem">Também começou: ' + outras.map((o, i) => '<a href="' + o.href + '">' + esc(o.nome) + "</a>"
        // O nome do jogo uma vez só, quando as duas são do mesmo.
        + (outras[i + 1] && outras[i + 1].j === o.j ? "" : " <span>(" + esc(nomeJogo(o.j)) + ")</span>")).join(" · ") + "</p>" : "";
  // A cor e o desenho vêm do cartão do próprio jogo na lista.
  const cartao = s.j && document.querySelector('.grade a.jogo[href="' + PAGINA[s.j] + '"]');
  const jogo = cartao ? cartao.querySelector(".nome").textContent : s.jogo;
  const li = cartao ? cartao.parentElement.className : "gerado" + (s.gerado ? " " + padraoDe(s.gerado.id) : "");
  // O andamento do jogo, no destaque: só para os prontos, que guardam as missões.
  let prog = "";
  if(s.prova && s.total){
    // Com prova: o preparo dela (conteúdos com 2 estrelas ou mais).
    prog = '<span class="agora-prog"><span class="agora-barra" style="--p:' + Math.round(s.prontos / s.total * 100) + '%"></span>'
      + s.prontos + " de " + s.total + " prontos para a prova</span>";
  }else if(s.j && PAGINA[s.j]){
    const ms = progressoDe(s.j).missions || {}, lista = Object.keys(MISSOES[s.j] || {}).filter(m => !_ATALHO(m));
    const feitas = lista.filter(m => ms[m] && ms[m].concluidas).length;
    if(feitas) prog = '<span class="agora-prog"><span class="agora-barra" style="--p:' + Math.round(feitas / lista.length * 100) + '%"></span>'
      + feitas + " de " + lista.length + " missões</span>";
  }
  const ic = cartao ? cartao.querySelector(".marca use").getAttribute("href") : "#i-livro";
  const capa = cartao && cartao.querySelector(".capa") ? cartao.querySelector(".capa").outerHTML : "";
  const cor = s.gerado && typeof CORES_JOGO !== "undefined" && typeof corDoJogo === "function"
    ? ' style="--cor-jogo:' + CORES_JOGO[corDoJogo(s.gerado)].valor + '"' : "";
  c.innerHTML = '<ul class="agora-lista"><li class="' + li + (s.criando ? " criando" : "") + '"' + cor + '>'
    + '<a class="agora" href="' + s.href + '">' + capa
    // No celular o bichinho espia pelo canto do cartão e a fala dele é a
    // primeira linha: a saudação separada gastava uma linha inteira.
    + '<span class="agora-bicho" aria-hidden="true">' + bichoSvg("mascoteAgora", bichoEscolhido(sd.n), nivelDoMascote(sd.n), "feliz") + "</span>"
    + '<span class="agora-fala">' + esc(sd.fala) + "</span>"
    + '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><use href="' + ic + '"/></svg>'
    + '<span class="agora-txt">'
    + (s.prova ? '<span class="agora-prova">' + esc(s.provaTitulo || "Prova") + " · " + quandoProva(s.prova) + " · " + faltamDias(s.prova) + "</span>" : "")
    + "<b>" + esc(s.acao) + "</b>"
    + "<span>" + esc(jogo) + (s.motivo ? " · " + esc(s.motivo) : "") + "</span>" + prog + "</span>"
    + '<span class="agora-ir">' + (s.criando ? "Ver" : "Jogar") + " →</span></a></li></ul>" + tambem + linha;
}

/* ---------- marcar a prova ----------
   A linha embaixo do cartão mostra as provas marcadas e abre a janela de
   marcar. Ela também se marca ao criar o jogo (gerar.html). */
function _nomeDoJogo(j){
  if(PAGINA[j]){ const a = document.querySelector('a.jogo[href="' + PAGINA[j] + '"] .nome'); return a ? a.textContent : MATERIA[j]; }
  const g = jogoDe(j); return g ? g.materia : "";
}
function linhaDasProvas(){
  const l = lerTodasProvas().filter(p => conteudosDaProva(p).length);
  if(!l.length) return '<p class="provas"><button type="button" class="link" onclick="abrirProvas()">Tem prova chegando? Marque a data</button></p>';
  return '<p class="provas">' + l.map(p => '<span class="junto"><b>' + esc(tituloDaProva(p)) + "</b> " + quandoProva(p.dia) + "</span>").join(" · ")
    + ' <button type="button" class="link" onclick="abrirProvas()">Ver provas</button></p>';
}
/* Os jogos para escolher: os que ela já joga primeiro (a ordem de
   Continuar), depois os criados, depois os outros por nome. */
function _jogosParaProva(){
  const jogados = [...document.querySelectorAll("#filaContinuar a.jogo")].map(a => Object.keys(PAGINA).find(j => PAGINA[j] === a.getAttribute("href"))).filter(Boolean);
  const prontos = Object.keys(PAGINA).filter(j => !jogados.includes(j)).sort((a, b) => _nomeDoJogo(a).localeCompare(_nomeDoJogo(b), "pt-BR"));
  const criados = contaSemSessao ? [] : (ler(CRIADOS) || []).map(c => _idHist(c.id));
  return [...jogados, ...criados, ...prontos];
}
/* A cor, o padrão e o desenho de um jogo, tirados do cartão dele na página. */
function _arteDoJogo(j){
  const a = PAGINA[j] ? document.querySelector('#v-jogos a.jogo[href="' + PAGINA[j] + '"]')
    : [...document.querySelectorAll("#gradeMeus a.jogo")].find(x => _idHist(decodeURIComponent((x.getAttribute("href") || "").split("id=")[1] || "")) === j);
  if(!a) return {estilo: "", ic: "livro"};
  const css = getComputedStyle(a);
  return {estilo: ["--sol", "--pa", "--pt", "--acento"].map(k => k + ":" + css.getPropertyValue(k)).join(";"),
          ic: a.querySelector(".marca use").getAttribute("href").slice(3)};
}
const _miniArte = (j, cls) => { const v = _arteDoJogo(j);
  return '<span class="' + cls + '" style="' + v.estilo + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + v.ic + '"/></svg></span>'; };

/* ---------- a janela das provas ----------
   As marcadas em cartões (o preparo de cada uma; tocar muda, × tira) e
   "Nova prova" em três passos que vão aparecendo: a matéria, o que cai (as
   missões de cada jogo dela, com "Tudo" e o sinal das que já estão boas) e
   quando (atalhos do jeito que se fala, cada um com o dia que dá). No fim,
   o plano: quantos conteúdos, quantos já estão bons, quanto por dia. */
let _pv = null;                 // a prova em edição: {id, grupo, sel: {j: Set|"tudo"}, nota, dia, outro}
function _jogosPorMateria(){
  const r = {};
  _todosOsCartoes().forEach(li => {
    const href = li.querySelector("a.jogo").getAttribute("href");
    const j = Object.keys(PAGINA).find(k => PAGINA[k] === href)
      || (/jogar\.html\?id=/.test(href) ? _idHist(decodeURIComponent(href.split("id=")[1])) : null);
    if(j && jogoDe(j)){ const g = _grupoDoCartao(li); (r[g] = r[g] || []).includes(j) || r[g].push(j); }
  });
  return r;
}
const _grupoDoNome = nome => Object.keys(GRUPOS).find(k => GRUPOS[k].nome === nome) || (nome ? grupoDe(nome) : "");
function _conteudosDoPv(){
  const c = {};
  Object.entries(_pv.sel).forEach(([j, v]) => { if(v === "tudo") c[j] = []; else if(v.size) c[j] = [...v]; });
  return c;
}
function _pvCompleto(){ return _pv && _pv.grupo && Object.keys(_conteudosDoPv()).length && /^\d{4}-\d{2}-\d{2}$/.test(_pv.dia || "") && diasAte(_pv.dia) >= 0; }

function pintarProvas(){
  const marcadas = lerTodasProvas();
  const lista = document.getElementById("provasMarcadas");
  lista.innerHTML = marcadas.length && !_pv ? '<ul class="provas-marcadas" id="listaProvas" aria-label="Provas marcadas">' + marcadas.map(p => {
    const conts = conteudosDaProva(p), plano = planoDaProva(p.dia, conts), j0 = jogosDaProva(p)[0];
    return '<li class="prova-marcada">'
      + '<button type="button" class="prova-editar" onclick="editarProva(\'' + esc(p.id) + '\')" aria-label="Mudar a ' + esc(tituloDaProva(p)) + '">'
      + _miniArte(j0, "prova-arte") + '<span class="prova-txt"><b>' + esc(tituloDaProva(p)) + "</b>"
      + "<span>" + diaPorExtenso(p.dia) + " · " + faltamDias(p.dia).toLowerCase() + "</span>"
      + (plano.total ? '<span class="prova-preparo"><span class="agora-barra" style="--p:' + Math.round(plano.prontos / plano.total * 100) + '%"></span>'
        + plano.prontos + " de " + plano.total + " prontos</span>" : "")
      + (p.nota ? '<span class="prova-nota-txt">' + esc(p.nota) + "</span>" : "") + "</span></button>"
      + '<button type="button" class="prova-tirar" onclick="tirarProvaDaJanela(\'' + esc(p.id) + '\')" aria-label="Tirar a ' + esc(tituloDaProva(p)) + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-xis"/></svg></button></li>';
  }).join("") + "</ul>" : "";
  document.getElementById("formProva").hidden = !_pv;
  document.getElementById("tituloProvas").textContent = _pv ? (_pv.id ? "Mudar a prova" : "Nova prova") : (marcadas.length ? "Provas" : "Nova prova");
  if(_pv) pintarFormProva();
  const ac = document.getElementById("provaAcoes");
  ac.innerHTML = _pv
    ? (_pv.id ? '<button type="button" class="fantasma prova-excluir" onclick="tirarProvaDaJanela(\'' + esc(_pv.id) + '\')">Tirar a prova</button>' : "")
      + '<button type="button" class="fantasma" onclick="cancelarProva()">' + (marcadas.length ? "Voltar" : "Fechar") + "</button>"
      + '<button type="button" class="primario" id="botaoMarcar" onclick="salvarProva()"' + (_pvCompleto() ? "" : " disabled") + ">"
      + (_pv.id ? "Salvar" : "Marcar prova") + "</button>"
    : '<button type="button" class="fantasma" onclick="this.closest(\'dialog\').close()">Fechar</button>'
      + '<button type="button" class="primario" onclick="novaProva()"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-mais"/></svg>Nova prova</button>';
}
function pintarFormProva(){
  const porMateria = _jogosPorMateria();
  const grupos = Object.keys(porMateria).sort((a, b) => a === "outras" ? 1 : b === "outras" ? -1 : GRUPOS[a].nome.localeCompare(GRUPOS[b].nome, "pt-BR"));
  document.getElementById("provaMaterias").innerHTML = grupos.map(g =>
    '<button type="button" class="prova-materia ' + GRUPOS[g].cls + '" role="radio" aria-checked="' + (g === _pv.grupo) + '" onclick="escolherMateriaDaProva(\'' + g + '\')">'
    + '<span class="ponto" aria-hidden="true"></span>' + GRUPOS[g].nome + "</button>").join("");
  const temMateria = !!_pv.grupo;
  document.getElementById("passoConteudos").hidden = !temMateria;
  if(temMateria){
    const jogos = porMateria[_pv.grupo] || [];
    document.getElementById("provaConteudos").innerHTML = jogos.map(j => {
      const x = _missoesDoJogo(j), sel = _pv.sel[j], tudo = sel === "tudo";
      return '<section class="prova-bloco' + (tudo || (sel && sel.size) ? " com" : "") + '">'
        + '<header>' + _miniArte(j, "prova-bloco-arte") + '<b>' + esc(_nomeDoJogo(j)) + "</b>"
        + '<button type="button" class="prova-tudo" aria-pressed="' + tudo + '" onclick="alternarTudoDaProva(\'' + j + '\')">Tudo</button></header>'
        + '<div class="prova-missoes">' + x.todas.map(m => {
            const d = x.st[m] || {}, boa = d.concluidas && (d.melhorAcc || 0) >= 70, on = tudo || (sel && sel !== "tudo" && sel.has(m));
            return '<button type="button" class="prova-missao' + (boa ? " boa" : "") + '" aria-pressed="' + !!on + '" data-j="' + j + '" data-m="' + esc(m) + '"'
              + ' onclick="alternarMissaoDaProva(\'' + j + '\',\'' + esc(m) + '\')">'
              + (boa ? '<svg viewBox="0 0 24 24" aria-label="já está bom"><use href="#i-check"/></svg>' : "") + esc(x.g.missoes[m]) + "</button>";
          }).join("") + "</div></section>";
    }).join("");
    const n = conteudosDaProva({conteudos: _conteudosDoPv()}).length;
    document.getElementById("contaConteudos").textContent = n ? (n === 1 ? "1 conteúdo" : n + " conteúdos") : "";
    document.getElementById("provaNota").value = _pv.nota || "";
  }
  const temConteudo = temMateria && Object.keys(_conteudosDoPv()).length;
  document.getElementById("passoData").hidden = !temConteudo;
  if(temConteudo){
    const rapidas = datasRapidas();
    _pv.outro = _pv.outro || (!!_pv.dia && !rapidas.some(d => d.iso === _pv.dia));
    document.getElementById("provaDatas").innerHTML = rapidas.map(d =>
      '<button type="button" class="prova-data" role="radio" aria-checked="' + (!_pv.outro && d.iso === _pv.dia) + '" onclick="escolherDataDaProva(\'' + d.iso + '\')">'
      + "<b>" + d.rotulo + "</b><small>" + d.dia + "</small></button>").join("")
      + '<button type="button" class="prova-data" role="radio" aria-checked="' + !!_pv.outro + '" onclick="outroDiaDaProva()">'
      + "<b>No calendário</b><small>" + (_pv.outro && _pv.dia ? diaPorExtenso(_pv.dia) : "outro dia") + "</small></button>";
    document.getElementById("outroDia").hidden = !_pv.outro;
    const d = document.getElementById("provaData"); d.min = hojeIso(); d.value = _pv.dia || "";
  }
  pintarPlanoDaProva();
}
function pintarPlanoDaProva(){
  const el = document.getElementById("provaPlano");
  if(!_pvCompleto()){ el.innerHTML = ""; const b = document.getElementById("botaoMarcar"); if(b) b.disabled = true; return; }
  const conts = conteudosDaProva({conteudos: _conteudosDoPv()}), plano = planoDaProva(_pv.dia, conts);
  const j0 = Object.keys(_conteudosDoPv())[0];
  el.innerHTML = _miniArte(j0, "previa-prova-arte")
    + '<span class="previa-prova-txt"><span class="selo-prova">Prova de ' + esc(GRUPOS[_pv.grupo].nome) + " · " + quandoProva(_pv.dia) + " · " + faltamDias(_pv.dia) + "</span>"
    + "<b>" + (conts.length === 1 ? "1 conteúdo" : conts.length + " conteúdos") + (plano.prontos ? " · " + plano.prontos + " já " + (plano.prontos === 1 ? "está bom" : "estão bons") : "") + "</b>"
    + "<span>" + plano.frase + " " + oQueAcontece(_pv.dia) + "</span></span>";
  const b = document.getElementById("botaoMarcar"); if(b) b.disabled = false;
}

function abrirProvas(){
  _pv = lerTodasProvas().length ? null : {id: "", grupo: "", sel: {}, nota: "", dia: ""};
  document.getElementById("provaRecado").textContent = "";
  pintarProvas();
  document.getElementById("dlgProvas").showModal();
}
function novaProva(){
  // A matéria do jogo que ela está jogando já vem escolhida.
  const ult = historico().filter(x => jogoDe(x.j)).pop(), mat = _jogosPorMateria();
  const g = ult ? Object.keys(mat).find(k => mat[k].includes(ult.j)) : "";
  _pv = {id: "", grupo: "", sel: {}, nota: "", dia: ""};
  document.getElementById("provaRecado").textContent = "";
  if(g) escolherMateriaDaProva(g); else pintarProvas();
}
function editarProva(id){
  const p = lerTodasProvas().find(x => x.id === id); if(!p) return;
  const mat = _jogosPorMateria(), j0 = jogosDaProva(p)[0];
  const grupo = _grupoDoNome(p.materia) || Object.keys(mat).find(k => mat[k].includes(j0)) || "";
  const sel = {};
  Object.entries(p.conteudos || {}).forEach(([j, ms]) => { sel[j] = ms && ms.length ? new Set(ms) : "tudo"; });
  _pv = {id: p.id, grupo, sel, nota: p.nota || "", dia: p.dia, outro: false};
  document.getElementById("provaRecado").textContent = "";
  pintarProvas();
}
function cancelarProva(){
  if(!lerTodasProvas().length) return document.getElementById("dlgProvas").close();
  _pv = null; pintarProvas();
}
function escolherMateriaDaProva(g){
  if(_pv.grupo !== g){
    _pv.grupo = g; _pv.sel = {};
    const jogos = _jogosPorMateria()[g] || [];
    if(jogos.length === 1) _pv.sel[jogos[0]] = "tudo";       // um jogo só: já vem tudo
  }
  pintarProvas();
}
function alternarTudoDaProva(j){ _pv.sel[j] = _pv.sel[j] === "tudo" ? new Set() : "tudo"; pintarProvas(); }
function alternarMissaoDaProva(j, m){
  const x = _missoesDoJogo(j);
  let s = _pv.sel[j] === "tudo" ? new Set(x.todas) : new Set(_pv.sel[j] || []);
  s.has(m) ? s.delete(m) : s.add(m);
  _pv.sel[j] = s.size === x.todas.length ? "tudo" : s;
  pintarProvas();
  const b = document.querySelector('.prova-missao[data-j="' + j + '"][data-m="' + m + '"]'); if(b) b.focus({preventScroll: true});
}
function escolherDataDaProva(iso){ _pv.dia = iso; _pv.outro = false; pintarProvas(); }
function outroDiaDaProva(){
  _pv.outro = true; pintarProvas();
  const d = document.getElementById("provaData"); d.focus();
  try{ d.showPicker && d.showPicker(); }catch(e){}
}
function _depoisDaProva(){ pintarProvas(); pintarJogos(); pintarMeusJogos(); }
function salvarProva(){
  if(!_pvCompleto()) return;
  const p = guardarProva({id: _pv.id || undefined, materia: GRUPOS[_pv.grupo].nome, conteudos: _conteudosDoPv(),
                          nota: (document.getElementById("provaNota").value || "").trim(), dia: _pv.dia});
  const r = document.getElementById("provaRecado");
  r.textContent = tituloDaProva(p) + (_pv.id ? " salva: " : " marcada para ") + diaPorExtenso(p.dia) + ".";
  _pv = null;
  _depoisDaProva();
}
function tirarProvaDaJanela(id){ tirarProvaPorId(id); _pv = null; document.getElementById("provaRecado").textContent = ""; _depoisDaProva(); }
/* Pelo jogo, como antes (a tela de jogo pronto e quem só tem o jogo). */
function tirarProva(j){ marcarProva(j, null); _depoisDaProva(); }
addEventListener("DOMContentLoaded", () => {
  const d = document.getElementById("provaData");
  if(d) d.addEventListener("input", () => { if(!_pv) return; _pv.dia = d.value; _pv.outro = true;
    document.querySelectorAll(".prova-data").forEach(b => b.setAttribute("aria-checked", String(b.textContent.startsWith("No calendário"))));
    const s = document.querySelector('.prova-data[aria-checked="true"] small'); if(s && d.value) s.textContent = diaPorExtenso(d.value);
    pintarPlanoDaProva(); });
  const n = document.getElementById("provaNota");
  if(n) n.addEventListener("input", () => { if(_pv) _pv.nota = n.value; });
});

function pintarHistorico(){
  /* Duas fontes, com papéis diferentes:
     - o PROGRESSO é o registro acumulado que os jogos sempre mantiveram:
       missões concluídas, melhor acerto por missão, questões dominadas;
     - o REGISTRO DE PARTIDAS só existe desde que o histórico foi criado, e
       é o único que tem data.
     Quem lia só o segundo mostrava tela vazia para quem tinha meses de
     progresso — foi o que aconteceu depois de restaurar. */
  const partidas = noPeriodo(historico());
  const jogos = Object.keys(BASES);

  /* ---- resumo por matéria: acumulado, sempre disponível ---- */
  const res = document.getElementById("resumo");
  const cartoes = jogos.map(j => {
    const pr = progressoDe(j);
    const ms = pr.missions || {};
    const feitas = Object.values(ms).filter(m => m && m.concluidas).length;
    const total = Object.keys(MISSOES[j] || {}).length;
    const accs = Object.values(ms).map(m => m && m.melhorAcc).filter(a => a > 0);
    const melhor = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
    const noPer = partidas.filter(x => x.j === j);
    if(!feitas && !accs.length && !noPer.length) return "";
    const a = noPer.reduce((s, x) => s + x.a, 0), n = noPer.reduce((s, x) => s + x.n, 0);
    return '<div class="cartao-resumo ' + j + '"><b>' + MATERIA[j] + "</b>"
      + '<span class="grande">' + (melhor !== null ? melhor + "%" : "—") + "</span>"
      + "<span>" + feitas + " de " + total + " missões</span>"
      + "<span>" + (noPer.length
          ? noPer.length + (noPer.length === 1 ? " partida" : " partidas") + " no período · " + pct(a, n) + "%"
          : "sem partidas no período") + "</span></div>";
  }).filter(Boolean);
  res.innerHTML = cartoes.length ? cartoes.join("")
    : '<p class="vazio">Nenhum progresso guardado para este aluno.</p>';

  /* ---- evolução: só o registro de partidas tem data ---- */
  const porDia = {};
  partidas.forEach(x => {
    const k = new Date(x.q).toISOString().slice(0, 10);
    const d = porDia[k] || (porDia[k] = {a: 0, n: 0});
    d.a += x.a; d.n += x.n;
  });
  const dias = Object.keys(porDia).sort().slice(-14);
  const g = document.getElementById("grafico");
  if(!dias.length){
    g.innerHTML = '<p class="vazio">O gráfico compara partida com partida, e só '
      + "conta as jogadas de agora em diante — o progresso antigo não guardava a data. "
      + "Depois de algumas partidas ele aparece aqui.</p>";
  }else{
    const larg = 100 / dias.length;
    g.innerHTML = '<div class="barras">' + dias.map(k => {
      const v = pct(porDia[k].a, porDia[k].n);
      return '<div class="barra-col" style="width:' + larg + '%">'
        + '<div class="barra" style="height:' + Math.max(v, 3) + '%" title="' + v + '%"></div>'
        + '<span class="barra-v">' + v + "</span>"
        + '<span class="barra-d">' + k.slice(8) + "/" + k.slice(5, 7) + "</span></div>";
    }).join("") + "</div>";
  }

  /* ---- o que ainda erra: do progresso, que é cumulativo ---- */
  const fracos = [];
  jogos.forEach(j => {
    const ms = progressoDe(j).missions || {};
    Object.entries(ms).forEach(([m, d]) => {
      if(d && d.iniciada && d.melhorAcc > 0 && d.melhorAcc < 75)
        fracos.push({j, m, acc: d.melhorAcc, fonte: "melhor acerto"});
    });
  });
  /* As partidas do período afinam, quando existem. */
  const porMissao = {};
  partidas.forEach(x => {
    const k = x.j + "|" + x.m;
    const d = porMissao[k] || (porMissao[k] = {j: x.j, m: x.m, a: 0, n: 0});
    d.a += x.a; d.n += x.n;
  });
  Object.values(porMissao).forEach(d => {
    if(d.n < 4) return;
    const p = pct(d.a, d.n);
    const ja = fracos.find(f => f.j === d.j && f.m === d.m);
    if(ja){ ja.acc = p; ja.fonte = "no período"; }
    else if(p < 75) fracos.push({j: d.j, m: d.m, acc: p, fonte: "no período"});
  });
  fracos.sort((a, b) => a.acc - b.acc);
  // Missão de jogo que não se acha mais não tem para onde levar.
  for(let i = fracos.length - 1; i >= 0; i--) if(!jogoDe(fracos[i].j)) fracos.splice(i, 1);
  const f = document.getElementById("fracos");
  f.innerHTML = fracos.length
    ? fracos.slice(0, 6).map(d =>
        '<a class="fraco" href="' + jogoDe(d.j).pagina + "#missao/" + encodeURIComponent(d.m) + '">'
        + '<span class="fraco-pct">' + d.acc + "%</span>"
        + "<b>" + esc(nomeMissao(d.j, d.m)) + "</b>"
        + "<span>" + esc(materiaDe(d.j)) + " · " + d.fonte + "</span></a>").join("")
    : '<p class="vazio">Nada abaixo de 75%. Bom sinal.</p>';

  /* ---- partidas: a lista crua ---- */
  const l = document.getElementById("partidas");
  l.innerHTML = partidas.length
    ? '<table class="tabela"><thead><tr><th>Quando</th><th>Matéria</th><th>Missão</th><th>Acerto</th></tr></thead><tbody>'
      + partidas.slice().reverse().slice(0, 40).map(x =>
        "<tr><td title=\"" + new Date(x.q).toLocaleString("pt-BR") + "\">" + haQuanto(x.q) + "</td><td>" + esc(materiaDe(x.j)) + "</td><td>"
        + esc(nomeMissao(x.j, x.m)) + "</td><td>" + pct(x.a, x.n) + "% <small>("
        + x.a + "/" + x.n + ")</small></td></tr>").join("")
      + "</tbody></table>"
    : '<p class="vazio">Nenhuma partida registrada neste período.</p>';
}

/* ---------- jogos criados na conta ---------- */

/* A lista fica guardada no aparelho: sem internet, os cartões continuam
   aparecendo, e o jogo abre se já foi aberto uma vez (ver jogar.html). */
const CRIADOS = "jogos_criados_v1";
/* Conferido com a conta que não há sessão: os jogos guardados no aparelho
   não aparecem como se ainda estivesse dentro. Antes de conferir (e sem
   rede), eles aparecem: é o que deixa abrir sem esperar. */
let contaSemSessao = false;
/* O jogo que o servidor está criando agora (uma criação por conta), como
   card "Criando…" que leva à tela de criar. Não fica guardado: só vale o
   que a conta diz agora. */
let emCriacao = null, vigiaCriacao = null;

function pintarMeusJogos(){
  const l = ler(CRIADOS) || [];
  const provas = lerProvas(), jogados = new Set(historico().map(x => x.j));
  const s = document.getElementById("meusJogos");
  const c = contaSemSessao ? null : emCriacao;
  s.hidden = !l.length && !c;
  if(contaSemSessao && l.length){
    document.getElementById("gradeMeus").innerHTML = '<li class="fora-da-conta">Entre na conta para ver os jogos '
      + 'que você criou. <a href="#conta">Entrar</a></li>';
    limitar(s, "meus"); pintarMaterias(); pintarAgora(); pintarDias();
    if(_vendo) pintarVer(_vendo);
    return;
  }
  document.getElementById("gradeMeus").innerHTML = (c
    ? '<li class="gerado criando" style="--cor-jogo:' + CORES_JOGO[corDoJogo(c)].valor + '">'
      + '<a class="jogo" href="gerar.html#criando">'
      + '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-livro"/></svg>'
      + '<span class="materia">' + esc(c.materia || "Jogo novo") + '</span>'
      + '<span><span class="nome">' + esc(c.titulo || "Seu jogo") + '</span>'
      + '<span class="desc">Criando…</span></span></a></li>' : "") + l.map(j =>
    // A cor sai da tabela pela chave: o que vem do banco nunca entra no CSS.
    '<li class="gerado ' + padraoDe(j.id) + '" style="--cor-jogo:' + CORES_JOGO[corDoJogo(j)].valor + '">'
    + '<a class="jogo" href="jogar.html?id=' + encodeURIComponent(j.id) + '">'
    + '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-livro"/></svg>'
    + (selo => selo ? '<span class="selo ' + selo.cls + '">' + esc(selo.txt) + "</span>" : "")(
        seloDoJogo(_idHist(j.id), provas, 0, 0, !jogados.has(_idHist(j.id))))
    + '<span class="materia">' + esc(j.materia) + '</span>'
    + '<span><span class="nome">' + esc(j.titulo) + '</span>'
    + '<span class="desc">Criado ' + haQuanto(j.criado).replace("agora há pouco", "há pouco") + '.</span></span></a></li>').join("");
  limitar(s, "meus");
  pintarMissoes();
  pintarMaterias();
  pintarAgora(); pintarDias();
  _setas(s);
  if(_vendo) pintarVer(_vendo);
}

async function buscarMeusJogos(){
  pintarMeusJogos();
  if(typeof contaLigada !== "function" || !contaLigada()) return;
  try{
    const sb = await _cliente();
    const {data: s} = await sb.auth.getSession();
    contaSemSessao = !s.session;
    pintarMeusJogos();
    if(!s.session) return;
    const {data, error} = await sb.from("jogos").select("id,titulo,materia,criado,cor:conteudo->>cor,missoes:conteudo->missoes")
      .order("criado", {ascending: false});
    if(error) return;
    gravar(CRIADOS, data);
    desenhar();                            // os nomes dos jogos criados no histórico
    const r = await sb.from("criacoes").select("id,titulo:pedido->>titulo,materia:pedido->>materia,cor:pedido->>cor")
      .in("estado", ["planejando", "escrevendo", "montando"]).limit(1);
    emCriacao = !r.error && r.data && r.data[0] || null;
    pintarMeusJogos();
    // Enquanto cria, olha de novo de vez em quando: o card vira o jogo pronto.
    clearTimeout(vigiaCriacao);
    if(emCriacao) vigiaCriacao = setTimeout(buscarMeusJogos, 20000);
  }catch(e){}
}

/* ---------- som, tema e tela cheia ----------
   Os mesmos três botões dos jogos. O som virou um ajuste só para todos os
   jogos (antes cada jogo lembrava o seu); o tema já era um só. A tela cheia
   vale enquanto se está nesta página: o navegador sai dela ao abrir outra. */
const SOM_CHAVE = "jogos_som_mudo";
const TEMAS_INICIO = ["sistema", "claro", "escuro"];
const NOME_TEMA = {sistema: "Automático", claro: "Claro", escuro: "Escuro"};
function somMudo(){ try{ return localStorage.getItem(SOM_CHAVE) === "1"; }catch(e){ return false; } }
function alternarSomInicio(){ try{ localStorage.setItem(SOM_CHAVE, somMudo() ? "0" : "1"); }catch(e){} pintarControles(); }
function temaInicio(){ try{ return localStorage.getItem("tema") || "sistema"; }catch(e){ return "sistema"; } }
function alternarTemaInicio(){
  const t = TEMAS_INICIO[(TEMAS_INICIO.indexOf(temaInicio()) + 1) % TEMAS_INICIO.length];
  try{ localStorage.setItem("tema", t); }catch(e){}
  if(t === "sistema") delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  pintarControles();
}
const _temTelaCheia = () => !!document.documentElement.requestFullscreen;
function alternarTelaInicio(){
  try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }catch(e){}
}
function pintarControles(){
  const mudo = somMudo(), t = temaInicio(), cheia = !!document.fullscreenElement;
  const rot = (b, ic, txt) => { if(!b) return; b.innerHTML = _ic(ic); b.setAttribute("aria-label", txt); b.title = txt; };
  rot(document.getElementById("btnSom"), mudo ? "mudo" : "som", mudo ? "Ligar o som dos jogos" : "Desligar o som dos jogos");
  rot(document.getElementById("btnTema"), {sistema: "tema", claro: "sol", escuro: "lua"}[t], "Tema: " + NOME_TEMA[t].toLowerCase() + " (trocar)");
  const tl = document.getElementById("btnTela");
  if(tl){ tl.hidden = !_temTelaCheia(); rot(tl, cheia ? "encolher" : "expandir", cheia ? "Sair da tela cheia" : "Tela cheia"); }
  const m = document.getElementById("menuAluno");
  if(m && !m.hidden){
    const k = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k;
    pintarMenuAluno();
    if(k){ const e = m.querySelector('[data-k="' + k + '"]'); if(e) e.focus(); }
  }
}
document.addEventListener("fullscreenchange", pintarControles);

/* ---------- o menu do aluno ----------
   Tocar no rosto abre perfis e conta juntos, como num streaming: trocar de
   aluno é um toque, sem sair da página. No celular sobe de baixo, como uma
   gaveta. "Gerenciar alunos" é a tela de antes (renomear, remover, lixeira). */
function pintarMenuAluno(){
  const m = document.getElementById("menuAluno"), atual = perfilAtual(), l = lerPerfis();
  const mudo = somMudo(), t = temaInicio(), cheia = !!document.fullscreenElement;
  const chave = (k, rot, on, fn) => '<button type="button" class="menu-chave" data-k="' + k + '" role="switch" aria-checked="' + on + '" onclick="' + fn + '">'
    + "<span>" + rot + '</span><span class="interruptor" aria-hidden="true"></span></button>';
  const eu = p => atual && atual.id === p.id;
  m.innerHTML = '<div class="menu-col"><h3>Quem está jogando</h3>'
    + (l.length ? '<ul class="menu-perfis">' + l.map(p =>
        '<li><button type="button" class="menu-perfil"' + (eu(p) ? ' aria-current="true"' : "") + ' onclick="escolherNoMenu(\'' + p.id + '\')">'
        + '<span class="rosto-mini com-rosto" style="--cor-perfil:var(' + p.cor + ')">' + rostoDoPerfil(p, "rostoMenu-" + p.id) + "</span>"
        + '<span class="menu-nome">' + esc(p.nome) + "</span>" + (eu(p) ? _ic("check") : "") + "</button></li>").join("") + "</ul>"
      : '<p class="menu-vazio">Nenhum aluno ainda.</p>')
    + '<button type="button" class="menu-link" onclick="abrirTrocaBicho()">' + _ic("estrela") + "Trocar meu bichinho</button>"
    + '<button type="button" class="menu-link" onclick="irDoMenu(\'perfis\', true)">' + _ic("mais") + "Adicionar aluno</button>"
    + (l.length ? '<button type="button" class="menu-link" onclick="irDoMenu(\'perfis\')">' + _ic("pessoa") + "Gerenciar alunos</button>" : "")
    + '</div><div class="menu-col"><h3>Sua conta</h3>'
    + '<button type="button" class="menu-link" onclick="irDoMenu(\'conta\')">' + _ic("pessoa") + "Conta e login</button>"
    + '<div class="menu-ajustes">' + chave("som", "Som dos jogos", !mudo, "alternarSomInicio()")
    + '<button type="button" class="menu-chave" data-k="tema" onclick="alternarTemaInicio()"><span>Tema</span><span class="menu-valor">' + NOME_TEMA[t] + "</span></button>"
    + (_temTelaCheia() ? chave("tela", "Tela cheia", cheia, "alternarTelaInicio()") : "") + "</div>"
    // Os convites (só admin) moram na tela Conta; sem a aba, o menu leva direto a eles.
    + (typeof _admin !== "undefined" && _admin.sim && _sessao
        ? '<button type="button" class="menu-link" onclick="irAosConvites()">' + _ic("carta") + "Convites</button>" : "")
    + (typeof _sessao !== "undefined" && _sessao ? '<button type="button" class="menu-link" onclick="fecharMenuAluno();sairConta()">' + _ic("porta") + "Sair da conta</button>" : "")
    + "</div>";
}
function abrirMenuAluno(){
  const m = document.getElementById("menuAluno"), chip = document.getElementById("chipPerfil");
  fecharPrevia();
  pintarMenuAluno();
  m.hidden = false; chip.setAttribute("aria-expanded", "true");
  document.body.classList.add("menu-aberto");
  const primeiro = m.querySelector('[aria-current="true"]') || m.querySelector("button,a");
  if(primeiro) primeiro.focus({preventScroll: true});
}
function fecharMenuAluno(voltar){
  const m = document.getElementById("menuAluno"); if(!m || m.hidden) return;
  m.hidden = true;
  document.getElementById("chipPerfil").setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-aberto");
  if(voltar) document.getElementById("chipPerfil").focus();
}
function alternarMenuAluno(){ document.getElementById("menuAluno").hidden ? abrirMenuAluno() : fecharMenuAluno(); }
function escolherNoMenu(id){ fecharMenuAluno(true); trocarPerfil(id); }
function irAosConvites(){
  fecharMenuAluno(); ir("conta");
  requestAnimationFrame(() => { const c = document.getElementById("convites"); if(c) c.scrollIntoView({block: "start", behavior: _suave()}); });
}
function irDoMenu(v, novo){
  fecharMenuAluno(); ir(v);
  if(novo) setTimeout(() => { const c = document.getElementById("novoNome"); if(c) c.focus(); }, 50);
}
document.addEventListener("keydown", e => { if(e.key === "Escape") fecharMenuAluno(true); });
document.addEventListener("click", e => {
  // O menu se redesenha ao ligar uma chave: o botão clicado já saiu da página.
  if(!e.target.isConnected || e.target.closest(".ancora-aluno")) return;
  fecharMenuAluno();
});

/* No computador o topo fica preso ao rolar, e ganha fundo translúcido. */
addEventListener("scroll", () => document.body.classList.toggle("rolou", scrollY > 8), {passive: true});

/* ---------- navegação por aba ---------- */
const _ehVer = v => /^(ver|materia)\//.test(v);
function ir(v){
  location.hash = v;
  fecharPrevia(); fecharMenuAluno();
  const ver = _ehVer(v), vista = ver ? "ver" : v;
  _vendo = null;
  if(ver) pintarVer(v);
  document.querySelectorAll(".vista").forEach(s => s.hidden = s.id !== "v-" + vista);
  document.querySelectorAll(".aba").forEach(b => b.classList.toggle("atual", b.dataset.vista === (ver ? "jogos" : v)));
  scrollTo(0, 0);
  document.querySelectorAll(".secao-fila").forEach(_setas);   // escondidas, não tinham medida
}
addEventListener("hashchange", () => ir((location.hash || "#jogos").slice(1)));
addEventListener("DOMContentLoaded", () => {
  desenhar();
  pintarControles();
  const v = (typeof _VOLTA !== "undefined" && _VOLTA) ? "conta"
          : (location.hash || "#jogos").slice(1);
  ir(document.getElementById("v-" + v) || _ehVer(v) ? v : "jogos");
  buscarMeusJogos();
});
