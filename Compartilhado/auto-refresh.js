// =========================================================
// ATUALIZAÇÃO AUTOMÁTICA — LinkOn Chatbot
// Recarrega a página sempre que a aba volta a ficar visível
// (ao trocar de aba, restaurar a janela minimizada ou voltar
// pelo botão "Voltar"), para mostrar sempre a versão mais nova.
// Atenção: o que estiver digitado nos campos é perdido ao recarregar.
// Basta incluir este arquivo em qualquer tela:
//   <script src="../Compartilhado/auto-refresh.js"></script>
// =========================================================

(function () {
  // 1. A aba volta a aparecer (troca de aba ou janela restaurada)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") location.reload();
  });

  // 2. A página veio da memória do navegador (botão "Voltar"/"Avançar"),
  //    que mostraria a versão antiga sem buscar de novo
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
})();
