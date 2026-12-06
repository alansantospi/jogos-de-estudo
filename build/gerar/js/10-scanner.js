/* ---------- modo scanner ----------
   A câmera do celular aberta pelo arquivo tira uma foto por vez: para um
   capítulo de 8 páginas eram 8 idas e voltas. Aqui a câmera abre dentro da
   página e fica aberta: uma página atrás da outra, com o obturador à mão e a
   conta das páginas, e "Pronto" no fim. Se o navegador não der a câmera
   (permissão negada, sem suporte), volta ao jeito de antes. */
const temCameraAoVivo = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false;
let _cameraNativa = false, _scanner = null;

function ligarScanner(){
  $("camera").addEventListener("click", ev => {
    if(_cameraNativa || !temCameraAoVivo() || lendo) return;   // o arquivo abre a câmera do sistema
    ev.preventDefault();
    abrirScanner();
  });
}

async function abrirScanner(){
  if(_scanner) return;
  const video = el("video", {playsinline: "", autoplay: "", muted: ""});
  video.muted = true;
  const conta = el("span", {class: "scanner-conta", "aria-live": "polite"}, "Enquadre a página");
  const ultima = el("span", {class: "scanner-ultima", "aria-hidden": "true"});
  const pronto = el("button", {class: "scanner-pronto", type: "button"}, "Pronto");
  const disparo = el("button", {class: "scanner-disparo", type: "button", "aria-label": "Fotografar esta página"});
  const fechar = el("button", {class: "scanner-fechar", type: "button", "aria-label": "Fechar a câmera"}, icone("xis"));
  const flash = el("span", {class: "scanner-flash", "aria-hidden": "true"});
  const caixa = el("div", {class: "scanner", role: "dialog", "aria-modal": "true", "aria-label": "Fotografar páginas"},
    video, el("span", {class: "scanner-guia", "aria-hidden": "true"}), flash,
    el("div", {class: "scanner-topo"}, fechar, conta),
    el("div", {class: "scanner-pe"}, ultima, disparo, pronto));
  document.body.append(caixa);
  document.body.classList.add("com-scanner");

  const fotos = [];
  let stream = null, urlUltima = null;
  const terminar = () => {
    if(!_scanner) return;
    _scanner = null;
    if(stream) stream.getTracks().forEach(t => t.stop());
    if(urlUltima) URL.revokeObjectURL(urlUltima);
    caixa.remove();
    document.body.classList.remove("com-scanner");
    document.removeEventListener("keydown", tecla);
    if(fotos.length) adicionar(fotos);
    $("fotografar").focus({preventScroll: true});
  };
  const tecla = ev => { if(ev.key === "Escape") terminar(); };
  document.addEventListener("keydown", tecla);
  fechar.addEventListener("click", terminar);
  pronto.addEventListener("click", terminar);
  _scanner = {terminar, disparo, fotos};

  try{
    stream = await navigator.mediaDevices.getUserMedia({audio: false,
      video: {facingMode: {ideal: "environment"}, width: {ideal: 1920}, height: {ideal: 1440}}});
  }catch(e){
    terminar();
    _cameraNativa = true;
    recado("Não deu para abrir a câmera aqui. Toque em “Fotografar páginas” de novo para usar a câmera do celular.", true);
    return;
  }
  if(!_scanner){ stream.getTracks().forEach(t => t.stop()); return; }
  video.srcObject = stream;
  try{ await video.play(); }catch(e){}
  disparo.focus();

  disparo.addEventListener("click", async () => {
    if(!video.videoWidth || disparo.disabled) return;
    const k = Math.min(1, FOTO_LADO / Math.max(video.videoWidth, video.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
    c.getContext("2d").drawImage(video, 0, 0, c.width, c.height);
    flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on");
    if(navigator.vibrate) navigator.vibrate(15);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.9));
    if(!blob) return;
    fotos.push(new File([blob], "pagina-" + (escolhidos.length + fotos.length + 1) + "-" + Date.now() + ".jpg", {type: "image/jpeg"}));
    if(urlUltima) URL.revokeObjectURL(urlUltima);
    urlUltima = URL.createObjectURL(blob);
    ultima.style.backgroundImage = "url(" + urlUltima + ")";
    ultima.textContent = String(fotos.length);
    const cheio = escolhidos.length + fotos.length >= ARQUIVOS_MAX;
    conta.textContent = plural(fotos.length, "página", "páginas") + (cheio ? " · chegou ao limite" : "");
    pronto.textContent = "Pronto · " + fotos.length;
    disparo.disabled = cheio;
  });
}

ligarScanner();
