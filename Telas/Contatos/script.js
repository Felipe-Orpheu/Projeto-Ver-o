// =========================================================
// CONTATOS — LinkOn Chatbot
// Lista de todos os clientes/contatos (os mesmos das Conversas),
// com busca. Clicar num contato abre o perfil dele à direita,
// para ver e editar; "Novo contato" abre um perfil em branco.
// Os dados ficam em ../../Compartilhado/Scripts/contatos.js e o perfil em
// ../../Compartilhado/Scripts/perfil-contato.js (o mesmo da tela Conversas).
// O contato aberto fica no endereço da página (?id=3), então dá
// para abrir direto pelo link "Abrir em Contatos" das Conversas.
// =========================================================


// ---------------------------------------------------------
// 1. LISTA DE CONTATOS (com busca)
// A busca procura no nome, telefone, origem, status, etiquetas e descrição.
// ---------------------------------------------------------
const contactsList   = document.getElementById("contacts-list");
const contactsEmpty  = document.getElementById("contacts-empty");
const contactsCount  = document.getElementById("contacts-count");
const contactSearch  = document.getElementById("contact-search");

function renderContacts() {
  const contacts = Contacts.all();
  const query = Contacts.normalize(contactSearch.value.trim());
  const queryDigits = Contacts.digits(query);
  const visible = contacts.filter((contact) => {
    const text = [contact.name, contact.phone, contact.email, contact.company, originLabel(contact), statusLabel(contact),
      ...Contacts.tagsOf(contact).map((tag) => tag.name), contact.description].join(" ");
    return Contacts.normalize(text).includes(query)
      || (queryDigits.length >= 3 && Contacts.digits(contact.phone).includes(queryDigits));
  });

  contactsList.replaceChildren(...visible.map((contact) => {
    const row = document.createElement("tr");
    row.dataset.id = contact.id;
    if (contact.id === profile.currentId && profilePanel.open) {
      row.classList.add("selected");
      row.setAttribute("aria-current", "true");
    }

    // Nome com a foto (ou a inicial) e as etiquetas embaixo
    const nameCell = document.createElement("td");
    nameCell.className = "name-cell";
    const nameBox = document.createElement("div");
    nameBox.className = "contact-name";
    const initial = document.createElement("span");
    initial.className = "initial";
    initial.setAttribute("aria-hidden", "true");
    Contacts.fillAvatar(initial, contact);
    const text = document.createElement("div");
    text.className = "contact-name-text";
    const name = document.createElement("strong");
    name.textContent = contact.name;
    text.append(name);
    const contactTags = Contacts.tagsOf(contact);
    if (contactTags.length) {
      const tags = document.createElement("div");
      tags.className = "contact-tags";
      contactTags.forEach((tag) => {
        const chip = document.createElement("span");
        chip.className = "tag-chip contact-tag";
        chip.textContent = tag.name;
        Tags.paint(chip, tag);
        tags.append(chip);
      });
      text.append(tags);
    }
    nameBox.append(initial, text);
    nameCell.append(nameBox);

    row.append(
      nameCell,
      cell(contact.phone),
      cell(originLabel(contact), "col-origin"),
      statusCell(contact),
      editCell(contact),
    );
    return row;
  }));

  contactsCount.textContent = contacts.length ? `(${contacts.length.toLocaleString("pt-BR")})` : "";
  contactsEmpty.hidden = visible.length > 0;
  contactsEmpty.textContent = contacts.length ? "Nenhum contato encontrado." : "Nenhum contato cadastrado.";
}

const originLabel = (contact) => Contacts.label(Contacts.ORIGINS, contact.origin);
const statusLabel = (contact) => Contacts.label(Contacts.STATUSES, contact.status);

// Status com a bolinha colorida (cores em perfil-contato.css)
function statusCell(contact) {
  const td = document.createElement("td");
  td.className = "col-status";
  const badge = document.createElement("span");
  badge.className = "lead-status";
  badge.dataset.status = contact.status;
  badge.textContent = statusLabel(contact);
  td.append(badge);
  return td;
}

// Célula de texto; vazia mostra "—" apagado
function cell(value, className = "") {
  const td = document.createElement("td");
  td.textContent = value || "—";
  td.className = [className, value ? "" : "muted"].join(" ").trim();
  return td;
}

// Botão "Editar" no fim da linha: aparece ao passar o mouse no contato
// (ver styles.css) e abre o perfil dele para editar
function editCell(contact) {
  const td = document.createElement("td");
  td.className = "actions-cell";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row-edit";
  button.setAttribute("aria-label", `Editar ${contact.name}`);
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  button.append("Editar");
  td.append(button);
  return td;
}

contactSearch.addEventListener("input", renderContacts);

// Clicar no "Editar" (ou em qualquer parte da linha) abre o perfil
contactsList.addEventListener("click", (event) => {
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  openProfile(Number(row.dataset.id));
  if (event.target.closest(".row-edit")) profile.focus(); // já entra no campo Nome
});


// ---------------------------------------------------------
// 2. PERFIL DO CONTATO (janela no meio da tela, fundo desfocado)
// ---------------------------------------------------------
const profilePanel = document.getElementById("contact-panel");

const profile = createContactProfile(profilePanel, {
  layout: "form", // formulário completo (nas Conversas o perfil é mais enxuto)
  allowDelete: true,
  onSaved(contact) {
    setUrlId(contact.id); // contato novo: o endereço passa a ter o id dele
    renderContacts();
  },
  onDeleted() {
    closeProfile();
    renderContacts();
  },
  onClose: closeProfile,
});

function setProfileVisible(isVisible) {
  if (isVisible && !profilePanel.open) profilePanel.showModal();
  if (!isVisible && profilePanel.open) profilePanel.close();
}

function setUrlId(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set("id", id);
  else url.searchParams.delete("id");
  history.replaceState(null, "", url);
}

function openProfile(id) {
  if (!profile.show(id)) return closeProfile(); // contato não existe (mais)
  setProfileVisible(true);
  setUrlId(id);
  renderContacts(); // destaca a linha escolhida
}

function closeProfile() {
  if (!profilePanel.open) return;
  const id = profile.currentId;
  setProfileVisible(false);
  setUrlId(null);
  renderContacts();
  // Volta o foco para o "Editar" do contato (ou para a busca)
  const editButton = id && contactsList.querySelector(`tr[data-id="${id}"] .row-edit`);
  (editButton || contactSearch).focus();
}

document.getElementById("contact-new").addEventListener("click", () => {
  setProfileVisible(true);
  setUrlId(null);
  profile.showNew();
  renderContacts(); // tira o destaque da linha
});

// Esc fecha o perfil (pelo closeProfile, que também limpa o endereço)
profilePanel.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeProfile();
});

// Clicar no fundo desfocado, fora da janela, também fecha
profilePanel.addEventListener("click", (event) => {
  if (event.target === profilePanel) closeProfile();
});

// Contatos mudaram em outra aba (ex.: nas Conversas): atualiza a lista.
// O perfil aberto não é recarregado, para não apagar o que está sendo
// digitado; só fecha se o contato foi excluído.
// Etiquetas mudaram (ex.: em Configurações): atualiza as cores e nomes da lista
Tags.onChange(renderContacts);

Contacts.onChange(() => {
  renderContacts();
  if (profilePanel.open && profile.currentId && !Contacts.get(profile.currentId)) closeProfile();
});


// ---------------------------------------------------------
// 3. MONTANDO A TELA
// Com ?id= no endereço, já abre o perfil desse contato.
// ---------------------------------------------------------
renderContacts();
const idFromUrl = Number(new URLSearchParams(location.search).get("id"));
if (idFromUrl) openProfile(idFromUrl);
