// =========================================================
// FUNÇÕES ÚTEIS — LinkOn Chatbot
// Pequenas funções usadas por várias telas. Precisa vir ANTES
// dos outros scripts da tela:
//   <script src="../../Compartilhado/Scripts/util.js"></script>
// =========================================================


// ---------------------------------------------------------
// DADOS GUARDADOS NO NAVEGADOR (localStorage)
// O try/catch evita erro se o navegador bloquear o localStorage
// (ex.: modo anônimo de alguns navegadores) ou se o dado estiver
// estragado. Nesses casos a tela continua funcionando, só não salva.
// ---------------------------------------------------------
const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },

  // Devolve true se salvou
  set(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  },

  remove(key) {
    try { localStorage.removeItem(key); } catch { /* nada a apagar */ }
  },

  // Lê um objeto/lista salvo como JSON; null se não tiver ou estiver estragado
  getJSON(key) {
    try { return JSON.parse(this.get(key)); } catch { return null; }
  },

  setJSON(key, value) {
    return this.set(key, JSON.stringify(value));
  },

  // Lê uma lista; se não tiver nada salvo, usa a lista de exemplo (copiada)
  getList(key, examples = []) {
    const saved = this.getJSON(key);
    return Array.isArray(saved) ? saved : examples.map((item) => ({ ...item }));
  },
};


// ---------------------------------------------------------
// TEXTO
// Tira acentos e maiúsculas, para "coracao" achar "coração"
// ---------------------------------------------------------
function normalizeText(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}


// ---------------------------------------------------------
// ERRO EMBAIXO DO CAMPO DE FORMULÁRIO
// Cada campo tem um <small> com o id "<id-do-campo>-error".
// Com mensagem, a borda fica vermelha; sem mensagem, volta ao normal.
// ---------------------------------------------------------
function showFieldError(input, message) {
  document.getElementById(input.id + "-error").textContent = message;
  input.classList.toggle("invalid", Boolean(message));
}
