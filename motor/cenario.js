/* ---------- o cenário do jogo ----------
   `#cena` só existe no jogo que tem lugar (`mjCena`, em
   build/_montar_jogo.js); sem ela, nada aqui faz coisa alguma. */
function cena(tela){
  try{
    const c = document.getElementById("cena"); if(!c) return;
    if(!["start", "quiz", "end"].includes(tela)){ delete document.body.dataset.cena; return; }
    document.body.dataset.cena = tela;
    document.body.dataset.lugar = c.dataset.lugar;
    const casa = tela === "end" ? document.querySelector("#end .result") : document.body;
    if(c.parentElement !== casa) casa.prepend(c);
    if(tela === "quiz") return cenaPasso();
    if(tela === "start") c.style.removeProperty("--p");
  }catch(e){}
}
/* O quanto a partida rendeu: 80% de acertos já completam o lugar. Errar não
   desfaz nada, porque a conta só soma acertos. */
function cenaPasso(){
  const c = document.getElementById("cena"); if(!c) return;
  const total = activeTrail ? trails[activeTrail].steps.length * (typeof TAM_ETAPA === "number" ? TAM_ETAPA : questions.length) : questions.length;
  c.style.setProperty("--p", Math.min(1, hits / Math.max(1, total * .8)).toFixed(3));
}
/* O bichinho e a fala saem da linha de cima (`mascoteParado`) e entram no
   lugar, com o chapéu de lá. */
function _bichoNaCena(onde){
  const linha = onde.querySelector(".mascote-linha.parado"), caixa = document.querySelector("#cena .cena-bicho");
  if(!linha || !caixa) return;
  caixa.innerHTML = linha.innerHTML.replace(/id="mascote\w*"/, 'id="mascoteCena"');
  const svg = caixa.querySelector("svg"), chapeu = document.getElementById("cenaChapeu");
  if(chapeu){
    svg.classList.add("vestido");
    svg.querySelector(".m-corpo").insertAdjacentHTML("beforeend", chapeu.content.firstChild.innerHTML);
  }
}
