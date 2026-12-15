# ARA 621 · RPA Pessoal

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="logo do ARA 621 — autômato escrivão">

**Robôs para as tarefas repetitivas do navegador — escritos à mão,
executados sem sair daqui.**

O RPA Pessoal é o autômato de relógio da sua escrivaninha: você descreve
a tarefa chata como um plano JSON de passos (visitar, clicar, preencher,
extrair, esperar, verificar, pressionar), ele **valida** o plano e
**ensaia o robô localmente** contra uma página HTML sua — mini-DOM
próprio, seletores CSS simples, TypeScript no Node 22+ com zero
dependências. Quando o ensaio passa, `exportar` gera o script para você
colar no console da página que **você** abrir. Nada navega sozinho,
nada vai para a nuvem, segredo nunca fica gravado.

![print da escrivaninha do autômato](assets/print.png)

## A demo (simulação local, determinística)

```bash
./bin/ara621 demo
```

O robô "Relatório semanal de vendas" ensaia contra a página de exemplo:

- **8 passos, 8 ok, 0 erros** — tempo estimado do robô **3,90 s**
  contra ~64 s manuais: **economia de ~60,1 s por execução**;
- extrai `{{total}} = "R$ 12.480,00"` e reutiliza no preenchimento
  ("Total da semana: R$ 12.480,00");
- a senha (placeholder óbvio no plano) aparece só mascarada: `••••aqui`;
- extrai `{{status}} = "Aguardando envio"` no fim;
- o passo `visitar` é rotulado: **simulação local, nenhuma navegação
  real**.

![gráfico da demo](assets/grafico.svg)

## Como rodar

Requer Node 22+ (type stripping nativo). Sem dependências, sem build.

```bash
./bin/ara621 demo                                    # simulação da demo
./bin/ara621 demo --json                             # a mesma demo em JSON
./bin/ara621 validar exemplo/plano.json              # confere o plano
./bin/ara621 simular exemplo/plano.json exemplo/pagina.html
./bin/ara621 exportar exemplo/plano.json             # script p/ o console
./bin/ara621 grafico > assets/grafico.svg            # SVG determinístico
./bin/ara621 serve                                   # http://127.0.0.1:6210/
./bin/ara621 --version
```

### O plano

```json
{
  "nome": "Relatório semanal de vendas",
  "passos": [
    {"tipo": "visitar", "url": "https://exemplo.local/relatorio"},
    {"tipo": "extrair", "seletor": "#total-vendas", "variavel": "total"},
    {"tipo": "preencher", "seletor": "#campo-resumo", "valor": "Total: {{total}}"},
    {"tipo": "preencher", "seletor": "#campo-senha", "valor": "cole-sua-senha-aqui", "segredo": true},
    {"tipo": "clicar", "seletor": "#botao-enviar"},
    {"tipo": "esperar", "ms": 800},
    {"tipo": "verificar", "texto": "{{total}}"}
  ]
}
```

- **Passos**: `visitar` (URL http/https), `clicar`, `preencher`,
  `extrair` (→ `{{variavel}}`), `esperar` (0–60000 ms), `verificar`
  (texto visível, incluindo valores de campos), `pressionar` (tecla).
- **Seletores**: `tag`, `#id`, `.classe`, `tag.classe`,
  `[attr="valor"]` e descendente com espaço (`form .campo`).
- **Interpolação**: `{{variavel}}` em valores e verificações; variável
  não extraída é erro claro, e o robô para no primeiro erro (o resto é
  marcado como ignorado, como um robô de verdade faria).
- **Segredos**: passo com `"segredo": true` ou campo `type=password`
  aparece só mascarado (`••••1234`) nos registros e, no script
  exportado, vira `prompt()` — o valor nunca fica gravado no script.

### Executar de verdade

```bash
./bin/ara621 exportar meu-plano.json > robo.js
```

Abra você mesmo a página-alvo, aperte F12, cole o script no console e
assista. O script roda só naquela aba, sob os seus olhos; o passo
`visitar` vira um lembrete comentado (quem navega é você). É a única
"integração externa" do agente — e ela é manual, explícita e local ao
seu navegador.

## Interface web — a escrivaninha do autômato

`./bin/ara621 serve` sobe em **http://127.0.0.1:6210/** (só localhost):
tampo de madeira, autômato de relógio com engrenagens girando e pena
escrevendo, folha pautada onde o registro do robô aparece passo a
passo, carimbo "simulação local", bilhetes com as variáveis extraídas
e a oficina do relojoeiro para editar plano + página e simular de novo.

### API JSON

| Rota | Método | O que faz |
| --- | --- | --- |
| `/` | GET | escrivaninha do autômato |
| `/api/health` | GET | `{"ok":true,"agente":"ara621",...}` |
| `/api/demo` | GET | resultado da demo + plano e página de exemplo |
| `/api/simular` | POST | `{"plano":{...},"html":"..."}` → resultado da simulação |

Plano inválido responde 400 com os erros por passo; corpo limitado e
`Cache-Control: no-store`.

## Testes

```bash
make test    # node --test tests/*.test.ts
make check   # testes + grafico byte a byte + demo
```

14 testes cobrindo máscara, mini-DOM e seletores, validação por passo,
simulação com interpolação e segredo mascarado, parada no erro,
variável ausente, exportação com `prompt()`, valores exatos da demo,
sincronia `exemplo/` × demo, gráfico determinístico, rotas do servidor
e CLI.

## Privacidade

Local e privado por desenho: a simulação roda na sua máquina contra a
página que você fornecer; nenhuma navegação real, nenhuma credencial
gravada, sem telemetria, sem CDN, sem fonte externa.

## Licença

MIT — Copyright (c) 2026 allyxzs. Família ARA, lote 6xx
(Automação & Integrações).
