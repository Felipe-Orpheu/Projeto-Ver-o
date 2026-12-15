// =========================================================
// LAYOUT COMPARTILHADO — LinkOn Chatbot
// Usado por todas as telas internas: modo claro/escuro,
// menu lateral e foto/conta do usuário no fim do menu.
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

// Tema salvo; na primeira visita, segue o tema do sistema (Windows/celular)
function savedTheme() {
  return store.get("theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}
applyTheme(savedTheme());

themeToggle.addEventListener("click", () => {
  const newTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  store.set("theme", newTheme);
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

const savedCollapsed = () => store.get("sidebarCollapsed") === "true";

// Ao abrir a página, o menu volta como estava da última vez
setMenuOpen(false);
setMenuCollapsed(savedCollapsed());

menuToggle.addEventListener("click", () => setMenuOpen(true));
overlay.addEventListener("click", () => setMenuOpen(false));

sidebarToggle.addEventListener("click", () => {
  // Liga a animação só agora, para não animar ao recarregar a página
  document.documentElement.classList.add("sidebar-animate");
  const isCollapsed = !document.documentElement.classList.contains("sidebar-collapsed");
  setMenuCollapsed(isCollapsed);
  store.set("sidebarCollapsed", String(isCollapsed));
});

// Se a janela passar de tamanho de celular para computador,
// fecha o menu que estava aberto por cima da tela
mobileQuery.addEventListener("change", () => setMenuOpen(false));

// A tecla Esc também fecha o menu (no celular)
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileQuery.matches) setMenuOpen(false);
});


// ---------------------------------------------------------
// 3. USUÁRIO DA PLATAFORMA (foto no fim do menu lateral)
// Clicar na foto abre uma caixinha ao lado, com o nome, o e-mail,
// "Alterar foto" e "Sair". Quem entrou fica guardado pela tela de
// login em "contaLogada"; a foto fica guardada no navegador, por
// e-mail, em "fotoUsuario:<e-mail>" (até o sistema ter servidor).
// ---------------------------------------------------------
const userButton     = document.getElementById("user-button");
const userMenu       = document.getElementById("user-menu");
const userPhotoInput = document.getElementById("user-photo-input");
const userPhotoError = document.getElementById("user-photo-error");

const USER_PHOTO_SIZE   = 160; // a foto é diminuída para 160x160
const USER_PHOTO_MAX_MB = 5;

function getLoggedUser() {
  const saved = store.getJSON("contaLogada");
  return saved && saved.email ? saved : { name: "Usuário", email: "" }; // sem passar pelo login
}

function photoKey(user) {
  return "fotoUsuario:" + (user.email || "sem-login");
}


// Mostra a foto (ou a inicial do nome) em todos os círculos da conta
function renderUser() {
  const user  = getLoggedUser();
  const photo = store.get(photoKey(user)) || "";
  const initial = (user.name.trim()[0] || "U").toUpperCase();

  document.querySelectorAll(".user-avatar").forEach((avatar) => {
    const image = avatar.querySelector("img");
    image.hidden = !photo;
    if (photo) image.src = photo;
    avatar.querySelector(".user-initial").hidden = Boolean(photo);
    avatar.querySelector(".user-initial").textContent = initial;
  });
  document.getElementById("user-button-name").textContent = user.name;
  document.getElementById("user-menu-name").textContent = user.name;
  document.getElementById("user-menu-email").textContent = user.email;
}

// Coloca a caixinha ao lado do botão, alinhada pela parte de baixo
function placeUserMenu() {
  const rect = userButton.getBoundingClientRect();
  userMenu.style.left   = `${rect.right + 8}px`;
  userMenu.style.bottom = `${window.innerHeight - rect.bottom}px`;
}

function setUserMenuOpen(isOpen) {
  userMenu.hidden = !isOpen;
  userButton.classList.toggle("open", isOpen);
  userButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    userPhotoError.hidden = true;
    placeUserMenu();
  }
}

// Lê a imagem, corta um quadrado no meio e diminui (fica leve no navegador)
function resizeUserPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = USER_PHOTO_SIZE;
      canvas.getContext("2d").drawImage(
        image,
        (image.width - side) / 2, (image.height - side) / 2, side, side, // pedaço do meio
        0, 0, USER_PHOTO_SIZE, USER_PHOTO_SIZE
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("imagem inválida"));
    };
    image.src = url;
  });
}

function showPhotoError(text) {
  userPhotoError.textContent = text;
  userPhotoError.hidden = false;
}

// Sair: esquece quem entrou e volta para a tela de login.
function logout(event) {
  if (event) event.preventDefault();
  store.remove("contaLogada");
  window.location.href = "../Login/index.html";
}

if (userButton && userMenu) {
  renderUser();

  userButton.addEventListener("click", () => setUserMenuOpen(userMenu.hidden));

  document.getElementById("user-photo-change").addEventListener("click", () => userPhotoInput.click());

  userPhotoInput.addEventListener("change", async () => {
    const file = userPhotoInput.files[0];
    userPhotoInput.value = ""; // deixa escolher o mesmo arquivo de novo depois
    if (!file) return;

    if (!file.type.startsWith("image/")) return showPhotoError("Escolha um arquivo de imagem.");
    if (file.size > USER_PHOTO_MAX_MB * 1024 * 1024) return showPhotoError(`A imagem deve ter até ${USER_PHOTO_MAX_MB} MB.`);

    try {
      const photo = await resizeUserPhoto(file);
      if (!store.set(photoKey(getLoggedUser()), photo)) throw new Error("sem espaço");
      renderUser();
      setUserMenuOpen(false);
    } catch {
      showPhotoError("Não foi possível usar esta imagem.");
    }
  });

  document.getElementById("user-logout").addEventListener("click", logout);

  // Clicar fora fecha a caixinha
  document.addEventListener("click", (event) => {
    if (!userMenu.hidden && !event.target.closest("#user-menu, #user-button")) setUserMenuOpen(false);
  });

  // Esc fecha e volta para o botão da foto
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !userMenu.hidden) {
      setUserMenuOpen(false);
      userButton.focus();
    }
  });

  // Se a janela mudar de tamanho ou o menu recolher, a caixinha acompanha o botão
  window.addEventListener("resize", () => { if (!userMenu.hidden) placeUserMenu(); });
  sidebarToggle.addEventListener("click", () => setUserMenuOpen(false));
  overlay.addEventListener("click", () => setUserMenuOpen(false));
}


// ---------------------------------------------------------
// 4. TROCA DE TELA RÁPIDA
// Ao passar o mouse (ou encostar o dedo) num link do menu, o
// navegador já prepara a próxima tela em segundo plano; ao clicar,
// ela aparece na hora, sem piscar. Só funciona no Chrome/Edge com
// o site aberto por um servidor; nos outros casos é ignorado.
// ---------------------------------------------------------
if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
  const rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prerender: [{
      source: "document",
      where: { selector_matches: ".nav a[href], .user-menu a[href]" },
      eagerness: "moderate",
    }],
  });
  document.head.append(rules);
}

// Uma tela preparada antes (ou que voltou pelo botão "Voltar") pode
// estar com o tema, o menu ou a foto de antes: atualiza ao aparecer.
function refreshSharedLayout() {
  applyTheme(savedTheme());
  setMenuCollapsed(savedCollapsed());
  setMenuOpen(false);
  if (userButton && userMenu) {
    renderUser();
    setUserMenuOpen(false);
  }
}
document.addEventListener("prerenderingchange", refreshSharedLayout);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshSharedLayout();
});
