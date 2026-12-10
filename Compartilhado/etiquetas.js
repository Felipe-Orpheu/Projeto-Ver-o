// =========================================================
// ETIQUETAS — LinkOn Chatbot
// As etiquetas são criadas em Configurações → Etiquetas e depois
// escolhidas no perfil de cada contato (Conversas e Contatos).
// Enquanto não há servidor, ficam guardadas no navegador
// (localStorage, chave "etiquetas"). Sem nada salvo ainda, começa
// com os exemplos de etiquetas-exemplo.js (se ele estiver ligado).
//
// Cada etiqueta tem este formato:
//   { id: 1, name: "VIP", color: "#16a34a" }
// O contato guarda só os ids das etiquetas dele: mudou o nome ou a
// cor aqui, muda em todos os contatos.
//
// Uso:  Tags.all()  Tags.get(id)  Tags.findByName(nome)  Tags.ensure(nome)
//       Tags.save(dados)  Tags.remove(id)  Tags.validateName(nome, id)
//       Tags.paint(elemento, etiqueta)  — põe a cor da etiqueta no elemento
//       Tags.onChange(função)  — avisa quando outra aba mudar as etiquetas
//       Tags.COLORS — cores que dá para escolher
// =========================================================

window.Tags = (function () {
  const KEY = "etiquetas";
  let cache = null;

  // Cores para escolher na janela da etiqueta
  const COLORS = [
    { value: "#16a34a", label: "Verde" },
    { value: "#2563eb", label: "Azul" },
    { value: "#7c3aed", label: "Roxo" },
    { value: "#db2777", label: "Rosa" },
    { value: "#dc2626", label: "Vermelho" },
    { value: "#ea580c", label: "Laranja" },
    { value: "#ca8a04", label: "Amarelo" },
    { value: "#64748b", label: "Cinza" },
  ];

  function normalize(text) {
    return String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }

  function clean(tag) {
    return {
      id: Number(tag.id),
      name: String(tag.name || "").trim(),
      color: COLORS.some((color) => color.value === tag.color) ? tag.color : COLORS[0].value,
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
    return (cache = (window.exampleTags || []).map(clean));
  }

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
      return true;
    } catch {
      return false;
    }
  }

  // Id novo: nunca repete o de uma etiqueta excluída (senão um contato
  // que tinha a etiqueta antiga ganharia a nova sem ninguém escolher)
  function nextId() {
    const max = read().reduce((biggest, tag) => Math.max(biggest, tag.id), 0);
    return Math.max(max + 1, Date.now());
  }

  // Todas, em ordem alfabética
  function all() {
    return read().map((tag) => ({ ...tag })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  function get(id) {
    const tag = read().find((item) => item.id === Number(id));
    return tag ? { ...tag } : null;
  }

  function findByName(name) {
    const tag = read().find((item) => normalize(item.name) === normalize(name));
    return tag ? { ...tag } : null;
  }

  // Acha pelo nome ou cria (usado para converter etiquetas antigas, que eram texto)
  function ensure(name) {
    const found = findByName(name);
    if (found) return found;
    const tag = clean({ id: nextId(), name });
    read().push(tag);
    write();
    return { ...tag };
  }

  // Cria (sem id) ou atualiza (com id). Devolve { ok, tag }.
  function save(data) {
    const list = read();
    const position = list.findIndex((tag) => tag.id === data.id);
    const tag = clean(position === -1 ? { ...data, id: nextId() } : { ...list[position], ...data });
    if (position === -1) list.push(tag);
    else list[position] = tag;
    return { ok: write(), tag: { ...tag } };
  }

  function remove(id) {
    cache = read().filter((tag) => tag.id !== id);
    return write();
  }

  // "" = nome bom; senão, a mensagem de erro
  function validateName(name, id) {
    const text = String(name || "").trim();
    if (text === "") return "Informe o nome da etiqueta.";
    if (text.length > 30) return "Use no máximo 30 letras.";
    if (read().some((tag) => tag.id !== id && normalize(tag.name) === normalize(text))) {
      return "Já existe uma etiqueta com este nome.";
    }
    return "";
  }

  // Cor da etiqueta no elemento (o estilo .tag-chip fica no layout.css)
  function paint(element, tag) {
    element.style.setProperty("--tag-cor", tag.color);
  }

  // Outra aba mudou as etiquetas: esquece a lista em memória e avisa
  const listeners = [];
  function changed() {
    cache = null;
    listeners.forEach((listener) => listener());
  }
  window.addEventListener("storage", (event) => {
    if (event.key === KEY || event.key === null) changed();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) changed();
  });

  function onChange(listener) {
    listeners.push(listener);
  }

  return { all, get, findByName, ensure, save, remove, validateName, paint, onChange, COLORS };
})();
