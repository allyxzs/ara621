// grafico.ts — SVG determinístico: duração estimada de cada passo do
// robô da demo, como marcas de relógio na escrivaninha do autômato.
import { resultadoDemo } from "./demo.ts";

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const r = resultadoDemo();
  const max = Math.max(...r.registros.map((x) => x.duracaoMs));
  const linhas: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460">`,
    `<rect width="820" height="460" fill="#f3e9d2"/>`,
    `<text x="40" y="48" font-family="Georgia,serif" font-size="26" fill="#4a3421">ARA 621 · RPA Pessoal — o robô, passo a passo</text>`,
    `<text x="40" y="74" font-family="monospace" font-size="13" fill="#7a5c3e">simulação local · ${r.totalPassos} passos · ${(r.duracaoEstimadaMs / 1000).toFixed(2)}s estimados · economia ~${(r.economiaMs / 1000).toFixed(1)}s vs. manual</text>`,
  ];
  let y = 116;
  for (const reg of r.registros) {
    const largura = Math.max(6, (reg.duracaoMs / max) * 330);
    linhas.push(
      `<text x="40" y="${y + 4}" font-family="monospace" font-size="13" fill="#4a3421">${reg.indice}. ${escapar(reg.tipo)}</text>`,
      `<rect x="190" y="${y - 8}" width="${largura.toFixed(1)}" height="13" rx="6" fill="#8a5a33"/>`,
      `<text x="${(200 + largura).toFixed(1)}" y="${y + 4}" font-family="monospace" font-size="13" fill="#4a3421">${reg.duracaoMs} ms — ${escapar(reg.descricao.slice(0, 44))}</text>`,
    );
    y += 38;
  }
  linhas.push(
    `<text x="40" y="438" font-family="monospace" font-size="12" fill="#7a5c3e">gerado pelo próprio ARA 621 · comando grafico · sem rede</text>`,
    `</svg>`,
    "",
  );
  return linhas.join("\n");
}
