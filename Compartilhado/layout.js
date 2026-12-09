// =========================================================
// LAYOUT COMPARTILHADO — LinkOn Chatbot
// Usado por todas as telas internas: modo claro/escuro e
// menu lateral no celular.
// =========================================================


// ---------------------------------------------------------
// 1. MODO CLARO / MODO ESCURO
// O tema fica no atributo data-theme da tag <html>; o layout.css
// troca as cores conforme ele. A escolha é guardada no localStorage
// para continuar igual na próxima vez que a página abrir.
// ---------------------------------------------------------
const themeToggle = document.getElementById("theme-toggle");
const themeLabel  = document.getElementById("theme-label");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  // O texto do botão diz para qual modo ele vai mudar
  themeLabel.textContent = theme === "dark" ? "Modo claro" : "Modo escuro";
}

// Lê a escolha salva. O try/catch evita erro se o navegador bloquear o localStorage.
function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // sem localStorage, o tema só não fica salvo
  }
}

// Na primeira visita, segue o tema do sistema (Windows/celular)
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
applyTheme(getSavedTheme() || (prefersDark ? "dark" : "light"));

themeToggle.addEventListener("click", () => {
  const newTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  saveTheme(newTheme);
});


// ---------------------------------------------------------
// 2. MENU LATERAL
// No computador: o botão "Recolher menu", na parte de baixo do
// próprio menu, deixa o menu só com os ícones ou expande de novo.
// A escolha é guardada no localStorage para continuar igual quando
// a página recarregar.
// No celular: o menu fica escondido; o botão ☰ da barra do topo
// abre, e clicar fora (no fundo escuro) fecha.
// ---------------------------------------------------------
const sidebar       = document.getElementById("sidebar");
const overlay       = document.getElementById("overlay");
const menuToggle    = document.getElementById("menu-toggle");    // ☰ do topo (celular)
const sidebarToggle = document.getElementById("sidebar-toggle"); // embaixo do menu (computador)

// Mesmo limite do @media (max-width: 860px) do layout.css
const mobileQuery = window.matchMedia("(max-width: 860px)");

// --- Celular: menu por cima da tela ---
function setMenuOpen(isOpen) {
  sidebar.classList.toggle("open", isOpen);
  overlay.classList.toggle("open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
}

// --- Computador: menu recolhido ou expandido ---
function setMenuCollapsed(isCollapsed) {
  document.documentElement.classList.toggle("sidebar-collapsed", isCollapsed);
  const label = isCollapsed ? "Expandir menu" : "Recolher menu";
  sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
  sidebarToggle.setAttribute("aria-label", label);
  sidebarToggle.title = label; // nome ao passar o mouse, já que recolhido só fica a seta
}

function getSavedCollapsed() {
  try {
    return localStorage.getItem("sidebarCollapsed") === "true";
  } catch {
    return false;
  }
}

function saveCollapsed(isCollapsed) {
  try {
    localStorage.setItem("sidebarCollapsed", String(isCollapsed));
  } catch {
    // sem localStorage, a escolha só não fica salva
  }
}

// Ao abrir a página, o menu volta como estava da última vez
setMenuOpen(false);
setMenuCollapsed(getSavedCollapsed());

menuToggle.addEventListener("click", () => setMenuOpen(true));
overlay.addEventListener("click", () => setMenuOpen(false));

sidebarToggle.addEventListener("click", () => {
  // Liga a animação só agora, para não animar ao recarregar a página
  document.documentElement.classList.add("sidebar-animate");
  const isCollapsed = !document.documentElement.classList.contains("sidebar-collapsed");
  setMenuCollapsed(isCollapsed);
  saveCollapsed(isCollapsed);
});

// Se a janela passar de tamanho de celular para computador,
// fecha o menu que estava aberto por cima da tela
mobileQuery.addEventListener("change", () => setMenuOpen(false));

// A tecla Esc também fecha o menu (no celular)
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileQuery.matches) setMenuOpen(false);
});
