/* Compara modelos na esteira de verdade: o mesmo material passa por plano,
   questões e lição, como na função `gerar`, e sai custo, tempo, o que os
   conferidores automáticos reprovaram e as questões para ler.

   Uso (Deno, uma rodada por modelo; o modelo vem do ambiente, como no servidor):
     MODELO=claude-haiku-5-5 deno run -A build/comparar_modelos.ts entrada.json saida.json

   entrada.json: [{ "id", "titulo", "materia", "ano", "material" }, ...]
   Cada material vira um jogo de TOTAL questões de escolha. Gasta dinheiro de
   verdade na chave ANTHROPIC_API_KEY. */

// config.ts monta o cliente do Supabase ao carregar; aqui ele não é usado.
Deno.env.set("SUPABASE_URL", Deno.env.get("SUPABASE_URL") || "http://localhost");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "nao-usada");

const { modelo } = await import("../supabase/functions/gerar/modelo.ts");
const { MODELO } = await import("../supabase/functions/gerar/config.ts");
const { planejar, gerar, custo } = await import("../supabase/functions/_esteira/esteira.ts");
const { escreverLicao } = await import("../supabase/functions/_esteira/licao.ts");
const { ICONES } = await import("../supabase/functions/_esteira/icones.ts");

const TOTAL = Number(Deno.env.get("TOTAL") ?? 20);
const [entrada, saida] = Deno.args;
const materiais = JSON.parse(await Deno.readTextFile(entrada));

async function medido<T extends { uso: any[] }>(f: () => Promise<T>) {
  const t = Date.now();
  try {
    const r = await f();
    return { r, s: (Date.now() - t) / 1000, usd: custo(r.uso), erro: null as string | null };
  } catch (e) {
    const uso = (e as any)?.uso || [];
    return { r: null, s: (Date.now() - t) / 1000, usd: custo(uso), erro: e instanceof Error ? e.message : String(e) };
  }
}

async function umMaterial(m: any) {
  const etapas: Record<string, { s: number; usd: number; erro: string | null }[]> = { plano: [], questoes: [], licao: [] };
  const p = await medido(() => planejar({ material: m.material, materia: m.materia, ano: m.ano, total: TOTAL }, modelo));
  etapas.plano.push({ s: p.s, usd: p.usd, erro: p.erro });
  if (!p.r) return { id: m.id, titulo: m.titulo, materia: m.materia, etapas, missoes: [], questoes: [], passos: [] };
  const plano = p.r.missoes;
  // As missões em paralelo, como a fila faz no servidor.
  const porMissao = await Promise.all(plano.map(async (ms: any) => {
    const [q, l] = await Promise.all([
      medido(() => gerar({ material: m.material, titulo: m.titulo, materia: m.materia, ano: m.ano,
                           quantidade: ms.quantidade ?? 1, missoes: plano, alvo: ms.id, tipos: ["escolha"] },
                         modelo, ICONES, 2)),
      medido(() => escreverLicao({ material: m.material, materia: m.materia, ano: m.ano, missoes: plano, alvo: ms.id }, modelo)),
    ]);
    return { q, l };
  }));
  const questoes: any[] = [], passos: any[] = [];
  let rodadasQ = 0;
  for (const { q, l } of porMissao) {
    etapas.questoes.push({ s: q.s, usd: q.usd, erro: q.erro });
    etapas.licao.push({ s: l.s, usd: l.usd, erro: l.erro });
    if (q.r) { questoes.push(...q.r.questoes); rodadasQ = Math.max(rodadasQ, q.r.rodadas); }
    if (l.r) passos.push(...l.r.passos);
  }
  return { id: m.id, titulo: m.titulo, materia: m.materia, ano: m.ano, etapas, missoes: plano, rodadasQ,
           questoes: questoes.map(q => ({ missao: q.missao, enunciado: q.enunciado, certa: q.certa, erradas: q.erradas,
                                          trecho: q.trecho, rodada: q.rodada, problemas: q.problemas })),
           passos: passos.map(x => ({ missao: x.missao, titulo: x.titulo, ideia: x.ideia, problemas: x.problemas })) };
}

const inicio = Date.now();
const resultados = await Promise.all(materiais.map(umMaterial));
await Deno.writeTextFile(saida, JSON.stringify({ modelo: MODELO, total: TOTAL, segundos: (Date.now() - inicio) / 1000,
                                                  resultados }, null, 1));
const usd = resultados.flatMap(r => Object.values(r.etapas).flat()).reduce((s: number, e: any) => s + e.usd, 0);
console.log(`${MODELO}: ${resultados.length} materiais, US$ ${usd.toFixed(2)}, ${((Date.now() - inicio) / 1000).toFixed(0)} s`);
