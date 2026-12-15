import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisarHtml, buscar, exportarScript, mascarar, simular,
  textoDoNo, validarPlano, type Plano,
} from "../src/rpa.ts";

const HTML = `<html><body>
  <form id="f"><input id="nome" class="campo grande" type="text" value="Ana">
  <input id="senha" class="campo" type="password">
  <button class="campo enviar">Enviar agora</button></form>
  <p class="status">Pronto</p></body></html>`;

test("mascarar mantém só os 4 últimos", () => {
  assert.equal(mascarar("cole-sua-senha-aqui"), "••••aqui");
  assert.equal(mascarar("abc"), "••••");
});

test("mini-DOM e seletores simples", () => {
  const dom = analisarHtml(HTML);
  assert.equal(buscar(dom, "#nome").length, 1);
  assert.equal(buscar(dom, ".campo").length, 3);
  assert.equal(buscar(dom, "form .campo").length, 3);
  assert.equal(buscar(dom, 'input[type="password"]').length, 1);
  assert.equal(buscar(dom, "button.enviar").length, 1);
  assert.equal(textoDoNo(buscar(dom, ".status")[0]), "Pronto");
  assert.throws(() => buscar(dom, "div > p"), /não suportado/);
});

test("validarPlano aponta erros por passo", () => {
  const { plano, erros } = validarPlano({
    nome: "x",
    passos: [
      { tipo: "voar" },
      { tipo: "clicar" },
      { tipo: "esperar", ms: 999999 },
      { tipo: "visitar", url: "ftp://exemplo" },
      { tipo: "extrair", seletor: "#a" },
    ],
  });
  assert.equal(plano, undefined);
  assert.equal(erros.length, 5);
  assert.match(erros[0], /passo 1/);
});

test("simulação: extrai, interpola, mascara segredo", () => {
  const plano: Plano = {
    nome: "teste",
    passos: [
      { tipo: "extrair", seletor: "#nome", variavel: "quem" },
      { tipo: "preencher", seletor: "#senha", valor: "segredo-de-teste-9876" },
      { tipo: "verificar", texto: "{{quem}}" },
      { tipo: "clicar", seletor: "button.enviar" },
    ],
  };
  const r = simular(plano, HTML);
  assert.equal(r.ok, 4);
  assert.equal(r.variaveis.quem, "Ana");
  const texto = JSON.stringify(r);
  assert.ok(!texto.includes("segredo-de-teste"));
  assert.ok(texto.includes("••••9876"));
  assert.equal(r.duracaoEstimadaMs, 200 + 500 + 150 + 350);
  assert.equal(r.economiaMs, 4 * 8000 - 1200);
});

test("erro para o robô e ignora o resto", () => {
  const plano: Plano = {
    nome: "quebra",
    passos: [
      { tipo: "clicar", seletor: "#nao-existe" },
      { tipo: "clicar", seletor: "#nome" },
    ],
  };
  const r = simular(plano, HTML);
  assert.equal(r.erros, 1);
  assert.equal(r.ignorados, 1);
  assert.match(r.registros[0].detalhe, /não encontrado/);
});

test("variável não extraída é erro claro", () => {
  const r = simular(
    { nome: "v", passos: [{ tipo: "preencher", seletor: "#nome", valor: "{{sumiu}}" }] },
    HTML,
  );
  assert.equal(r.erros, 1);
  assert.match(r.registros[0].detalhe, /\{\{sumiu\}\}/);
});

test("exportar: segredo vira prompt e nunca vai gravado", () => {
  const script = exportarScript({
    nome: "exp",
    passos: [
      { tipo: "visitar", url: "https://exemplo.local/x" },
      { tipo: "preencher", seletor: "#senha", valor: "nao-gravar-1234", segredo: true },
      { tipo: "clicar", seletor: "#ok" },
    ],
  });
  assert.ok(script.includes("prompt("));
  assert.ok(!script.includes("nao-gravar"));
  assert.ok(script.includes('el("#ok").click()'));
});
