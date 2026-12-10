// =========================================================
// CONTATOS — LinkOn Chatbot
// Lista de clientes/contatos usada pelas telas Conversas e Contatos.
// Editou o perfil numa tela, muda na outra.
// Enquanto não há servidor, fica guardada no navegador
// (localStorage, chave "contatos"). Sem nada salvo ainda, começa
// com os exemplos de contatos-exemplo.js (se ele estiver ligado).
//
// Cada contato tem este formato:
//   {
//     id: 1,
//     name: "Maria Souza",
//     phone: "(11) 91234-5678",   // é por ele que a conversa acha o contato
//     email: "maria@exemplo.com",
//     company: "Loja da Maria",
//     photo: "data:image/jpeg;base64,...", // foto (vazio = bolinha com a inicial)
//     origin: "instagram",        // de onde veio o lead (ver ORIGINS)
//     status: "novo",             // em que pé está o lead (ver STATUSES)
//     tags: [1, 5],               // ids das etiquetas (ver etiquetas.js)
//     description: "Prefere ser atendida à tarde.",
//     createdAt: "2026-12-10",    // ano-mês-dia
//   }
//
// Uso:  Contacts.all()  Contacts.get(id)  Contacts.ensure({ name, phone })
//       Contacts.save(dados)  Contacts.remove(id)  Contacts.validate(dados, id)
//       Contacts.onChange(função)  — avisa quando outra aba mudar os contatos
//       Contacts.ORIGINS / Contacts.STATUSES — opções de origem e status
//       Contacts.label(lista, valor)  — nome de uma opção ("instagram" → "Instagram")
//       Contacts.fillAvatar(elemento, contato) — foto ou inicial na bolinha
//       Contacts.tagsOf(contato) — as etiquetas do contato ({ id, name, color })
// Precisa de etiquetas.js carregado antes, na mesma página.
// Quando houver um servidor, é só trocar o read/write daqui por fetch.
// =========================================================

window.Contacts = (function () {
  const KEY = "contatos";

  // De onde o lead chegou. Para ter outras opções, é só mudar aqui.
  const ORIGINS = [
    { value: "whatsapp",  label: "WhatsApp" },
    { value: "instagram", label: "Instagram" },
    { value: "facebook",  label: "Facebook" },
    { value: "site",      label: "Site" },
    { value: "google",    label: "Google" },
    { value: "indicacao", label: "Indicação" },
    { value: "outro",     label: "Outro" },
  ];

  // Em que pé está o lead (a cor de cada um fica em perfil-contato.css)
  const STATUSES = [
    { value: "novo",        label: "Novo" },
    { value: "atendimento", label: "Em atendimento" },
    { value: "qualificado", label: "Qualificado" },
    { value: "proposta",    label: "Proposta enviada" },
    { value: "ganho",       label: "Cliente (ganho)" },
    { value: "perdido",     label: "Perdido" },
  ];

  function label(options, value) {
    const option = options.find((item) => item.value === value);
    return option ? option.label : "";
  }
  let cache = null; // lista em memória (evita ler o localStorage toda hora)

  // Só os números do telefone: "(11) 91234-5678" → "11912345678"
  function digits(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  // Tira acentos e maiúsculas, para "joao" achar "João"
  function normalize(text) {
    return String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  function today() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  // Etiquetas do contato = ids das etiquetas (Configurações → Etiquetas).
  // Etiquetas antigas, que eram texto ("VIP"), viram a etiqueta de mesmo nome.
  function cleanTags(list) {
    if (!Array.isArray(list)) return [];
    const ids = list.map((item) => {
      if (typeof item === "number") return item;
      if (window.Tags && String(item).trim()) return Tags.ensure(String(item)).id;
      return null;
    });
    return [...new Set(ids.filter((id) => Number.isFinite(id)))];
  }

  // Etiquetas do contato que ainda existem (excluída em Configurações some daqui)
  function tagsOf(contact) {
    if (!window.Tags) return [];
    return contact.tags.map(Tags.get).filter(Boolean);
  }

  // Garante que todo contato tem todos os campos
  function clean(contact) {
    return {
      id: contact.id,
      name: String(contact.name || "").trim(),
      phone: String(contact.phone || "").trim(),
      email: String(contact.email || "").trim(),
      company: String(contact.company || "").trim(),
      photo: typeof contact.photo === "string" && contact.photo.startsWith("data:image/") ? contact.photo : "",
      origin: label(ORIGINS, contact.origin) ? contact.origin : "",
      status: label(STATUSES, contact.status) ? contact.status : "novo",
      tags: cleanTags(contact.tags),
      // "notes" era o nome antigo da descrição
      description: String(contact.description ?? contact.notes ?? ""),
      createdAt: contact.createdAt || today(),
    };
  }

  function read() {
    if (cache) return cache;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved)) return (cache = saved.map(clean));
    } catch {
      // sem localStorage ou dado estragado: usa os exemplos
    }
    return (cache = (window.exampleContacts || []).map(clean));
  }

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
      return true;
    } catch {
      return false;
    }
  }

  function copy(contact) {
    return contact ? { ...contact, tags: [...contact.tags] } : null;
  }

  // Todos, em ordem alfabética
  function all() {
    return read().map(copy).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  function get(id) {
    return copy(read().find((contact) => contact.id === id));
  }

  // Acha o contato da conversa (pelo telefone; sem telefone, pelo nome).
  // Se ainda não existe, cria. Devolve o contato.
  function ensure({ name, phone }) {
    const list = read();
    const phoneDigits = digits(phone);
    const found = phoneDigits
      ? list.find((contact) => digits(contact.phone) === phoneDigits)
      : list.find((contact) => normalize(contact.name) === normalize(name));
    if (found) return copy(found);

    const contact = clean({ id: nextId(), name, phone });
    list.push(contact);
    write();
    return copy(contact);
  }

  function nextId() {
    return read().reduce((max, contact) => Math.max(max, contact.id), 0) + 1;
  }

  // Cria (sem id) ou atualiza (com id). Devolve { ok, contact }.
  // ok = false: o navegador bloqueou o armazenamento.
  function save(data) {
    const list = read();
    const position = list.findIndex((contact) => contact.id === data.id);
    const contact = clean(position === -1
      ? { ...data, id: nextId(), createdAt: today() }
      : { ...list[position], ...data });
    if (position === -1) list.push(contact);
    else list[position] = contact;
    return { ok: write(), contact: copy(contact) };
  }

  function remove(id) {
    cache = read().filter((contact) => contact.id !== id);
    return write();
  }

  // Confere os dados. Devolve os erros por campo ({} = tudo certo).
  function validate(data, id) {
    const errors = {};
    const name  = String(data.name || "").trim();
    const phone = String(data.phone || "").trim();
    const email = String(data.email || "").trim();

    if (name === "") errors.name = "Informe o nome.";
    else if (name.length < 2) errors.name = "O nome deve ter pelo menos 2 letras.";

    if (phone !== "") {
      const count = digits(phone).length;
      if (count < 10 || count > 13) errors.phone = "Digite o telefone com DDD.";
      else if (read().some((contact) => contact.id !== id && digits(contact.phone) === digits(phone))) {
        errors.phone = "Este telefone já é de outro contato.";
      }
    }
    if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Digite um e-mail válido.";
    }
    return errors;
  }

  // Outra aba (ou janela) mudou os contatos: esquece a lista em memória e avisa
  const listeners = [];
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY && event.key !== null) return;
    cache = null;
    listeners.forEach((listener) => listener());
  });
  // Página que voltou pelo botão "Voltar" pode estar com a lista antiga
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    cache = null;
    listeners.forEach((listener) => listener());
  });

  function onChange(listener) {
    listeners.push(listener);
  }

  // Bolinha do contato: a foto, ou a primeira letra do nome se não tiver foto
  function fillAvatar(element, contact) {
    const name = String(contact?.name || "").trim();
    if (contact?.photo) {
      const img = document.createElement("img");
      img.className = "avatar-photo";
      img.src = contact.photo;
      img.alt = "";
      element.replaceChildren(img);
    } else {
      element.textContent = (name[0] || "?").toUpperCase();
    }
  }

  return { all, get, ensure, save, remove, validate, onChange, normalize, digits,
    ORIGINS, STATUSES, label, fillAvatar, tagsOf };
})();
