/* A tela de revisão da esteira, com a função de servidor trocada por um
   dublê: o que se cobra é o lado da pessoa — aprovar, editar, descartar —
   e que o arquivo baixado esteja no esquema de conteudo/. */
const falhas = [];
localStorage.clear();
await espere(() => typeof mostrar === "function");

const pedidos = [];
let proximoMedir = null;
window.chamarFuncao = async corpo => {
  pedidos.push(corpo);
  if (corpo.acao !== "medir") throw new Error("o caso só espera medir");
  return proximoMedir ? proximoMedir(corpo) : {problemas: corpo.questoes.map(() => []), lote: null};
};

const base = {missao: "setores", icone: "trabalho", explicacao: "A indústria transforma.",
  certa: "Transforma matéria-prima", erradas: ["Retira da natureza", "Vende na loja", "Presta serviço"],
  trecho: "O setor secundário transforma a matéria-prima em produtos", rodada: 0, problemas: []};
mostrar({
  missoes: [{id: "setores", nome: "Os três setores"}],
  questoes: [
    {...base, enunciado: "O que faz o setor secundário?"},
    {...base, enunciado: "Questão com defeito", erradas: ["Transforma matéria-prima", "Vende na loja", "Presta serviço"],
     problemas: [{grave: true, texto: "A resposta certa aparece também entre as erradas."}]},
    {...base, enunciado: "<img src=x onerror=\"window.__xss=1\">Pergunta com HTML",
     problemas: [{grave: false, texto: "A certa é bem mais longa que as outras: quem escolhe a maior acerta sem saber."}]},
  ],
  lote: {n: 3, sempreAMaior: 33.3, sempreAMenor: 0, eliminarAbsolutos: 33.3, seguirOEco: 25,
         amostraPequena: true, fora: []},
  custo_usd: 0.1834, restantes: 9, rodadas: 1,
}, {titulo: "Os três setores", materia: "Geografia", ano: "4º ano", quantidade: 3,
    material: "O setor secundário transforma a matéria-prima em produtos nas indústrias."});

const cartas = () => [...document.querySelectorAll("#lista .carta")];
const botao = (i, rotulo) => [...cartas()[i].querySelectorAll("button")].find(b => b.textContent === rotulo);

/* 1. o que chegou aparece, e o que é grave não se aprova */
if (cartas().length !== 3) falhas.push("esperava 3 cartas, vieram " + cartas().length);
if (!botao(1, "Aprovar").disabled) falhas.push("questão com problema grave pode ser aprovada");
if (botao(2, "Aprovar").disabled) falhas.push("aviso que não é grave impediu aprovar");
if (!/aparece também entre as erradas/.test(cartas()[1].innerText)) falhas.push("o problema grave não aparece na carta");
if (!/Do material/.test(cartas()[0].innerText)) falhas.push("a carta não mostra o trecho de origem");
if (!/US\$ 0,18 · restam 9 hoje/.test($("resumo").innerText)) falhas.push("custo e limite não aparecem: " + $("resumo").innerText);
if (!/ainda é ruído/.test($("resumo").textContent)) falhas.push("amostra pequena não é explicada");
if ($("resumo").querySelector("details.conferencia").open) falhas.push("as medidas da conferência não vêm recolhidas");
// Sem aprovar nada, já dá para jogar: só o que passou sem aviso vai; o aviso espera.
if ($("salvar").disabled || !/Pronto, jogar \(1\)/.test($("salvar").textContent))
  falhas.push("sem revisar, pronto para jogar não leva só as sem aviso: " + $("salvar").textContent);
if (!/2 questões com aviso ficam fora/.test($("resumoPe").textContent)) falhas.push("o pé não diz que as com aviso esperam: " + $("resumoPe").textContent);

/* 2. o texto do modelo entra como texto, nunca como HTML */
if (document.querySelector("#lista img") || window.__xss) falhas.push("HTML vindo do modelo foi interpretado");
if (!/<img src=x/.test(cartas()[2].innerText)) falhas.push("o texto com sinais de HTML sumiu da carta");

/* 3. aprovar reconfere e conta */
botao(0, "Aprovar").click();
await espere(() => pedidos.length === 1);
// A reconferência do dublê limpa os avisos: as três vão.
await espere(() => pedidos.length === 1 && /Pronto, jogar \(3\)/.test($("salvar").textContent));
if ($("baixar").disabled) falhas.push("com uma aprovada, baixar continua desligado");

/* 4. editar: a pessoa corrige e a carta passa pela mesma conferência */
botao(1, "Editar").click();
const f = cartas()[1];
if (f.tagName !== "FORM") falhas.push("editar não abriu o formulário");
f.elements.errada0.value = "Retira da natureza";
f.querySelector("button[type=submit]").click();
await espere(() => pedidos.length === 2);
await espere(() => cartas()[1].tagName === "ARTICLE");
if (botao(1, "Aprovar").disabled) falhas.push("depois de corrigida, a questão continua sem poder aprovar");
if (estado.questoes[1].erradas[0] !== "Retira da natureza") falhas.push("a edição não foi guardada");

/* 5. descartada sai da medida */
botao(2, "Descartar").click();
await espere(() => pedidos.length === 3);
if (pedidos[2].questoes.length !== 2) falhas.push("a descartada ainda foi medida: " + pedidos[2].questoes.length);

/* 6. se a reconferência achar problema grave, a aprovação cai */
proximoMedir = c => ({problemas: c.questoes.map((q, k) => k === 0
  ? [{grave: true, texto: "O trecho citado não está no material, ou é curto demais para conferir."}] : []), lote: null});
botao(1, "Aprovar").click();
await espere(() => pedidos.length === 4);
await espere(() => estado.questoes[0].estado === "pendente");
proximoMedir = null;

/* 7. o rascunho sobrevive a um recarregar */
const guardado = lerRascunho();
if (!guardado || guardado.questoes.length !== 3) falhas.push("o rascunho não ficou no aparelho");

/* 8. o que se baixa está no esquema de conteudo/ */
const c = montarConteudo();
if (c.id !== "os-tres-setores-4-ano") falhas.push("id do jogo: " + c.id);
for (const k of ["id", "materia", "titulo", "missoes", "trilhas", "questoes"])
  if (!(k in c)) falhas.push("o conteúdo não tem " + k);
if (c.questoes.length !== 1) falhas.push("esperava só a aprovada, vieram " + c.questoes.length);
const ids = new Set(c.missoes.map(m => m.id));
for (const e of c.trilhas[0].etapas)
  if (e !== "all" && !ids.has(e)) falhas.push("a trilha aponta para missão inexistente " + e);
for (const q of c.questoes) {
  for (const k of ["tipo", "icone", "enunciado", "origem", "certa", "erradas", "explicacao", "trecho"])
    if (!(k in q)) falhas.push("questão sem " + k);
  if (!ids.has(q.missao)) falhas.push("questão em missão fora da lista");
  if (q.origem !== "derivada") falhas.push("origem deveria ser derivada");
  if (q.erradas.includes(q.certa)) falhas.push("a certa está entre as erradas");
  if ("problemas" in q || "estado" in q || "rodada" in q) falhas.push("campo da revisão vazou para o conteúdo");
}

/* 9. foto grande sobe reduzida, em JPEG */
const tela = document.createElement("canvas");
tela.width = 3000; tela.height = 2000;
tela.getContext("2d").fillRect(0, 0, 10, 10);
const png = await new Promise(ok => tela.toBlob(ok, "image/png"));
const pronta = await prepararArquivo(new File([png], "IMG_2598.png", {type: "image/png"}));
if (pronta.tipo !== "image/jpeg") falhas.push("a foto não virou JPEG: " + pronta.tipo);
const volta = await createImageBitmap(await (await fetch("data:image/jpeg;base64," + pronta.dados)).blob());
if (Math.max(volta.width, volta.height) !== 1568) falhas.push("a foto subiu com " + volta.width + "x" + volta.height);

/* 9b. a câmera: cada foto entra na fila, e os botões dizem o próximo passo */
{
  if ($("fotografar").getAttribute("capture") !== "environment") falhas.push("fotografar não abre a câmera traseira");
  const dt = new DataTransfer();
  dt.items.add(new File([png], "foto.jpg", {type: "image/jpeg"}));
  $("fotografar").files = dt.files;
  $("fotografar").dispatchEvent(new Event("change"));
  if (escolhidos.length !== 1) falhas.push("a foto da câmera não entrou na fila: " + escolhidos.length);
  if ($("cameraRotulo").textContent !== "Mais páginas") falhas.push("depois da foto, a câmera não oferece mais: " + $("cameraRotulo").textContent);
  if ($("botaoLer").textContent !== "Criar jogo · 1 página") falhas.push("o botão de ler: " + $("botaoLer").textContent);
  if ($("fotografar").value) falhas.push("a câmera não ficou pronta para a próxima foto");
  tirar(0);
  if ($("cameraRotulo").textContent !== "Fotografar páginas") falhas.push("sem fotos, a câmera não volta ao começo");
}

/* 9c. ordem das páginas: numeradas, as setas e o arrastar mudam a ordem */
{
  const f = n => new File([png], n, {type: "image/jpeg"});
  adicionar([f("a.jpg"), f("b.jpg"), f("c.jpg")]);
  const ordem = () => escolhidos.map(x => x.f.name).join();
  const nums = [...document.querySelectorAll("#miniaturas .num-pagina")].map(e => e.textContent).join();
  if (nums !== "1,2,3") falhas.push("miniaturas sem número: " + nums);
  if (!document.querySelector("#miniaturas li:first-child .antes").disabled) falhas.push("a primeira página pode ir para antes");
  document.querySelector("#miniaturas li:first-child .depois").click();
  if (ordem() !== "b.jpg,a.jpg,c.jpg") falhas.push("a seta não trocou a ordem: " + ordem());
  moverPara(2, 0);
  if (ordem() !== "c.jpg,b.jpg,a.jpg") falhas.push("arrastar não mudou a ordem: " + ordem());
  while (escolhidos.length) tirar(0);
}

/* 9d. foto escura ou tremida avisada na hora */
{
  const pagina = (blur, escuro) => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200;
    const x = c.getContext("2d"); x.fillStyle = escuro ? "#2a2620" : "#f4efe2"; x.fillRect(0, 0, 900, 1200);
    x.filter = blur ? "blur(" + blur + "px)" : "none"; x.fillStyle = "#222"; x.font = "22px serif";
    for (let l = 0; l < 30; l++) x.fillText("O setor primário retira recursos da natureza, como na agricultura.", 50, 80 + l * 36);
    const d = document.createElement("canvas"); d.width = 320; d.height = 427; const g = d.getContext("2d"); g.drawImage(c, 0, 0, 320, 427);
    return qualidadeDaFoto(g.getImageData(0, 0, 320, 427)); };
  if (pagina(0) !== "") falhas.push("página nítida avisada: " + pagina(0));
  if (pagina(6) !== "Tremida") falhas.push("página tremida não avisada: " + pagina(6));
  if (pagina(0, true) !== "Escura") falhas.push("página escura não avisada: " + pagina(0, true));
}

/* 9e. modo scanner: a câmera fica aberta, uma foto atrás da outra, Pronto põe todas na fila */
{
  const antes = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  const tela2 = document.createElement("canvas"); tela2.width = 640; tela2.height = 480;
  const ctx = tela2.getContext("2d"); ctx.fillStyle = "#f4efe2"; ctx.fillRect(0, 0, 640, 480);
  const fluxo = tela2.captureStream(15);
  Object.defineProperty(navigator, "mediaDevices", {configurable: true, value: {getUserMedia: async () => fluxo}});
  $("camera").click();
  await espere(() => document.querySelector(".scanner video") && document.querySelector(".scanner video").videoWidth > 0, 4000);
  const disparo = document.querySelector(".scanner-disparo");
  disparo.click(); await espere(() => /1 página/.test(document.querySelector(".scanner-conta").textContent));
  disparo.click(); await espere(() => /2 páginas/.test(document.querySelector(".scanner-conta").textContent));
  if (escolhidos.length) falhas.push("as fotos do scanner entraram antes do Pronto");
  document.querySelector(".scanner-pronto").click();
  if (document.querySelector(".scanner")) falhas.push("Pronto não fechou a câmera");
  if (escolhidos.length !== 2) falhas.push("o scanner pôs " + escolhidos.length + " fotos em vez de 2");
  if (fluxo.getTracks().some(t => t.readyState === "live")) falhas.push("a câmera continuou ligada depois do Pronto");
  while (escolhidos.length) tirar(0);
  /* Câmera negada: avisa e passa a usar a câmera do sistema. */
  Object.defineProperty(navigator, "mediaDevices", {configurable: true, value: {getUserMedia: async () => { throw new Error("negado"); }}});
  $("camera").click();
  await espere(() => !document.querySelector(".scanner") && /Toque em “Fotografar páginas” de novo/.test($("recado").textContent), 3000);
  if (!_cameraNativa) falhas.push("com a câmera negada, não voltou à câmera do sistema");
  _cameraNativa = false; recado("");
  if (antes) Object.defineProperty(navigator, "mediaDevices", {configurable: true, value: {getUserMedia: antes}});
}

/* 10. a leitura: o ilegível fica desmarcado e avisado, a letra de mão fora */
const TEXTO1 = "A célula é a menor unidade que forma os seres vivos.";
const TEXTO2 = "Os fungos não fazem fotossíntese e se alimentam de matéria orgânica.";
mostrarLeitura({aviso: "1 de 3 páginas não deram para ler e ficaram desmarcadas.", custo_usd: 0.05, restantes: 8,
  paginas: [
    {arquivo: 0, nome: "IMG_2598.jpg", pagina: 1, legivel: "sim", motivo: "", texto: TEXTO1, manuscrito: ""},
    {arquivo: 1, nome: "IMG_2599.jpg", pagina: 1, legivel: "nao", motivo: "Foto tremida.", texto: "", manuscrito: ""},
    {arquivo: 2, nome: "folha.pdf", pagina: 2, legivel: "parcial", motivo: "Rodapé cortado.", texto: TEXTO2,
     manuscrito: "fungos produzem fotossíntese"},
  ]});
const material = $("material").value;
if (material !== TEXTO1 + "\n\n" + TEXTO2) falhas.push("o material não é a soma das páginas lidas: " + JSON.stringify(material));
if (/produzem fotossíntese/.test(material)) falhas.push("a letra de mão entrou no material");
const pags = [...document.querySelectorAll("#paginas .pagina")];
if (pags.length !== 3) falhas.push("esperava 3 páginas, vieram " + pags.length);
else {
  if (pags[1].querySelector("input").checked) falhas.push("a página ilegível veio marcada");
  if (!/Foto tremida/.test(pags[1].innerText)) falhas.push("a página ilegível não diz por quê");
  if (!/Escrito à mão/.test(pags[2].innerText)) falhas.push("a letra de mão não aparece para conferir");
}
if (!/não deram para ler/.test($("paginas").innerText)) falhas.push("o aviso da leitura não aparece");
pags[0].querySelector("input").click();
if ($("material").value !== TEXTO2) falhas.push("desmarcar a página não a tirou do material");
if (!lerLeitura() || lerLeitura().paginas[0].marcada) falhas.push("a seleção das páginas não ficou guardada");

/* 10b. leitura grande: lotes de 10, o PDF longo em pedaços, presos à primeira chamada */
{
  const antes = window.chamarFuncao, chamadas = [];
  const foto = k => ({nome: "IMG_" + k + ".jpg", tipo: "image/jpeg", dados: "x"});
  const pdf = {nome: "livro.pdf", tipo: "application/pdf", dados: "x"};
  let falhouUma = false;
  window.chamarFuncao = async corpo => {
    chamadas.push(corpo);
    await new Promise(ok => setTimeout(ok, Math.random() * 30));
    const ehPdf = corpo.arquivos[0].tipo === "application/pdf";
    if (ehPdf && corpo.inicio === 10 && !falhouUma) { falhouUma = true; throw Object.assign(new Error("caiu"), {custo: 0.01}); }
    const paginas = ehPdf
      ? Array.from({length: Math.min(10, 23 - corpo.inicio)}, (_, j) => ({nome: "livro.pdf", pagina: corpo.inicio + j + 1}))
      : corpo.arquivos.map(a => ({nome: a.nome, pagina: 1}));
    return {leitura: 55, restantes: 7, custo_usd: 0.02, total: ehPdf ? 23 : corpo.arquivos.length,
            paginas: paginas.map(p => ({...p, legivel: "sim", motivo: "", texto: TEXTO1, manuscrito: ""}))};
  };
  const r = await lerEmLotes([...Array.from({length: 12}, (_, k) => foto(k + 1)), pdf, foto(13)]);
  if (chamadas.length !== 6) falhas.push("leitura grande: esperava 6 chamadas, vieram " + chamadas.length);
  if (chamadas[0].leitura !== null || chamadas.slice(1).some(c => c.leitura !== 55))
    falhas.push("as continuações não se prendem à primeira leitura");
  if (chamadas.some(c => c.arquivos.length > 10)) falhas.push("um lote passou de 10 páginas");
  const ordem = r.paginas.map(p => p.nome.replace(/\.\w+$/, "") + (p.nome === "livro.pdf" ? ":" + p.pagina : "")).join();
  const esperada = [...Array.from({length: 12}, (_, k) => "IMG_" + (k + 1)),
                    ...Array.from({length: 23}, (_, k) => "livro:" + (k + 1)), "IMG_13"].join();
  if (ordem !== esperada) falhas.push("leitura grande fora de ordem: " + ordem);
  const caidas = r.paginas.filter(p => p.legivel === "nao");
  if (caidas.length !== 10 || caidas[0].pagina !== 11 || !/falhou: caiu/.test(caidas[0].motivo))
    falhas.push("o lote que caiu não virou páginas ilegíveis com o motivo");
  if (Math.abs(r.custo_usd - 0.11) > 1e-9) falhas.push("o custo da leitura em lotes: " + r.custo_usd);
  if (!/10 de 36 páginas/.test(r.aviso)) falhas.push("o aviso da leitura grande: " + r.aviso);
  // A primeira chamada que falha derruba a leitura: não há leitura a que as outras se prendam.
  window.chamarFuncao = async () => { throw new Error("sem conta"); };
  let caiu = null;
  try { await lerEmLotes([foto(1)]); } catch (e) { caiu = e; }
  if (!caiu) falhas.push("a primeira chamada falhou e a leitura seguiu");
  window.chamarFuncao = antes;
}

/* 10c. a leitura sugere nome e matéria; a quantidade acompanha o material até alguém escolher */
{
  $("titulo").value = ""; $("materia").value = "";
  const pg = (k, o) => ({arquivo: k, nome: "P" + k + ".jpg", pagina: 1, legivel: "sim", motivo: "", manuscrito: "",
                         texto: (TEXTO1 + " ").repeat(40).trim(), assunto: "", materia: "", ...o});
  mostrarLeitura({aviso: "", custo_usd: 0, restantes: 8, paginas: [
    pg(0, {materia: "Ciências"}), pg(1, {assunto: "A célula", materia: "Ciências"}), pg(2, {materia: "História"})]});
  // O nome fica para o plano (um nome de jogo, não o título do capítulo); a matéria vem da leitura.
  if ($("titulo").value !== "" || $("materia").value !== "Ciências")
    falhas.push("a leitura: nome deveria ficar em branco e a matéria sugerida: " + $("titulo").value + " / " + $("materia").value);
  // Sem escolha, o material decide: o padrão é "auto", com a estimativa à vista.
  $("quantidade").value = "auto"; contar();
  if (!document.querySelector('#pilulas input[value="auto"]').checked) falhas.push("o automático não é o marcado");
  if (!/^Umas 3\d questões\.$/.test($("estimativa").textContent))
    falhas.push("estimativa no automático: " + $("estimativa").textContent);
  if ($("botaoGerar").textContent !== "Criar jogo") falhas.push("botão no automático: " + $("botaoGerar").textContent);
  // O que a pessoa escreveu fica; a sugestão nova só ocupa o que ainda era sugestão.
  $("titulo").value = "Meu nome";
  leitura.paginas[1].assunto = "Outro capítulo"; leitura.paginas[2].materia = "História"; leitura.paginas[0].materia = "História";
  aplicarPaginas();
  if ($("titulo").value !== "Meu nome") falhas.push("a sugestão passou por cima do nome escrito");
  if ($("materia").value !== "História") falhas.push("a matéria sugerida não se atualizou: " + $("materia").value);
  // Escolher fixa a quantidade; pedir além do que cabe avisa.
  document.querySelector('#pilulas input[value="100"]').click();
  if ($("quantidade").value !== "100") falhas.push("a pílula não muda a quantidade");
  if ($("botaoGerar").textContent !== "Criar jogo · 100 questões") falhas.push("botão com número: " + $("botaoGerar").textContent);
  const marcadas = [...document.querySelectorAll("#pilulas input")].filter(r => r.checked).map(r => r.value).join();
  if (marcadas !== "100") falhas.push("pílulas marcadas depois de escolher 100: " + marcadas);
  if (!$("estimativa").classList.contains("alem") || !/^Este material dá umas \d+\.$/.test($("estimativa").textContent))
    falhas.push("pedir além do material não avisa: " + $("estimativa").textContent);
  leitura.paginas[0].marcada = false; aplicarPaginas();
  if ($("quantidade").value !== "100") falhas.push("depois de escolhida, a quantidade mudou sozinha");
  document.querySelector('#pilulas input[value="auto"]').click();
  if ($("quantidade").value !== "auto") falhas.push("não dá para voltar ao automático");
}

/* 10d. a cor segue a matéria até alguém escolher; o texto colado sugere o nome */
{
  const amostra = k => document.querySelector('#escolhaCor input[value="' + k + '"]');
  $("cor").value = ""; $("materia").value = "História"; $("materia").dispatchEvent(new Event("input"));
  if (!amostra("laranja").checked) falhas.push("História não deu laranja");
  if ($("app").style.getPropertyValue("--tom") !== CORES_JOGO.laranja.valor) falhas.push("a capa não ficou na cor da matéria");
  amostra("roxo").click();
  $("materia").value = "Geografia"; $("materia").dispatchEvent(new Event("input"));
  if ($("cor").value !== "roxo" || !amostra("roxo").checked) falhas.push("a cor escolhida mudou com a matéria");
  const voltar = [...document.querySelectorAll("#escolhaCor button")].find(b => /Voltar à cor da matéria/.test(b.textContent));
  if (!voltar) falhas.push("escolhida a cor, não há como voltar à da matéria");
  else { voltar.click(); if ($("cor").value || !amostra("azul").checked) falhas.push("voltar à cor da matéria não voltou"); }

  aba("texto");
  // Quem liga "conferir a leitura" para na etapa de conferir, como antes.
  $("conferirAntes").checked = true;
  $("titulo").value = ""; $("materia").value = "";
  $("textoColado").value = "x";
  $("textoColado").dispatchEvent(new Event("input"));
  if (!$("continuarTexto").disabled) falhas.push("continuar ligado com texto curto demais");
  $("textoColado").value = "O ciclo da água\n" + base.trecho.repeat(8);
  $("textoColado").dispatchEvent(new Event("input"));
  if ($("continuarTexto").disabled) falhas.push("continuar desligado com texto suficiente");
  $("continuarTexto").click();
  if (etapa !== 2) falhas.push("com conferir ligado, criar não parou na conferência: etapa " + etapa);
  $("conferirAntes").checked = false;
  if ($("titulo").value !== "") falhas.push("a primeira linha do texto virou o nome (o plano é que sugere): " + $("titulo").value);
}

/* 11. a questão leva a página de onde veio */
const comFoto = {titulo: "Micro", paginas: [{nome: "IMG_2598.jpg", pagina: 1, texto: TEXTO1},
                                            {nome: "folha.pdf", pagina: 2, texto: TEXTO2}]};
const f2 = fonteDe({trecho: "não fazem  fotossíntese e se alimentam"}, comFoto);
if (f2.tipo !== "pdf" || f2.detalhe !== "folha.pdf, p.2") falhas.push("procedência errada: " + JSON.stringify(f2));
if (fonteDe({trecho: "frase que não está em página nenhuma"}, comFoto).tipo !== "material")
  falhas.push("trecho sem página deveria cair no material");

/* 12. a etapa mora na URL: o voltar recua uma etapa, e o que não se alcança não abre */
mostrar({missoes: [{id: "setores", nome: "Os três setores"}], questoes: [{...base, enunciado: "Outra"}],
         lote: null, custo_usd: 0.1, restantes: 8, rodadas: 0},
        {titulo: "T", materia: "M", ano: "4º ano", quantidade: 1, material: "x"});
if (location.hash !== "#revisar") falhas.push("revisar não ficou na URL: " + location.hash);
location.hash = "conferir";
await espere(() => etapa === 2);
if ($("pedido").hidden) falhas.push("#conferir não abriu a etapa de conferir");
if (!$("pe").hidden) falhas.push("a barra de baixar ficou fora da revisão");
estado = null; leitura = null; $("material").value = "";
location.hash = "revisar";
await espere(() => etapa === 1);
if (location.hash !== "#material") falhas.push("etapa sem conteúdo abriu pelo endereço: " + location.hash);

/* 13. o jogo grande, conduzido pela fila do servidor: a tela pede `criar`,
   olha o que mudou, e a missão que falhou tenta de novo dentro da mesma fila */
const gerados = [], licoes = [], planos = [], criados = [], tentados = [];
// O passo da missão c chega sem trecho conferido: tem de entrar fora da lição.
const passoDe = alvo => ({missao: alvo, titulo: "Passo " + alvo, ideia: "A ideia de <b>" + alvo + "</b>.",
  trecho: base.trecho, revs: [{titulo: "Termo", resposta: "o que é"}, {titulo: "Outro", resposta: "outra coisa"}],
  revs_cap: "Toque cada um.", maq: [], maq_cap: "", alerta: "Cuidado com <b>isto</b>.",
  quiz: {pergunta: "Pergunta " + alvo + "?", certa: "certa", erradas: ["x", "y", "z"], retorno: "Porque sim."},
  problemas: alvo === "c" ? [{grave: true, texto: "O trecho citado não está no material."}] : [],
  fora: alvo === "c"});
const PLANO13 = [{id: "a", nome: "Missão A", descricao: "", quantidade: 10},
                 {id: "b", nome: "Missão B", descricao: "", quantidade: 10},
                 {id: "c", nome: "Missão C", descricao: "", quantidade: 10}];
/* O servidor de mentira: cada olhada da tela anda um passo. A missão a
   termina por último; a missão b e a lição b falham na primeira vez. */
let seq = 0, srv = null, olhadas = 0;
const carimbo = () => new Date(Date.UTC(2026, 10, 10, 0, 0, ++seq)).toISOString();
const mexer = (t, o) => Object.assign(t, o, {atualizado: carimbo()});
function andar(){
  const ts = srv.tarefas;
  const pl = ts.find(t => t.tipo === "planejar");
  if (pl.estado === "fila") {
    mexer(pl, {estado: "feita", custo_usd: 0.02, resultado: {}});
    srv.criacao.plano = PLANO13;
    srv.criacao.pedido = {...srv.criacao.pedido, materia: srv.criacao.pedido.materia || "Geografia"};
    srv.criacao.estado = "escrevendo";
    for (const tipo of ["missao", "licao"]) for (const m of PLANO13)
      ts.push({id: ts.length + 1, tipo, alvo: m.id, estado: "fila", custo_usd: 0, atualizado: carimbo(), voltas: 0});
    return;
  }
  for (const t of ts.filter(t => t.estado === "fazendo")) {
    if (t.tipo === "missao" && t.alvo === "a" && t.voltas++ < 1) continue;
    const pago = Number(t.custo_usd) || 0;
    if (t.alvo === "b" && !t.jaFalhou) {
      t.jaFalhou = true;
      mexer(t, {estado: "falhou", erro: t.tipo === "missao" ? "O modelo se recusou." : "A lição falhou.",
                custo_usd: pago + (t.tipo === "missao" ? 0.05 : 0.01)});
    } else if (t.tipo === "missao")
      mexer(t, {estado: "feita", custo_usd: pago + 0.1, resultado: {aviso: "", questoes: [1, 2].map(k =>
        ({...base, missao: t.alvo, enunciado: t.alvo + k, problemas: []}))}});
    else mexer(t, {estado: "feita", custo_usd: pago + 0.02, resultado: {aviso: "", passos: [passoDe(t.alvo)]}});
  }
  const fazendo = ts.filter(t => t.estado === "fazendo").length;
  ts.filter(t => t.estado === "fila").slice(0, 4 - fazendo).forEach(t => mexer(t, {estado: "fazendo"}));
  if (srv.criacao.estado === "escrevendo" && ts.every(t => t.estado === "feita" || t.estado === "falhou")) {
    srv.criacao.estado = "pronta";
    srv.criacao.jogo = srv.criacao.jogo || "jogo-srv";
  }
}
const vistas = [];
window.lerCriacao = async (id, desde) => {
  olhadas++;
  vistas.push($("andamento").innerText);
  if (id !== 5) throw new Error("olhou a criação errada: " + id);
  andar();
  return {criacao: structuredClone(srv.criacao),
          tarefas: structuredClone(srv.tarefas.filter(t => !desde || t.atualizado >= desde))};
};
INTERVALO_FILA = 5;
window.chamarFuncao = async corpo => {
  if (corpo.acao === "criar") {
    criados.push(corpo);
    srv = {criacao: {id: 5, geracao: 7, estado: "planejando", plano: null, jogo: null, erro: null,
                     pedido: {titulo: corpo.titulo, materia: corpo.materia, cor: corpo.cor, ano: corpo.ano,
                              total: corpo.total, automatico: corpo.automatico, material: corpo.material}},
           tarefas: [{id: 1, tipo: "planejar", alvo: "", estado: "fila", custo_usd: 0, atualizado: carimbo()}]};
    return {fila: 5, criacao: 7, restantes: 2};
  }
  if (corpo.acao === "tentar") {
    tentados.push(corpo);
    const t = srv.tarefas.find(t => t.tipo === corpo.tipo && t.alvo === corpo.alvo);
    mexer(t, {estado: "fila", erro: null});
    srv.criacao.estado = "escrevendo";
    return {ok: true};
  }
  // Acrescentar (seção 15) segue conduzido pelo navegador.
  if (corpo.acao === "abrir") return {criacao: 7, restantes: 2};
  if (corpo.acao === "licao") { licoes.push(corpo); return {restantes: 2, custo_usd: 0.02, passos: [passoDe(corpo.alvo)]}; }
  if (corpo.acao === "planejar") { planos.push(corpo); return {total: 30, restantes: 2, custo_usd: 0.02,
    titulo: "Sugerido", materia: "Geografia", missoes: structuredClone(PLANO13)}; }
  if (corpo.acao === "medir") return {problemas: corpo.questoes.map(() => []), lote: null};
  gerados.push(corpo);
  return {restantes: 2, custo_usd: 0.1, aviso: "", questoes: [1, 2].map(k =>
    ({...base, missao: corpo.alvo, enunciado: corpo.alvo + k, problemas: []}))};
};
estado = null; leitura = null;
location.hash = "material";
await espere(() => etapa === 1);
// Um toque: o texto colado e "Criar jogo", sem parar na conferência.
aba("texto");
$("textoColado").value = base.trecho.repeat(8); pintarTexto();
// A matéria em branco: o plano sugere.
$("titulo").value = "Jogo grande"; $("materia").value = ""; $("quantidade").value = "30";
contar();
if (!$("ajustar") || $("ajustar").open) falhas.push("Ajustar não vem recolhido");
if (!/30 questões/.test($("resumoAjustar").textContent)) falhas.push("o resumo de Ajustar não diz o que vale: " + $("resumoAjustar").textContent);
$("continuarTexto").click();
await espere(() => estado && estado.filaEstado === "pronta" && !gerando, 4000);
if (!vistas.some(t => /Pode fechar/.test(t))) falhas.push("enquanto a fila trabalha, a tela não diz que pode fechar: " + vistas.join(" | "));
if (!vistas.some(t => /\d de 3 missões/.test(t))) falhas.push("o andamento não conta as missões: " + vistas.join(" | "));
if (!vistas.some(t => /Escrevendo…|Na fila/.test(t) && /Pronta/.test(t))) falhas.push("criando, a lista não mostra a situação de cada missão: " + vistas.join(" | "));
/* Pronto: Jogar à frente, o resto como opção */
if (etapa !== 5 || location.hash !== "#criando") falhas.push("pronto, a tela não ficou no jogo: " + location.hash);
const jogarPronto = $("andamento").querySelector("a.jogar");
if (!jogarPronto || !/jogar\.html\?id=jogo-srv$/.test(jogarPronto.getAttribute("href"))) falhas.push("pronto, não há Jogar para o jogo salvo");
if ($("prontaNome").textContent !== "Jogo grande" || $("prontaMateria").textContent !== "Geografia")
  falhas.push("a capa pronta: " + $("prontaNome").textContent + " / " + $("prontaMateria").textContent);
if (!/1 missão não veio/.test($("andamento").innerText)) falhas.push("pronto, não diz o que não veio: " + $("andamento").innerText);
if ($("tituloCriando").textContent !== "Jogo pronto!" || $("tituloCriando").classList.contains("so-leitor"))
  falhas.push("pronto, o título não aparece: " + $("tituloCriando").textContent);
if (!/\d+ missões? · \d+ questões?/.test(($("andamento").querySelector(".resumo-pronto") || {}).textContent || ""))
  falhas.push("pronto, sem o resumo de missões e questões");
if (!$("criando").classList.contains("pronto")) falhas.push("pronto, a tela não ganhou a classe pronto");
/* A data da prova no pronto: guardada para o jogo salvo, com a chave que a
   página inicial lê. */
{
  const campo = $("dataProva");
  if (!campo) falhas.push("pronto, não pergunta a data da prova");
  else {
    const d = hojeIso(new Date(Date.now() + 3 * 864e5));
    campo.value = d; campo.dispatchEvent(new Event("change"));
    if (lerProvas()[chaveDoCriado("jogo-srv")] !== d) falhas.push("a data da prova não ficou guardada: " + JSON.stringify(lerProvas()));
    campo.value = ""; campo.dispatchEvent(new Event("change"));
    if (Object.keys(lerProvas()).length) falhas.push("apagar a data não tirou a prova");
    const fichas = [...$("andamento").querySelectorAll(".ficha-dia")];
    const rot = f => (f.querySelector("b") || f).textContent;
    if (rot(fichas[0]) !== "Amanhã" || !fichas.some(f => rot(f) === "Daqui a uma semana") || !fichas.some(f => rot(f) === "Daqui a um mês"))
      falhas.push("pronto, sem os atalhos de data: " + fichas.map(rot).join());
    fichas[0].click();
    if (lerProvas()[chaveDoCriado("jogo-srv")] !== diasProximos(1)[0].iso) falhas.push("a ficha Amanhã não marcou a prova");
    const sem = [...$("andamento").querySelectorAll(".ficha-dia")].find(b => b.textContent === "Sem prova");
    if (!sem) falhas.push("com prova marcada, não há como tirar");
    else { sem.click(); if (Object.keys(lerProvas()).length) falhas.push("Sem prova não tirou"); }
  }
}
{
  const ligados = [];
  const antesLink = window.mudarLinkConta;
  window.mudarLinkConta = async (id, link) => { ligados.push({id, link}); };
  [...$("andamento").querySelectorAll("button")].find(b => b.textContent === "Compartilhar").click();
  await espere(() => $("andamento").querySelector(".campo-link"));
  if (ligados[0].id !== "jogo-srv") falhas.push("compartilhar ligou o link de outro jogo");
  window.mudarLinkConta = antesLink;
}
[...$("andamento").querySelectorAll("button")].find(b => /^Revisar/.test(b.textContent)).click();
await espere(() => etapa === 3);
if ($("voltarPronto").hidden) falhas.push("da revisão não se volta ao jogo pronto");
if (!criados[0] || JSON.stringify(criados[0].tipos) !== JSON.stringify(["escolha", "vf", "ligar", "ordenar"]))
  falhas.push("sem mexer, o pedido não leva os quatro tipos: " + JSON.stringify(criados[0] && criados[0].tipos));
if (criados.length !== 1 || criados[0].automatico || criados[0].total !== 30 || criados[0].titulo !== "Jogo grande")
  falhas.push("o pedido à fila não foi como pedido: " + JSON.stringify(criados[0]));
if (gerados.length || licoes.length || planos.length) falhas.push("com a fila, a tela ainda pediu partes ela mesma");
if (olhadas > 30) falhas.push("a tela olhou a fila vezes demais: " + olhadas);
if (estado.partes.b.estado !== "falhou" || estado.licao.b.estado !== "falhou") falhas.push("a parte que falhou não aparece como falha");
if (estado.pedido.materia !== "Geografia" || estado.pedido.titulo !== "Jogo grande")
  falhas.push("matéria em branco não veio do plano, ou o nome escrito foi trocado: " + estado.pedido.titulo + " / " + estado.pedido.materia);
// O servidor salvou o jogo: o que estava pronto foi para ele, e a criação limpou.
if (estado.jogoId !== "jogo-srv") falhas.push("o jogo salvo pelo servidor não ficou na revisão: " + estado.jogoId);
if (!lerDe("jogo_gerado_jogo-srv")) falhas.push("o jogo salvo pelo servidor não ficou no aparelho");
if (aprovadas().length !== 4) falhas.push("as questões que o servidor pôs no jogo não estão aprovadas: " + aprovadas().length);
if ($("material").value || $("titulo").value) falhas.push("com o jogo salvo pelo servidor, a criação não limpou");
if (!/Não veio/.test($("resumo").innerText)) falhas.push("a missão que falhou não aparece no plano");
const ordem = () => [...document.querySelectorAll("#lista .enunciado")].map(e => e.textContent).join(",");
if (ordem() !== "a1,a2,c1,c2") falhas.push("fora da ordem do plano: " + ordem());
const deNovo = [...document.querySelectorAll("#resumo button")].find(b => b.textContent === "Tentar de novo");
if (!deNovo) falhas.push("a missão que falhou não oferece tentar de novo");
else {
  deNovo.click();
  await espere(() => estado.partes.b.estado === "pronta" && !gerando, 4000);
  if (JSON.stringify(tentados[0]) !== JSON.stringify({acao: "tentar", fila: 5, tipo: "missao", alvo: "b"}))
    falhas.push("tentar de novo não foi para a fila: " + JSON.stringify(tentados[0]));
  if (ordem() !== "a1,a2,b1,b2,c1,c2") falhas.push("depois de tentar de novo: " + ordem());
  // O jogo já estava salvo: o que chegou depois espera o "Atualizar e jogar".
  if (estado.questoes.filter(q => q.missao === "b").some(q => q.estado !== "pendente"))
    falhas.push("o que veio depois de salvo entrou aprovado sem passar pela pessoa");
  if (!/Pronto, jogar \(6\)/.test($("salvar").textContent)) falhas.push("o que veio depois não está para jogar: " + $("salvar").textContent);
}
if (!/2 restantes hoje/.test($("cota").textContent)) falhas.push("a cota de jogos não aparece: " + $("cota").textContent);
/* a lição: a de b falhou e tenta de novo; a de c chega fora; tirar e pôr de volta */
const licaoBox = () => $("resumo").querySelector("details.licao");
if (!licaoBox()) falhas.push("a revisão não mostra a lição");
else {
  if (![...licaoBox().querySelectorAll("button")].some(b => b.textContent === "Tentar de novo"))
    falhas.push("a lição que falhou não oferece tentar de novo na revisão");
  $("voltarPronto").click();
  await espere(() => etapa === 5);
  if (!/A lição de 1 missão não veio/.test($("andamento").innerText)) falhas.push("pronto, a lição que falta: " + $("andamento").innerText);
  if (!/2 questões novas ficaram fora do jogo/.test($("andamento").innerText)) falhas.push("o que veio depois de salvo não é oferecido para o jogo");
  [...$("andamento").querySelectorAll("button")].find(b => b.textContent === "Tentar de novo").click();
  await espere(() => estado.licao.b.estado === "pronta" && !gerando, 4000);
  irPara(3);
  licaoBox().open = true; licaoBox().dispatchEvent(new Event("toggle"));
}
const passoCarta = t => [...document.querySelectorAll("#resumo article.passo")].find(a => a.querySelector(".enunciado").textContent === t);
if (!passoCarta("Passo a")) falhas.push("a lição aberta não mostra os passos (ficou fechada na repintura?)");
else {
  if (passoCarta("Passo a").querySelector(".ideia b")?.textContent !== "a") falhas.push("o <b> da ideia não virou negrito");
  if (!estado.licao.c.passos[0].fora || !passoCarta("Passo c").querySelector(".acoes button").disabled)
    falhas.push("o passo sem trecho conferido não ficou fora da lição");
  passoCarta("Passo a").querySelector(".acoes button").click();
  if (!estado.licao.a.passos[0].fora) falhas.push("tirar da lição não tirou");
  passoCarta("Passo a").querySelector(".acoes button").click();
  if (estado.licao.a.passos[0].fora) falhas.push("pôr de volta não pôs");
}
// plano 0,02 + três partes de 0,10 + a recusa, que também foi paga: 0,05
// + três lições de 0,02 + a que falhou, 0,01
if (Math.abs(estado.custo - 0.44) > 1e-9) falhas.push("o custo do jogo não soma as partes e a lição: " + estado.custo);
// pediu 30, cada missão deu 2 das 10 previstas: a tela diz que foi o material
if (!/pediu 30; o material sustentou 6/.test(($("notaCurto") || {}).textContent || "")) falhas.push("vieram menos que o pedido e a tela não explica");
if (!/2 de 10 previstas/.test($("resumo").innerText)) falhas.push("a missão curta não mostra quantas de quantas");
/* voltar à página com a fila andando: o rascunho guarda a fila, e a tela retoma */
{
  const salvo = lerRascunho();
  if (salvo.fila !== 5 || !salvo.recebidas.length) falhas.push("o rascunho não guarda a fila: " + JSON.stringify({fila: salvo.fila}));
}

/* 14. salvar e jogar: vai para a conta, abre o jogo, e salvar de novo atualiza o mesmo */
const gravados = [], abertos = [];
window.gravarJogo = async (linha, id) => { gravados.push({linha, id}); return id || "11111111-2222-3333-4444-555555555555"; };
window.abrirJogo = id => abertos.push(id);
// Ninguém aprovou nada: "Pronto, jogar" aprova o que passou sem aviso e salva.
estado.questoes.forEach(x => { x.estado = "pendente"; });
estado.questoes[0].problemas = [{grave: false, texto: "A certa é bem mais longa."}];
pintar();
if ($("salvar").disabled || !/Pronto, jogar \(5\)/.test($("salvar").textContent))
  falhas.push("aviso não grave entrou no pronto para jogar: " + $("salvar").textContent);
estado.questoes[0].problemas = [];
pintar();
// A fila já limpou ao salvar; um material novo começado depois tem de sair também.
$("material").value = "Outro material começado."; $("titulo").value = "Outro";
$("salvar").click();
await espere(() => abertos.length === 1);
if (gravados[0].id !== "jogo-srv") falhas.push("salvar depois do servidor criou outro jogo: " + gravados[0].id);
if (gravados[0].linha.conteudo.questoes.length !== 6) falhas.push("o jogo salvo não leva as prontas: " + gravados[0].linha.conteudo.questoes.length);
if (estado.questoes.some(q => q.estado !== "aprovada")) falhas.push("pronto, jogar não deixou as questões aprovadas");
if (gravados[0].linha.titulo !== "Jogo grande") falhas.push("título do jogo salvo: " + gravados[0].linha.titulo);
const licaoSalva = gravados[0].linha.conteudo.licao || [];
if (licaoSalva.map(x => x.missao).join() !== "a,b") falhas.push("a lição salva: " + licaoSalva.map(x => x.missao).join());
if (licaoSalva.some(x => "problemas" in x || "fora" in x)) falhas.push("a lição salva leva o estado da revisão");
if (!lerDe("jogo_gerado_" + abertos[0])) falhas.push("o jogo salvo não ficou no aparelho para abrir sem rede");
if (!(lerDe("jogos_criados_v1") || []).some(j => j.id === abertos[0])) falhas.push("o índice não fica sabendo do jogo novo");
if (gravados[0].linha.conteudo.cor !== "azul") falhas.push("o jogo salvo não leva a cor da matéria: " + gravados[0].linha.conteudo.cor);
if ($("material").value || $("titulo").value || $("materia").value || $("textoColado").value || leitura)
  falhas.push("depois de salvar, os campos da criação continuam preenchidos");
if ($("ano").value !== "4º ano") falhas.push("limpar levou o ano junto: " + $("ano").value);
if ($("quantidade").value !== "auto") falhas.push("limpar não voltou a quantidade para o automático");
await espere(() => !$("salvar").disabled);
if (!/Atualizar e jogar/.test($("salvar").textContent)) falhas.push("depois de salvo, o botão não diz que atualiza");
$("salvar").click();
await espere(() => abertos.length === 2);
if (gravados[1].id !== abertos[0]) falhas.push("salvar de novo criou outro jogo em vez de atualizar");

/* 15. meus jogos: lista, reabre para editar e renomear, acrescenta questões sem mexer nas que havia, apaga */
const OUTRO = "99999999-8888-7777-6666-555555555555";
const apagados = [];
window.listarJogosConta = async () => [
  {id: abertos[0], titulo: "Jogo grande", materia: "Geografia", questoes: 6, criado: "2026-10-20T12:00:00Z", atualizado: "2026-10-25T12:00:00Z"},
  {id: OUTRO, titulo: "Outro jogo", materia: "Ciências", questoes: 1, criado: "2026-10-21T12:00:00Z", atualizado: "2026-10-21T12:00:00Z"}];
window.lerJogoConta = async id => ({id, titulo: "Outro jogo", materia: "Ciências", ano: "4º ano",
  material: "Material antigo do outro jogo.", conteudo: {missoes: [{id: "a", nome: "Antiga"}], questoes: [
    {tipo: "escolha", missao: "a", icone: "livro", enunciado: "velha", certa: "c", erradas: ["x", "y", "z"],
     explicacao: "", trecho: "Material antigo", fonte: {tipo: "material"}}]}});
window.apagarJogoConta = async id => { apagados.push(id); };
location.hash = "#meus";
await espere(() => document.querySelectorAll("#listaMeus .jogo-linha").length === 2);
if (!$("etapas").hidden) falhas.push("em meus jogos, o indicador de etapas continua à vista");
if ($("abaMeus").getAttribute("aria-current") !== "page") falhas.push("a aba Meus jogos não fica marcada");
if (!document.querySelector('#listaMeus .jogo-linha[data-id="' + abertos[0] + '"]').classList.contains("aberto"))
  falhas.push("o jogo aberto na revisão não aparece marcado na lista");
const linhaOutro = document.querySelector('#listaMeus .jogo-linha[data-id="' + OUTRO + '"]');
if (!/jogar\.html\?id=/.test(linhaOutro.querySelector("a").getAttribute("href"))) falhas.push("Jogar não leva ao jogar.html");
[...linhaOutro.querySelectorAll("button")].find(b => b.textContent === "Editar").click();
await espere(() => estado.jogoId === OUTRO && location.hash === "#revisar");
if (estado.questoes.length !== 1 || estado.questoes[0].estado !== "aprovada") falhas.push("o jogo reaberto não vem com as questões aprovadas");
const nome = [...$("resumo").querySelectorAll("label")].find(l => /Nome do jogo/.test(l.textContent));
if (!nome) falhas.push("o jogo reaberto não deixa renomear");
else { nome.querySelector("input").value = "Outro, renomeado"; nome.querySelector("input").dispatchEvent(new Event("input")); }
$("salvar").click();
await espere(() => gravados.length === 3);
if (gravados[2].id !== OUTRO) falhas.push("salvar o jogo reaberto não atualiza o mesmo");
if (gravados[2].linha.titulo !== "Outro, renomeado") falhas.push("o nome novo não foi salvo: " + gravados[2].linha.titulo);
if (gravados[2].linha.material !== "Material antigo do outro jogo.") falhas.push("o material não vai junto com o jogo");
if (![...$("resumo").querySelectorAll("button")].some(b => /Criar a lição/.test(b.textContent)))
  falhas.push("jogo salvo sem lição não oferece criar a lição");

/* acrescentar: só o material novo vai para as partes; a missão de id repetido ganha outro */
await espere(() => !gerando);
gerados.length = 0; licoes.length = 0;
[...$("resumo").querySelectorAll("button")].find(b => /Acrescentar/.test(b.textContent)).click();
await espere(() => location.hash === "#material");
if ($("faixa1").hidden) falhas.push("acrescentando, a etapa 1 não diz a que jogo");
if ($("titulo").value !== "Outro, renomeado") falhas.push("acrescentando, o título não vem do jogo");
$("material").value = "Material novo. ".repeat(30); $("quantidade").value = "auto"; contar();
$("pedido").requestSubmit();
await espere(() => estado && estado.plano && !gerando && Object.values(estado.partes).every(x => x.estado === "pronta"), 4000);
if (estado.jogoId !== OUTRO) falhas.push("acrescentar perdeu o jogo de onde veio");
if (!planos.at(-1).automatico || planos.at(-1).total !== 200) falhas.push("no automático, o plano não recebeu o teto: " + JSON.stringify(planos.at(-1)));
if (estado.pedidas != null) falhas.push("no automático não há quantidade pedida para comparar");
if (estado.questoes.length !== 7 || estado.questoes[0].enunciado !== "velha" || estado.questoes[0].estado !== "aprovada")
  falhas.push("acrescentar mexeu nas questões que o jogo tinha");
if (Object.keys(estado.licao).join() !== "a_2,b,c") falhas.push("lição depois de acrescentar: " + Object.keys(estado.licao).join());
if (estado.missoes.map(m => m.id).join() !== "a,a_2,b,c") falhas.push("ids das missões: " + estado.missoes.map(m => m.id).join());
if (gerados.some(g => /antigo/.test(g.material))) falhas.push("as partes novas foram escritas também do material antigo");
if (licoes.map(l => l.alvo).join() !== "a_2,b,c" || licoes.some(l => /antigo/.test(l.material)))
  falhas.push("acrescentar pediu a lição errada: " + licoes.map(l => l.alvo).join());
if (!/antigo[\s\S]*novo/.test(estado.pedido.material)) falhas.push("o material salvo não soma o antigo e o novo");

/* apagar pede o segundo toque e limpa o aparelho */
location.hash = "#meus";
await espere(() => document.querySelectorAll("#listaMeus .jogo-linha").length === 2);
localStorage.setItem("jogo_gerado_" + OUTRO, "{}");
const apagar = () => [...document.querySelector('#listaMeus .jogo-linha[data-id="' + OUTRO + '"]').querySelectorAll("button")]
  .find(b => /apagar/i.test(b.textContent));
apagar().click();
if (apagados.length) falhas.push("apagou no primeiro toque");
apagar().click();
await espere(() => apagados.length === 1);
if (apagados[0] !== OUTRO) falhas.push("apagou o jogo errado");
if (localStorage.getItem("jogo_gerado_" + OUTRO)) falhas.push("o jogo apagado continuou no aparelho");
if (estado.jogoId) falhas.push("o rascunho continua apontando para o jogo apagado");

/* 16. o link de jogar sem conta: liga, mostra o endereço, desliga com segundo toque */
const links = [];
let linkNoBanco = null;
window.mudarLinkConta = async (id, link) => { links.push({id, link}); linkNoBanco = link; };
const linha = () => document.querySelector("#listaMeus .jogo-linha");
const botaoDe = rotulo => [...linha().querySelectorAll("button")].find(b => b.textContent === rotulo);
window.listarJogosConta = async () => [{id: abertos[0], titulo: "Jogo grande", materia: "Geografia", questoes: 6,
  link: linkNoBanco, criado: "2026-10-20T12:00:00Z", atualizado: "2026-10-25T12:00:00Z"}];
await listarMeus();
if (document.querySelectorAll("#listaMeus .jogo-linha").length !== 1) falhas.push("a lista não foi repintada");
if (linha().querySelector(".link-jogo")) falhas.push("jogo sem link já mostra endereço");
botaoDe("Compartilhar").click();
await espere(() => links.length === 1 && linha().querySelector(".campo-link"));
if (!/^[0-9a-f-]{36}$/.test(links[0].link || "")) falhas.push("o link ligado não é um uuid: " + links[0].link);
if (!linha().querySelector(".campo-link").value.endsWith("jogar.html?l=" + links[0].link))
  falhas.push("o endereço mostrado não é o do link: " + linha().querySelector(".campo-link").value);
if (botaoDe("Compartilhar")) falhas.push("com o link ligado, Compartilhar continua à vista");
if (!(lerDe("jogos_criados_v1") || [])[0]?.link) falhas.push("o link não ficou na lista guardada");
// QR code: desenha o endereço do link, com a biblioteca trocada por um dublê.
let codificado = null;
window.carregarQR = async () => () => ({addData: t => { codificado = t; }, make() {}, getModuleCount: () => 21,
                                         isDark: (r, c) => (r * c) % 3 === 0});
botaoDe("QR code").click();
await espere(() => linha().querySelector(".qr svg path"));
if (codificado !== linha().querySelector(".campo-link").value) falhas.push("o QR code não leva o link: " + codificado);
if (linha().querySelector(".qr").hidden) falhas.push("o QR code não apareceu");
botaoDe("QR code").click();
if (!linha().querySelector(".qr").hidden) falhas.push("o QR code não fecha");
botaoDe("Desligar link").click();
if (links.length !== 1) falhas.push("desligou no primeiro toque");
[...linha().querySelectorAll("button")].find(b => /desligar|toque/i.test(b.textContent)).click();
await espere(() => links.length === 2);
if (links[1].link !== null) falhas.push("desligar não apagou o link");
await espere(() => botaoDe("Compartilhar"));

/* 17. a sessão: sair é só deste aparelho; sem sessão, diz que expirou e traz o e-mail */
{
  let escopo = null;
  _sb = {auth: {signOut: async o => { escopo = o; }}};
  localStorage.setItem("jogos_ultima_conta", "pai@exemplo.com");
  await sair();
  if (!escopo || escopo.scope !== "local") falhas.push("sair derruba a sessão de todos os aparelhos: " + JSON.stringify(escopo));
  if (localStorage.getItem("jogos_ultima_conta")) falhas.push("sair não esqueceu a última conta");
  if (/expirou/.test($("recado").innerText)) falhas.push("quem saiu de propósito ouviu que a sessão expirou");
  localStorage.setItem("jogos_ultima_conta", "pai@exemplo.com");
  await mostrarConta(null);
  if ($("entrar").hidden) falhas.push("sem sessão, o login não aparece");
  if (!/expirou/.test($("recado").innerText)) falhas.push("sessão que caiu não é explicada: " + $("recado").innerText);
}

/* 18. Tela única de entrar: sem sessão, leva à aba Conta e guarda para onde voltar;
   a volta antiga do Google ainda é lida e o erro do banco não fala em convite */
{
  const v = lerVolta("#access_token=aaa&refresh_token=bbb&token_type=bearer");
  if (!v || v.token !== "aaa" || v.refresh !== "bbb") falhas.push("a volta do Google não é lida: " + JSON.stringify(v));
  if (lerVolta("#material") !== null) falhas.push("etapa comum lida como volta do Google");
  if (/convite/.test(erroDoGoogle(lerVolta("#error=server_error&error_description=Database+error+saving+new+user").erro)))
    falhas.push("o erro do banco ainda fala em convite");
  if ($("formEntrar") || $("botaoGoogle")) falhas.push("a aba Criar jogo ainda tem login próprio");
  if (!/index\.html#conta$/.test($("irEntrar").getAttribute("href"))) falhas.push("o botão de entrar não leva à aba Conta");
  history.replaceState(null, "", location.pathname + "#material");
  sessionStorage.removeItem("jogos_depois_de_entrar");
  irEntrar();
  if (sessionStorage.getItem("jogos_depois_de_entrar") !== "gerar.html#material")
    falhas.push("não guarda para onde voltar: " + sessionStorage.getItem("jogos_depois_de_entrar"));
  sessionStorage.removeItem("jogos_depois_de_entrar");
}

/* tipos de questão: escolhidos antes, mostrados e editados cada um do seu jeito, e preservados ao reabrir */
try {
  const caixas = [...document.querySelectorAll("#pilulasTipos input")];
  caixas.forEach(c => { c.checked = false; c.dispatchEvent(new Event("change")); });
  if (!$("continuarTexto").disabled && !$("botaoGerar").disabled && tiposEscolhidos().length)
    falhas.push("sem tipo marcado, ainda dá para criar");
  if (!/nenhum tipo/.test($("resumoAjustar").textContent)) falhas.push("o resumo de Ajustar não diz que falta tipo: " + $("resumoAjustar").textContent);
  if (!$("ajustar").open) falhas.push("sem tipo marcado, Ajustar não se abre para mostrar por quê");
  caixas[1].checked = true; caixas[1].dispatchEvent(new Event("change"));
  if (!/só verdadeiro ou falso/.test($("resumoAjustar").textContent)) falhas.push("o resumo não diz o tipo escolhido: " + $("resumoAjustar").textContent);
  if (JSON.stringify(lerDe(MATERIAL).tipos) !== '["vf"]') falhas.push("a escolha de tipos não fica guardada");
  caixas[0].checked = true; caixas[0].dispatchEvent(new Event("change"));
  caixas[2].checked = true; caixas[2].dispatchEvent(new Event("change"));
  if (!/sem ordenar/.test($("resumoAjustar").textContent)) falhas.push("faltando um tipo, o resumo não diz qual: " + $("resumoAjustar").textContent);
  caixas.forEach(c => { c.checked = true; c.dispatchEvent(new Event("change")); });

  const t = {missao: "a", icone: "livro", explicacao: "Porque sim.", trecho: "Material antigo", fonte: {tipo: "material"}};
  window.lerJogoConta = async id => ({id, titulo: "Tipos", materia: "Ciências", ano: "4º ano", material: "",
    conteudo: {missoes: [{id: "a", nome: "A"}], questoes: [
      {...t, tipo: "vf", enunciado: "Afirmação", certa: false},
      {...t, tipo: "ligar", enunciado: "Ligue", pares: [["Um", "1"], ["Dois", "2"], ["Três", "3"]]},
      {...t, tipo: "ordenar", enunciado: "Ordene", sequencia: ["primeiro", "segundo", "terceiro"]},
      {...t, tipo: "digitar", enunciado: "Digite", aceitas: ["x"]}]}});
  const botaoAbrir = document.createElement("button");
  estado = null;
  await editarJogo("tipos-1", botaoAbrir);
  await espere(() => estado.jogoId === "tipos-1" && location.hash === "#revisar");
  if (estado.questoes.map(q => q.tipo).join() !== "vf,ligar,ordenar")
    falhas.push("reaberto, o jogo não mantém os tipos: " + estado.questoes.map(q => q.tipo).join());
  const textos = cartas().map(c => c.innerText);
  if (!/Verdadeiro ou falso/.test(textos[0]) || !/Certa: Falso|Falso/.test(textos[0])) falhas.push("a carta de V ou F não mostra a resposta: " + textos[0]);
  if (!/Um\s*→\s*1/.test(textos[1])) falhas.push("a carta de ligar não mostra os pares: " + textos[1]);
  if (!/1\.\s*primeiro[\s\S]*3\.\s*terceiro/.test(textos[2])) falhas.push("a carta de ordenar não mostra a ordem: " + textos[2]);
  // Editar o V ou F: a resposta é um seletor, e salvar troca.
  editar(0);
  const f = $("lista").querySelector("form");
  if (!f || !f.elements.verdadeira) falhas.push("editar V ou F não oferece a resposta");
  else { f.elements.verdadeira.value = "sim"; f.requestSubmit(); }
  await espere(() => !$("lista").querySelector("form"));
  if (estado.questoes[0].verdadeira !== true) falhas.push("a edição do V ou F não mudou a resposta");
  editar(1);
  const g = $("lista").querySelector("form");
  g.elements.par2.value = ""; g.elements.termo2.value = ""; g.requestSubmit();
  await espere(() => !$("lista").querySelector("form"));
  if (estado.questoes[1].pares.length !== 2) falhas.push("par apagado na edição não saiu");
  const c = conteudoDoJogo({pedido: estado.pedido, missoes: estado.missoes, questoes: estado.questoes});
  if (c.questoes[0].certa !== true || !Array.isArray(c.questoes[1].pares[0]) || c.questoes[2].sequencia.length !== 3)
    falhas.push("o jogo montado não leva os tipos no formato de conteudo/: " + JSON.stringify(c.questoes));
  // Muitas verdadeiras: a revisão avisa o atalho.
  if (desequilibrioVF(Array.from({length: 8}, (_, k) => ({tipo: "vf", verdadeira: k > 0}))) === "")
    falhas.push("7 de 8 verdadeiras não geram aviso");
  if (desequilibrioVF(Array.from({length: 8}, (_, k) => ({tipo: "vf", verdadeira: k % 2 === 0}))) !== "")
    falhas.push("V ou F equilibrado gerou aviso");
} catch (e) { falhas.push("tipos: " + e.message + " em " + String(e.stack).split("\n").slice(1, 3).join(" | ")); }

fim({ok: !falhas.length, resumo: falhas.length ? "" : "aprovar, editar, descartar, baixar e ler fotos, jogo grande, salvar e jogar, gerir, link", detalhes: falhas});
