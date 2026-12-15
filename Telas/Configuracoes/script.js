// =========================================================
// CONFIGURAÇÕES — LinkOn Chatbot
// Início com um botão para cada assunto (Usuários, Departamentos,
// Etiquetas, Motivos de encerramento e Canais).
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
// ---------------------------------------------------------
const USERS_KEY = "usuarios";
const saveUsers = () => store.setJSON(USERS_KEY, users);

let users = store.getList(USERS_KEY, window.exampleUsers);


// ---------------------------------------------------------
// 3. LISTA DE USUÁRIOS (com busca)
// ---------------------------------------------------------
const usersList  = document.getElementById("users-list");
const usersEmpty = document.getElementById("users-empty");
const userSearch = document.getElementById("user-search");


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
  allInputs.forEach((input) => showFieldError(input, ""));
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
  input.addEventListener("input", () => showFieldError(input, ""));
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
  errors.forEach(([input, message]) => showFieldError(input, message));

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

const saveDepartments = () => store.setJSON(DEPARTMENTS_KEY, departments);

let departments = store.getList(DEPARTMENTS_KEY, window.exampleDepartments);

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
  departmentInputs.forEach((input) => showFieldError(input, ""));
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
  input.addEventListener("input", () => showFieldError(input, ""));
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
  showFieldError(departmentNameInput, nameError);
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
// dados ficam em ../../Compartilhado/Scripts/etiquetas.js, porque o perfil dos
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
  showFieldError(tagNameInput, "");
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
  showFieldError(tagNameInput, "");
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
  showFieldError(tagNameInput, nameError);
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
  // excluída (ver Contacts.tagsOf em ../../Compartilhado/Scripts/contatos.js).
  finishTagChange(Tags.remove(editingTagId), "Etiqueta excluída.");
});


// ---------------------------------------------------------
// 9. MOTIVOS DE ENCERRAMENTO
// Mesma ideia das etiquetas (lista, busca e uma janela). Os dados
// ficam em ../../Compartilhado/Scripts/motivos.js, porque a tela
// Conversas mostra estes motivos ao encerrar um atendimento.
// ---------------------------------------------------------
const reasonsList  = document.getElementById("reasons-list");
const reasonsEmpty = document.getElementById("reasons-empty");
const reasonSearch = document.getElementById("reason-search");

function renderReasons() {
  const allReasons = CloseReasons.all();
  const query = normalizeText(reasonSearch.value.trim());
  const visible = allReasons.filter((reason) => normalizeText(reason.name).includes(query));

  reasonsList.replaceChildren(...visible.map((reason) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = reason.name;

    const actionCell = document.createElement("td");
    actionCell.className = "actions-cell";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-small";
    editButton.textContent = "Editar";
    editButton.setAttribute("aria-label", `Editar ${reason.name}`);
    editButton.addEventListener("click", () => openReasonModal(reason.id));
    actionCell.append(editButton);

    row.append(nameCell, actionCell);
    return row;
  }));

  reasonsEmpty.hidden = visible.length > 0;
  reasonsEmpty.textContent = allReasons.length ? "Nenhum motivo encontrado." : "Nenhum motivo cadastrado.";
}

reasonSearch.addEventListener("input", renderReasons);
CloseReasons.onChange(renderReasons); // mudou em outra aba

// --- Janela de criar / editar ---
const reasonModal         = document.getElementById("reason-modal");
const reasonForm          = document.getElementById("reason-form");
const reasonNameInput     = document.getElementById("reason-name");
const reasonModalTitle    = document.getElementById("reason-modal-title");
const reasonModalSubtitle = document.getElementById("reason-modal-subtitle");
const reasonActions       = document.getElementById("reason-modal-actions");
const reasonDeleteButton  = document.getElementById("reason-delete");
const reasonConfirmBox    = document.getElementById("reason-confirm-box");

// null = criando um motivo novo
let editingReasonId = null;

reasonNameInput.addEventListener("input", () => showFieldError(reasonNameInput, ""));

function setReasonConfirmVisible(isVisible) {
  reasonConfirmBox.hidden = !isVisible;
  reasonActions.hidden = isVisible;
  reasonNameInput.disabled = isVisible;
}

// Sem id: janela para criar. Com id: janela para editar.
function openReasonModal(id = null) {
  const reason = id === null ? null : CloseReasons.get(id);
  editingReasonId = reason ? reason.id : null;

  reasonForm.reset();
  showFieldError(reasonNameInput, "");
  setReasonConfirmVisible(false);

  reasonModalTitle.textContent = reason ? "Editar" : "Novo motivo";
  reasonModalSubtitle.textContent = reason ? reason.name : "";
  reasonModalSubtitle.hidden = !reason;
  reasonNameInput.value = reason ? reason.name : "";
  reasonDeleteButton.hidden = !reason;

  reasonModal.showModal();
  reasonNameInput.focus();
}

function closeReasonModal() {
  reasonModal.close();
  editingReasonId = null;
}

document.getElementById("reason-new").addEventListener("click", () => openReasonModal());
document.getElementById("reason-modal-close").addEventListener("click", closeReasonModal);
document.getElementById("reason-modal-cancel").addEventListener("click", closeReasonModal);
reasonModal.addEventListener("click", (event) => {
  if (event.target === reasonModal) closeReasonModal(); // clicou no fundo escuro
});

function finishReasonChange(saved, message) {
  renderReasons();
  closeReasonModal();
  if (saved) showToast(message);
  else showToast("Não foi possível salvar: o navegador está bloqueando o armazenamento.", "fail");
}

reasonForm.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página
  const name = reasonNameInput.value.trim();
  const nameError = CloseReasons.validateName(name, editingReasonId);
  showFieldError(reasonNameInput, nameError);
  if (nameError) {
    reasonNameInput.focus();
    return;
  }

  // TODO (servidor): enviar o motivo criado/alterado para o servidor.
  const isNew = editingReasonId === null;
  const { ok } = CloseReasons.save(isNew ? { name } : { id: editingReasonId, name });
  finishReasonChange(ok, isNew ? "Motivo criado." : "Motivo atualizado.");
});

// --- Excluir (com confirmação) ---
reasonDeleteButton.addEventListener("click", () => {
  const reason = CloseReasons.get(editingReasonId);
  if (!reason) return;
  document.getElementById("reason-confirm-name").textContent = reason.name;
  setReasonConfirmVisible(true);
  document.getElementById("reason-confirm-no").focus();
});

document.getElementById("reason-confirm-no").addEventListener("click", () => {
  setReasonConfirmVisible(false);
  reasonDeleteButton.focus();
});

document.getElementById("reason-confirm-yes").addEventListener("click", () => {
  // TODO (servidor): excluir no servidor.
  finishReasonChange(CloseReasons.remove(editingReasonId), "Motivo excluído.");
});


// ---------------------------------------------------------
// 10. CANAIS
// As quatro redes sociais do atendimento. Cada uma está conectada
// (com a conta guardada) ou não. A aba lista só as conectadas; as
// outras são escolhidas em "Adicionar um Novo Canal". Enquanto não há servidor, a conta
// fica guardada no navegador (localStorage, chave "canais"), no
// formato { whatsapp: "+55 11 91234-5678", instagram: "@loja", ... }.
// Para acrescentar uma rede: acrescente um item em CHANNELS.
// ---------------------------------------------------------
const CHANNELS_KEY = "canais";

// Cada rede: nome, cor, ícone (desenho SVG), o que pedir na janela e
// como conferir o que foi digitado (devolve o erro, ou "" se estiver certo)
const CHANNELS = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    color: "#25d366",
    icon: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>',
    // Conecta lendo um QR Code com o celular (ver "QR Code do WhatsApp", abaixo)
    usesQrCode: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    color: "#e1306c",
    icon: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
    label: "Usuário do Instagram",
    placeholder: "@sualoja",
    validate(value) {
      if (value === "") return "Informe o usuário.";
      if (!/^@?[a-z0-9._]{1,30}$/i.test(value)) return "Use só letras, números, ponto e _ (até 30).";
      return "";
    },
    format: (value) => "@" + value.replace(/^@/, ""),
  },
  {
    id: "facebook",
    name: "Facebook",
    color: "#1877f2",
    icon: '<path d="M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-1.5 1.5-1.5H17.5V3H15c-3 0-4.5 1.8-4.5 4.5v2H8V13h2.5v8"/>',
    label: "Página do Facebook",
    placeholder: "facebook.com/sualoja",
    validate(value) {
      if (value === "") return "Informe a página.";
      if (!/^((https?:\/\/)?(www\.)?(facebook|fb)\.com\/)?[a-z0-9.\-]{2,80}\/?$/i.test(value)) {
        return "Digite o endereço da página. Ex.: facebook.com/sualoja";
      }
      return "";
    },
    // Guarda sempre como "facebook.com/pagina"
    format: (value) => "facebook.com/" + value.replace(/^(https?:\/\/)?(www\.)?(facebook|fb)\.com\//i, "").replace(/\/$/, ""),
  },
  {
    id: "telegram",
    name: "Telegram",
    color: "#229ed9",
    icon: '<path d="M21 4L3 11l6 2.5M21 4l-3 16-9-6.5M21 4L9 13.5V19l3-3.5"/>',
    label: "Usuário do bot do Telegram",
    placeholder: "@sualoja_bot",
    validate(value) {
      if (value === "") return "Informe o usuário do bot.";
      if (!/^@?[a-z][a-z0-9_]{1,29}bot$/i.test(value)) return "O usuário do bot termina com \"bot\". Ex.: @sualoja_bot";
      return "";
    },
    format: (value) => "@" + value.replace(/^@/, ""),
  },
];

const channelById = (id) => CHANNELS.find((channel) => channel.id === id);

// Contas conectadas: { whatsapp: "...", ... }; rede sem conta = não conectada
let connectedChannels = store.getJSON(CHANNELS_KEY) || {};
const saveChannels = () => store.setJSON(CHANNELS_KEY, connectedChannels);

// Ícone da rede, na cor dela
function channelIcon(channel) {
  const icon = document.createElement("span");
  icon.className = "channel-icon";
  icon.style.setProperty("--channel-color", channel.color);
  icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${channel.icon}</svg>`;
  return icon;
}

// --- Lista dos canais (só os conectados) ---
const channelsList  = document.getElementById("channels-list");
const channelsEmpty = document.getElementById("channels-empty");

function renderChannels() {
  const connected = CHANNELS.filter((channel) => connectedChannels[channel.id]);
  channelsEmpty.hidden = connected.length > 0;

  channelsList.replaceChildren(...connected.map((channel) => {
    const item = document.createElement("li");
    item.className = "channel";

    // Nome e, embaixo, a conta conectada
    const info = document.createElement("div");
    info.className = "channel-info";
    const name = document.createElement("strong");
    name.textContent = channel.name;
    const status = document.createElement("span");
    status.className = "channel-status connected";
    status.textContent = `Conectado · ${connectedChannels[channel.id]}`;
    info.append(name, status);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-small";
    // WhatsApp conectado não tem o que editar: o botão só mostra o número
    button.textContent = channel.usesQrCode ? "Ver" : "Editar";
    button.setAttribute("aria-label", `${button.textContent} ${channel.name}`);
    button.addEventListener("click", () => openChannelModal(channel.id));

    item.append(channelIcon(channel), info, button);
    return item;
  }));
}

// --- Janela "Adicionar um Novo Canal" (escolha da rede social) ---
const channelPicker  = document.getElementById("channel-picker");
const channelOptions = document.getElementById("channel-options");

function openChannelPicker() {
  channelOptions.replaceChildren(...CHANNELS.map((channel) => {
    const isConnected = Boolean(connectedChannels[channel.id]);

    // Bloquinho: ícone grande em cima e, embaixo, o botão com o nome da rede
    const item = document.createElement("li");
    item.className = "channel-option" + (isConnected ? " connected" : "");
    item.style.setProperty("--channel-color", channel.color);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "channel-option-button";
    button.textContent = channel.name;
    // Cada rede tem uma conta só: a já conectada aparece, mas não dá para escolher
    button.disabled = isConnected;
    button.setAttribute("aria-label", isConnected ? `${channel.name}: já conectado` : `Conectar ${channel.name}`);
    button.addEventListener("click", () => {
      channelPicker.close();
      openChannelModal(channel.id);
    });

    item.append(channelIcon(channel), button);

    if (isConnected) {
      const hint = document.createElement("span");
      hint.className = "channel-option-hint";
      hint.textContent = "Já conectado";
      item.append(hint);
    }
    return item;
  }));

  channelPicker.showModal();
  const first = channelOptions.querySelector("button:not(:disabled)");
  (first || document.getElementById("channel-picker-close")).focus();
}

document.getElementById("channel-new").addEventListener("click", openChannelPicker);
document.getElementById("channel-picker-close").addEventListener("click", () => channelPicker.close());
channelPicker.addEventListener("click", (event) => {
  if (event.target === channelPicker) channelPicker.close(); // clicou no fundo escuro
});

// --- Janela de conectar / editar ---
const channelModal        = document.getElementById("channel-modal");
const channelForm         = document.getElementById("channel-form");
const channelAccountInput = document.getElementById("channel-account");
const channelModalTitle   = document.getElementById("channel-modal-title");
const channelActions      = document.getElementById("channel-modal-actions");
const channelDisconnect   = document.getElementById("channel-disconnect");
const channelConfirmBox   = document.getElementById("channel-confirm-box");

const channelSave         = document.getElementById("channel-save");
const channelCancel       = document.getElementById("channel-modal-cancel");
const qrConnect           = document.getElementById("channel-qr-connect");
const qrConnected         = document.getElementById("channel-qr-connected");

// Rede aberta na janela
let editingChannel = null;

channelAccountInput.addEventListener("input", () => showFieldError(channelAccountInput, ""));

function setChannelConfirmVisible(isVisible) {
  channelConfirmBox.hidden = !isVisible;
  channelActions.hidden = isVisible;
  channelAccountInput.disabled = isVisible;
}

function openChannelModal(id) {
  editingChannel = channelById(id);
  const account = connectedChannels[id] || "";
  const qr = Boolean(editingChannel.usesQrCode);

  channelForm.reset();
  showFieldError(channelAccountInput, "");
  setChannelConfirmVisible(false);

  channelModalTitle.textContent = account ? (qr ? "Conectado" : "Editar") : "Conectar";
  document.getElementById("channel-modal-subtitle").textContent = editingChannel.name;
  channelDisconnect.hidden = !account;

  // WhatsApp: QR Code (não conectado) ou o número (conectado), sem campo
  document.getElementById("channel-account-field").hidden = qr;
  qrConnect.hidden = !(qr && !account);
  qrConnected.hidden = !(qr && account);
  channelSave.hidden = qr;
  channelCancel.textContent = qr ? "Fechar" : "Cancelar";

  if (!qr) {
    document.getElementById("channel-account-label").textContent = editingChannel.label;
    channelAccountInput.placeholder = editingChannel.placeholder;
    channelAccountInput.value = account;
    channelSave.textContent = account ? "Salvar" : "Conectar";
  } else if (account) {
    qrConnected.textContent = `Conectado ao número ${account}.`;
  }

  channelModal.showModal();
  if (qr && !account) startWhatsAppQr();
  if (qr) channelCancel.focus();
  else channelAccountInput.focus();
}

function closeChannelModal() {
  stopWhatsAppQr();
  channelModal.close();
  editingChannel = null;
}

document.getElementById("channel-modal-close").addEventListener("click", closeChannelModal);
document.getElementById("channel-modal-cancel").addEventListener("click", closeChannelModal);
channelModal.addEventListener("click", (event) => {
  if (event.target === channelModal) closeChannelModal(); // clicou no fundo escuro
});
// Esc também fecha (e para a contagem do QR Code)
channelModal.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeChannelModal();
});

// --- QR Code do WhatsApp ---
// O celular lê o QR Code (WhatsApp → Aparelhos conectados) e a conta
// fica conectada. O código vale por pouco tempo: depois de
// QR_SECONDS segundos ele fica coberto, com "Gerar novo QR Code".
// TODO (servidor): o texto do QR Code tem de vir do servidor ligado ao
// WhatsApp (ex.: fetch("/api/whatsapp/qr")), e o servidor avisa quando
// o celular leu o código; aí chame whatsAppConnected(número).
// Enquanto não há servidor, o QR Code é de exemplo e o botão
// "Simular leitura (teste)" faz o papel do celular.
const QR_SECONDS = 60;
const qrBox     = document.getElementById("channel-qr");
const qrExpired = document.getElementById("channel-qr-expired");
const qrStatus  = document.getElementById("channel-qr-status");
let qrTimer = null;

// Texto do QR Code. Hoje: um texto de exemplo, diferente a cada vez.
async function fetchWhatsAppQrText() {
  return `exemplo-linkon-whatsapp-${Date.now()}`;
}

function drawQrCode(text) {
  const qr = qrcode(0, "M"); // tamanho automático, correção de erro média
  qr.addData(text);
  qr.make();
  qrBox.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
}

function stopWhatsAppQr() {
  clearInterval(qrTimer);
  qrTimer = null;
}

async function startWhatsAppQr() {
  stopWhatsAppQr();
  qrExpired.hidden = true;
  qrBox.classList.remove("expired");
  qrStatus.textContent = "Gerando QR Code…";
  const text = await fetchWhatsAppQrText();
  if (!channelModal.open || qrConnect.hidden) return; // janela fechou enquanto esperava
  drawQrCode(text);

  let secondsLeft = QR_SECONDS;
  const tick = () => {
    if (secondsLeft <= 0) {
      stopWhatsAppQr();
      qrBox.classList.add("expired");
      qrExpired.hidden = false;
      qrStatus.textContent = "";
      return;
    }
    qrStatus.textContent = `Aguardando a leitura… o QR Code vence em ${secondsLeft}s.`;
    secondsLeft -= 1;
  };
  tick();
  qrTimer = setInterval(tick, 1000);
}

document.getElementById("channel-qr-refresh").addEventListener("click", startWhatsAppQr);

// O celular leu o QR Code: guarda o número e mostra como conectado
function whatsAppConnected(number) {
  connectedChannels.whatsapp = number;
  finishChannelChange("WhatsApp conectado.");
}

// Só para testar sem servidor: faz de conta que o celular leu o código
document.getElementById("channel-qr-simulate").addEventListener("click", () => {
  whatsAppConnected("+55 11 90000-0000 (exemplo)");
});

function finishChannelChange(message) {
  const saved = saveChannels();
  renderChannels();
  closeChannelModal();
  if (saved) showToast(message);
  else showToast("Não foi possível salvar: o navegador está bloqueando o armazenamento.", "fail");
}

channelForm.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página
  const value = channelAccountInput.value.trim();
  const error = editingChannel.validate(value);
  showFieldError(channelAccountInput, error);
  if (error) {
    channelAccountInput.focus();
    return;
  }

  // TODO (servidor): conectar a conta de verdade (autorização da rede social).
  const wasConnected = Boolean(connectedChannels[editingChannel.id]);
  const { name, format } = editingChannel;
  connectedChannels[editingChannel.id] = format ? format(value) : value;
  finishChannelChange(wasConnected ? `${name} atualizado.` : `${name} conectado.`);
});

// --- Desconectar (com confirmação) ---
channelDisconnect.addEventListener("click", () => {
  document.getElementById("channel-confirm-name").textContent = editingChannel.name;
  setChannelConfirmVisible(true);
  document.getElementById("channel-confirm-no").focus();
});

document.getElementById("channel-confirm-no").addEventListener("click", () => {
  setChannelConfirmVisible(false);
  channelDisconnect.focus();
});

document.getElementById("channel-confirm-yes").addEventListener("click", () => {
  // TODO (servidor): desconectar no servidor.
  const { name } = editingChannel;
  delete connectedChannels[editingChannel.id];
  finishChannelChange(`${name} desconectado.`);
});


// ---------------------------------------------------------
// 11. MONTANDO A TELA
// ---------------------------------------------------------
showSettingsTab(new URLSearchParams(location.search).get("aba"));
renderUsers();
renderDepartments();
renderTags();
renderReasons();
renderChannels();
