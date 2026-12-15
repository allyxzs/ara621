// main.ts — CLI do ARA 621 RPA Pessoal.
//
//   bin/ara621 demo [--json]              robô da demo, simulação local
//   bin/ara621 validar plano.json         confere o plano sem executar
//   bin/ara621 simular plano.json pagina.html
//                                         ensaio local contra a sua página
//   bin/ara621 exportar plano.json        script p/ colar no console da
//                                         página que VOCÊ abrir (segredos
//                                         viram prompt, nunca ficam gravados)
//   bin/ara621 grafico [arquivo]          SVG determinístico
//   bin/ara621 serve [--porta 6210]       escrivaninha web local
//
// Nada navega de verdade a partir daqui: simulação rotulada como tal.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resultadoDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { exportarScript, formatarResultado, simular, validarPlano, type Plano } from "./rpa.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";

const AJUDA = `ARA 621 · RPA Pessoal ${VERSAO}
Robôs para as tarefas repetitivas do navegador — o autômato escrivão.

Uso:
  ./bin/ara621 demo                       simulação local do robô de exemplo
  ./bin/ara621 demo --json                a mesma demo em JSON
  ./bin/ara621 validar plano.json         valida o plano (tipos, seletores, URLs)
  ./bin/ara621 simular plano.json pagina.html
                                          ensaia o robô contra uma página sua
  ./bin/ara621 exportar plano.json        script p/ o console da página que você abrir
  ./bin/ara621 grafico [arquivo]          SVG determinístico da demo
  ./bin/ara621 serve [--porta ${PORTA_PADRAO}]     escrivaninha em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara621 --version | --help

Passos: visitar, clicar, preencher, extrair, esperar, verificar, pressionar.
Seletores: tag, #id, .classe, tag.classe, [attr="valor"], descendente com espaço.
Valores aceitam {{variavel}} extraída antes. Segredo (segredo:true ou campo
password) aparece só mascarado e, no script exportado, vira prompt().
`;

function lerPlano(caminho: string): Plano {
  const texto = readFileSync(caminho, "utf8");
  let bruto: unknown;
  try { bruto = JSON.parse(texto); }
  catch { throw new Error(`${caminho} não é JSON válido`); }
  const { plano, erros } = validarPlano(bruto);
  if (!plano) throw new Error("plano inválido:\n  - " + erros.join("\n  - "));
  return plano;
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "--help": case "-h": case "help": case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version": case "-v": case "versao": case "version":
        console.log(`ara621 ${VERSAO}`);
        return 0;
      case "demo": {
        const r = resultadoDemo();
        if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
        else process.stdout.write(formatarResultado(r));
        return r.erros === 0 ? 0 : 1;
      }
      case "validar": {
        if (!args[0]) throw new Error("uso: validar plano.json");
        const plano = lerPlano(args[0]);
        console.log(`plano "${plano.nome}" válido: ${plano.passos.length} passos`);
        return 0;
      }
      case "simular": {
        if (!args[0] || !args[1]) throw new Error("uso: simular plano.json pagina.html");
        const plano = lerPlano(args[0]);
        const html = readFileSync(args[1], "utf8");
        const r = simular(plano, html);
        process.stdout.write(formatarResultado(r));
        return r.erros === 0 ? 0 : 1;
      }
      case "exportar": {
        if (!args[0]) throw new Error("uso: exportar plano.json");
        process.stdout.write(exportarScript(lerPlano(args[0])));
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        if (args[0]) writeFileSync(args[0], svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        let porta = PORTA_PADRAO;
        const i = args.indexOf("--porta");
        if (i >= 0) {
          porta = Number(args[i + 1]);
          if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
            throw new Error(`porta inválida: ${args[i + 1]}`);
          }
        }
        servir(porta);
        return 0;
      }
      default:
        throw new Error(`comando desconhecido: ${comando} (veja --help)`);
    }
  } catch (e) {
    console.error("erro:", (e as Error).message);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
