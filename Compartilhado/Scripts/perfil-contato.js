// =========================================================
// PERFIL DO CONTATO — LinkOn Chatbot
// O mesmo perfil aparece em duas telas:
//   - Conversas: painel à direita da conversa aberta;
//   - Contatos: painel à direita da lista de contatos.
// Conversas: foto, nome e número em cima e, embaixo, um bloco para
//   Origem do lead · Status do lead · Etiquetas · Descrição.
// Contatos (layout "form"): formulário com todos os campos (nome,
//   telefone, e-mail, empresa, origem, status, etiquetas e descrição).
// Nas duas, clicar na foto troca a foto.
// Os dados ficam em ../../Compartilhado/Scripts/contatos.js.
//
// Uso:
//   const profile = createContactProfile(elemento, {
//     onSaved(contato) {},     // depois de salvar
//     onDeleted(id) {},        // depois de excluir (só com allowDelete)
//     onClose() {},            // botão × do painel
//     allowDelete: true,       // mostra o botão "Excluir contato"
//     link(contato) {},        // opcional: { href, text } de um link no fim
//     layout: "form",          // opcional: formulário completo (tela Contatos);
//                              // sem ele, a forma "compact" (tela Conversas)
//   });
//   profile.show(id);   // abre o perfil de um contato
//   profile.showNew();  // perfil em branco, para criar um contato
// Precisa de etiquetas.js, contatos.js e perfil-contato.css na página.
// =========================================================

let contactProfileCount = 0; // deixa os ids dos campos únicos na página

// Opções de um <select> a partir de Contacts.ORIGINS / STATUSES
function contactOptionsHtml(options) {
  return options.map((option) => `<option value="${option.value}">${option.label}</option>`).join("");
}

// Diminui a foto escolhida para 160×160 (recorte quadrado do meio),
// para não pesar no armazenamento. Devolve a foto como texto (data URL).
function resizeContactPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const size = 160;
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      canvas.getContext("2d").drawImage(
        image,
        (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side,
        0, 0, size, size,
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

function createContactProfile(container, options = {}) {
  const prefix = `cp${++contactProfileCount}`;

  // Duas formas de mostrar o perfil (options.layout):
  //   "compact" (padrão, tela Conversas): foto, nome e número no topo e,
  //     embaixo, um bloco para Origem, Status, Etiquetas e Descrição;
  //   "form" (tela Contatos): formulário completo, com um campo para cada
  //     informação: nome, telefone, e-mail, empresa, origem, status,
  //     etiquetas e descrição.
  const isForm = options.layout === "form";

  // Peças usadas nas duas formas
  const photoHtml = `
    <div class="cp-photo-box">
      <button type="button" class="cp-photo" aria-label="Trocar foto do contato" title="Trocar foto">
        <span class="cp-avatar" aria-hidden="true"></span>
        <span class="cp-photo-hover" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>
        </span>
      </button>
      <button type="button" class="cp-photo-remove" aria-label="Tirar a foto" title="Tirar a foto" hidden>×</button>
      <input type="file" class="cp-photo-input" accept="image/*" hidden>
    </div>`;

  const originHtml = `
    <select id="${prefix}-origin" name="origin">
      <option value="">Não informada</option>
      ${contactOptionsHtml(Contacts.ORIGINS)}
    </select>`;

  // Status: a bolinha muda de cor com o status
  const statusHtml = `
    <div class="cp-status-select">
      <span class="cp-status-dot" aria-hidden="true"></span>
      <select id="${prefix}-status" name="status">
        ${contactOptionsHtml(Contacts.STATUSES)}
      </select>
    </div>`;

  // Etiquetas: mostra só as do contato (× tira). "Adicionar etiqueta"
  // abre a lista das criadas em Configurações → Etiquetas, para escolher.
  const tagsHtml = (titleClass) => `
    <div class="cp-section-head">
      <span class="${titleClass}" id="${prefix}-tags-title">Etiquetas</span>
      <a class="cp-section-link" href="../Configuracoes/index.html?aba=etiquetas">Gerenciar</a>
    </div>
    <ul class="cp-tag-list" aria-labelledby="${prefix}-tags-title"></ul>
    <p class="cp-tag-none">Nenhuma etiqueta.</p>
    <button type="button" class="cp-tag-add" aria-expanded="false" aria-controls="${prefix}-tag-menu">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
      Adicionar etiqueta
    </button>
    <div class="cp-tag-menu" id="${prefix}-tag-menu" hidden>
      <div class="cp-tag-choices" role="group" aria-label="Escolha as etiquetas"></div>
      <p class="cp-tag-menu-empty"></p>
    </div>`;

  const descriptionHtml = `
    <textarea id="${prefix}-description" name="description" rows="4" maxlength="1000"
              placeholder="Escreva algo sobre este contato, se precisar"></textarea>`;

  // Forma "compact" (Conversas)
  const compactHtml = `
    <div class="cp-identity">
      ${photoHtml}
      <input class="cp-name-input" name="name" type="text" autocomplete="off" maxlength="80"
             placeholder="Nome do contato" aria-label="Nome">
      <small class="cp-error" data-error="name"></small>
      <input class="cp-phone-input" name="phone" type="tel" inputmode="tel" autocomplete="off"
             placeholder="(11) 91234-5678" aria-label="Número (com DDD)">
      <small class="cp-error" data-error="phone"></small>
      <small class="cp-error" data-error="photo"></small>
    </div>
    <section class="cp-section">
      <label class="cp-section-title" for="${prefix}-origin">Origem do lead</label>
      ${originHtml}
    </section>
    <section class="cp-section">
      <label class="cp-section-title" for="${prefix}-status">Status do lead</label>
      ${statusHtml}
    </section>
    <section class="cp-section">
      ${tagsHtml("cp-section-title")}
    </section>
    <section class="cp-section">
      <label class="cp-section-title" for="${prefix}-description">Descrição <span class="cp-optional">(opcional)</span></label>
      ${descriptionHtml}
    </section>`;

  // Forma "form" (Contatos)
  const formHtml = `
    <div class="cp-identity-row">
      ${photoHtml}
      <div class="cp-identity-text">
        <strong class="cp-name-text"></strong>
        <small class="cp-since"></small>
      </div>
    </div>
    <small class="cp-error cp-photo-error" data-error="photo"></small>

    <div class="cp-field">
      <label for="${prefix}-name">Nome</label>
      <input id="${prefix}-name" name="name" type="text" autocomplete="off" maxlength="80">
      <small class="cp-error" data-error="name"></small>
    </div>
    <div class="cp-field">
      <label for="${prefix}-phone">Telefone <span class="cp-optional">(opcional)</span></label>
      <input id="${prefix}-phone" name="phone" type="tel" inputmode="tel" placeholder="(11) 91234-5678" autocomplete="off">
      <small class="cp-error" data-error="phone"></small>
    </div>
    <div class="cp-field">
      <label for="${prefix}-email">E-mail <span class="cp-optional">(opcional)</span></label>
      <input id="${prefix}-email" name="email" type="email" autocomplete="off">
      <small class="cp-error" data-error="email"></small>
    </div>
    <div class="cp-field">
      <label for="${prefix}-company">Empresa <span class="cp-optional">(opcional)</span></label>
      <input id="${prefix}-company" name="company" type="text" autocomplete="off" maxlength="80">
    </div>
    <div class="cp-field-row">
      <div class="cp-field">
        <label for="${prefix}-origin">Origem do lead</label>
        ${originHtml}
      </div>
      <div class="cp-field">
        <label for="${prefix}-status">Status do lead</label>
        ${statusHtml}
      </div>
    </div>
    <div class="cp-field">
      ${tagsHtml("cp-field-label")}
    </div>
    <div class="cp-field">
      <label for="${prefix}-description">Descrição <span class="cp-optional">(opcional)</span></label>
      ${descriptionHtml}
    </div>`;

  // Estrutura fixa do painel (os dados entram depois, com textContent/value)
  container.innerHTML = `
    <header class="cp-header">
      <h2 class="cp-heading" id="${prefix}-heading">Perfil do contato</h2>
      <button type="button" class="cp-close" aria-label="Fechar perfil" title="Fechar perfil">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </header>

    <div class="cp-body">
      <form class="cp-form ${isForm ? "cp-layout-form" : "cp-layout-compact"}" novalidate>
        ${isForm ? formHtml : compactHtml}

        <!-- Pergunta antes de excluir -->
        <div class="cp-confirm" role="alert" hidden>
          <p>Excluir o contato <strong class="cp-confirm-name"></strong>?</p>
          <div class="cp-actions">
            <button type="button" class="cp-btn-secondary cp-confirm-no">Voltar</button>
            <button type="button" class="cp-btn-danger cp-confirm-yes">Sim, excluir</button>
          </div>
        </div>

        <div class="cp-actions cp-main-actions">
          <button type="button" class="cp-btn-danger-outline cp-delete">Excluir</button>
          <span class="cp-status" role="status"></span>
          <button type="submit" class="cp-btn-primary">Salvar</button>
        </div>
      </form>

      ${isForm ? "" : '<p class="cp-since"></p>'}
      <a class="cp-link" hidden></a>
    </div>
  `;
  container.setAttribute("aria-labelledby", `${prefix}-heading`);

  const $ = (selector) => container.querySelector(selector);
  const form        = $(".cp-form");
  const heading     = $(".cp-heading");
  const avatar      = $(".cp-avatar");
  const photoButton = $(".cp-photo");
  const photoRemove = $(".cp-photo-remove");
  const photoInput  = $(".cp-photo-input");
  const statusDot   = $(".cp-status-dot");
  const sinceText   = $(".cp-since");
  const tagList     = $(".cp-tag-list");
  const tagNone     = $(".cp-tag-none");
  const tagAdd      = $(".cp-tag-add");
  const tagMenu     = $(".cp-tag-menu");
  const tagChoices  = $(".cp-tag-choices");
  const tagMenuEmpty = $(".cp-tag-menu-empty");
  const status      = $(".cp-status");
  const deleteBtn   = $(".cp-delete");
  const confirmBox  = $(".cp-confirm");
  const mainActions = $(".cp-main-actions");
  const link        = $(".cp-link");
  const nameText    = $(".cp-name-text"); // só na forma "form"
  // Campos do formulário (e-mail e empresa só existem na forma "form")
  const fields = Object.fromEntries(
    ["name", "phone", "email", "company", "origin", "status", "description"]
      .map((key) => [key, form.elements[key]])
      .filter(([, input]) => input),
  );

  let currentId = null; // null = contato novo
  let tags = [];       // ids das etiquetas marcadas
  let photo = "";       // foto escolhida (só vai para o contato ao salvar)
  let statusTimer;

  // ----- Foto -----
  function renderPhoto() {
    Contacts.fillAvatar(avatar, { name: fields.name.value || "?", photo });
    photoRemove.hidden = !photo;
  }

  // Nome ao lado da foto (forma "form"): acompanha o que é digitado
  function renderNameText() {
    if (nameText) nameText.textContent = fields.name.value.trim() || "Novo contato";
  }

  photoButton.addEventListener("click", () => photoInput.click());

  photoInput.addEventListener("change", async () => {
    const file = photoInput.files[0];
    photoInput.value = ""; // deixa escolher o mesmo arquivo de novo
    if (!file) return;
    const error = $('[data-error="photo"]');
    if (!file.type.startsWith("image/")) {
      error.textContent = "Escolha um arquivo de imagem.";
      return;
    }
    try {
      photo = await resizeContactPhoto(file);
      error.textContent = "";
      renderPhoto();
    } catch {
      error.textContent = "Não foi possível abrir esta imagem.";
    }
  });

  photoRemove.addEventListener("click", () => {
    photo = "";
    renderPhoto();
    photoButton.focus();
  });

  // ----- Status: cor da bolinha -----
  function renderStatusDot() {
    statusDot.dataset.status = fields.status.value;
  }
  fields.status.addEventListener("change", renderStatusDot);

  // ----- "Contato desde" -----
  function renderSince(createdAt) {
    if (createdAt) {
      const [year, month, day] = createdAt.split("-");
      sinceText.textContent = `Contato desde ${day}/${month}/${year}`;
    } else {
      sinceText.textContent = "Ainda não salvo";
    }
  }

  // ----- Etiquetas -----
  // No bloco ficam só as etiquetas do contato, cada uma com um × para tirar.
  // "Adicionar etiqueta" abre as outras etiquetas criadas; clicar numa
  // delas coloca no contato. Tudo só vai para o contato ao salvar.
  function tagElement(tag, className) {
    const element = document.createElement(className === "add" ? "button" : "li");
    element.className = "tag-chip " + (className === "add" ? "cp-tag-choice" : "cp-tag");
    Tags.paint(element, tag);
    element.append(tag.name);
    return element;
  }

  function renderTags() {
    const allTags = Tags.all();
    tags = tags.filter((id) => allTags.some((tag) => tag.id === id)); // tira as excluídas

    // As do contato
    const selected = allTags.filter((tag) => tags.includes(tag.id));
    tagList.replaceChildren(...selected.map((tag) => {
      const item = tagElement(tag);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", `Tirar a etiqueta ${tag.name}`);
      remove.title = "Tirar";
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        tags = tags.filter((id) => id !== tag.id);
        renderTags();
        tagAdd.focus();
      });
      item.append(remove);
      return item;
    }));
    tagList.hidden = selected.length === 0;
    tagNone.hidden = selected.length > 0;

    // As que dá para adicionar
    const available = allTags.filter((tag) => !tags.includes(tag.id));
    tagChoices.replaceChildren(...available.map((tag) => {
      const button = tagElement(tag, "add");
      button.type = "button";
      button.title = "Adicionar";
      button.addEventListener("click", () => {
        tags = [...tags, tag.id];
        renderTags();
        // continua aberto para escolher mais; o foco vai para a próxima
        (tagChoices.querySelector("button") || tagAdd).focus();
      });
      return button;
    }));
    tagChoices.hidden = available.length === 0;
    tagMenuEmpty.hidden = available.length > 0;
    tagMenuEmpty.innerHTML = allTags.length
      ? "Todas as etiquetas já foram adicionadas."
      : 'Nenhuma etiqueta criada ainda. <a href="../Configuracoes/index.html?aba=etiquetas">Criar em Configurações</a>';
  }

  function setTagMenuOpen(isOpen) {
    tagMenu.hidden = !isOpen;
    tagAdd.setAttribute("aria-expanded", String(isOpen));
  }

  tagAdd.addEventListener("click", () => {
    const willOpen = tagMenu.hidden;
    setTagMenuOpen(willOpen);
    if (willOpen) tagChoices.querySelector("button")?.focus();
  });

  // Esc na lista de etiquetas fecha só a lista (não o perfil)
  tagMenu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();  // na janela (dialog) da tela Contatos, não fecha ela
    event.stopPropagation();
    setTagMenuOpen(false);
    tagAdd.focus();
  });

  // Etiquetas criadas/mudadas em outra aba (ex.: Configurações): atualiza
  // a lista, sem perder o que já foi marcado aqui
  Tags.onChange(renderTags);

  // ----- Erros e aviso de "salvo" -----
  function showErrors(errors) {
    container.querySelectorAll("[data-error]").forEach((small) => {
      const key = small.dataset.error;
      small.textContent = errors[key] || "";
      if (fields[key]) fields[key].classList.toggle("cp-invalid", Boolean(errors[key]));
    });
  }

  function showStatus(text, isError = false) {
    status.textContent = text;
    status.classList.toggle("cp-status-error", isError);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.textContent = ""; }, 3500);
  }

  // Apaga o erro do campo assim que a pessoa volta a digitar
  Object.entries(fields).forEach(([key, input]) => {
    input.addEventListener("input", () => {
      const small = container.querySelector(`[data-error="${key}"]`);
      if (small) small.textContent = "";
      input.classList.remove("cp-invalid");
      if (key === "name") {
        if (!photo) renderPhoto(); // a inicial acompanha o nome
        renderNameText();
      }
    });
  });

  // ----- Excluir (com confirmação) -----
  function setConfirmVisible(isVisible) {
    confirmBox.hidden = !isVisible;
    mainActions.hidden = isVisible;
  }

  deleteBtn.addEventListener("click", () => {
    $(".cp-confirm-name").textContent = fields.name.value.trim() || "sem nome";
    setConfirmVisible(true);
    $(".cp-confirm-no").focus();
  });
  $(".cp-confirm-no").addEventListener("click", () => {
    setConfirmVisible(false);
    deleteBtn.focus();
  });
  $(".cp-confirm-yes").addEventListener("click", () => {
    const id = currentId;
    // TODO (servidor): excluir o contato no servidor.
    const ok = Contacts.remove(id);
    setConfirmVisible(false);
    if (!ok) return showStatus("Não foi possível excluir.", true);
    if (options.onDeleted) options.onDeleted(id);
  });

  // ----- Salvar -----
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // não recarrega a página

    const data = {
      name:        fields.name.value.trim(),
      phone:       fields.phone.value.trim(),
      photo,
      origin:      fields.origin.value,
      status:      fields.status.value,
      tags:        [...tags],
      description: fields.description.value.trim(),
    };
    // E-mail e empresa: só quando o campo aparece (forma "form").
    // Na forma "compact" eles ficam como estavam no contato.
    if (fields.email)   data.email   = fields.email.value.trim();
    if (fields.company) data.company = fields.company.value.trim();
    const errors = Contacts.validate(data, currentId);
    showErrors(errors);
    const firstError = Object.keys(fields).find((key) => errors[key]);
    if (firstError) {
      fields[firstError].focus();
      return;
    }

    // TODO (servidor): enviar o contato para o servidor.
    const isNew = currentId === null;
    const { ok, contact } = Contacts.save(isNew ? data : { ...data, id: currentId });
    if (!ok) {
      showStatus("Não foi possível salvar: o navegador está sem espaço ou bloqueando o armazenamento.", true);
      return;
    }
    fill(contact);
    showStatus(isNew ? "Contato criado." : "Alterações salvas.");
    if (options.onSaved) options.onSaved(contact);
  });

  // ----- Preenche o painel com um contato -----
  function fill(contact) {
    currentId = contact ? contact.id : null;
    form.reset();
    showErrors({});
    setConfirmVisible(false);
    status.textContent = "";

    fields.name.value        = contact ? contact.name : "";
    fields.phone.value       = contact ? contact.phone : "";
    fields.origin.value      = contact ? contact.origin : "";
    fields.status.value      = contact ? contact.status : "novo";
    fields.description.value = contact ? contact.description : "";
    if (fields.email)   fields.email.value   = contact ? contact.email : "";
    if (fields.company) fields.company.value = contact ? contact.company : "";
    tags  = contact ? [...contact.tags] : [];
    photo = contact ? contact.photo : "";
    setTagMenuOpen(false);
    renderTags();
    renderPhoto();
    renderNameText();
    renderStatusDot();
    renderSince(contact ? contact.createdAt : "");

    heading.textContent = contact ? "Perfil do contato" : "Novo contato";
    deleteBtn.hidden = !(contact && options.allowDelete);

    const linkData = contact && options.link ? options.link(contact) : null;
    link.hidden = !linkData;
    if (linkData) {
      link.href = linkData.href;
      link.textContent = linkData.text;
    }
  }

  $(".cp-close").addEventListener("click", () => { if (options.onClose) options.onClose(); });

  return {
    show(id) {
      const contact = Contacts.get(id);
      fill(contact);
      return Boolean(contact);
    },
    showNew() {
      fill(null);
      fields.name.focus();
    },
    get currentId() {
      return currentId;
    },
    focus() {
      fields.name.focus();
    },
  };
}
