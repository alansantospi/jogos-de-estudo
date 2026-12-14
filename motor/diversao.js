/* ---------- mascote ----------
   Uma bolinha que reage à partida: sorri no acerto, faz "ops" no erro e
   pega fogo na sequência. É enfeite: sem o elemento, nada acontece, e o
   jogo nunca quebra por causa dela. Os sons chamam `mascote`, então toda
   forma de questão reage sem cada uma precisar lembrar. */
const _FALAS = {
  oi:    ["Vamos lá!", "Bora!", "Estou com você!"],
  feliz: ["Isso!", "Boa!", "Acertou!", "Mandou bem!", "Show!"],
  fogo:  ["Pegando fogo!", "Ninguém segura!", "Que sequência!", "Uau!"],
  ops:   ["Quase!", "Ops!", "A próxima vem!", "Errar faz parte."]
};
let _mascoteT = 0, _mascoteFogo = false;

/* Na partida, o bichinho fica no canto de cima do cartão da pergunta,
   espiando por cima da borda: perto do que a criança lê, sem ocupar linha. */
function _poeMascote(){
  const quiz = document.getElementById("quiz");
  if(!quiz || document.getElementById("mascote")) return;
  const cartao = quiz.querySelector(".question-card"); if(!cartao) return;
  const m = document.createElement("div");
  m.className = "mascote-linha no-cartao";
  m.innerHTML = '<p id="mascoteFala" class="mascote-fala"></p>' + _MASCOTE_SVG;
  cartao.prepend(m);
  _vestir(m.querySelector("svg"));
}

/* Os acessórios dependem das figurinhas do perfil: vão num atributo à
   parte, para a troca de cara (que reescreve a classe) não tirá-los. */
function _figurinhasAgora(){
  try{ return figurinhasDe(_historicoDoPerfil()).length; }catch(e){ return 0; }
}
function _vestir(svg, nivel){
  if(!svg) return;
  const n = _figurinhasAgora();
  svg.setAttribute("data-nivel", nivel === undefined ? nivelDoMascote(n) : nivel);
  svg.setAttribute("data-bicho", bichoEscolhido(n));
}
addEventListener("DOMContentLoaded", _poeMascote);

function mascote(estado){
  try{
    const m = document.getElementById("mascote"); if(!m) return;
    const f = document.getElementById("mascoteFala");
    if(estado === "fogo") _mascoteFogo = true;
    else if(estado === "ops" || estado === "oi") _mascoteFogo = false;
    const fogo = _mascoteFogo ? " em-fogo" : "";
    m.setAttribute("class", "mascote " + estado + fogo);
    void m.getBoundingClientRect();        // reinicia o pulo se ainda estava pulando
    m.classList.add("pula");
    const l = _FALAS[estado];
    if(f && l && estado === "oi"){   // as reações falam na caixa da resposta (bichoNaResposta)
      f.textContent = l[Math.floor(Math.random() * l.length)];
      f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
    }
    clearTimeout(_mascoteT);
    _mascoteT = setTimeout(() => {
      m.setAttribute("class", "mascote" + fogo);
      if(f) f.classList.remove("on");
    }, 1700);
  }catch(e){}
}

/* ---------- novidades do fim da partida ----------
   Dias seguidos e figurinha nova, na tela de fim, embaixo da frase. */
function _plim(quando){
  if(typeof nota !== "function") return;
  [1319, 1760, 2637].forEach((f, i) => nota(f, 0.2, 0.02, "sine", quando + i * 0.07));
}

function mostrarNovidades(nov){
  try{
    let el = document.getElementById("novidades");
    if(!el){
      const ref = document.getElementById("endText"); if(!ref) return;
      el = document.createElement("div");
      el.id = "novidades"; el.className = "novidades";
      ref.insertAdjacentElement("afterend", el);
    }
    const dias = nov && nov.diasSubiu && nov.dias >= 2;
    if(!nov || (!dias && !nov.novas.length)){ el.hidden = true; el.innerHTML = ""; return; }
    const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>';
    let h = "";
    if(dias)
      h += '<div class="novidade dias">' + ic("fogo") + "<span><b>" + nov.dias
        + " dias seguidos!</b> Sequência garantida hoje. Amanhã ela vira " + (nov.dias + 1) + "!</span></div>";
    const album = '<a href="index.html#album">Ver o álbum</a>';
    if(nov.novas.length === 1){
      const f = nov.novas[0];
      h += '<div class="novidade nv-fig fig-nova">' + figurinhaHtml(f, true).replace('class="fig ', 'class="fig chega ')
        + "<span><small>Figurinha nova</small><b>" + f.nome + "</b>" + f.desc + ". " + album + "</span></div>";
    }else if(nov.novas.length){
      // Várias de uma vez (a primeira partida costuma dar algumas): um cartão
      // só, com as figurinhas lado a lado, em vez de uma pilha de cartões.
      h += '<div class="novidade nv-fig varias"><div><small>Figurinhas novas</small><b>' + nov.novas.length
        + " de uma vez!</b></div><ul>" + nov.novas.map((f, i) => '<li title="' + f.desc + '">'
        + figurinhaHtml(f, true).replace('class="fig ', 'class="fig chega ').replace('">', '" data-i="' + i + '">')
        + "</li>").join("") + "</ul>" + album + "</div>";
    }
    if(nov.novas.length){
      const n1 = _figurinhasAgora(), n0 = n1 - nov.novas.length, v1 = nivelDoMascote(n1);
      BICHOS.filter(b => b.min > n0 && b.min <= n1).forEach(b => {
        h += '<div class="novidade nv-fig acessorio">' + bichoSvg("bichoNovo-" + b.id, b.id, v1, "feliz")
          + "<span><small>Bichinho novo</small><b>" + b.nome + " liberado!</b>"
          + '<a href="index.html#album">Escolher no álbum</a></span></div>';
      });
      if(v1 > nivelDoMascote(n0)){
        h += '<div class="novidade nv-fig acessorio">' + bichoSvg("mascoteNovo", bichoEscolhido(n1), v1, "feliz")
          + "<span><small>Seu bichinho evoluiu</small><b>Ganhou " + ACESSORIOS[v1 - 1].nome + "!</b>"
          + "Agora ele aparece assim em todos os jogos.</span></div>";
        _vestir(document.getElementById("mascote"), v1);
      }
    }
    el.innerHTML = h; el.hidden = false;
    if(nov.novas.length) _plim(2.2);       // depois da fanfarra
  }catch(e){}
}

/* ---------- o próximo passo, na tela de fim ----------
   No fim da partida a vontade de jogar é a maior; uma lista de missões para
   escolher a desperdiça. O botão principal sugere uma coisa só:
   - na trilha: tentar de novo se perdeu, senão a próxima trilha por fazer;
   - sem estrela (perdeu as vidas): tentar de novo;
   - com 1 ou 2 estrelas: buscar as 3;
   - com 3: a próxima missão, na ordem, que ainda não tem 90%.
   `p.ordem` é a ordem das missões, `p.titulos` os nomes delas e `p.melhor(id)` o melhor acerto. */
function proximoPasso(p){
  if(p.trilha){
    if(p.perdeu) return {texto: "Tentar a trilha de novo", ir: () => startTrail(p.trilha)};
    const t = (p.trilhas || []).find(x => !x.feita && x.id !== p.trilha);
    if(t) return {texto: "Próxima trilha: " + t.nome, ir: () => startTrail(t.id)};
    return {texto: "Jogar a trilha de novo", ir: () => startTrail(p.trilha)};
  }
  if(!p.estrelas || tomDoFim(p).titulo) return {texto: "Tentar de novo", ir: () => startCategory(p.atual)};
  if(p.estrelas < 3 && p.atual !== "review")
    return {texto: "Tentar 3 estrelas", ir: () => startCategory(p.atual)};
  const i = p.ordem.indexOf(p.atual);
  const resto = i < 0 ? p.ordem : p.ordem.slice(i + 1).concat(p.ordem.slice(0, i));
  const prox = resto.find(c => p.melhor(c) < 90);
  if(prox) return {texto: "Próxima: " + (p.titulos[prox] || prox), ir: () => startCategory(prox)};
  return {texto: "Jogar de novo", ir: () => startCategory(p.atual)};
}
function pintarProximo(p){
  try{
    const b = document.getElementById("btnProximo"); if(!b) return;
    const r = proximoPasso(p);
    b.textContent = r.texto + " →";
    b.onclick = r.ir;
    if(_avisoDoDesafio() && !p.trilha){
      b.textContent = "Pronto para o Desafio? →";
      b.onclick = () => { setPracticeMode(false); startCategory(p.atual); };
    }
    const tom = tomDoFim(p);
    mascoteParado(document.querySelector("#end .result"), "Fim", tom.cara,
      tom.falas[Math.floor(Math.random() * tom.falas.length)]);
    const h = document.getElementById("endTitle") || document.querySelector("#end .result h2");
    if(h){
      // O motor do céu tem o título fixo no HTML; o de inglês escreve o seu
      // a cada fim (e já tem um para quando as vidas acabam).
      if(!h.dataset.orig) h.dataset.orig = h.textContent;
      if(tom.titulo && !(p.perdeu && h.id)) h.textContent = tom.titulo;
      else if(!h.id) h.textContent = h.dataset.orig;
    }
    _umPrincipal(b);
  }catch(e){}
}

/* ---------- a tela de fim não mente ----------
   Chegar ao fim vale 1 estrela, mesmo com 10% de acerto, e o fim dizia
   "Missão concluída!" e "Cada vez melhor!" na primeira partida. O PRODUCT.md
   é contra dar à criança a sensação de que sabe o que não sabe: abaixo de
   40% o fim não comemora, consola e aponta a revisão. */
function tomDoFim(p){
  const fraco = !p.perdeu && p.estrelas === 1 && typeof p.acc === "number" && p.acc < 40;
  return {
    falas: _FALAS_FIM[fraco ? "fraco" : p.estrelas] || _FALAS_FIM[0],
    titulo: p.perdeu ? "Acabaram as vidas" : fraco ? "Fim da partida" : null,
    cara: p.estrelas >= 3 ? "fogo" : p.estrelas && !fraco ? "feliz" : "ops"
  };
}

/* Um botão principal só. Com a caixa de "ainda pedem atenção" na tela, o
   "Revisar só esses" é o próximo passo e o botão do fim vira secundário;
   o convite ao Desafio, quando aparece, ganha dele. A caixa é refeita pelo
   motor (às vezes depois daqui), por isso a conta espera um instante. */
function _umPrincipal(b){
  if(!b.dataset.cls) b.dataset.cls = b.classList.contains("gold") ? "gold" : "primary";
  setTimeout(() => {
    try{
      const rev = document.querySelector("#end :is(#missed,#missedList) .gold");
      const convite = /Desafio/.test(b.textContent);
      const comRevisao = !!(rev && rev.offsetParent) && !convite;
      b.classList.remove("gold", "primary", "secondary");
      b.classList.add(comRevisao ? "secondary" : b.dataset.cls);
      if(rev && convite){ rev.classList.remove("gold"); rev.classList.add("secondary"); }
    }catch(e){}
  }, 0);
}

/* ---------- tela de entrada do jogo ----------
   Um caminho principal só, decidido pelo que a criança já fez:
   - nunca jogou e o jogo tem lição: a lição é o botão principal, e não há
     placar de zeros ("0/91" assusta quem chega);
   - já jogou (ou não há lição): "Jogar: <próxima trilha por fazer>", e a
     lição vira secundária;
   - todas as trilhas feitas: revisar os erros, ou escolher um desafio.
   "Ir aos desafios" é sempre secundário, e "apagar progresso" desce para o
   pé da tela, longe do polegar. As telas de entrada são escritas à mão em
   cada jogo; mexer aqui, na hora, vale para todas. */
function pintarEntrada(p){
  try{
    const inicio = document.getElementById("start");
    const hero = inicio && inicio.querySelector(".hero"); if(!hero) return;
    const stats = document.getElementById("startStats"); if(stats) stats.hidden = !p.jogou;
    const desafios = hero.querySelector('[onclick^="openCategories"]');
    const fila = desafios && desafios.parentElement; if(!fila) return;
    desafios.classList.remove("gold", "primary"); desafios.classList.add("secondary");
    fila.classList.add("acoes-entrada");
    const licoes = [...fila.querySelectorAll('[onclick^="openLesson"]')];
    let b = document.getElementById("btnComecar");
    if(!b){
      b = document.createElement("button");
      b.id = "btnComecar"; b.type = "button"; b.className = "gold";
      fila.prepend(b);
    }
    const apagar = hero.querySelector('[onclick^="resetProgress"]');
    if(apagar && apagar.parentElement !== inicio.lastElementChild){
      apagar.parentElement.classList.add("zona-apagar");
      inicio.appendChild(apagar.parentElement);
    }
    // Sem nada salvo não há o que apagar: o link só assustava quem chegava.
    if(apagar) apagar.parentElement.hidden = !p.jogou;
    mascoteParado(hero, "Entrada", "oi", _falaDaEntrada(p.jogou));
    if(!p.jogou && licoes.length){
      b.hidden = true;
      licoes.forEach((l, i) => { l.classList.toggle("primary", !i); l.classList.toggle("secondary", !!i); });
      return;
    }
    licoes.forEach(l => { l.classList.remove("primary"); l.classList.add("secondary"); });
    b.hidden = false;
    const t = (p.trilhas || []).find(x => !x.feita);
    if(t){ b.textContent = "Jogar: " + t.nome + " →"; b.onclick = () => startTrail(t.id); }
    else if(p.fracos){ b.textContent = "Revisar meus erros →"; b.onclick = () => startCategory("review"); }
    else { b.textContent = "Escolher um desafio →"; b.onclick = () => openCategories(); }
  }catch(e){}
}
// A primeira contagem da tela de entrada roda antes deste script existir:
// redesenha quando a página termina de carregar.
addEventListener("DOMContentLoaded", () => {
  try{
    if(typeof renderStats === "function") renderStats();
    else if(typeof renderStartStats === "function") renderStartStats();
  }catch(e){}
});

/* ---------- mascote parado: entrada e fim ----------
   O mesmo bichinho da partida, nos dois momentos fortes: chegar ao jogo e
   ver o resultado. Fica à esquerda, com o balão à direita. */
function mascoteParado(onde, sufixo, estado, fala){
  try{
    if(!onde) return;
    let linha = onde.querySelector(".mascote-linha.parado");
    if(!linha){
      linha = document.createElement("div");
      linha.className = "mascote-linha parado";
      linha.innerHTML = '<p class="mascote-fala on"></p>'
        + _MASCOTE_SVG.replace('id="mascote"', 'id="mascote' + sufixo + '"');
      onde.prepend(linha);
    }
    _vestir(linha.querySelector("svg"));
    const m = linha.querySelector("svg");
    m.setAttribute("class", "mascote " + estado + (estado === "fogo" ? " em-fogo" : "") + " pula");
    linha.querySelector(".mascote-fala").textContent = fala;
    if(typeof _bichoNaCena === "function") _bichoNaCena(onde);
  }catch(e){}
}

function _historicoDoPerfil(){
  try{
    const p = typeof perfilAtual === "function" ? perfilAtual() : null;
    return JSON.parse(localStorage.getItem(HIST_CHAVE + (p ? ":" + p.id : "")) || "[]");
  }catch(e){ return []; }
}

function _falaDaEntrada(jogou){
  if(!jogou) return "Oi! Vamos começar?";
  const d = diasSeguidos(_historicoDoPerfil());
  if(d.jogouHoje && d.atual >= 2) return "Já são " + d.atual + " dias seguidos!";
  if(!d.jogouHoje && d.atual >= 1) return "Bora manter a sequência?";
  return "Que bom te ver de novo!";
}

const _FALAS_FIM = {
  3: ["Uau! Três estrelas!", "Você é demais!", "Perfeito!"],
  2: ["Quase as três!", "Tá voando!", "Boa!"],
  1: ["Missão cumprida!", "Valeu o esforço!", "Tá pegando o jeito!"],
  fraco: ["Agora você já viu as perguntas!", "Bora revisar juntos?", "Na próxima vai!"],
  0: ["Tudo bem, bora de novo?", "Errar faz parte!", "Na próxima vai!"]
};

/* ---------- desafio que se destrava ----------
   O Desafio (com vidas, e o único que vale recorde) não é escolha para quem
   acabou de chegar: abre depois de 2 estrelas (70%) em alguma missão. Quem
   já tinha escolhido o Desafio continua com ele. */
function desafioAberto(prog){
  return !!prog && (prog.practice === false
    || Object.values(prog.missions || {}).some(m => m && m.melhorAcc >= 70));
}
function pintarDesafio(prog){
  try{
    const b = document.querySelector('.mode-opt[data-mode="desafio"]'); if(!b) return;
    const aberto = desafioAberto(prog);
    b.disabled = !aberto;
    b.classList.toggle("trancado", !aberto);
    const s = b.querySelector("small");
    if(s) s.textContent = aberto ? "5 vidas · vale recorde" : "abre com 2 estrelas";
    b.title = aberto ? "" : "Consiga 2 estrelas numa missão do Treino para abrir o Desafio";
  }catch(e){}
}

/* Na primeira tela de fim em que o Desafio está aberto e a criança ainda
   não foi avisada: aviso na lista de novidades e o botão principal convida. */
function _avisoDoDesafio(){
  const prog = typeof progress !== "undefined" ? progress : null;
  if(!prog || prog.avisoDesafio || !desafioAberto(prog)) return false;
  prog.avisoDesafio = true;
  if(typeof saveProgress === "function") saveProgress();
  if(prog.practice === false) return false;          // já estava no Desafio
  let el = document.getElementById("novidades");
  if(!el){
    const ref = document.getElementById("endText"); if(!ref) return false;
    el = document.createElement("div"); el.id = "novidades"; el.className = "novidades";
    ref.insertAdjacentElement("afterend", el);
  }
  el.insertAdjacentHTML("afterbegin", '<div class="novidade nv-fig"><span class="fig-ic">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-raio"/></svg></span>'
    + "<span><small>Destravado</small><b>Modo Desafio!</b>Com 5 vidas, e é o que vale recorde.</span></div>");
  el.hidden = false;
  return true;
}

/* ---------- avançar sozinho na sequência ----------
   Com 3 ou mais acertos seguidos a partida segue sozinha, para não quebrar
   o ritmo; tocar em "Próxima" adianta. Fora da sequência e no erro, espera:
   a explicação é para ser lida. */
let _avancoT = 0;
function avancarSozinho(posicao, proxima){
  clearTimeout(_avancoT);
  const era = posicao();
  _avancoT = setTimeout(() => {
    const q = document.getElementById("quiz"), b = document.getElementById("nextBtn");
    if(posicao() !== era || !q || !q.classList.contains("active") || !b || b.style.display === "none") return;
    proxima();
  }, 1600);
}

/* ---------- a última questão vale dobro ----------
   Um fecho com tensão: a partida termina numa questão que vale mais, avisada
   antes. Só a última da partida inteira (na trilha, a da última etapa). */
function questaoFinal(){
  try{
    if(typeof questions === "undefined" || questions.length < 5 || index !== questions.length - 1) return false;
    if(typeof activeTrail !== "undefined" && activeTrail && trailStep < trails[activeTrail].steps.length - 1) return false;
    return true;
  }catch(e){ return false; }
}
function marcarFinal(){
  try{
    _pintarOrigem();
    _voltarAoCartao();
    const topo = document.querySelector("#quiz .progress-head"); if(!topo) return;
    let a = topo.querySelector(".final-aviso");
    const sim = questaoFinal();
    if(!sim){ if(a) a.remove(); return; }
    if(a) return;
    a = document.createElement("span");
    a.className = "final-aviso";
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-estrela"/></svg>Última questão · vale dobro!';
    topo.querySelector("[id^=progressText]").insertAdjacentElement("afterend", a);
    const f = document.getElementById("mascoteFala");
    if(f){
      f.textContent = "Capricha nessa!";
      f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
      clearTimeout(_mascoteT);
      _mascoteT = setTimeout(() => f.classList.remove("on"), 1700);
    }
    if(typeof sfx !== "undefined" && sfx.etapa) sfx.etapa();
  }catch(e){}
}

/* ---------- o bichinho na caixa da resposta ----------
   Depois de responder, o olhar está na caixa de "certo/ainda não", não no
   topo (que no celular já saiu da tela). Ele reage ali, e a fala dele vira
   o título da caixa. Enquanto ela está aberta, o do topo se esconde: é um
   bichinho só, que desce até a resposta. */
function bichoNaResposta(ok){
  try{
    const box = document.getElementById("feedback"); if(!box) return;
    const seq = typeof combo !== "undefined" ? combo : 0;
    const estado = !ok ? "ops" : seq >= 3 ? "fogo" : "feliz";
    const l = _FALAS[estado], r = box.querySelector(".rotulo");
    if(r) r.textContent = l[Math.floor(Math.random() * l.length)] + (ok && seq >= 3 ? " " + seq + " seguidas!" : "");
    const n = _figurinhasAgora(), d = document.createElement("span");
    d.className = "resp-bicho";
    // Entra com a cara de antes (neutra, ou em chamas se já estava) e reage
    // depois que a caixa termina de aparecer: a criança vê ele mudar.
    const antes = seq > 3 && ok ? "em-fogo" : "";
    d.innerHTML = bichoSvg("mascoteResp", bichoEscolhido(n), nivelDoMascote(n), antes);
    box.prepend(d);
    box.classList.add("com-bicho");
    const origem = !ok && _origemTexto();
    if(origem){
      const r2 = document.createElement("small");
      r2.className = "revisar"; r2.textContent = "Para revisar: " + origem;
      box.append(r2);
    }
    const svg = d.querySelector("svg");
    setTimeout(() => svg.setAttribute("class", "mascote " + estado + (estado === "fogo" ? " em-fogo" : "") + " pula"), 320);
    setTimeout(_mostrarResposta, 60);   // depois que o motor mostra o "Próxima"
  }catch(e){}
}

/* ---------- a resposta sempre à vista ----------
   No celular, quem tocava em A ou B não via o retorno: a caixa nascia abaixo
   da dobra e a página não rolava, então parecia que nada tinha acontecido.
   Rola só o necessário para a caixa e o "Próxima" caberem, sem tirar a
   pergunta do lugar se já cabem. Na questão seguinte, volta ao cartão. */
const _suave = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
function _mostrarResposta(){
  try{
    const box = document.getElementById("feedback"); if(!box) return;
    const next = document.getElementById("nextBtn");
    const fim = next && next.offsetParent ? next : box;
    const sobra = fim.getBoundingClientRect().bottom + 16 - innerHeight;
    if(sobra > 0) scrollBy({ top: Math.min(sobra, box.getBoundingClientRect().top - 8), behavior: _suave() });
  }catch(e){}
}
function _voltarAoCartao(){
  try{
    const card = document.querySelector("#quiz .question-card"); if(!card) return;
    const t = card.getBoundingClientRect().top;
    if(t < 0) scrollBy({ top: t - 8, behavior: "auto" });
  }catch(e){}
}

/* ---------- de onde veio a questão ----------
   A fonte ("Livro, p.183", "Sua foto") não ajuda a responder e ocupava o
   lugar acima da pergunta. Fica atrás de um botão ⓘ ao lado do assunto, para
   o adulto que quer conferir; e aparece sozinha no erro, como dica de onde
   estudar. O motor continua preenchendo #fonte; aqui só se lê. */
function _origemTexto(){
  const f = document.getElementById("fonte");
  return f ? f.textContent.trim() : "";
}
function _pintarOrigem(){
  setTimeout(() => {              // depois que o motor preencheu #fonte
    try{
      const card = document.querySelector("#quiz .question-card"); if(!card) return;
      card.querySelectorAll(".origem-btn,.origem-balao").forEach(e => e.remove());
      const txt = _origemTexto(); if(!txt) return;
      const assunto = card.querySelector("#stage,#stageLabel");
      if(!assunto) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "origem-btn"; b.textContent = "i";
      b.setAttribute("aria-label", "De onde veio esta questão"); b.setAttribute("aria-expanded", "false");
      const balao = document.createElement("div");
      balao.className = "origem-balao"; balao.hidden = true;
      balao.innerHTML = "<b>De onde veio</b><span></span><b>Missão</b><span></span>";
      balao.children[1].textContent = txt;
      balao.children[3].textContent = assunto.textContent.trim();
      b.onclick = ev => { ev.stopPropagation(); balao.hidden = !balao.hidden; b.setAttribute("aria-expanded", String(!balao.hidden)); };
      assunto.insertAdjacentElement("afterend", b);
      b.insertAdjacentElement("afterend", balao);
    }catch(e){}
  }, 0);
}
addEventListener("click", () => {
  document.querySelectorAll(".origem-balao:not([hidden])").forEach(x => {
    x.hidden = true;
    const b = x.previousElementSibling; if(b) b.setAttribute("aria-expanded", "false");
  });
});
