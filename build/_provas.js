/* ---------- provas: a data de cada jogo ----------
   A data da prova fica no aparelho, por aluno (irmãos dividem o tablet e
   têm provas diferentes), num mapa jogo -> "AAAA-MM-DD". O jogo é a mesma
   chave do histórico: "hist", "mat"... ou "g_" + os 12 primeiros caracteres
   do id, para os criados. Usado pela página inicial e pela tela de criar. */
const PROVAS_CHAVE = "jogos_provas_v1";
const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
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
/* As provas de hoje em diante: as que já passaram somem sozinhas. */
function lerProvas(hoje){
  let l = {};
  try{ l = JSON.parse(localStorage.getItem(PROVAS_CHAVE + _sufixoProva())) || {}; }catch(e){}
  const v = {};
  Object.entries(l).forEach(([j, d]) => { if(/^\d{4}-\d{2}-\d{2}$/.test(d) && diasAte(d, hoje) >= 0) v[j] = d; });
  return v;
}
function marcarProva(j, iso){
  const l = lerProvas();
  // Tirada fica como null até a página inicial levar a mudança para a
  // conta (build/_dados.js); "sujas" diz que há o que levar.
  l[j] = iso || null;
  try{
    localStorage.setItem(PROVAS_CHAVE + _sufixoProva(), JSON.stringify(l));
    localStorage.setItem("jogos_provas_sujas_v1" + _sufixoProva(), "1");
  }catch(e){}
  if(typeof agendarSincronizar === "function") agendarSincronizar();
}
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

/* As fichas de dia para marcar a prova: amanhã e os dias seguintes, em
   palavras ("Amanhã", "sex 11"). "Outro dia" abre o calendário. */
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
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
  if(n <= 7) return "Até lá, o cartão do topo leva a revisar este jogo.";
  const [a, m, d] = iso.split("-").map(Number), ini = new Date(a, m - 1, d - 7);
  return "A partir de " + String(ini.getDate()).padStart(2, "0") + "/" + String(ini.getMonth() + 1).padStart(2, "0")
    + ", uma semana antes, ele vira o destaque da página inicial.";
}
