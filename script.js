// Modo escuro: troca o tema e lembra a escolha no navegador
const botao = document.querySelector("#tema");
const sistemaEscuro = window.matchMedia("(prefers-color-scheme: dark)");

function estaEscuro() {
  const escolha = localStorage.getItem("tema");
  return escolha ? escolha === "dark" : sistemaEscuro.matches;
}

function atualizarTexto() {
  botao.textContent = estaEscuro() ? "Modo claro" : "Modo escuro";
}

botao.addEventListener("click", () => {
  const novo = estaEscuro() ? "light" : "dark";
  localStorage.setItem("tema", novo);
  document.documentElement.style.colorScheme = novo;
  atualizarTexto();
});

sistemaEscuro.addEventListener("change", atualizarTexto);
atualizarTexto();
