# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 621 — RPA Pessoal (TypeScript no Node 22+, zero
  dependências).
- Plano JSON de robô (visitar/clicar/preencher/extrair/esperar/
  verificar/pressionar) com validação por passo e seletores CSS simples.
- Simulação local rotulada contra página HTML do usuário: mini-DOM
  próprio, variáveis `{{...}}`, parada no primeiro erro, tempo estimado
  e economia vs. manual. Nenhuma navegação real.
- Segredos sempre mascarados nos registros; no script exportado viram
  `prompt()` e nunca ficam gravados.
- `exportar` gera script para colar no console da página que o usuário
  abrir — a única integração externa, manual e explícita.
- Escrivaninha do autômato em `127.0.0.1:6210`: engrenagens, pena
  escrevendo, folha pautada com o registro, bilhetes de variáveis e
  oficina plano+página; API JSON com health/demo/simular.
- CLI `demo` (determinística), `validar`, `simular`, `exportar`,
  `serve`, `grafico`, `--version`/`--help`; gráfico SVG do próprio código.
