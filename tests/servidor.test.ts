import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { executar } from "../src/main.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET / serve a escrivaninha do autômato sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /autômato/);
  assert.match(html, /simulação local/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("health e demo", async () => {
  const saude = await (await fetch(`${base}/api/health`)).json() as Record<string, unknown>;
  assert.equal(saude.ok, true);
  assert.equal(saude.agente, "ara621");
  const demo = await (await fetch(`${base}/api/demo`)).json() as { resultado: { ok: number } };
  assert.equal(demo.resultado.ok, 8);
});

test("POST /api/simular roda plano do usuário; inválido dá 400", async () => {
  const ok = await fetch(`${base}/api/simular`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      plano: { nome: "t", passos: [{ tipo: "extrair", seletor: "#x", variavel: "v" }] },
      html: '<p id="x">oi</p>',
    }),
  });
  assert.equal(ok.status, 200);
  const dados = await ok.json() as { variaveis: Record<string, string> };
  assert.equal(dados.variaveis.v, "oi");

  const ruim = await fetch(`${base}/api/simular`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ plano: { nome: "t", passos: [{ tipo: "voar" }] }, html: "<p/>" }),
  });
  assert.equal(ruim.status, 400);

  const metodo = await fetch(`${base}/api/simular`);
  assert.equal(metodo.status, 405);
  const nada = await fetch(`${base}/nada`);
  assert.equal(nada.status, 404);
});

test("CLI: versão, validar e desconhecido", () => {
  assert.equal(executar(["--version"]), 0);
  assert.equal(executar(["validar", "exemplo/plano.json"]), 0);
  assert.equal(executar(["simular", "exemplo/plano.json", "exemplo/pagina.html"]), 0);
  assert.equal(executar(["inexistente"]), 1);
});
