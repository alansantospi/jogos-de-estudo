/* Perfis: isolamento, migração e lixeira.
   A migração é o ponto de maior risco — o progresso da Anne já se perdeu uma
   vez. Aqui se cobra que o que existia antes dos perfis sobreviva. */
const falhas = [];
const BASE = "sky_progress_v1";
localStorage.clear();

await espere(() => typeof criarPerfil === "function");

/* 1. dois alunos não se misturam */
const a = criarPerfil("Anne"), b = criarPerfil("Bia");
trocarPerfil(a.id);
localStorage.setItem(BASE + ":" + a.id, JSON.stringify(
  {items: {x: {e: 1, h: 4}}, best: {score: 880}, missions: {earth: {concluidas: 2, melhorAcc: 92}}, trails: {earth: true}}));
localStorage.setItem("jogos_historico_v1:" + a.id, JSON.stringify(
  [{q: Date.now(), j: "cien", m: "earth", a: 7, n: 8, p: 150}]));
desenhar();
if (localStorage.getItem(BASE + ":" + b.id) !== null)
  falhas.push("o progresso da Anne vazou para a Bia");
trocarPerfil(b.id);
if (!/Nenhuma partida|Nenhum progresso/.test(document.getElementById("resumo").innerText))
  falhas.push("a Bia enxerga o histórico da Anne");
trocarPerfil(a.id);
if (!/Ciências/.test(document.getElementById("resumo").innerText))
  falhas.push("a Anne perdeu o próprio resumo ao voltar");

/* 2. o histórico funciona só com progresso, sem nenhuma partida registrada —
      foi assim que a tela apareceu vazia depois de restaurar */
localStorage.removeItem("jogos_historico_v1:" + a.id);
desenhar();
const resumo = document.getElementById("resumo").innerText;
if (!/Ciências/.test(resumo))
  falhas.push("sem partidas, o resumo ignorou o progresso: " + resumo.slice(0, 60));

/* 3. apagar não destrói: vai para a lixeira, e exige o nome certo */
const promptReal = window.prompt, alertReal = window.alert;
window.alert = () => {};
window.prompt = () => "nome errado";
apagarPerfil(a.id);
if (lerPerfis().length !== 2) falhas.push("nome errado apagou mesmo assim");
window.prompt = () => "anne";
apagarPerfil(a.id);
const lixo = JSON.parse(localStorage.getItem("jogos_lixeira_v1") || "[]");
if (!lixo.length) falhas.push("apagar não guardou nada na lixeira");
if (localStorage.getItem(BASE + ":" + a.id) !== null)
  falhas.push("a chave viva não foi removida");

/* 4. trazer de volta devolve perfil e progresso */
restaurarDaLixeira(0);
if (!lerPerfis().some(p => p.nome === "Anne")) falhas.push("o perfil não voltou");
if (localStorage.getItem(BASE + ":" + a.id) === null) falhas.push("o progresso não voltou");
window.prompt = promptReal; window.alert = alertReal;

/* 5. tocar no avatar troca o aluno e leva aos jogos */
ir("perfis");
const outro = lerPerfis().find(p => p.id !== perfilAtual().id);
const avatar = document.querySelector('#listaPerfis .avatar[onclick*="' + (outro || {}).id + '"]');
if (!avatar) falhas.push("sem avatar do outro aluno: " + document.getElementById("listaPerfis").innerHTML.slice(0, 200)
                          + " / perfis: " + JSON.stringify(lerPerfis()));
else avatar.click();
if (perfilAtual().id !== outro.id) falhas.push("tocar no avatar não trocou o aluno");
if (location.hash !== "#jogos" || document.getElementById("v-jogos").hidden)
  falhas.push("trocar de aluno ficou parado na tela de perfis: " + location.hash);

// Os jogos criados na conta aparecem no índice, mesmo sem rede.
localStorage.setItem("jogos_criados_v1", JSON.stringify([{id: "abc-1", titulo: "Mundo <i>x</i>", materia: "Ciências",
                                                         criado: "2026-10-27T10:00:00Z", cor: "laranja"},
  {id: "abc-2", titulo: "Sem cor", materia: "História", criado: "2026-10-27T10:00:00Z", cor: "x;}body{display:none"}]));
contaSemSessao = false;
pintarMeusJogos();
const cartoes = [...document.querySelectorAll("#gradeMeus li")];
if (!cartoes.every(li => li.style.getPropertyValue("--cor-jogo") === CORES_JOGO.laranja.valor))
  falhas.push("o card do jogo criado não está na cor do jogo: " + cartoes.map(li => li.getAttribute("style")).join(" | "));
if (document.getElementById("meusJogos").hidden) falhas.push("os jogos criados não aparecem no índice");
if (!document.querySelector('#gradeMeus a[href="jogar.html?id=abc-1"]')) falhas.push("o cartão não leva ao jogo criado");
if (document.querySelector("#gradeMeus i")) falhas.push("título do jogo criado virou HTML");
// Conferido que não há sessão, os jogos guardados não aparecem como se estivesse dentro.
contaSemSessao = true;
pintarMeusJogos();
if (document.querySelector('#gradeMeus a[href^="jogar.html"]') || !/Entre na conta/.test(document.getElementById("gradeMeus").innerText))
  falhas.push("sem sessão, Meus jogos continua mostrando os jogos como se estivesse dentro");
contaSemSessao = false;
localStorage.removeItem("jogos_criados_v1");
// O jogo que o servidor ainda cria aparece como card "Criando…", mesmo sem outro jogo.
emCriacao = {id: 9, titulo: "Novo <b>x</b>", materia: "Geografia", cor: ""};
pintarMeusJogos();
{
  const primeiro = document.querySelector("#gradeMeus li");
  if (document.getElementById("meusJogos").hidden || !primeiro || !primeiro.classList.contains("criando"))
    falhas.push("o jogo em criação não aparece no índice");
  else {
    if (primeiro.querySelector("a").getAttribute("href") !== "gerar.html#criando") falhas.push("o card em criação não leva à tela de criar");
    if (!/Criando/.test(primeiro.innerText) || primeiro.querySelector("b")) falhas.push("o card em criação: " + primeiro.innerHTML);
  }
}
emCriacao = null;
pintarMeusJogos();
if (document.querySelector("#gradeMeus li.criando")) falhas.push("acabada a criação, o card continua");

// Do índice se chega à tela de criar jogo, pela mesma fila de abas.
if (!document.querySelector('.abas a[href="gerar.html"]')) falhas.push("o índice não leva a criar jogo");

/* Rostos: cada aluno novo começa com um bicho diferente, e o rosto aparece
   no seletor e no botão do topo. O perfil antigo, sem bicho, fica com a
   Bolinha; o bicho que ainda não abriu para aquele aluno também. */
{
  localStorage.clear();
  const a = criarPerfil("Ana"), b = criarPerfil("Bia"), c = criarPerfil("Cau");
  if (new Set([a.bicho, b.bicho, c.bicho]).size !== 3) falhas.push("alunos novos com o mesmo bicho: " + [a.bicho, b.bicho, c.bicho]);
  pintarPerfis();
  const rostos = [...document.querySelectorAll("#listaPerfis .avatar .mascote")].map(m => m.dataset.bicho);
  if (rostos.join() !== [a.bicho, b.bicho, c.bicho].join()) falhas.push("rostos no seletor: " + rostos.join());
  trocarPerfil(b.id);
  const chip = document.querySelector("#chipPerfil .mascote");
  /* As capas mostram o bicho do aluno da vez, e todo bicho tem desenho. */
  const naCapa = () => document.getElementById("capaBicho").getAttribute("href");
  if (naCapa() !== "#capa-" + b.bicho) falhas.push("as capas não mostram o bicho do aluno: " + naCapa());
  const semCapa = BICHOS.filter(x => !document.getElementById("capa-" + x.id)).map(x => x.id);
  if (semCapa.length) falhas.push("bicho sem desenho nas capas: " + semCapa.join());
  if (!chip || chip.dataset.bicho !== b.bicho) falhas.push("o botão do topo não mostra o rosto do aluno");
  if (!/rosto/.test(rostoDoPerfil({id: "x", bicho: "robo"}, "t"))) falhas.push("rostoDoPerfil sem a classe rosto");
  if (!/data-bicho="bolinha"/.test(rostoDoPerfil({id: "x", bicho: "robo"}, "t"))) falhas.push("bicho trancado apareceu no rosto");
  if (!/data-bicho="bolinha"/.test(rostoDoPerfil({id: "x"}, "t"))) falhas.push("perfil sem bicho não ficou com a Bolinha");
  /* O menu do aluno: abre pelo rosto, troca de aluno sem sair da página,
     fecha com Esc e ao tocar fora. */
  ir("jogos");
  document.getElementById("chipPerfil").click();
  const menu = document.getElementById("menuAluno");
  if (menu.hidden) falhas.push("o rosto não abriu o menu");
  if (document.getElementById("chipPerfil").getAttribute("aria-expanded") !== "true") falhas.push("aria-expanded não acompanha o menu");
  const nomes = [...menu.querySelectorAll(".menu-perfil .menu-nome")].map(e => e.textContent);
  if (nomes.join() !== "Ana,Bia,Cau") falhas.push("alunos no menu: " + nomes.join());
  if (!/Bia/.test((menu.querySelector('.menu-perfil[aria-current="true"]') || {}).textContent || "")) falhas.push("o menu não marca o aluno atual");
  [...menu.querySelectorAll(".menu-perfil")].find(b => /Cau/.test(b.textContent)).click();
  if (perfilAtual().id !== c.id) falhas.push("trocar pelo menu não trocou o aluno");
  if (!menu.hidden) falhas.push("depois de trocar, o menu continua aberto");
  if (location.hash !== "#jogos") falhas.push("trocar pelo menu saiu da página: " + location.hash);
  document.getElementById("chipPerfil").click();
  document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));
  if (!menu.hidden) falhas.push("Esc não fechou o menu");
  document.getElementById("chipPerfil").click();
  document.querySelector("h1").click();
  if (!menu.hidden) falhas.push("tocar fora não fechou o menu");
  document.getElementById("chipPerfil").click();
  [...menu.querySelectorAll(".menu-link")].find(b => /Conta e login/.test(b.textContent)).click();
  if (location.hash !== "#conta" || document.getElementById("v-conta").hidden) falhas.push("Conta e login não levou à conta");
  ir("jogos");
  if (document.querySelector('.aba[data-vista="conta"]')) falhas.push("a aba Conta continua nas abas");
  /* Som: um ajuste só, ligado pela chave do menu e pelo botão do topo. */
  localStorage.removeItem("jogos_som_mudo");
  document.getElementById("chipPerfil").click();
  menu.querySelector('[data-k="som"]').click();
  if (localStorage.getItem("jogos_som_mudo") !== "1") falhas.push("a chave do som não desligou");
  if (menu.hidden) falhas.push("ligar uma chave fechou o menu");
  if (menu.querySelector('[data-k="som"]').getAttribute("aria-checked") !== "false") falhas.push("a chave do som não mostra desligado");
  fecharMenuAluno();
  document.getElementById("btnSom").click();
  if (localStorage.getItem("jogos_som_mudo") !== "0") falhas.push("o botão do som não religou");
  /* Tema: automático > claro > escuro, e o escuro vale mesmo com o sistema claro. */
  localStorage.removeItem("tema"); delete document.documentElement.dataset.tema;
  document.getElementById("btnTema").click(); document.getElementById("btnTema").click();
  if (document.documentElement.dataset.tema !== "escuro" || localStorage.getItem("tema") !== "escuro") falhas.push("o tema não foi para escuro");
  const fundo = getComputedStyle(document.body).backgroundColor;
  document.getElementById("btnTema").click();
  if (document.documentElement.dataset.tema) falhas.push("o tema não voltou ao automático");
  if (getComputedStyle(document.body).backgroundColor === fundo && !matchMedia("(prefers-color-scheme:dark)").matches)
    falhas.push("o tema escuro escolhido não mudou o fundo");
  localStorage.removeItem("tema");
  /* Álbum primeiro, prêmios no fim; trocar o bichinho também pelo menu. */
  const titulos = [...document.querySelectorAll("#v-album h2")].map(h => h.textContent);
  if (titulos.join() !== "Álbum de figurinhas,Prêmios") falhas.push("ordem do Álbum: " + titulos.join());
  if (document.querySelectorAll("#enfeites .enfeite").length !== ACESSORIOS.length) falhas.push("os enfeites não aparecem nos prêmios");
  document.getElementById("chipPerfil").click();
  const troca = [...menu.querySelectorAll(".menu-link")].find(b => /Trocar meu bichinho/.test(b.textContent));
  if (!troca) falhas.push("o menu não oferece trocar o bichinho");
  else {
    troca.click();
    const dlg = document.getElementById("dlgBicho");
    if (!dlg.open) falhas.push("trocar o bichinho não abriu a janela");
    if (document.querySelector("#bichosAbertos .fig-falta")) falhas.push("a troca mostra bicho trancado");
    if (!menu.hidden) falhas.push("o menu ficou aberto por trás da troca");
    const outro = [...document.querySelectorAll("#bichosAbertos .bicho:not(.escolhido)")][0];
    outro.click();
    const escolhido = bichoEscolhido(figurinhasDe(historico()).length);
    if (document.querySelector("#chipPerfil .mascote").dataset.bicho !== escolhido || escolhido === c.bicho)
      falhas.push("trocar pela janela não trocou o rosto");
    dlg.close();
  }
  /* Convites: só para admin, e levam à tela Conta. */
  document.getElementById("chipPerfil").click();
  if ([...menu.querySelectorAll(".menu-link")].some(b => /Convites/.test(b.textContent))) falhas.push("o menu mostra Convites a quem não é admin");
  fecharMenuAluno();
  const sessaoAntes = _sessao, adminAntes = _admin;
  _sessao = {user: {id: "u-admin", email: "admin@exemplo"}}; _admin = {uid: "u-admin", sim: true};
  document.getElementById("chipPerfil").click();
  const conv = [...menu.querySelectorAll(".menu-link")].find(b => /Convites/.test(b.textContent));
  if (!conv) falhas.push("o menu não mostra Convites ao admin");
  else { conv.click(); if (location.hash !== "#conta" || document.getElementById("v-conta").hidden) falhas.push("Convites não levou à Conta"); }
  _sessao = sessaoAntes; _admin = adminAntes; ir("jogos");
  localStorage.clear(); desenhar();
  if (document.querySelector("#chipPerfil .mascote")) falhas.push("sem aluno, o topo ainda mostra um rosto");
}

fim({ ok: falhas.length === 0, detalhes: falhas,
      resumo: "isolamento, lixeira, restauração, rostos, menu do aluno, som e tema conferidos" });
