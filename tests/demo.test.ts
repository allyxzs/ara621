import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAGINA_DEMO, PLANO_DEMO_TEXTO, resultadoDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { formatarResultado } from "../src/rpa.ts";

test("demo: 8 passos ok, valores e tempos fixos", () => {
  const r = resultadoDemo();
  assert.equal(r.totalPassos, 8);
  assert.equal(r.ok, 8);
  assert.equal(r.erros, 0);
  assert.equal(r.variaveis.total, "R$ 12.480,00");
  assert.equal(r.variaveis.status, "Aguardando envio");
  assert.equal(r.duracaoEstimadaMs, 3900);
  assert.equal(r.duracaoManualMs, 64000);
  assert.equal(r.economiaMs, 60100);
  const texto = formatarResultado(r);
  assert.match(texto, /SIMULAÇÃO LOCAL/);
  assert.ok(texto.includes("••••aqui"));
  assert.ok(!texto.includes("cole-sua-senha"));
});

test("exemplo/ igual à demo embutida", () => {
  assert.equal(readFileSync("exemplo/plano.json", "utf8"), PLANO_DEMO_TEXTO);
  assert.equal(readFileSync("exemplo/pagina.html", "utf8"), PAGINA_DEMO);
});

test("grafico determinístico com valores da demo", () => {
  const a = gerarGrafico();
  assert.equal(a, gerarGrafico());
  assert.ok(a.startsWith("<svg"));
  assert.ok(a.includes("1200 ms"));
  assert.ok(a.includes("3.90s"));
});
