// pagina.ts — a escrivaninha do autômato de relógio: tampo de madeira,
// folha de papel onde o robô escreve o registro passo a passo, engrenagens
// girando, tinteiro e bilhetes com as variáveis extraídas. HTML/CSS/JS
// inline, sem CDN nem fonte externa; dados vêm da API local.
export const PAGINA = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 621 · RPA Pessoal — o autômato escrivão</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; padding: 26px 16px 44px;
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.14) 0 2px, transparent 2px 150px),
      linear-gradient(180deg, #6d4a2c, #4c3119 60%, #3a2512);
    font-family: Georgia, "Times New Roman", serif; color: #3d2a16;
  }
  .escrivaninha { max-width: 1040px; margin: 0 auto; }
  .placa {
    text-align: center; color: #f3e2bc; margin-bottom: 18px;
    text-shadow: 0 2px 6px rgba(0,0,0,.6);
  }
  .placa h1 { margin: 0; font-size: 32px; letter-spacing: 2px; }
  .placa p { margin: 4px 0 0; font-style: italic; color: #e0c896; }
  .cena { display: grid; grid-template-columns: 300px 1fr; gap: 22px; align-items: start; }
  @media (max-width: 760px) { .cena { grid-template-columns: 1fr; } }
  .automato {
    background: linear-gradient(180deg, #57402a, #42301f);
    border: 3px solid #2c1e10; border-radius: 16px; padding: 16px 10px 8px;
    box-shadow: inset 0 1px 0 #8a6a45, 0 16px 34px rgba(0,0,0,.5); text-align: center;
  }
  .automato .legenda { color: #e0c896; font-style: italic; font-size: 13px; margin: 6px 8px 10px; }
  .engrenagem { transform-origin: center; animation: girar 14s linear infinite; }
  .engrenagem.reversa { animation-direction: reverse; animation-duration: 9s; }
  .braco { transform-origin: 150px 128px; animation: escrever 1.6s ease-in-out infinite alternate; }
  @keyframes girar { to { transform: rotate(360deg); } }
  @keyframes escrever { from { transform: rotate(-4deg); } to { transform: rotate(5deg); } }
  .folha {
    background:
      repeating-linear-gradient(180deg, transparent 0 27px, rgba(122,92,62,.25) 27px 28px),
      linear-gradient(180deg, #faf3df, #f1e4c6);
    border-radius: 4px 14px 6px 10px; padding: 26px 30px 22px 44px;
    box-shadow: 0 18px 36px rgba(0,0,0,.55), inset 4px 0 0 rgba(163,59,46,.35);
    min-height: 420px; position: relative;
  }
  .folha h2 { margin: 0 0 4px; font-size: 21px; }
  .folha .selo {
    position: absolute; top: 18px; right: 22px; transform: rotate(8deg);
    border: 2px solid #a33b2e; color: #a33b2e; border-radius: 6px;
    padding: 3px 10px; font-size: 12px; letter-spacing: 2px; text-transform: uppercase;
    font-family: "Courier New", monospace; font-weight: bold; opacity: .85;
  }
  .resumo { font-family: "Courier New", monospace; font-size: 13px; color: #6d5233; margin: 2px 0 14px; }
  ol.registro { margin: 0; padding-left: 8px; list-style: none; }
  ol.registro li {
    font-family: "Segoe Script", "Brush Script MT", "Comic Sans MS", cursive;
    font-size: 17.5px; line-height: 28px; color: #33415e;
  }
  ol.registro li.erro { color: #a33b2e; }
  ol.registro li.ignorado { color: #9a8a70; }
  ol.registro .ms { font-family: "Courier New", monospace; font-size: 11px; color: #8a6f4d; }
  .bilhetes { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 18px; }
  .bilhete {
    background: #ffe9a8; padding: 12px 16px; min-width: 150px;
    box-shadow: 0 8px 16px rgba(0,0,0,.35); transform: rotate(-2deg);
    font-family: "Courier New", monospace; font-size: 13.5px;
  }
  .bilhete:nth-child(even) { transform: rotate(2.5deg); background: #ffd9c2; }
  .bilhete b { display: block; font-size: 11px; letter-spacing: 1px; color: #8a5a33; text-transform: uppercase; }
  .oficina { margin-top: 24px; background: rgba(0,0,0,.28); border-radius: 14px; padding: 18px 20px; color: #f3e2bc; }
  .oficina h2 { margin: 0 0 6px; font-size: 16px; letter-spacing: 2px; text-transform: uppercase; }
  .oficina p { margin: 0 0 12px; font-size: 13.5px; color: #e0c896; }
  .oficina .colunas { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  @media (max-width: 760px) { .oficina .colunas { grid-template-columns: 1fr; } }
  textarea {
    width: 100%; min-height: 150px; resize: vertical; border-radius: 8px;
    background: #241708; color: #f0deb8; border: 2px solid #8a6a45;
    font-family: "Courier New", monospace; font-size: 12px; padding: 10px;
  }
  button {
    margin-top: 12px; cursor: pointer; border: 2px solid #2c1e10; border-radius: 8px;
    background: linear-gradient(180deg, #c9a45c, #9a7838); color: #2a1f0d;
    font-family: Georgia, serif; font-weight: bold; letter-spacing: 1px;
    padding: 10px 22px; font-size: 15px;
  }
  button:hover { filter: brightness(1.08); }
  .rodape { margin-top: 18px; color: #d9bd8a; font-style: italic; font-size: 13px; text-align: center; }
</style>
</head>
<body>
<main class="escrivaninha">
  <div class="placa">
    <h1>ARA 621 · RPA Pessoal</h1>
    <p>robôs para as tarefas repetitivas do navegador — escritos à mão, executados sem sair daqui</p>
  </div>
  <div class="cena">
    <section class="automato" aria-label="autômato de relógio escrevendo">
      <svg viewBox="0 0 260 250" width="260" height="250" role="img" aria-label="autômato escrivão">
        <g class="engrenagem" style="transform-origin:52px 58px">
          <circle cx="52" cy="58" r="26" fill="none" stroke="#c9a45c" stroke-width="9" stroke-dasharray="7 6"/>
          <circle cx="52" cy="58" r="8" fill="#c9a45c"/>
        </g>
        <g class="engrenagem reversa" style="transform-origin:212px 46px">
          <circle cx="212" cy="46" r="19" fill="none" stroke="#a98a52" stroke-width="7" stroke-dasharray="6 5"/>
          <circle cx="212" cy="46" r="6" fill="#a98a52"/>
        </g>
        <circle cx="130" cy="62" r="34" fill="#e8dcc0" stroke="#8a6a45" stroke-width="4"/>
        <circle cx="118" cy="56" r="4.5" fill="#33302a"/><circle cx="142" cy="56" r="4.5" fill="#33302a"/>
        <path d="M116 76 Q130 84 144 76" fill="none" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/>
        <rect x="104" y="16" width="52" height="16" rx="5" fill="#5a4632"/>
        <rect x="116" y="-2" width="28" height="20" rx="4" fill="#6d5638"/>
        <path d="M96 100 L164 100 L176 190 L84 190 Z" fill="#4c5a6b" stroke="#2c3540" stroke-width="3"/>
        <circle cx="130" cy="122" r="7" fill="#c9a45c"/><circle cx="130" cy="146" r="7" fill="#c9a45c"/>
        <circle cx="130" cy="170" r="7" fill="#c9a45c"/>
        <path d="M98 108 Q66 140 74 176" fill="none" stroke="#4c5a6b" stroke-width="15" stroke-linecap="round"/>
        <g class="braco">
          <path d="M162 108 Q196 132 196 168" fill="none" stroke="#4c5a6b" stroke-width="15" stroke-linecap="round"/>
          <circle cx="196" cy="172" r="9" fill="#e8dcc0" stroke="#8a6a45" stroke-width="3"/>
          <path d="M196 172 L228 214" stroke="#f3e9d2" stroke-width="5" stroke-linecap="round"/>
          <path d="M228 214 L220 202 L234 206 Z" fill="#33415e"/>
        </g>
        <rect x="52" y="216" width="176" height="12" rx="3" fill="#6d4a2c"/>
        <rect x="70" y="202" width="92" height="16" rx="2" fill="#faf3df" transform="rotate(-3 116 210)"/>
        <rect x="206" y="196" width="22" height="20" rx="4" fill="#22262c"/>
        <ellipse cx="217" cy="197" rx="9" ry="3" fill="#33415e"/>
      </svg>
      <p class="legenda">o autômato ensaia o robô na página de exemplo — nada navega de verdade</p>
    </section>
    <section class="folha">
      <div class="selo">simulação local</div>
      <h2 id="nome">dando corda…</h2>
      <p class="resumo" id="resumo"></p>
      <ol class="registro" id="registro"></ol>
      <div class="bilhetes" id="bilhetes"></div>
    </section>
  </div>
  <section class="oficina">
    <h2>Oficina do relojoeiro — monte o seu robô</h2>
    <p>Plano JSON à esquerda, página HTML à direita. A simulação roda aqui mesmo;
    para executar de verdade, use <code>exportar</code> e cole o script na página que você abrir.</p>
    <div class="colunas">
      <textarea id="plano" spellcheck="false" aria-label="plano JSON"></textarea>
      <textarea id="pagina" spellcheck="false" aria-label="página HTML"></textarea>
    </div>
    <button id="simular" type="button">Dar corda e simular</button>
    <span id="aviso" role="status"></span>
  </section>
  <p class="rodape">Segredos sempre mascarados · nenhuma navegação real nesta página · tudo em 127.0.0.1</p>
</main>
<script>
"use strict";
function desenhar(r) {
  document.getElementById("nome").textContent = "Robô: " + r.nome;
  document.getElementById("resumo").textContent =
    r.totalPassos + " passos · ok " + r.ok + " · erros " + r.erros + " · ignorados " + r.ignorados +
    " · robô ~" + (r.duracaoEstimadaMs / 1000).toFixed(2) + "s · manual ~" +
    (r.duracaoManualMs / 1000).toFixed(0) + "s · economia ~" + (r.economiaMs / 1000).toFixed(1) + "s";
  document.getElementById("registro").innerHTML = r.registros.map(function (reg) {
    const marca = reg.estado === "ok" ? "✓" : reg.estado === "erro" ? "✗" : "–";
    return '<li class="' + reg.estado + '">' + marca + " " + reg.indice + ". " +
      reg.descricao + " — " + reg.detalhe +
      ' <span class="ms">(' + reg.duracaoMs + " ms)</span></li>";
  }).join("");
  document.getElementById("bilhetes").innerHTML = Object.entries(r.variaveis).map(function (par) {
    return '<div class="bilhete"><b>{{' + par[0] + "}}</b>" + par[1] + "</div>";
  }).join("");
}
fetch("/api/demo").then(r => r.json()).then(function (d) {
  desenhar(d.resultado);
  document.getElementById("plano").value = d.planoTexto;
  document.getElementById("pagina").value = d.pagina;
}).catch(function () {
  document.getElementById("nome").textContent = "falha ao ler /api/demo";
});
document.getElementById("simular").addEventListener("click", function () {
  const aviso = document.getElementById("aviso");
  let plano;
  try { plano = JSON.parse(document.getElementById("plano").value); }
  catch (e) { aviso.textContent = " plano não é JSON válido"; return; }
  fetch("/api/simular", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ plano: plano, html: document.getElementById("pagina").value })
  }).then(r => r.json()).then(function (d) {
    if (d.erro) { aviso.textContent = " " + d.erro; return; }
    aviso.textContent = "";
    desenhar(d);
  });
});
</script>
</body>
</html>
`;
