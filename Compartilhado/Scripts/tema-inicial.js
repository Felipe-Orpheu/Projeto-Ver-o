// =========================================================
// TEMA INICIAL — LinkOn Chatbot
// Aplica o modo escuro e o menu recolhido ANTES de a tela
// aparecer. Sem isso, a página abre branca e só depois escurece
// (o "pisca branco" ao trocar de tela).
// Precisa ficar no <head>, antes do CSS, em todas as telas internas:
//   <script src="../../Compartilhado/Scripts/tema-inicial.js"></script>
// O layout.js continua cuidando do botão de tema e do menu.
// =========================================================

(function () {
  const root = document.documentElement;
  let theme = null;
  let collapsed = false;
  try {
    theme = localStorage.getItem("theme");
    collapsed = localStorage.getItem("sidebarCollapsed") === "true";
  } catch {
    // sem localStorage: segue o tema do sistema
  }
  if (!theme) theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.dataset.theme = theme;
  if (collapsed) root.classList.add("sidebar-collapsed");
})();
