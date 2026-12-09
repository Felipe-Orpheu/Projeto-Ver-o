// =========================================================
// CONFIGURAÇÕES — LinkOn Chatbot
// Início com um botão para cada assunto (por enquanto só "Usuários").
// Na aba Usuários: lista, busca e janela para editar nome,
// e-mail, telefone e senha (com confirmação).
// Enquanto não há servidor, os usuários ficam guardados no
// navegador (localStorage) e a senha nova não é gravada.
// =========================================================


// ---------------------------------------------------------
// 1. INÍCIO DAS CONFIGURAÇÕES E ABAS
// O início mostra um botão para cada assunto (ex.: "Usuários").
// Clicar no botão abre a aba dele; "Configurações", no alto da aba,
// volta para o início. A aba aberta fica no endereço da página
// (?aba=usuarios), então o botão Voltar do navegador também funciona.
// ---------------------------------------------------------
const settingsHome   = document.getElementById("settings-home");
const settingsPanels = document.querySelectorAll(".tab-panel");

// name vazio = início das configurações
function showSettingsTab(name) {
  const panel = [...settingsPanels].find((item) => item.dataset.tab === name);
  settingsHome.hidden = Boolean(panel);
  settingsPanels.forEach((item) => { item.hidden = item !== panel; });
}

function openSettingsTab(name) {
  showSettingsTab(name);
  const url = new URL(location.href);
  if (name) url.searchParams.set("aba", name);
  else url.searchParams.delete("aba");
  history.pushState(null, "", url);
  window.scrollTo(0, 0);
}

// Botões do início e o "Configurações" de voltar (todos têm data-open)
document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => openSettingsTab(button.dataset.open));
});

// Botões Voltar/Avançar do navegador
window.addEventListener("popstate", () => {
  showSettingsTab(new URLSearchParams(location.search).get("aba"));
});


// ---------------------------------------------------------
// 2. USUÁRIOS GUARDADOS NO NAVEGADOR
// Sem nada salvo ainda, usa os exemplos de dados-exemplo.js.
// O try/catch evita erro se o navegador bloquear o localStorage.
// ---------------------------------------------------------
const USERS_KEY = "usuarios";

function loadUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    // sem localStorage ou dado estragado: usa os exemplos
  }
  return (window.exampleUsers || []).map((user) => ({ ...user }));
}

function saveUsers() {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  } catch {
    return false;
  }
}

let users = loadUsers();


// ---------------------------------------------------------
// 3. LISTA DE USUÁRIOS (com busca)
// ---------------------------------------------------------
const usersList  = document.getElementById("users-list");
const usersEmpty = document.getElementById("users-empty");
const userSearch = document.getElementById("user-search");

// Tira acentos e maiúsculas, para "joao" achar "João"
function normalizeText(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function renderUsers() {
  const query = normalizeText(userSearch.value.trim());
  const visible = users.filter((user) =>
    normalizeText(`${user.name} ${user.email} ${user.phone}`).includes(query));

  usersList.replaceChildren(...visible.map((user) => {
    const row = document.createElement("tr");

    // Nome com a bolinha da inicial
    const nameCell = document.createElement("td");
    nameCell.className = "name-cell";
    const nameBox = document.createElement("div");
    nameBox.className = "user-name";
    const initial = document.createElement("span");
    initial.className = "initial";
    initial.setAttribute("aria-hidden", "true");
    initial.textContent = (user.name.trim()[0] || "?").toUpperCase();
    nameBox.append(initial, user.name);
    nameCell.append(nameBox);

    const emailCell = document.createElement("td");
    emailCell.textContent = user.email;

    const phoneCell = document.createElement("td");
    phoneCell.textContent = user.phone || "—";
    if (!user.phone) phoneCell.className = "muted";

    const actionCell = document.createElement("td");
    actionCell.className = "actions-cell";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-small";
    editButton.textContent = "Editar";
    editButton.setAttribute("aria-label", `Editar ${user.name}`);
    editButton.addEventListener("click", () => openUserModal(user.id));
    actionCell.append(editButton);

    row.append(nameCell, emailCell, phoneCell, actionCell);
    return row;
  }));

  usersEmpty.hidden = visible.length > 0;
  usersEmpty.textContent = users.length ? "Nenhum usuário encontrado." : "Nenhum usuário cadastrado.";
}

userSearch.addEventListener("input", renderUsers);


// ---------------------------------------------------------
// 4. VALIDAÇÃO
// Cada função devolve um texto de erro, ou "" se estiver tudo certo.
// Cada campo tem um <small> com o id "<id-do-campo>-error".
// ---------------------------------------------------------
function validateName(name) {
  if (name === "") return "Informe o nome.";
  if (name.length < 2) return "O nome deve ter pelo menos 2 letras.";
  return "";
}

function validateEmail(email, userId) {
  if (email === "") return "Informe o e-mail.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Digite um e-mail válido.";
  const inUse = users.some((user) => user.id !== userId && user.email.toLowerCase() === email.toLowerCase());
  if (inUse) return "Este e-mail já é usado por outro usuário.";
  return "";
}

// Telefone é opcional; se preenchido, precisa ter DDD + número (10 a 13 dígitos)
function validatePhone(phone) {
  if (phone === "") return "";
  const digits = phone.replace(/\D/g, "").length;
  if (digits < 10 || digits > 13) return "Digite o telefone com DDD.";
  return "";
}

// Mesma regra da tela de login: pelo menos 6 caracteres.
// Os dois campos em branco = não troca a senha.
function validatePassword(password, confirm) {
  if (password === "" && confirm === "") return ["", ""];
  if (password.length < 6) return ["A senha deve ter pelo menos 6 caracteres.", ""];
  if (confirm === "") return ["", "Repita a nova senha."];
  if (confirm !== password) return ["", "As senhas não são iguais."];
  return ["", ""];
}

function showError(input, message) {
  document.getElementById(input.id + "-error").textContent = message;
  input.classList.toggle("invalid", Boolean(message));
}


// ---------------------------------------------------------
// 5. JANELA DE EDIÇÃO
// Duas abas: "Dados" e "Senha". Ao salvar com senha nova,
// aparece uma pergunta de confirmação antes de gravar.
// ---------------------------------------------------------
const modal          = document.getElementById("user-modal");
const userForm       = document.getElementById("user-form");
const nameInput      = document.getElementById("user-name");
const emailInput     = document.getElementById("user-email");
const phoneInput     = document.getElementById("user-phone");
const passwordInput  = document.getElementById("user-password");
const confirmInput   = document.getElementById("user-password-confirm");
const showPassword   = document.getElementById("show-password");
const modalTitle     = document.getElementById("modal-title");
const modalActions   = document.getElementById("modal-actions");
const confirmBox     = document.getElementById("confirm-box");
const confirmName    = document.getElementById("confirm-name");
const modalTabs      = document.querySelectorAll("[data-modal-tab].tab");
const modalPanels    = document.querySelectorAll(".modal-panel");
const allInputs      = [nameInput, emailInput, phoneInput, passwordInput, confirmInput];

let editingId = null;

function openModalTab(name) {
  modalTabs.forEach((tab) => {
    const isSelected = tab.dataset.modalTab === name;
    tab.classList.toggle("selected", isSelected);
    tab.setAttribute("aria-selected", String(isSelected));
  });
  modalPanels.forEach((panel) => { panel.hidden = panel.dataset.modalTab !== name; });
}

modalTabs.forEach((tab) => {
  tab.addEventListener("click", () => openModalTab(tab.dataset.modalTab));
});

function setConfirmVisible(isVisible) {
  confirmBox.hidden = !isVisible;
  modalActions.hidden = isVisible;
  allInputs.forEach((input) => { input.disabled = isVisible; });
}

function openUserModal(id) {
  const user = users.find((item) => item.id === id);
  if (!user) return;
  editingId = id;

  userForm.reset();
  allInputs.forEach((input) => showError(input, ""));
  setPasswordVisible(false);
  setConfirmVisible(false);

  modalTitle.textContent = `Editar ${user.name}`;
  nameInput.value  = user.name;
  emailInput.value = user.email;
  phoneInput.value = user.phone;

  openModalTab("dados");
  modal.showModal();
  nameInput.focus();
}

function closeUserModal() {
  modal.close();
  editingId = null;
}

document.getElementById("modal-close").addEventListener("click", closeUserModal);
document.getElementById("modal-cancel").addEventListener("click", closeUserModal);

// Clicar no fundo escuro, fora da janela, também fecha
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeUserModal();
});

// Apaga o erro assim que a pessoa volta a digitar
allInputs.forEach((input) => {
  input.addEventListener("input", () => showError(input, ""));
});

function setPasswordVisible(isVisible) {
  showPassword.checked = isVisible;
  passwordInput.type = confirmInput.type = isVisible ? "text" : "password";
}
showPassword.addEventListener("change", () => setPasswordVisible(showPassword.checked));

// Grava os dados no usuário e fecha a janela
function applyChanges(changedPassword) {
  const user = users.find((item) => item.id === editingId);
  user.name  = nameInput.value.trim();
  user.email = emailInput.value.trim();
  user.phone = phoneInput.value.trim();
  // TODO (servidor): enviar a senha nova (passwordInput.value) para o
  // servidor. Ela não é guardada no navegador, por segurança.

  const saved = saveUsers();
  renderUsers();
  closeUserModal();

  if (!saved) {
    showToast("Não foi possível salvar: o navegador está bloqueando o armazenamento.", "fail");
  } else if (changedPassword) {
    showToast("Dados salvos. A senha será trocada quando o sistema tiver servidor.");
  } else {
    showToast("Usuário atualizado.");
  }
}

userForm.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página

  const name  = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const [passwordError, confirmError] = validatePassword(passwordInput.value, confirmInput.value);

  const errors = [
    [nameInput,     validateName(name),               "dados"],
    [emailInput,    validateEmail(email, editingId),  "dados"],
    [phoneInput,    validatePhone(phone),             "dados"],
    [passwordInput, passwordError,                    "senha"],
    [confirmInput,  confirmError,                     "senha"],
  ];
  errors.forEach(([input, message]) => showError(input, message));

  // Com erro: abre a aba do primeiro campo errado e põe o cursor nele
  const firstError = errors.find(([, message]) => message);
  if (firstError) {
    openModalTab(firstError[2]);
    firstError[0].focus();
    return;
  }

  // Senha nova: pede confirmação antes de gravar
  if (passwordInput.value) {
    confirmName.textContent = name;
    setConfirmVisible(true);
    document.getElementById("confirm-no").focus();
    return;
  }

  applyChanges(false);
});

document.getElementById("confirm-yes").addEventListener("click", () => applyChanges(true));
document.getElementById("confirm-no").addEventListener("click", () => {
  setConfirmVisible(false);
  openModalTab("senha");
  passwordInput.focus();
});


// ---------------------------------------------------------
// 6. AVISO RÁPIDO NO CANTO DA TELA
// ---------------------------------------------------------
const toast = document.getElementById("toast");
let toastTimer;

function showToast(text, type = "success") {
  toast.textContent = text;
  toast.className = "toast " + type;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}


// ---------------------------------------------------------
// 7. MONTANDO A TELA
// ---------------------------------------------------------
showSettingsTab(new URLSearchParams(location.search).get("aba"));
renderUsers();
