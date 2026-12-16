// =========================================================
// ATUALIZAÇÃO AUTOMÁTICA — LinkOn Chatbot
// Quando a aba volta a ficar visível (troca de aba, janela
// restaurada ou botão "Voltar"), confere se algum arquivo da
// tela (HTML, CSS ou JS) mudou. Só recarrega se mudou de verdade.
// Antes recarregava SEMPRE, e a tela piscava em branco toda vez
// que se trocava de aba.
//
// A conferência precisa que o site esteja aberto por um servidor
// (ex.: Live Server do VS Code). Aberto direto do arquivo
// (file://), o navegador não deixa conferir e a página não recarrega.
// Basta incluir este arquivo em qualquer tela:
//   <script src="../../Compartilhado/Scripts/auto-refresh.js"></script>
// =========================================================

(function () {
  // Arquivos desta tela: a própria página + CSS + JS. A lista é feita
  // uma vez só, ao abrir: um script carregado depois (ex.: a lista de
  // emojis) não pode mudar a conta e fazer a tela recarregar à toa.
  let files = null;
  function pageFiles() {
    if (!files) {
      const assets = document.querySelectorAll("link[rel='stylesheet'][href], script[src]");
      files = [location.href.split("#")[0], ...[...assets].map((item) => item.href || item.src)];
    }
    return files;
  }

  // "Impressão digital" curta do conteúdo (para comparar sem guardar tudo)
  function hash(text) {
    let value = 5381;
    for (let i = 0; i < text.length; i++) value = (value * 33 + text.charCodeAt(i)) | 0;
    return value;
  }

  // Lê todos os arquivos sem usar o cache; null se não der para ler
  async function readVersion() {
    try {
      const texts = await Promise.all(pageFiles().map(async (url) => {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) throw new Error(response.status);
        return response.text();
      }));
      return hash(texts.join("\u0000"));
    } catch {
      return null;
    }
  }

  let loadedVersion = null; // versão que está na tela agora
  let checking = false;

  async function reloadIfChanged() {
    if (checking || loadedVersion === null) return;
    checking = true;
    const current = await readVersion();
    checking = false;
    if (current !== null && current !== loadedVersion) location.reload();
  }

  // Guarda a versão aberta, sem atrapalhar o carregamento da tela
  function rememberVersion() {
    readVersion().then((version) => { loadedVersion = version; });
  }
  if (document.readyState === "complete") rememberVersion();
  else window.addEventListener("load", rememberVersion, { once: true });

  // 1. A aba volta a aparecer (troca de aba ou janela restaurada)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") reloadIfChanged();
  });

  // 2. A página veio da memória do navegador (botão "Voltar"/"Avançar")
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) reloadIfChanged();
  });
})();
