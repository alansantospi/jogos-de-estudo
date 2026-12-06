/* ---------- a partida sobe assim que termina (DADOS.md) ----------
   O jogo não carrega a biblioteca do Supabase: manda a partida e a parte
   deste aparelho no progresso pela API REST, com a sessão que a página
   inicial deixou guardada (mesma origem). Sem sessão, com ela vencida ou sem
   internet, não faz nada: a partida já está no histórico do aparelho, e a
   página inicial manda quando a criança voltar para ela. */
/*%CONTA%*/

function _sessaoGuardada(){
  try{
    if(!CONTA_ENVIO.url) return null;
    const ref = new URL(CONTA_ENVIO.url).hostname.split(".")[0];
    const s = JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token"));
    if(!s || !s.access_token || !s.user || !s.user.id) return null;
    if(s.expires_at && s.expires_at * 1000 < Date.now() + 30e3) return null;   // vencida: a página inicial renova
    return s;
  }catch(e){ return null; }
}

async function _postar(caminho, corpo, prefer, token){
  const r = await fetch(CONTA_ENVIO.url + "/rest/v1/" + caminho, {method: "POST", keepalive: true,
    headers: {apikey: CONTA_ENVIO.chave, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: prefer},
    body: JSON.stringify(corpo)});
  if(!r.ok) throw new Error("HTTP " + r.status);
}

async function enviarPartida(x, perfil, chave){
  const s = _sessaoGuardada();
  if(!s || !perfil || !x) return false;
  try{
    const conta = s.user.id;
    await _postar("partidas?on_conflict=id", [await linhaDaPartida(conta, perfil.id, x)],
                  "resolution=ignore-duplicates,return=minimal", s.access_token);
    // O progresso só depois que a página inicial já leu o dos outros
    // aparelhos aqui: senão a parte deste aparelho levaria a deles junto.
    const outros = JSON.parse(localStorage.getItem(OUTROS_CHAVE + ":" + perfil.id) || "null");
    const local = chave && JSON.parse(localStorage.getItem(chave) || "null");
    if(outros && local)
      await _postar("progresso?on_conflict=conta,aluno,jogo,aparelho",
        [{conta, aluno: perfil.id, jogo: x.j, aparelho: idDoAparelho(), dados: parteDoAparelho(local, outros[x.j]),
          atualizado: new Date().toISOString()}],
        "resolution=merge-duplicates,return=minimal", s.access_token);
    return true;
  }catch(e){ return false; }
}
