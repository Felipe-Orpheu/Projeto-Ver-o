// =========================================================
// MOTIVOS DE ENCERRAMENTO — LinkOn Chatbot
// Os motivos são criados em Configurações → Motivos de encerramento
// e aparecem na lista do botão "Encerrar atendimento" (Conversas).
// Enquanto não há servidor, ficam guardados no navegador
// (localStorage, chave "motivosEncerramento"). Não há motivos prontos:
// a lista começa vazia e só tem os motivos criados em Configurações.
//
// Cada motivo tem este formato:
//   { id: 1, name: "Problema resolvido" }
// A lista fica na ordem em que os motivos foram criados.
//
// Uso:  CloseReasons.all()  CloseReasons.get(id)
//       CloseReasons.save(dados)  CloseReasons.remove(id)
//       CloseReasons.validateName(nome, id)
//       CloseReasons.onChange(função)  — avisa quando outra aba mudar
// =========================================================

window.CloseReasons = (function () {
  const KEY = "motivosEncerramento";
  let cache = null;

  // Uma versão antiga já vinha com estes 6 motivos prontos (ids 1 a 6)
  // e os salvava junto com os criados. Eles são tirados uma vez só;
  // depois disso, quem criar um motivo com o mesmo nome o mantém.
  const OLD_DEFAULTS = [
    "Problema resolvido",
    "Dúvida respondida",
    "Venda realizada",
    "Cliente não respondeu",
    "Encaminhado para outro setor",
    "Atendimento duplicado",
  ];
  const CLEANED_KEY = "motivosEncerramentoSemPadrao";

  const clean = (reason) => ({ id: Number(reason.id), name: String(reason.name || "").trim() });

  function read() {
    if (!cache) {
      cache = store.getList(KEY).map(clean);
      if (!store.get(CLEANED_KEY)) {
        const before = cache.length;
        cache = cache.filter((reason) => OLD_DEFAULTS[reason.id - 1] !== reason.name);
        if (cache.length !== before) write();
        store.set(CLEANED_KEY, "1");
      }
    }
    return cache;
  }

  const write = () => store.setJSON(KEY, cache);

  function nextId() {
    return read().reduce((biggest, reason) => Math.max(biggest, reason.id), 0) + 1;
  }

  // Todos, na ordem em que foram criados
  function all() {
    return read().map((reason) => ({ ...reason }));
  }

  function get(id) {
    const reason = read().find((item) => item.id === Number(id));
    return reason ? { ...reason } : null;
  }

  // Cria (sem id) ou atualiza (com id). Devolve { ok, reason }.
  function save(data) {
    const list = read();
    const position = list.findIndex((reason) => reason.id === data.id);
    const reason = clean(position === -1 ? { ...data, id: nextId() } : { ...list[position], ...data });
    if (position === -1) list.push(reason);
    else list[position] = reason;
    return { ok: write(), reason: { ...reason } };
  }

  function remove(id) {
    cache = read().filter((reason) => reason.id !== id);
    return write();
  }

  // "" = nome bom; senão, a mensagem de erro
  function validateName(name, id) {
    const text = String(name || "").trim();
    if (text === "") return "Informe o motivo.";
    if (text.length > 60) return "Use no máximo 60 letras.";
    if (read().some((reason) => reason.id !== id && normalizeText(reason.name) === normalizeText(text))) {
      return "Já existe um motivo com este nome.";
    }
    return "";
  }

  // Outra aba mudou os motivos: esquece a lista em memória e avisa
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

  const onChange = (listener) => listeners.push(listener);

  return { all, get, save, remove, validateName, onChange };
})();
