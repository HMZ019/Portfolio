// =========================================================================
// 1. Modo escuro / claro
// =========================================================================
const botaoTema = document.querySelector("#tema");
const sistemaEscuro = window.matchMedia("(prefers-color-scheme: dark)");
const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

function estaEscuro() {
  const escolha = localStorage.getItem("tema");
  return escolha ? escolha === "dark" : sistemaEscuro.matches;
}

function atualizarTextoTema() {
  botaoTema.textContent = estaEscuro() ? "Modo claro" : "Modo escuro";
}

function alternarTema() {
  const novo = estaEscuro() ? "light" : "dark";
  localStorage.setItem("tema", novo);
  document.documentElement.style.colorScheme = novo;
  atualizarTextoTema();
  return novo === "dark" ? "escuro" : "claro";
}

botaoTema.addEventListener("click", alternarTema);
sistemaEscuro.addEventListener("change", atualizarTextoTema);
atualizarTextoTema();

// =========================================================================
// 2. Simulador de Braço Robótico 2D (Cinemática Inversa)
// =========================================================================
const BASE_X = 180;
const BASE_Y = 152;
const L1 = 62;
const L2 = 50;

const secaoInicio = document.querySelector("#inicio");
const svgBraco = document.querySelector("#svg-braco");
const elo1 = document.querySelector("#elo1");
const elo2 = document.querySelector("#elo2");
const juntaCotovelo = document.querySelector("#junta-cotovelo");
const juntaCotoveloMiolo = document.querySelector("#junta-cotovelo-miolo");
const garra = document.querySelector("#garra");
const alvoBraco = document.querySelector("#alvo-braco");
const valT1 = document.querySelector("#val-t1");
const valT2 = document.querySelector("#val-t2");
const valXY = document.querySelector("#val-xy");
const ikX = document.querySelector("#ik-x");
const ikY = document.querySelector("#ik-y");
const ikT1 = document.querySelector("#ik-t1");
const ikT2 = document.querySelector("#ik-t2");
const btnDemoBraco = document.querySelector("#btn-demo-braco");
const devBracoStatus = document.querySelector("#dev-braco-status");

let alvoT1 = 1.70236;
let alvoT2 = -1.42824;
let atualT1 = alvoT1;
let atualT2 = alvoT2;
let alvoClampX = 220;
let alvoClampY = 77;
let animacaoBracoId = null;
let emCiclo = false;
let timersCiclo = [];

function clamp(valor, min, max) {
  return Math.max(min, Math.min(max, valor));
}

// Calcula os ângulos (radianos) para atingir (alvoX, alvoY) no espaço do SVG
function calcularIK(alvoX, alvoY) {
  const dxBruto = alvoX - BASE_X;
  const dyBruto = Math.max(8, BASE_Y - alvoY);
  const dBruto = Math.hypot(dxBruto, dyBruto);
  const dMin = Math.abs(L1 - L2) + 4;
  const dMax = L1 + L2 - 1;
  const d = clamp(dBruto, dMin, dMax);

  const dx = dBruto > 0 ? (dxBruto * d) / dBruto : 0;
  const dy = dBruto > 0 ? (dyBruto * d) / dBruto : d;

  const cosT2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
  // Mantém o cotovelo sempre acima da bancada nos dois lados da base
  const sinal = dx >= 0 ? -1 : 1;
  const t2 = sinal * Math.acos(cosT2);
  const t1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));

  return {
    t1,
    t2,
    x: Math.round(dx),
    y: Math.round(dy),
    alvoClampX: BASE_X + dx,
    alvoClampY: BASE_Y - dy,
  };
}

// Cinemática direta para posicionar os elos e a garra a partir dos ângulos
function calcularFK(t1, t2) {
  const ex = BASE_X + L1 * Math.cos(t1);
  const ey = BASE_Y - L1 * Math.sin(t1);
  const px = ex + L2 * Math.cos(t1 + t2);
  const py = ey - L2 * Math.sin(t1 + t2);
  return { ex, ey, px, py };
}

function renderizarBraco() {
  const { ex, ey, px, py } = calcularFK(atualT1, atualT2);
  const anguloGarra = -((atualT1 + atualT2) * 180) / Math.PI;

  elo1.setAttribute("x2", ex.toFixed(1));
  elo1.setAttribute("y2", ey.toFixed(1));

  elo2.setAttribute("x1", ex.toFixed(1));
  elo2.setAttribute("y1", ey.toFixed(1));
  elo2.setAttribute("x2", px.toFixed(1));
  elo2.setAttribute("y2", py.toFixed(1));

  juntaCotovelo.setAttribute("cx", ex.toFixed(1));
  juntaCotovelo.setAttribute("cy", ey.toFixed(1));
  juntaCotoveloMiolo.setAttribute("cx", ex.toFixed(1));
  juntaCotoveloMiolo.setAttribute("cy", ey.toFixed(1));

  garra.setAttribute("transform", `translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${anguloGarra.toFixed(1)})`);
  alvoBraco.setAttribute("transform", `translate(${alvoClampX.toFixed(1)}, ${alvoClampY.toFixed(1)})`);

  const deg1 = (atualT1 * 180) / Math.PI;
  const deg2 = (atualT2 * 180) / Math.PI;
  const coordX = Math.round(px - BASE_X);
  const coordY = Math.round(BASE_Y - py);

  valT1.textContent = `${Math.round(deg1)}°`;
  valT2.textContent = `${Math.round(deg2)}°`;
  valXY.textContent = `X: ${coordX} Y: ${coordY}`;

  if (ikX && ikY && ikT1 && ikT2) {
    ikX.textContent = String(Math.round(alvoClampX - BASE_X));
    ikY.textContent = String(Math.round(BASE_Y - alvoClampY));
    ikT1.textContent = deg1.toFixed(1);
    ikT2.textContent = deg2.toFixed(1);
  }
}

function animarBraco() {
  const dif1 = alvoT1 - atualT1;
  const dif2 = alvoT2 - atualT2;

  if (movimentoReduzido.matches || (Math.abs(dif1) < 0.002 && Math.abs(dif2) < 0.002)) {
    atualT1 = alvoT1;
    atualT2 = alvoT2;
    renderizarBraco();
    animacaoBracoId = null;
    return;
  }

  atualT1 += dif1 * 0.16;
  atualT2 += dif2 * 0.16;
  renderizarBraco();
  animacaoBracoId = requestAnimationFrame(animarBraco);
}

function moverBracoPara(svgX, svgY) {
  const resultado = calcularIK(svgX, svgY);
  alvoT1 = resultado.t1;
  alvoT2 = resultado.t2;
  alvoClampX = resultado.alvoClampX;
  alvoClampY = resultado.alvoClampY;

  if (!animacaoBracoId) {
    animacaoBracoId = requestAnimationFrame(animarBraco);
  }
}

function cancelarCicloDemo() {
  timersCiclo.forEach((id) => clearTimeout(id));
  timersCiclo = [];
  emCiclo = false;
  garra.classList.remove("garra-fechada");
  if (devBracoStatus) devBracoStatus.textContent = "operacional";
  if (btnDemoBraco) btnDemoBraco.textContent = "Demonstrar ciclo";
}

function executarCicloDemo() {
  cancelarCicloDemo();
  emCiclo = true;
  if (devBracoStatus) devBracoStatus.textContent = "em ciclo";
  if (btnDemoBraco) btnDemoBraco.textContent = "Executando...";

  const etapas = [
    { x: 258, y: 132, fechar: true, atraso: 0 },
    { x: 245, y: 66, fechar: true, atraso: 550 },
    { x: 112, y: 66, fechar: true, atraso: 1150 },
    { x: 102, y: 132, fechar: false, atraso: 1750 },
    { x: 220, y: 77, fechar: false, atraso: 2350 },
  ];

  etapas.forEach((etapa, indice) => {
    const id = setTimeout(() => {
      garra.classList.toggle("garra-fechada", etapa.fechar);
      moverBracoPara(etapa.x, etapa.y);

      if (indice === etapas.length - 1) {
        const fimId = setTimeout(() => {
          emCiclo = false;
          if (devBracoStatus) devBracoStatus.textContent = "operacional";
          if (btnDemoBraco) btnDemoBraco.textContent = "Demonstrar ciclo";
        }, 450);
        timersCiclo.push(fimId);
      }
    }, etapa.atraso);
    timersCiclo.push(id);
  });
}

if (svgBraco && secaoInicio) {
  const converterPonteiroParaSVG = (evento) => {
    const rect = svgBraco.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((evento.clientX - rect.left) / rect.width) * 360,
      y: ((evento.clientY - rect.top) / rect.height) * 175,
    };
  };

  secaoInicio.addEventListener("pointermove", (evento) => {
    if (emCiclo || evento.pointerType === "touch") return;
    if (evento.target.closest(".editor-barra, .editor-painel, .visor-topo")) return;
    const ponto = converterPonteiroParaSVG(evento);
    if (ponto) moverBracoPara(ponto.x, ponto.y);
  });

  svgBraco.addEventListener("click", (evento) => {
    cancelarCicloDemo();
    const ponto = converterPonteiroParaSVG(evento);
    if (ponto) {
      garra.classList.toggle("garra-fechada");
      moverBracoPara(ponto.x, ponto.y);
    }
  });

  btnDemoBraco?.addEventListener("click", executarCicloDemo);
  renderizarBraco();
}

// =========================================================================
// 3. Abas da IDE e Terminal Interativo
// =========================================================================
const abas = Array.from(document.querySelectorAll(".aba"));
const paineis = Array.from(document.querySelectorAll(".editor-painel"));
const terminalSaida = document.querySelector("#terminal-saida");
const terminalForm = document.querySelector("#terminal-form");
const terminalInput = document.querySelector("#terminal-input");
const chipsCmd = document.querySelectorAll(".chip-cmd");

function ativarAba(nomeAba, focarInput = false) {
  abas.forEach((aba) => {
    const ativa = aba.dataset.aba === nomeAba;
    aba.classList.toggle("ativa", ativa);
    aba.setAttribute("aria-selected", String(ativa));
  });

  paineis.forEach((painel) => {
    painel.hidden = painel.id !== `painel-${nomeAba}`;
  });

  if (nomeAba === "terminal" && focarInput && terminalInput) {
    terminalInput.focus();
  }
}

abas.forEach((aba, indice) => {
  aba.addEventListener("click", () => ativarAba(aba.dataset.aba, aba.dataset.aba === "terminal"));

  aba.addEventListener("keydown", (evento) => {
    if (evento.key !== "ArrowRight" && evento.key !== "ArrowLeft") return;
    evento.preventDefault();
    const proximo = evento.key === "ArrowRight"
      ? (indice + 1) % abas.length
      : (indice - 1 + abas.length) % abas.length;
    abas[proximo].focus();
    ativarAba(abas[proximo].dataset.aba);
  });
});

function adicionarLinhaTerminal(montarConteudo) {
  if (!terminalSaida) return;
  const linha = document.createElement("p");
  linha.className = "term-linha";
  montarConteudo(linha);
  terminalSaida.appendChild(linha);
  terminalSaida.scrollTop = terminalSaida.scrollHeight;
}

function adicionarTextoSimples(prefixoClasse, prefixoTexto, mensagem) {
  adicionarLinhaTerminal((linha) => {
    if (prefixoTexto) {
      const span = document.createElement("span");
      span.className = prefixoClasse;
      span.textContent = prefixoTexto;
      linha.appendChild(span);
    }
    linha.appendChild(document.createTextNode(mensagem));
  });
}

function adicionarLinksTerminal(itens) {
  adicionarLinhaTerminal((linha) => {
    itens.forEach((item, indice) => {
      if (indice > 0) linha.appendChild(document.createTextNode(" · "));
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.rotulo;
      if (item.href.startsWith("http")) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      linha.appendChild(link);
    });
  });
}

function executarComando(textoBruto) {
  const comando = textoBruto.trim().toLowerCase();
  if (!comando) return;

  if (comando === "clear" || comando === "limpar") {
    if (terminalSaida) terminalSaida.innerHTML = "";
    adicionarTextoSimples("term-ok", "terminal limpo. ", "Digite help para listar comandos.");
    return;
  }

  adicionarTextoSimples("term-cmd", "humberto@manaus:~$ ", textoBruto.trim());

  switch (comando) {
    case "help":
    case "ajuda":
      adicionarTextoSimples("term-ok", "comandos: ", "sobre · projetos · braco · skills · contato · tema · limpar");
      break;
    case "sobre":
      adicionarTextoSimples(
        "term-ok",
        "Humberto Menezes: ",
        "18 anos, Manaus (AM). Técnico em Mecatrônica em formação como programador."
      );
      break;
    case "projetos":
      adicionarTextoSimples("term-ok", "5 publicados + 1 em breve:", "");
      adicionarLinksTerminal([
        { rotulo: "GeoNexus", href: "https://geonexus-theta.vercel.app/" },
        { rotulo: "CAL+", href: "https://cal-plus-six.vercel.app/" },
        { rotulo: "Portfólio", href: "https://portfolio-gamma-lake-50.vercel.app/" },
        { rotulo: "Zefirum", href: "https://zefirum.vercel.app/" },
        { rotulo: "Flashcards IA", href: "https://flashcards-quiz-ia.vercel.app/" },
      ]);
      break;
    case "skills":
    case "ferramentas":
      adicionarTextoSimples(
        "term-ok",
        "stack: ",
        "HTML, CSS, JavaScript, React, TypeScript, Python/FastAPI, Git/GitHub, Claude, Antigravity."
      );
      break;
    case "braco":
    case "braço":
      executarCicloDemo();
      adicionarTextoSimples(
        "term-ok",
        "ciclo iniciado: ",
        `pick-and-place em 4 pontos (atual ${valXY?.textContent || ""}).`
      );
      break;
    case "contato":
      adicionarLinksTerminal([
        { rotulo: "GitHub", href: "https://github.com/HMZ019" },
        { rotulo: "LinkedIn", href: "https://www.linkedin.com/in/humberto-menezes" },
        { rotulo: "Gmail", href: "mailto:Humbertomenezes2008@gmail.com" },
      ]);
      break;
    case "tema": {
      const novoModo = alternarTema();
      adicionarTextoSimples("term-ok", "tema: ", `modo ${novoModo} ativado.`);
      break;
    }
    default:
      adicionarTextoSimples(
        "term-cmd",
        "erro: ",
        `comando "${textoBruto.trim()}" não encontrado. Digite help.`
      );
  }
}

terminalForm?.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!terminalInput) return;
  executarComando(terminalInput.value);
  terminalInput.value = "";
});

chipsCmd.forEach((chip) => {
  chip.addEventListener("click", () => {
    ativarAba("terminal", true);
    executarComando(chip.dataset.cmd || "");
  });
});

// =========================================================================
// 4. Trilha de Circuito PCB, Scroll Reveal e Spotlight nos Cards
// =========================================================================
const secoesPCB = Array.from(document.querySelectorAll(".secao-pcb"));
const linksNav = Array.from(document.querySelectorAll("nav a[data-secao]"));
const elementosRevelar = Array.from(document.querySelectorAll(".revelar"));
const cardsProjeto = Array.from(document.querySelectorAll(".projeto"));

function atualizarCircuitoScroll() {
  const scrollMaximo = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progresso = clamp((window.scrollY / scrollMaximo) * 100, 0, 100);
  document.documentElement.style.setProperty("--progresso-scroll", `${progresso.toFixed(1)}%`);

  let indiceAtivo = 0;
  const linhaReferencia = window.innerHeight * 0.4;

  secoesPCB.forEach((secao, indice) => {
    const rect = secao.getBoundingClientRect();
    if (rect.top <= linhaReferencia) {
      indiceAtivo = indice;
    }
  });

  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8 && secoesPCB.length) {
    indiceAtivo = secoesPCB.length - 1;
  }

  secoesPCB.forEach((secao, indice) => {
    secao.classList.toggle("secao-ativa", indice === indiceAtivo);
    secao.classList.toggle("secao-passada", indice < indiceAtivo);
  });

  const idAtivo = secoesPCB[indiceAtivo]?.id;
  linksNav.forEach((link) => {
    link.classList.toggle("ativo", link.dataset.secao === idAtivo);
  });

  // Garante que blocos reveláveis já alcançados ou ultrapassados na rolagem fiquem visíveis
  elementosRevelar.forEach((elemento) => {
    if (!elemento.classList.contains("visivel") && elemento.getBoundingClientRect().top <= window.innerHeight * 0.96) {
      elemento.classList.add("visivel");
    }
  });
}

let scrollPendente = false;
function agendarAtualizacaoScroll() {
  if (scrollPendente) return;
  scrollPendente = true;
  requestAnimationFrame(() => {
    atualizarCircuitoScroll();
    scrollPendente = false;
  });
}

window.addEventListener("scroll", agendarAtualizacaoScroll, { passive: true });
window.addEventListener("resize", agendarAtualizacaoScroll, { passive: true });
atualizarCircuitoScroll();

// Revela blocos ao entrar na tela (ou imediatamente se já visíveis / sem suporte)
if ("IntersectionObserver" in window && !movimentoReduzido.matches) {
  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          observador.unobserve(entrada.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
  );

  elementosRevelar.forEach((elemento) => {
    if (elemento.getBoundingClientRect().top < window.innerHeight * 0.95) {
      elemento.classList.add("visivel");
    } else {
      observador.observe(elemento);
    }
  });
} else {
  elementosRevelar.forEach((elemento) => elemento.classList.add("visivel"));
}

// Spotlight que segue o mouse sobre cada card de projeto
cardsProjeto.forEach((card) => {
  card.addEventListener("pointermove", (evento) => {
    if (evento.pointerType === "touch") return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${evento.clientX - rect.left}px`);
    card.style.setProperty("--my", `${evento.clientY - rect.top}px`);
  });
});
