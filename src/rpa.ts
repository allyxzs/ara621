// rpa.ts — núcleo do ARA 621 RPA Pessoal.
//
// Um robô é um plano JSON de passos (visitar, clicar, preencher,
// extrair, esperar, verificar, pressionar). Aqui ele é validado e
// SIMULADO localmente contra uma página HTML fornecida pelo usuário —
// mini-DOM próprio + seletores CSS simples, zero dependências, nenhuma
// navegação real. Para rodar de verdade, `exportar` gera um script que
// o usuário cola no console da página que ELE abrir; segredos viram
// prompt() no script e aparecem sempre mascarados nos registros.

export type TipoPasso =
  | "visitar" | "clicar" | "preencher" | "extrair"
  | "esperar" | "verificar" | "pressionar";

export interface Passo {
  tipo: TipoPasso;
  seletor?: string;
  valor?: string;
  variavel?: string;
  url?: string;
  ms?: number;
  texto?: string;
  tecla?: string;
  segredo?: boolean;
}

export interface Plano {
  nome: string;
  descricao?: string;
  passos: Passo[];
}

export interface RegistroPasso {
  indice: number;
  tipo: TipoPasso;
  descricao: string;
  estado: "ok" | "erro" | "ignorado";
  detalhe: string;
  duracaoMs: number;
}

export interface ResultadoSimulacao {
  nome: string;
  simulacao: true;
  totalPassos: number;
  ok: number;
  erros: number;
  ignorados: number;
  duracaoEstimadaMs: number;
  duracaoManualMs: number;
  economiaMs: number;
  variaveis: Record<string, string>;
  registros: RegistroPasso[];
}

const TIPOS: TipoPasso[] = ["visitar", "clicar", "preencher", "extrair", "esperar", "verificar", "pressionar"];
const DURACAO_BASE: Record<TipoPasso, number> = {
  visitar: 1200, clicar: 350, preencher: 500, extrair: 200,
  esperar: 0, verificar: 150, pressionar: 250,
};
const MANUAL_POR_PASSO_MS = 8000;

export function mascarar(segredo: string): string {
  const chars = [...segredo];
  if (chars.length <= 4) return "••••";
  return "••••" + chars.slice(-4).join("");
}

export function validarPlano(bruto: unknown): { plano?: Plano; erros: string[] } {
  const erros: string[] = [];
  if (typeof bruto !== "object" || bruto === null) {
    return { erros: ["plano não é um objeto JSON"] };
  }
  const p = bruto as Record<string, unknown>;
  if (typeof p.nome !== "string" || p.nome.trim() === "") erros.push("plano sem nome");
  if (!Array.isArray(p.passos) || p.passos.length === 0) {
    erros.push("plano sem passos");
    return { erros };
  }
  p.passos.forEach((item, i) => {
    const n = i + 1;
    if (typeof item !== "object" || item === null) {
      erros.push(`passo ${n}: não é objeto`);
      return;
    }
    const passo = item as Record<string, unknown>;
    if (!TIPOS.includes(passo.tipo as TipoPasso)) {
      erros.push(`passo ${n}: tipo desconhecido ${JSON.stringify(passo.tipo)}`);
      return;
    }
    const exige = (campo: string) => {
      if (typeof passo[campo] !== "string" || (passo[campo] as string).trim() === "") {
        erros.push(`passo ${n} (${passo.tipo}): falta "${campo}"`);
      }
    };
    switch (passo.tipo) {
      case "visitar": exige("url"); break;
      case "clicar": case "extrair": exige("seletor"); break;
      case "preencher": exige("seletor"); exige("valor"); break;
      case "verificar": exige("texto"); break;
      case "pressionar": exige("tecla"); break;
      case "esperar":
        if (typeof passo.ms !== "number" || passo.ms < 0 || passo.ms > 60000) {
          erros.push(`passo ${n} (esperar): "ms" deve ser 0–60000`);
        }
        break;
    }
    if (passo.tipo === "extrair") exige("variavel");
    if (typeof passo.seletor === "string" && passo.seletor.trim() !== "") {
      try { analisarSeletor(passo.seletor); }
      catch (e) { erros.push(`passo ${n}: seletor inválido — ${(e as Error).message}`); }
    }
    if (passo.tipo === "visitar" && typeof passo.url === "string") {
      try {
        const u = new URL(passo.url);
        if (u.protocol !== "http:" && u.protocol !== "https:") {
          erros.push(`passo ${n} (visitar): URL deve ser http(s)`);
        }
      } catch { erros.push(`passo ${n} (visitar): URL inválida`); }
    }
  });
  if (erros.length > 0) return { erros };
  return { plano: bruto as Plano, erros };
}

// ---------- mini-DOM ----------

export interface No {
  tag: string;
  atributos: Record<string, string>;
  filhos: No[];
  texto: string; // texto direto (sem filhos)
}

const VOID = new Set(["input", "br", "img", "hr", "meta", "link", "area", "base", "col", "embed", "source", "track", "wbr"]);

export function analisarHtml(html: string): No {
  const raiz: No = { tag: "#raiz", atributos: {}, filhos: [], texto: "" };
  const pilha: No[] = [raiz];
  const limpo = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<!doctype[^>]*>/gi, "");
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(limpo)) !== null) {
    if (m[5] !== undefined) {
      pilha[pilha.length - 1].texto += m[5];
      continue;
    }
    const fechando = m[1] === "/";
    const tag = m[2].toLowerCase();
    if (fechando) {
      for (let i = pilha.length - 1; i > 0; i--) {
        if (pilha[i].tag === tag) { pilha.length = i; break; }
      }
      continue;
    }
    const no: No = { tag, atributos: {}, filhos: [], texto: "" };
    const reAttr = /([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let a: RegExpExecArray | null;
    while ((a = reAttr.exec(m[3] ?? "")) !== null) {
      no.atributos[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
    }
    pilha[pilha.length - 1].filhos.push(no);
    if (!VOID.has(tag) && m[4] !== "/") pilha.push(no);
  }
  return raiz;
}

export function textoDoNo(no: No): string {
  let t = no.texto;
  for (const f of no.filhos) t += " " + textoDoNo(f);
  return t.replace(/\s+/g, " ").trim();
}

// ---------- seletores CSS simples ----------
// Suporta: tag, #id, .classe, tag.classe, [attr], [attr="valor"] e
// descendente com espaço (ex.: "form .campo"). Nada além disso.

interface ParteSeletor {
  tag?: string;
  id?: string;
  classes: string[];
  atributos: { nome: string; valor?: string }[];
}

export function analisarSeletor(seletor: string): ParteSeletor[] {
  return seletor.trim().split(/\s+/).map((parte) => {
    const p: ParteSeletor = { classes: [], atributos: [] };
    let resto = parte;
    const tagMatch = /^[a-zA-Z][\w-]*/.exec(resto);
    if (tagMatch) { p.tag = tagMatch[0].toLowerCase(); resto = resto.slice(tagMatch[0].length); }
    while (resto.length > 0) {
      let mm: RegExpExecArray | null;
      if ((mm = /^#([\w-]+)/.exec(resto))) p.id = mm[1];
      else if ((mm = /^\.([\w-]+)/.exec(resto))) p.classes.push(mm[1]);
      else if ((mm = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(resto))) {
        p.atributos.push({ nome: mm[1].toLowerCase(), valor: mm[2] });
      } else {
        throw new Error(`trecho não suportado: "${resto}" em "${seletor}"`);
      }
      resto = resto.slice(mm[0].length);
    }
    if (!p.tag && !p.id && p.classes.length === 0 && p.atributos.length === 0) {
      throw new Error(`parte vazia em "${seletor}"`);
    }
    return p;
  });
}

function casaParte(no: No, p: ParteSeletor): boolean {
  if (p.tag && no.tag !== p.tag) return false;
  if (p.id && no.atributos.id !== p.id) return false;
  const classes = (no.atributos.class ?? "").split(/\s+/);
  for (const c of p.classes) if (!classes.includes(c)) return false;
  for (const a of p.atributos) {
    if (!(a.nome in no.atributos)) return false;
    if (a.valor !== undefined && no.atributos[a.nome] !== a.valor) return false;
  }
  return true;
}

export function buscar(raiz: No, seletor: string): No[] {
  const partes = analisarSeletor(seletor);
  let atuais: No[] = [raiz];
  for (const parte of partes) {
    const achados: No[] = [];
    const varrer = (no: No) => {
      for (const f of no.filhos) {
        if (casaParte(f, parte)) achados.push(f);
        varrer(f);
      }
    };
    for (const base of atuais) varrer(base);
    atuais = achados;
  }
  return atuais;
}

// ---------- simulação ----------

function interpolar(texto: string, variaveis: Record<string, string>): string {
  return texto.replace(/\{\{(\w+)\}\}/g, (_todo, nome: string) => {
    if (!(nome in variaveis)) throw new Error(`variável {{${nome}}} ainda não foi extraída`);
    return variaveis[nome];
  });
}

function descrever(passo: Passo): string {
  switch (passo.tipo) {
    case "visitar": return `visitar ${passo.url}`;
    case "clicar": return `clicar em ${passo.seletor}`;
    case "preencher": return `preencher ${passo.seletor}`;
    case "extrair": return `extrair ${passo.seletor} → {{${passo.variavel}}}`;
    case "esperar": return `esperar ${passo.ms} ms`;
    case "verificar": return `verificar texto "${passo.texto}"`;
    case "pressionar": return `pressionar ${passo.tecla}`;
  }
}

export function simular(plano: Plano, html: string): ResultadoSimulacao {
  const dom = analisarHtml(html);
  const variaveis: Record<string, string> = {};
  const registros: RegistroPasso[] = [];
  let parou = false;
  plano.passos.forEach((passo, i) => {
    const base: RegistroPasso = {
      indice: i + 1, tipo: passo.tipo, descricao: descrever(passo),
      estado: "ok", detalhe: "", duracaoMs: DURACAO_BASE[passo.tipo],
    };
    if (parou) {
      registros.push({ ...base, estado: "ignorado", detalhe: "robô parou num erro anterior", duracaoMs: 0 });
      return;
    }
    try {
      switch (passo.tipo) {
        case "visitar":
          base.detalhe = "simulação local: nenhuma navegação real";
          break;
        case "clicar": {
          const els = buscar(dom, passo.seletor!);
          if (els.length === 0) throw new Error(`seletor não encontrado: ${passo.seletor}`);
          base.detalhe = `clicaria em <${els[0].tag}> "${textoDoNo(els[0]).slice(0, 40)}" (${els.length} correspondente${els.length > 1 ? "s" : ""})`;
          break;
        }
        case "preencher": {
          const els = buscar(dom, passo.seletor!);
          if (els.length === 0) throw new Error(`seletor não encontrado: ${passo.seletor}`);
          const valor = interpolar(passo.valor!, variaveis);
          const sigiloso = passo.segredo === true || els[0].atributos.type === "password";
          els[0].atributos.value = valor;
          base.detalhe = sigiloso
            ? `valor sigiloso ${mascarar(valor)} (nunca exibido inteiro)`
            : `valor "${valor}"`;
          break;
        }
        case "extrair": {
          const els = buscar(dom, passo.seletor!);
          if (els.length === 0) throw new Error(`seletor não encontrado: ${passo.seletor}`);
          const valor = els[0].atributos.value !== undefined && els[0].tag === "input"
            ? els[0].atributos.value
            : textoDoNo(els[0]);
          variaveis[passo.variavel!] = valor;
          base.detalhe = `{{${passo.variavel}}} = "${valor}"`;
          break;
        }
        case "esperar":
          base.duracaoMs = passo.ms ?? 0;
          base.detalhe = "pausa programada";
          break;
        case "verificar": {
          const esperado = interpolar(passo.texto!, variaveis);
          // Texto visível inclui valores de campos (o que o olho vê).
          const valores = buscar(dom, "input").map((e) => e.atributos.value ?? "").join(" ");
          const pagina = textoDoNo(dom) + " " + valores;
          if (!pagina.includes(esperado)) throw new Error(`texto não encontrado na página: "${esperado}"`);
          base.detalhe = "texto presente ✓";
          break;
        }
        case "pressionar":
          base.detalhe = `tecla ${passo.tecla} no elemento focado`;
          break;
      }
    } catch (e) {
      base.estado = "erro";
      base.detalhe = (e as Error).message;
      parou = true;
    }
    registros.push(base);
  });
  const ok = registros.filter((r) => r.estado === "ok").length;
  const erros = registros.filter((r) => r.estado === "erro").length;
  const duracao = registros.reduce((s, r) => s + r.duracaoMs, 0);
  const manual = plano.passos.length * MANUAL_POR_PASSO_MS;
  return {
    nome: plano.nome, simulacao: true,
    totalPassos: plano.passos.length, ok, erros,
    ignorados: registros.length - ok - erros,
    duracaoEstimadaMs: duracao, duracaoManualMs: manual,
    economiaMs: manual - duracao, variaveis, registros,
  };
}

// ---------- exportar script para o navegador do usuário ----------

export function exportarScript(plano: Plano): string {
  const linhas: string[] = [
    `// ARA 621 · RPA Pessoal — robô "${plano.nome}"`,
    "// Cole no console (F12) da página que VOCÊ abriu. Nada é enviado a",
    "// servidor algum: roda só nesta aba, sob os seus olhos.",
    "(async () => {",
    "  const espera = ms => new Promise(r => setTimeout(r, ms));",
    "  const vars = {};",
    "  const el = s => { const e = document.querySelector(s);",
    "    if (!e) throw new Error('seletor não encontrado: ' + s); return e; };",
  ];
  for (const passo of plano.passos) {
    switch (passo.tipo) {
      case "visitar":
        linhas.push(`  // visitar: abra você mesmo ${passo.url} antes de rodar (o script não navega)`);
        break;
      case "clicar":
        linhas.push(`  el(${JSON.stringify(passo.seletor)}).click(); await espera(350);`);
        break;
      case "preencher": {
        const sigiloso = passo.segredo === true;
        const valor = sigiloso
          ? `prompt(${JSON.stringify("Valor sigiloso para " + passo.seletor + " (não fica gravado):")})`
          : JSON.stringify(passo.valor).replace(/\{\{(\w+)\}\}/g, '" + vars.$1 + "');
        linhas.push(`  { const e = el(${JSON.stringify(passo.seletor)}); e.focus(); e.value = ${valor};`);
        linhas.push(`    e.dispatchEvent(new Event("input", { bubbles: true })); await espera(500); }`);
        break;
      }
      case "extrair":
        linhas.push(`  vars.${passo.variavel} = (el(${JSON.stringify(passo.seletor)}).value ?? el(${JSON.stringify(passo.seletor)}).textContent).trim();`);
        break;
      case "esperar":
        linhas.push(`  await espera(${passo.ms ?? 0});`);
        break;
      case "verificar": {
        const texto = JSON.stringify(passo.texto).replace(/\{\{(\w+)\}\}/g, '" + vars.$1 + "');
        linhas.push(`  if (!document.body.innerText.includes(${texto})) throw new Error("verificação falhou: " + ${texto});`);
        break;
      }
      case "pressionar":
        linhas.push(`  document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(passo.tecla)}, bubbles: true })); await espera(250);`);
        break;
    }
  }
  linhas.push("  console.log('ARA 621: robô terminou', vars);", "})();", "");
  return linhas.join("\n");
}

export function formatarResultado(r: ResultadoSimulacao): string {
  const linhas = [
    `Robô "${r.nome}" — SIMULAÇÃO LOCAL (nenhuma navegação real)`,
    `Passos: ${r.totalPassos} · ok ${r.ok} · erros ${r.erros} · ignorados ${r.ignorados}`,
    `Tempo estimado do robô: ${(r.duracaoEstimadaMs / 1000).toFixed(2)}s · manual ~${(r.duracaoManualMs / 1000).toFixed(0)}s · economia ~${(r.economiaMs / 1000).toFixed(1)}s por execução`,
    "",
  ];
  for (const reg of r.registros) {
    const marca = reg.estado === "ok" ? "✓" : reg.estado === "erro" ? "✗" : "–";
    linhas.push(`  ${marca} ${String(reg.indice).padStart(2, "0")}. ${reg.descricao} — ${reg.detalhe} (${reg.duracaoMs} ms)`);
  }
  const vars = Object.entries(r.variaveis);
  if (vars.length > 0) {
    linhas.push("", "Variáveis extraídas:");
    for (const [k, v] of vars) linhas.push(`  {{${k}}} = "${v}"`);
  }
  return linhas.join("\n") + "\n";
}
