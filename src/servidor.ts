// servidor.ts — escrivaninha web local em 127.0.0.1:6210.
import { createServer, type Server } from "node:http";
import { PAGINA } from "./pagina.ts";
import { PAGINA_DEMO, PLANO_DEMO_TEXTO, resultadoDemo } from "./demo.ts";
import { simular, validarPlano } from "./rpa.ts";

export const PORTA_PADRAO = 6210;
export const VERSAO = "1.0.0";

function json(res: import("node:http").ServerResponse, status: number, corpo: unknown): void {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(corpo));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const caminho = (req.url ?? "/").split("?")[0];
    if (caminho === "/" && req.method === "GET") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(PAGINA);
      return;
    }
    if (caminho === "/api/health" && req.method === "GET") {
      json(res, 200, { ok: true, agente: "ara621", nome: "RPA Pessoal", versao: VERSAO, porta: PORTA_PADRAO });
      return;
    }
    if (caminho === "/api/demo" && req.method === "GET") {
      json(res, 200, { resultado: resultadoDemo(), planoTexto: PLANO_DEMO_TEXTO, pagina: PAGINA_DEMO });
      return;
    }
    if (caminho === "/api/simular") {
      if (req.method !== "POST") {
        json(res, 405, { ok: false, erro: "use POST" });
        return;
      }
      let corpo = "";
      req.on("data", (pedaco) => {
        corpo += pedaco;
        if (corpo.length > 512 * 1024) req.destroy();
      });
      req.on("end", () => {
        let dados: { plano?: unknown; html?: unknown };
        try { dados = JSON.parse(corpo); }
        catch { json(res, 400, { ok: false, erro: "corpo não é JSON" }); return; }
        if (typeof dados.html !== "string") {
          json(res, 400, { ok: false, erro: 'esperado {"plano": {...}, "html": "..."}' });
          return;
        }
        const { plano, erros } = validarPlano(dados.plano);
        if (!plano) {
          json(res, 400, { ok: false, erro: "plano inválido: " + erros.join("; ") });
          return;
        }
        json(res, 200, simular(plano, dados.html));
      });
      return;
    }
    json(res, 404, { ok: false, erro: "rota não encontrada" });
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 621 · RPA Pessoal — escrivaninha do autômato em http://127.0.0.1:${porta}/ (Ctrl+C para sair)`);
  });
  return servidor;
}
