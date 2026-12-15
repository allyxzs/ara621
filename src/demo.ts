// demo.ts — robô fictício "relatório semanal" simulado contra uma
// página local de exemplo. Offline e determinístico; os mesmos textos
// vivem em exemplo/ (um teste garante que não divergem). A "senha" é
// um placeholder óbvio e só aparece mascarada.
import { simular, validarPlano, type Plano, type ResultadoSimulacao } from "./rpa.ts";

export const PLANO_DEMO_TEXTO = `{
  "nome": "Relatório semanal de vendas",
  "descricao": "Lê o total da semana, preenche o resumo e envia — a tarefa chata de toda segunda.",
  "passos": [
    {"tipo": "visitar", "url": "https://exemplo.local/relatorio"},
    {"tipo": "extrair", "seletor": "#total-vendas", "variavel": "total"},
    {"tipo": "preencher", "seletor": "#campo-resumo", "valor": "Total da semana: {{total}}"},
    {"tipo": "preencher", "seletor": "#campo-senha", "valor": "cole-sua-senha-aqui", "segredo": true},
    {"tipo": "clicar", "seletor": "#botao-enviar"},
    {"tipo": "esperar", "ms": 800},
    {"tipo": "verificar", "texto": "{{total}}"},
    {"tipo": "extrair", "seletor": ".status", "variavel": "status"}
  ]
}
`;

export const PAGINA_DEMO = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Relatório semanal — exemplo local</title></head>
<body>
  <h1>Relatório semanal de vendas</h1>
  <p>Total da semana: <strong id="total-vendas">R$ 12.480,00</strong></p>
  <form id="form-relatorio">
    <label>Resumo <input id="campo-resumo" class="campo" type="text"></label>
    <label>Senha <input id="campo-senha" class="campo" type="password"></label>
    <button id="botao-enviar" type="submit">Enviar relatório</button>
  </form>
  <p class="status">Aguardando envio</p>
</body>
</html>
`;

export function planoDemo(): Plano {
  const { plano, erros } = validarPlano(JSON.parse(PLANO_DEMO_TEXTO));
  if (!plano) throw new Error("plano da demo inválido: " + erros.join("; "));
  return plano;
}

export function resultadoDemo(): ResultadoSimulacao {
  return simular(planoDemo(), PAGINA_DEMO);
}
