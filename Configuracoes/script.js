// =========================================================
// CONFIGURAÇÕES — LinkOn Chatbot
// Início com um botão para cada assunto ("Usuários" e "Departamentos").
// Na aba Usuários: lista, busca e janela para editar nome,
// e-mail, telefone e senha (com confirmação).
// Na aba Departamentos: lista, busca e janela para criar,
// editar e excluir departamentos (com confirmação).
// Enquanto não há servidor, os dados ficam guardados no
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

// Nome do departamento do usuário, ou "" se não tiver (ou se foi excluído)
function departmentName(user) {
  const department = departments.find((item) => item.id === user.departmentId);
  return department ? department.name : "";
}

function renderUsers() {
  const query = normalizeText(userSearch.value.trim());
  const visible = users.filter((user) =>
    normalizeText(`${user.name} ${user.email} ${user.phone} ${departmentName(user)}`).includes(query));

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

    // Etiqueta com o departamento, ao lado do nome
    const department = departmentName(user);
    if (department) {
      const badge = document.createElement("span");
      badge.className = "department-badge";
      badge.textContent = department;
      badge.title = "Departamento";
      nameBox.append(badge);
    }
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
const departmentInput = document.getElementById("user-department");
const passwordInput  = document.getElementById("user-password");
const confirmInput   = document.getElementById("user-password-confirm");
const showPassword   = document.getElementById("show-password");
const modalTitle     = document.getElementById("modal-title");
const modalSubtitle  = document.getElementById("modal-subtitle");
const modalActions   = document.getElementById("modal-actions");
const confirmBox     = document.getElementById("confirm-box");
const confirmName    = document.getElementById("confirm-name");
const modalTabs      = document.querySelectorAll("[data-modal-tab].tab");
const modalPanels    = document.querySelectorAll(".modal-panel");
const allInputs      = [nameInput, emailInput, phoneInput, departmentInput, passwordInput, confirmInput];

// Monta as opções do campo "Departamento" com os departamentos cadastrados
function fillDepartmentOptions(selectedId) {
  const none = new Option("Sem departamento", "");
  const options = [...departments]
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    .map((department) => new Option(department.name, String(department.id)));
  departmentInput.replaceChildren(none, ...options);
  departmentInput.value = selectedId != null && departments.some((d) => d.id === selectedId)
    ? String(selectedId)
    : "";
}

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

  modalTitle.textContent = "Editar";
  modalSubtitle.textContent = user.name;
  nameInput.value  = user.name;
  emailInput.value = user.email;
  phoneInput.value = user.phone;
  fillDepartmentOptions(user.departmentId);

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
  user.departmentId = departmentInput.value ? Number(departmentInput.value) : null;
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
// 7. DEPARTAMENTOS
// Mesma ideia dos usuários: guardados no navegador, com lista,
// busca e uma janela. A mesma janela serve para criar (sem id)
// e para editar (com id); ao editar aparece o botão "Excluir".
// O id de cada departamento é o que será usado para vincular
// os usuários a ele.
// ---------------------------------------------------------
const DEPARTMENTS_KEY = "departamentos";

function loadDepartments() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEPARTMENTS_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    // sem localStorage ou dado estragado: usa os exemplos
  }
  return (window.exampleDepartments || []).map((department) => ({ ...department }));
}

function saveDepartments() {
  try {
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(departments));
    return true;
  } catch {
    return false;
  }
}

let departments = loadDepartments();

// --- Lista (com busca) ---
const departmentsList   = document.getElementById("departments-list");
const departmentsEmpty  = document.getElementById("departments-empty");
const departmentSearch  = document.getElementById("department-search");

function renderDepartments() {
  const query = normalizeText(departmentSearch.value.trim());
  const visible = departments
    .filter((department) =>
      normalizeText(`${department.name} ${department.description}`).includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  departmentsList.replaceChildren(...visible.map((department) => {
    const row = document.createElement("tr");

    // Nome com a bolinha da inicial
    const nameCell = document.createElement("td");
    nameCell.className = "name-cell";
    const nameBox = document.createElement("div");
    nameBox.className = "user-name";
    const initial = document.createElement("span");
    initial.className = "initial";
    initial.setAttribute("aria-hidden", "true");
    initial.textContent = (department.name.trim()[0] || "?").toUpperCase();
    nameBox.append(initial, department.name);
    nameCell.append(nameBox);

    const descriptionCell = document.createElement("td");
    descriptionCell.textContent = department.description || "—";
    if (!department.description) descriptionCell.className = "muted";

    const actionCell = document.createElement("td");
    actionCell.className = "actions-cell";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-small";
    editButton.textContent = "Editar";
    editButton.setAttribute("aria-label", `Editar ${department.name}`);
    editButton.addEventListener("click", () => openDepartmentModal(department.id));
    actionCell.append(editButton);

    row.append(nameCell, descriptionCell, actionCell);
    return row;
  }));

  departmentsEmpty.hidden = visible.length > 0;
  departmentsEmpty.textContent = departments.length
    ? "Nenhum departamento encontrado."
    : "Nenhum departamento cadastrado.";
}

departmentSearch.addEventListener("input", renderDepartments);

// --- Validação ---
function validateDepartmentName(name, departmentId) {
  if (name === "") return "Informe o nome do departamento.";
  if (name.length < 2) return "O nome deve ter pelo menos 2 letras.";
  const inUse = departments.some((department) =>
    department.id !== departmentId && normalizeText(department.name) === normalizeText(name));
  if (inUse) return "Já existe um departamento com este nome.";
  return "";
}

// --- Janela de criar / editar ---
const departmentModal        = document.getElementById("department-modal");
const departmentForm         = document.getElementById("department-form");
const departmentNameInput    = document.getElementById("department-name");
const departmentDescInput    = document.getElementById("department-description");
const departmentModalTitle   = document.getElementById("department-modal-title");
const departmentModalSubtitle = document.getElementById("department-modal-subtitle");
const departmentActions      = document.getElementById("department-modal-actions");
const departmentDeleteButton = document.getElementById("department-delete");
const departmentConfirmBox   = document.getElementById("department-confirm-box");
const departmentConfirmName  = document.getElementById("department-confirm-name");
const departmentInputs       = [departmentNameInput, departmentDescInput];

// null = criando um departamento novo
let editingDepartmentId = null;

function setDepartmentConfirmVisible(isVisible) {
  departmentConfirmBox.hidden = !isVisible;
  departmentActions.hidden = isVisible;
  departmentInputs.forEach((input) => { input.disabled = isVisible; });
}

// Sem id: janela para criar. Com id: janela para editar.
function openDepartmentModal(id = null) {
  const department = departments.find((item) => item.id === id);
  editingDepartmentId = department ? department.id : null;

  departmentForm.reset();
  departmentInputs.forEach((input) => showError(input, ""));
  setDepartmentConfirmVisible(false);

  if (department) {
    departmentModalTitle.textContent = "Editar";
    departmentModalSubtitle.textContent = department.name;
    departmentNameInput.value = department.name;
    departmentDescInput.value = department.description;
  } else {
    departmentModalTitle.textContent = "Novo departamento";
    departmentModalSubtitle.textContent = "";
  }
  departmentModalSubtitle.hidden = !department;
  departmentDeleteButton.hidden = !department;

  departmentModal.showModal();
  departmentNameInput.focus();
}

function closeDepartmentModal() {
  departmentModal.close();
  editingDepartmentId = null;
}

document.getElementById("department-new").addEventListener("click", () => openDepartmentModal());
document.getElementById("department-modal-close").addEventListener("click", closeDepartmentModal);
document.getElementById("department-modal-cancel").addEventListener("click", closeDepartmentModal);

// Clicar no fundo escuro, fora da janela, também fecha
departmentModal.addEventListener("click", (event) => {
  if (event.target === departmentModal) closeDepartmentModal();
});

// Apaga o erro assim que a pessoa volta a digitar
departmentInputs.forEach((input) => {
  input.addEventListener("input", () => showError(input, ""));
});

// Grava (ou avisa que não deu) e atualiza a lista
function finishDepartmentChange(message) {
  const saved = saveDepartments();
  renderDepartments();
  renderUsers(); // o nome do departamento aparece na lista de usuários
  closeDepartmentModal();
  if (saved) showToast(message);
  else showToast("Não foi possível salvar: o navegador está bloqueando o armazenamento.", "fail");
}

departmentForm.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página

  const name        = departmentNameInput.value.trim();
  const description = departmentDescInput.value.trim();
  const nameError   = validateDepartmentName(name, editingDepartmentId);
  showError(departmentNameInput, nameError);
  if (nameError) {
    departmentNameInput.focus();
    return;
  }

  // TODO (servidor): enviar o departamento criado/alterado para o servidor.
  const department = departments.find((item) => item.id === editingDepartmentId);
  if (department) {
    department.name = name;
    department.description = description;
    finishDepartmentChange("Departamento atualizado.");
  } else {
    // id novo = maior id existente + 1
    const nextId = departments.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    departments.push({ id: nextId, name, description });
    finishDepartmentChange("Departamento criado.");
  }
});

// --- Excluir (com confirmação) ---
departmentDeleteButton.addEventListener("click", () => {
  const department = departments.find((item) => item.id === editingDepartmentId);
  if (!department) return;
  departmentConfirmName.textContent = department.name;
  setDepartmentConfirmVisible(true);
  document.getElementById("department-confirm-no").focus();
});

document.getElementById("department-confirm-no").addEventListener("click", () => {
  setDepartmentConfirmVisible(false);
  departmentDeleteButton.focus();
});

document.getElementById("department-confirm-yes").addEventListener("click", () => {
  // TODO (servidor): excluir no servidor e tirar o vínculo dos usuários.
  departments = departments.filter((item) => item.id !== editingDepartmentId);
  // Quem estava neste departamento fica sem departamento
  users.forEach((user) => {
    if (user.departmentId === editingDepartmentId) user.departmentId = null;
  });
  saveUsers();
  finishDepartmentChange("Departamento excluído.");
});


// ---------------------------------------------------------
// 8. ETIQUETAS
// Mesma ideia dos departamentos (lista, busca e uma janela), mas os
// dados ficam em ../Compartilhado/etiquetas.js, porque o perfil dos
// contatos (telas Conversas e Contatos) também usa as etiquetas.
// ---------------------------------------------------------
const tagsList   = document.getElementById("tags-list");
const tagsEmpty  = document.getElementById("tags-empty");
const tagSearch  = document.getElementById("tag-search");

function colorName(value) {
  return (Tags.COLORS.find((color) => color.value === value) || {}).label || "";
}

function renderTags() {
  const allTags = Tags.all();
  const query = normalizeText(tagSearch.value.trim());
  const visible = allTags.filter((tag) =>
    normalizeText(`${tag.name} ${colorName(tag.color)}`).includes(query));

  tagsList.replaceChildren(...visible.map((tag) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.textContent = tag.name;
    Tags.paint(chip, tag);
    nameCell.append(chip);

    const colorCell = document.createElement("td");
    const swatch = document.createElement("span");
    swatch.className = "color-dot";
    swatch.style.background = tag.color;
    swatch.setAttribute("aria-hidden", "true");
    colorCell.append(swatch, colorName(tag.color));

    const actionCell = document.createElement("td");
    actionCell.className = "actions-cell";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-small";
    editButton.textContent = "Editar";
    editButton.setAttribute("aria-label", `Editar ${tag.name}`);
    editButton.addEventListener("click", () => openTagModal(tag.id));
    actionCell.append(editButton);

    row.append(nameCell, colorCell, actionCell);
    return row;
  }));

  tagsEmpty.hidden = visible.length > 0;
  tagsEmpty.textContent = allTags.length ? "Nenhuma etiqueta encontrada." : "Nenhuma etiqueta cadastrada.";
}

tagSearch.addEventListener("input", renderTags);
Tags.onChange(renderTags); // mudou em outra aba

// --- Janela de criar / editar ---
const tagModal         = document.getElementById("tag-modal");
const tagForm          = document.getElementById("tag-form");
const tagNameInput     = document.getElementById("tag-name");
const tagColors        = document.getElementById("tag-colors");
const tagPreview       = document.getElementById("tag-preview");
const tagModalTitle    = document.getElementById("tag-modal-title");
const tagModalSubtitle = document.getElementById("tag-modal-subtitle");
const tagActions       = document.getElementById("tag-modal-actions");
const tagDeleteButton  = document.getElementById("tag-delete");
const tagConfirmBox    = document.getElementById("tag-confirm-box");

// null = criando uma etiqueta nova
let editingTagId = null;

// Uma bolinha de cor para cada opção (rádio: só dá para escolher uma)
tagColors.replaceChildren(...Tags.COLORS.map((color) => {
  const option = document.createElement("label");
  option.className = "color-option";
  option.title = color.label;
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "tag-color";
  radio.value = color.value;
  radio.setAttribute("aria-label", color.label);
  const dot = document.createElement("span");
  dot.style.background = color.value;
  option.append(radio, dot);
  return option;
}));

function selectedTagColor() {
  return tagForm.elements["tag-color"].value || Tags.COLORS[0].value;
}

function renderTagPreview() {
  tagPreview.textContent = tagNameInput.value.trim() || "Etiqueta";
  Tags.paint(tagPreview, { color: selectedTagColor() });
}

tagNameInput.addEventListener("input", () => {
  showError(tagNameInput, "");
  renderTagPreview();
});
tagColors.addEventListener("change", renderTagPreview);

function setTagConfirmVisible(isVisible) {
  tagConfirmBox.hidden = !isVisible;
  tagActions.hidden = isVisible;
  tagNameInput.disabled = isVisible;
}

// Sem id: janela para criar. Com id: janela para editar.
function openTagModal(id = null) {
  const tag = id === null ? null : Tags.get(id);
  editingTagId = tag ? tag.id : null;

  tagForm.reset();
  showError(tagNameInput, "");
  setTagConfirmVisible(false);

  if (tag) {
    tagModalTitle.textContent = "Editar";
    tagModalSubtitle.textContent = tag.name;
    tagNameInput.value = tag.name;
  } else {
    tagModalTitle.textContent = "Nova etiqueta";
    tagModalSubtitle.textContent = "";
  }
  tagForm.elements["tag-color"].value = tag ? tag.color : Tags.COLORS[0].value;
  tagModalSubtitle.hidden = !tag;
  tagDeleteButton.hidden = !tag;
  renderTagPreview();

  tagModal.showModal();
  tagNameInput.focus();
}

function closeTagModal() {
  tagModal.close();
  editingTagId = null;
}

document.getElementById("tag-new").addEventListener("click", () => openTagModal());
document.getElementById("tag-modal-close").addEventListener("click", closeTagModal);
document.getElementById("tag-modal-cancel").addEventListener("click", closeTagModal);
tagModal.addEventListener("click", (event) => {
  if (event.target === tagModal) closeTagModal(); // clicou no fundo escuro
});

function finishTagChange(saved, message) {
  renderTags();
  closeTagModal();
  if (saved) showToast(message);
  else showToast("Não foi possível salvar: o navegador está bloqueando o armazenamento.", "fail");
}

tagForm.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página
  const name = tagNameInput.value.trim();
  const nameError = Tags.validateName(name, editingTagId);
  showError(tagNameInput, nameError);
  if (nameError) {
    tagNameInput.focus();
    return;
  }

  // TODO (servidor): enviar a etiqueta criada/alterada para o servidor.
  const isNew = editingTagId === null;
  const data = { name, color: selectedTagColor() };
  const { ok } = Tags.save(isNew ? data : { ...data, id: editingTagId });
  finishTagChange(ok, isNew ? "Etiqueta criada." : "Etiqueta atualizada.");
});

// --- Excluir (com confirmação) ---
tagDeleteButton.addEventListener("click", () => {
  const tag = Tags.get(editingTagId);
  if (!tag) return;
  document.getElementById("tag-confirm-name").textContent = tag.name;
  setTagConfirmVisible(true);
  document.getElementById("tag-confirm-no").focus();
});

document.getElementById("tag-confirm-no").addEventListener("click", () => {
  setTagConfirmVisible(false);
  tagDeleteButton.focus();
});

document.getElementById("tag-confirm-yes").addEventListener("click", () => {
  // TODO (servidor): excluir no servidor e tirar a etiqueta dos contatos.
  // Aqui no navegador, os contatos só deixam de mostrar a etiqueta
  // excluída (ver Contacts.tagsOf em ../Compartilhado/contatos.js).
  finishTagChange(Tags.remove(editingTagId), "Etiqueta excluída.");
});


// ---------------------------------------------------------
// 9. MONTANDO A TELA
// ---------------------------------------------------------
showSettingsTab(new URLSearchParams(location.search).get("aba"));
renderUsers();
renderDepartments();
renderTags();
