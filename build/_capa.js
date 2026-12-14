/* ---------- a capa de um jogo criado ----------
   Da página inicial e da tela de criar. Montada com o que o jogo já tem: o
   cenário da matéria (`build/capas/cenario-*.svg`) na cor dele, o bichinho
   do aluno e, em adesivos, os desenhos que mais aparecem nas questões. Os
   que servem para qualquer assunto só entram se faltar. Nada do banco vira
   marcação: o nome do desenho precisa existir no sprite. */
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
/* O cenário: o da matéria; se ela não disser, o do assunto que dá a cor
   (`CORES_POR_ASSUNTO`). Outro idioma fica no neutro, que o de Inglês é Londres. */
const _CENARIO_DA_COR = {violeta: "ciencias", turquesa: "ciencias", azul: "geografia", laranja: "historia",
  roxo: "matematica", ocre: "portugues", rosa: "arte"};
function cenarioDe(materia, titulo){
  const g = grupoDe(materia);
  return g !== "outras" ? g : _CENARIO_DA_COR[corSugerida(materia, titulo)] || "outras";
}
const _DESENHO_GERAL = new Set(["livro", "pergunta", "letras", "lapis", "escrever", "lampada", "alvo", "pessoa", "pessoas",
  "estrela", "check", "xis", "mais", "jornal", "pasta", "fala", "cabeca", "numeros", "controle", "remendo", "trofeu"]);
const _ADESIVOS = [{x: 48, y: 108, r: -10, c: "#ffd23f"}, {x: 192, y: 108, r: 9, c: "#7df0cf"}, {x: 120, y: 78, r: -3, c: "#ff9d7a"}];
/* Do mais usado para o menos: o mesmo que a função `desenhos` faz no banco. */
function contarDesenhos(questoes){
  const n = {};
  (questoes || []).forEach(q => { if(q.icone) n[q.icone] = (n[q.icone] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}
function desenhosDaCapa(lista){
  const ha = [...new Set(Array.isArray(lista) ? lista : [])].filter(n => /^[a-z0-9-]+$/.test(n) && document.getElementById("i-" + n));
  return [...ha.filter(n => !_DESENHO_GERAL.has(n)), ...ha.filter(n => _DESENHO_GERAL.has(n))].slice(0, 3);
}
function capaCriada(jogo, classe){
  const cena = "cenario-" + cenarioDe(jogo.materia, jogo.titulo);
  const usar = id => '<use href="#' + id + '"/>';
  return '<svg class="' + (classe || "capa") + '" style="stroke:none" viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + usar(cena)
    + '<g transform="translate(65 144) scale(1.1)">' + usar("capa-bicho") + "</g>" + usar(cena + "-frente")
    + desenhosDaCapa(jogo.desenhos).map((n, i) => { const a = _ADESIVOS[i];
        return '<g transform="translate(' + a.x + " " + a.y + ") rotate(" + a.r + ')"><g class="adesivo" style="--i:' + i + '">'
          + '<rect x="-33" y="-30" width="66" height="66" rx="20" fill="#000" opacity=".2"/>'
          + '<rect x="-33" y="-33" width="66" height="66" rx="20" fill="#fff"/><rect x="-28" y="-28" width="56" height="56" rx="16" fill="' + a.c + '"/>'
          + '<g fill="none" stroke="#1d2257" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" color="#1d2257"><use href="#i-' + n + '" x="-21" y="-21" width="42" height="42"/></g></g></g>'; }).join("")
    + "</svg>";
}
