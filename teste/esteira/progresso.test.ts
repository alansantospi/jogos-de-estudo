/* O progresso entre aparelhos (`motor/progresso.js`, DADOS.md): cada
   aparelho sobe só a sua parte, e o total é a combinação. Errar aqui é
   contar duas vezes (a mesma partida vale dobrado) ou perder o que foi feito
   no outro aparelho. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const RAIZ = new URL("../../", import.meta.url).pathname;
const guardado = new Map<string, string>();
const ctx = vm.createContext({
  crypto: globalThis.crypto, TextEncoder,
  localStorage: {getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, String(v)); },
                 get length(){ return guardado.size; }, key: (i: number) => [...guardado.keys()][i] ?? null},
});
vm.runInContext(readFileSync(RAIZ + "motor/progresso.js", "utf8")
  + ";this.api={combinarProgresso,parteDoAparelho,idDaPartida,linhaDaPartida,idDoAparelho,chavesDeProgresso};", ctx);
const { combinarProgresso, parteDoAparelho, idDaPartida, linhaDaPartida, idDoAparelho, chavesDeProgresso } = (ctx as any).api;
const limpo = (x: unknown) => JSON.parse(JSON.stringify(x));

const tablet = {items: {q1: {h: 10, e: 2}}, missions: {m1: {iniciada: true, concluidas: 1, melhorAcc: 70}},
                trails: {t1: true}, best: {score: 50, acc: 70}, practice: true};
const celular = {items: {q1: {h: 8, e: 1}, q2: {h: 1, e: 0}}, missions: {m1: {iniciada: true, concluidas: 2, melhorAcc: 95}},
                 trails: {}, best: {score: 80, acc: 60}, practice: false};

test("combinar soma as contagens, fica com o maior e o 'ou'", () => {
  const r = combinarProgresso([tablet, celular]);
  assert.deepEqual(limpo(r.items), {q1: {h: 18, e: 3}, q2: {h: 1, e: 0}}, "10 acertos e 8 acertos são 18");
  assert.deepEqual(limpo(r.missions.m1), {iniciada: true, concluidas: 3, melhorAcc: 95});
  assert.equal(r.trails.t1, true);
  assert.deepEqual(limpo(r.best), {score: 80, acc: 70});
  assert.equal(r.practice, false, "campo que não se combina fica com o último da lista");
});

test("a parte do aparelho mais os outros dá a cópia de volta", () => {
  const copia = combinarProgresso([celular, tablet]);           // a cópia do tablet, já com o celular dentro
  const parte = parteDoAparelho(copia, combinarProgresso([celular]));
  assert.deepEqual(limpo(parte.items), {q1: {h: 10, e: 2}}, "o que é do celular não sobe pelo tablet");
  assert.equal(parte.missions.m1.concluidas, 1);
  const deVolta = combinarProgresso([celular, parte]);
  assert.deepEqual(limpo(deVolta.items), limpo(copia.items));
  assert.deepEqual(limpo(deVolta.missions), limpo(copia.missions));
});

test("sincronizar de novo sem jogar não conta duas vezes", () => {
  const outros = combinarProgresso([celular]);
  let copia = combinarProgresso([outros, tablet]);
  for (let i = 0; i < 3; i++) copia = combinarProgresso([outros, parteDoAparelho(copia, outros)]);
  assert.equal(copia.items.q1.h, 18);
  assert.equal(copia.missions.m1.concluidas, 3);
});

test("a parte nunca fica negativa", () => {
  const parte = parteDoAparelho({items: {q1: {h: 2, e: 0}}, missions: {m1: {concluidas: 1}}},
                                {items: {q1: {h: 5, e: 1}}, missions: {m1: {concluidas: 4}}});
  assert.deepEqual(limpo(parte.items), {});
  assert.equal(parte.missions.m1.concluidas, 0);
});

test("o id da partida antiga é o mesmo calculado no banco, e só depende da partida", async () => {
  const x = {q: 1733400000000, j: "cien", m: "earth"};
  const a = await idDaPartida("c1", "p1", x), b = await idDaPartida("c1", "p1", {...x});
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(a, await idDaPartida("c1", "p2", x));
  // sha-256 de "c1|p1|1733400000000|cien|earth", os 32 primeiros dígitos: o mesmo que id_da_partida no SQL.
  const { createHash } = await import("node:crypto");
  const hex = createHash("sha256").update("c1|p1|1733400000000|cien|earth").digest("hex").slice(0, 32);
  assert.equal(a.replaceAll("-", ""), hex);
  const linha = await linhaDaPartida("c1", "p1", {...x, id: "", t: null, a: 4, n: 5});
  assert.equal(linha.id, a, "sem id, o calculado");
  assert.equal(linha.missao, "earth");
  assert.equal(linha.quando, new Date(x.q).toISOString());
});

test("o aparelho tem um id só, e as chaves incluem os jogos criados", () => {
  assert.equal(idDoAparelho(), idDoAparelho());
  guardado.set("gerado_abc123_progress_v1:p1", "{}");
  guardado.set("gerado_zzz_progress_v1:p2", "{}");
  const k = chavesDeProgresso("p1", {cien: "sky_progress_v1"});
  assert.deepEqual(limpo(k), {cien: "sky_progress_v1:p1", g_abc123: "gerado_abc123_progress_v1:p1"});
});
