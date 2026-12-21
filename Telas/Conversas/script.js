// =========================================================
// CONVERSAS — LinkOn Chatbot
// Na lateral esquerda: abas Ativos, Pendentes e Grupos, e as outras
// (Fechados...) no botão ⋮; cada uma com a sua lista de conversas.
// No resto da tela: a conversa aberta, com as mensagens.
// Tema e menu ficam em ../../Compartilhado/Scripts/layout.js
// =========================================================


// ---------------------------------------------------------
// 1. DADOS DAS CONVERSAS
// Ainda não há nenhuma conversa vinculada. Quando houver um servidor,
// as conversas devem vir dele (com fetch), e não ficar escritas aqui.
// Enquanto isso, se o arquivo dados-exemplo.js estiver ligado no
// index.html, as conversas de exemplo dele são usadas.
// Cada conversa da lista deve ter este formato:
//   {
//     name: "Maria Souza",
//     phone: "(11) 91234-5678", // liga a conversa ao perfil do contato (ver seção 10)
//     lastMessage: "Obrigada!",
//     time: "14:32",
//     unread: 2,                // mensagens não lidas; 0 não mostra a bolinha
//     messages: [               // mensagens, da mais antiga para a mais nova
//       { from: "contact", text: "Olá!", time: "14:30" },     // enviada pelo contato
//       { from: "agent",   text: "Oi, Maria!", time: "14:31" }, // enviada pelo atendente
//     ],
//   }
// ---------------------------------------------------------
const conversations = window.exampleConversations || {
  active: [],  // Ativos: em atendimento agora
  pending: [], // Pendentes: esperando um atendente
  groups: [],  // Grupos: conversas em grupo
  closed: [],  // Fechados: atendimentos encerrados
};

// Nome de cada aba (aparece embaixo do nome na conversa aberta)
// e o aviso mostrado quando ela está vazia
const TABS = {
  active:  { name: "Ativo",    empty: "Nenhuma conversa ativa" },
  pending: { name: "Pendente", empty: "Nenhuma conversa pendente" },
  groups:  { name: "Grupo",    empty: "Nenhum grupo" },
  closed:  { name: "Fechado",  empty: "Nenhuma conversa fechada" },
};

let currentTab = "active";
let openedConversation = null; // conversa aberta no resto da tela (null = nenhuma)


// ---------------------------------------------------------
// 2. QUANTIDADE AO LADO DO NOME DE CADA ABA
// ---------------------------------------------------------
function renderCounts() {
  for (const tab of Object.keys(TABS)) {
    document.getElementById(`count-${tab}`).textContent =
      conversations[tab].length.toLocaleString("pt-BR");
  }
}

// Contato (perfil) da conversa. Grupos não têm perfil.
// Na primeira vez, acha o contato pelo telefone (ou cria um novo)
// e guarda o id dele na conversa (ver ../../Compartilhado/Scripts/contatos.js).
function isGroup(conversation) {
  return conversations.groups.includes(conversation);
}

function contactOf(conversation) {
  if (isGroup(conversation)) return null;
  let contact = conversation.contactId ? Contacts.get(conversation.contactId) : null;
  if (!contact) {
    contact = Contacts.ensure({ name: conversation.name, phone: conversation.phone });
    conversation.contactId = contact.id;
  }
  return contact;
}

// Nome mostrado: o do perfil (se foi editado lá, muda aqui também)
function displayName(conversation) {
  const contact = contactOf(conversation);
  return contact ? contact.name : conversation.name;
}


// ---------------------------------------------------------
// 3. LISTA DA ABA ESCOLHIDA (lateral esquerda)
// Cada conversa vira uma linha: bolinha com a inicial do nome,
// nome e última mensagem, horário e mensagens não lidas.
// Clicar (ou Enter) numa linha abre a conversa no resto da tela.
// ---------------------------------------------------------
const list        = document.getElementById("conversation-list");
const searchInput = document.getElementById("conversation-search");

// Tira acentos e maiúsculas, para "joao" achar "João"
function normalizeSearch(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function renderList() {
  const items = conversations[currentTab];
  list.innerHTML = "";
  list.setAttribute("aria-labelledby", `tab-${currentTab}`);

  // Pesquisa: fica só quem tem o texto no nome ou na última mensagem.
  // Guarda a posição original (index) para abrir a conversa certa ao clicar.
  const query = normalizeSearch(searchInput.value.trim());
  const visible = items
    .map((conversation, index) => ({ conversation, index }))
    .filter(({ conversation }) =>
      normalizeSearch(`${displayName(conversation)} ${conversation.lastMessage || ""}`).includes(query));

  // Aba vazia (ou pesquisa sem resultado): mostra o aviso no lugar da lista
  if (visible.length === 0) {
    const empty = document.createElement("li");
    empty.className = "conversation-empty";
    empty.textContent = items.length === 0 ? TABS[currentTab].empty : "Nenhuma conversa encontrada";
    list.append(empty);
    return;
  }

  visible.forEach(({ conversation, index }) => {
    const row = document.createElement("li");
    row.className = "conversation";
    row.tabIndex = 0; // dá para chegar na conversa com a tecla Tab
    row.dataset.index = index;
    if (conversation === openedConversation) {
      row.classList.add("opened");
      row.setAttribute("aria-current", "true");
    }

    const avatar = document.createElement("span");
    avatar.className = "conversation-avatar";
    const shownName = displayName(conversation);
    // Foto do contato (ou a inicial). Grupo: sempre a inicial.
    Contacts.fillAvatar(avatar, contactOf(conversation) || { name: shownName });

    const text = document.createElement("div");
    text.className = "conversation-text";
    const name = document.createElement("strong");
    name.textContent = shownName;
    const message = document.createElement("span");
    message.textContent = conversation.lastMessage || "";
    text.append(name, message);

    const meta = document.createElement("div");
    meta.className = "conversation-meta";
    const time = document.createElement("span");
    time.textContent = conversation.time || "";
    meta.append(time);
    if (conversation.unread > 0) {
      const unread = document.createElement("span");
      unread.className = "conversation-unread";
      unread.textContent = conversation.unread;
      meta.append(unread);
    }

    row.append(avatar, text, meta);
    list.append(row);
  });
}

// A lista é filtrada enquanto a pessoa digita. O texto também vai para
// o endereço da página (?busca=), para não sumir quando a página
// recarregar sozinha (ver ../../Compartilhado/Scripts/auto-refresh.js).
searchInput.addEventListener("input", () => {
  renderList();
  const url = new URL(location.href);
  if (searchInput.value) url.searchParams.set("busca", searchInput.value);
  else url.searchParams.delete("busca");
  history.replaceState(null, "", url);
});

list.addEventListener("click", (event) => {
  const row = event.target.closest(".conversation");
  if (row) openConversation(conversations[currentTab][Number(row.dataset.index)]);
});

list.addEventListener("keydown", (event) => {
  const row = event.target.closest(".conversation");
  if (row && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openConversation(conversations[currentTab][Number(row.dataset.index)]);
  }
});


// ---------------------------------------------------------
// 4. CONVERSA ABERTA (resto da tela)
// Mostra o nome do contato em cima e as mensagens embaixo:
// as do contato à esquerda e as do atendente à direita, em verde.
// Abrir a conversa zera as mensagens não lidas dela.
// No celular, a conversa ocupa a tela toda e o botão ← volta para a lista.
// ---------------------------------------------------------
const chatPage    = document.getElementById("chat-page");
const placeholder = document.getElementById("chat-placeholder");
const chatWindow  = document.getElementById("chat-window");
const messageList = document.getElementById("messages");

// Tamanho do arquivo em texto curto: 2048 → "2 KB", 3500000 → "3,3 MB"
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${units[unit]}`;
}

// Conteúdo de uma mensagem, conforme o tipo (message.type):
//   sem tipo (texto) → o texto
//   "image"          → a imagem (clicar abre em tamanho real numa nova aba)
//   "video"          → o vídeo, com os controles de tocar/pausar
//   "file"           → cartãozinho com ícone, nome e tamanho (clicar baixa)
// Mensagens com arquivo têm: url, fileName e fileSize (em bytes)
function renderMessageContent(message) {
  if (message.type === "image") {
    const link = document.createElement("a");
    link.className = "message-image";
    link.href = message.url;
    link.target = "_blank";
    link.rel = "noopener";
    const image = document.createElement("img");
    image.src = message.url;
    image.alt = message.fileName || "Imagem";
    link.append(image);
    return link;
  }

  if (message.type === "video") {
    const video = document.createElement("video");
    video.className = "message-video";
    video.src = message.url;
    video.controls = true;
    video.preload = "metadata"; // carrega só o primeiro quadro, não o vídeo todo
    return video;
  }

  if (message.type === "file") {
    const link = document.createElement("a");
    link.className = "message-file";
    link.href = message.url;
    link.download = message.fileName || "arquivo";

    link.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>';
    const info = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = message.fileName || "Arquivo";
    const size = document.createElement("small");
    size.textContent = message.fileSize != null ? formatFileSize(message.fileSize) : "";
    info.append(name, size);
    link.append(info);
    return link;
  }

  const text = document.createElement("p");
  text.textContent = message.text;
  return text;
}

// Texto curto da última mensagem, para mostrar na lista da esquerda
function previewOf(message) {
  if (message.type === "image") return "📷 Imagem";
  if (message.type === "video") return "🎬 Vídeo";
  if (message.type === "file")  return `📄 ${message.fileName || "Arquivo"}`;
  if (message.type === "note")  return `🔒 Nota interna: ${message.text}`;
  return message.text;
}

// Classe do balão: nota interna (amarelo), atendente (direita) ou contato (esquerda)
function bubbleClassOf(message) {
  if (message.type === "note") return "message message-note";
  return message.from === "agent" ? "message message-agent" : "message message-contact";
}

function renderMessages(conversation) {
  messageList.innerHTML = "";
  const messages = conversation.messages || [];

  if (messages.length === 0) {
    const empty = document.createElement("li");
    empty.className = "messages-empty";
    empty.textContent = "Nenhuma mensagem nesta conversa ainda";
    messageList.append(empty);
  }

  messages.forEach((message) => {
    const bubble = document.createElement("li");
    bubble.className = bubbleClassOf(message);

    // Nota interna: etiqueta com cadeado em cima do texto
    if (message.type === "note") {
      const label = document.createElement("span");
      label.className = "note-label";
      label.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' +
        "Nota Interna";
      bubble.append(label);
    }

    const time = document.createElement("span");
    time.className = "message-time";
    time.textContent = message.time || "";

    bubble.append(renderMessageContent(message), time);
    messageList.append(bubble);
  });

  messageList.scrollTop = messageList.scrollHeight; // mostra a mensagem mais nova
}

function openConversation(conversation) {
  openedConversation = conversation;
  conversation.unread = 0;

  renderChatHeader();
  closeChat.hidden = currentTab === "closed"; // a fechada já está encerrada
  setCloseConfirmOpen(false);

  placeholder.hidden = true;
  chatWindow.hidden  = false;
  chatPage.classList.add("chat-open");
  renderMessages(conversation);
  renderList(); // destaca a conversa aberta e tira a bolinha de não lidas
  resetComposer();
  // Perfil aberto: passa a mostrar o contato desta conversa (grupo não tem: fecha)
  if (isProfileOpen()) {
    if (contactOf(conversation)) showProfile(conversation);
    else setProfileOpen(false);
  }
  if (!composer.hidden && !composerInput.disabled) composerInput.focus(); // já dá para começar a escrever
}

// Nome e bolinha em cima da conversa. Clicar neles abre o perfil.
const chatContact = document.getElementById("chat-contact");

function renderChatHeader() {
  const conversation = openedConversation;
  if (!conversation) return;
  const name = displayName(conversation);
  const hasProfile = Boolean(contactOf(conversation));
  Contacts.fillAvatar(document.getElementById("chat-avatar"), contactOf(conversation) || { name });
  document.getElementById("chat-name").textContent   = name;
  // Conversa fechada mostra também o motivo do encerramento
  const reason = currentTab === "closed" && conversation.closeReason;
  document.getElementById("chat-status").textContent =
    reason ? `${TABS[currentTab].name} · ${reason}` : TABS[currentTab].name;
  chatContact.disabled = !hasProfile;
  chatContact.title = hasProfile ? "Ver perfil do contato" : "";
}

function closeConversation() {
  setProfileOpen(false);
  openedConversation = null;
  placeholder.hidden = false;
  chatWindow.hidden  = true;
  chatPage.classList.remove("chat-open");
  renderList();
}

document.getElementById("chat-back").addEventListener("click", closeConversation);


// ----- Encerrar atendimento (todas as abas, menos Fechados) -----
// O botão fica na ponta direita do cabeçalho da conversa. Clicar abre
// uma caixinha para escolher o MOTIVO do encerramento; confirmando, a
// conversa guarda o motivo, sai da aba atual, vai para o topo de
// Fechados, a tela muda para a aba Fechados e a conversa continua
// aberta (já sem o campo para escrever, e com o motivo no cabeçalho).
// Quando houver um servidor, avise ele aqui (com fetch) do encerramento.
const closeChat        = document.getElementById("close-chat");
const closeChatButton  = document.getElementById("close-chat-button");
const closeChatConfirm = document.getElementById("close-chat-confirm");
const closeChatForm    = document.getElementById("close-chat-form");
const closeChatReasons = document.getElementById("close-chat-reasons");
const closeChatOk      = document.getElementById("close-chat-ok");

// Os motivos vêm de Configurações → Motivos de encerramento
// (../../Compartilhado/Scripts/motivos.js).

// A lista é montada de novo a cada vez que a caixinha abre, para já
// mostrar os motivos criados ou mudados em Configurações
function renderCloseReasons() {
  const names = CloseReasons.all().map((reason) => reason.name);
  closeChatReasons.replaceChildren(...names.map((name) => {
    const label = document.createElement("label");
    label.className = "close-chat-reason";
    const radio = document.createElement("input");
    radio.type  = "radio";
    radio.name  = "close-reason";
    radio.value = name;
    label.append(radio, name);
    return label;
  }));
}

// Motivo escolhido ("" se nenhum)
function selectedCloseReason() {
  const checked = closeChatForm.querySelector("input[name='close-reason']:checked");
  return checked ? checked.value : "";
}

function setCloseConfirmOpen(isOpen) {
  closeChatConfirm.hidden = !isOpen;
  closeChatButton.classList.toggle("open", isOpen);
  closeChatButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    // Sempre começa sem motivo escolhido
    renderCloseReasons();
    closeChatForm.reset();
    closeChatOk.disabled = true;
  }
}

closeChatButton.addEventListener("click", () => {
  const willOpen = closeChatConfirm.hidden;
  setCloseConfirmOpen(willOpen);
  // Foco no primeiro motivo (ou no "Cancelar", se não houver nenhum)
  if (willOpen) (closeChatReasons.querySelector("input") || document.getElementById("close-chat-cancel")).focus();
});

// Escolher um motivo libera o "Encerrar"
closeChatReasons.addEventListener("change", () => {
  closeChatOk.disabled = false;
});

document.getElementById("close-chat-cancel").addEventListener("click", () => {
  setCloseConfirmOpen(false);
  closeChatButton.focus();
});

closeChatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const conversation = openedConversation;
  if (!conversation) return;

  const reason = selectedCloseReason();
  if (!reason) return;
  conversation.closeReason = reason;
  conversation.closedAt    = new Date().toISOString();

  // Tira da aba em que está (Ativos, Pendentes, Grupos...) e põe em Fechados
  const position = conversations[currentTab].indexOf(conversation);
  if (position !== -1) conversations[currentTab].splice(position, 1);
  conversations.closed.unshift(conversation);

  renderCounts();
  selectTab("closed");
  openConversation(conversation);
});

// Clicar fora fecha a confirmação
document.addEventListener("click", (event) => {
  if (!closeChatConfirm.hidden && !event.target.closest("#close-chat")) setCloseConfirmOpen(false);
});

// Esc fecha a confirmação e volta para o botão
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !closeChatConfirm.hidden) {
    setCloseConfirmOpen(false);
    closeChatButton.focus();
  }
});


// ---------------------------------------------------------
// 5. MENSAGEM NOVA DE UM CONTATO
// receiveMessage("pending", { name: "Maria Souza", phone: "(11) 91234-5678" },
//                { from: "contact", text: "Oi", time: "14:40" })
// Coloca a mensagem na conversa desse telefone (sem telefone, desse
// nome), dentro da aba indicada; se a conversa ainda não existe, cria
// uma nova. Também aceita só o nome: receiveMessage("pending", "Maria", ...).
// A conversa sobe para o topo da lista e, se não estiver aberta,
// ganha +1 na bolinha de não lidas.
// Quando houver um servidor, é esta função que deve ser chamada
// a cada mensagem que chegar.
// ---------------------------------------------------------
function receiveMessage(tab, sender, message) {
  const { name, phone = "" } = typeof sender === "string" ? { name: sender } : sender;
  const phoneDigits = Contacts.digits(phone);
  const conversation = conversations[tab].find((item) => phoneDigits
      ? Contacts.digits(item.phone) === phoneDigits
      : item.name === name)
    || { name, phone, unread: 0, messages: [] };
  addMessage(tab, conversation, message);
}

// Coloca a mensagem na conversa, sobe a conversa para o topo da aba
// e atualiza a lista, os números e (se estiver aberta) as mensagens
function addMessage(tab, conversation, message) {
  const tabList = conversations[tab];
  const position = tabList.indexOf(conversation);
  if (position !== -1) tabList.splice(position, 1); // tira da posição antiga
  tabList.unshift(conversation);                    // e coloca no topo

  contactOf(conversation); // cliente novo já entra na tela Contatos
  conversation.messages = conversation.messages || [];
  conversation.messages.push(message);
  conversation.lastMessage = previewOf(message);
  conversation.time = message.time;

  if (conversation === openedConversation) {
    renderMessages(conversation);
  } else if (message.from !== "agent") {
    conversation.unread = (conversation.unread || 0) + 1;
  }

  renderCounts();
  if (tab === currentTab) renderList();
}


// ---------------------------------------------------------
// 6. CAMPO PARA ESCREVER E ENVIAR MENSAGENS
// A mensagem enviada aparece na conversa aberta, à direita, como
// mensagem do atendente, com o horário de agora.
// Enter envia; Shift + Enter pula linha. O campo cresce conforme o
// texto, até umas 6 linhas. Sem texto, o botão de enviar fica apagado.
// Nas conversas fechadas não dá para escrever; nas pendentes, o campo
// dá lugar ao aviso com o botão "Aceitar".
// Por enquanto a mensagem só aparece na tela: quando houver um
// servidor, ela também deve ser enviada para ele (com fetch) aqui.
// ---------------------------------------------------------
const composer      = document.getElementById("composer");
const composerInput = document.getElementById("composer-input");
const composerSend  = document.getElementById("composer-send");
const acceptBar     = document.getElementById("accept-bar");
const acceptButton  = document.getElementById("accept-button");

// Ajusta a altura do campo ao texto e liga/desliga o botão de enviar
function updateComposer() {
  composerInput.style.height = "auto";
  // scrollHeight não conta a borda: soma ela para não aparecer barra de rolagem
  const border = composerInput.offsetHeight - composerInput.clientHeight;
  composerInput.style.height = `${composerInput.scrollHeight + border}px`;
  composerSend.disabled = composerInput.disabled || composerInput.value.trim() === "";

  // O campo flutua por cima das mensagens: o espaço embaixo delas
  // acompanha a altura do campo, para a última não ficar escondida.
  // Se a conversa estava no fim, continua no fim.
  const wasAtEnd = messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight < 40;
  const bannerSpace = isNoteMode ? noteBanner.offsetHeight + 8 : 0; // aviso da nota interna, em cima do campo
  // Nas pendentes o campo some e o aviso "Aceite o atendimento" fica no lugar dele
  const bottomHeight = composer.hidden ? acceptBar.offsetHeight : composer.offsetHeight;
  messageList.style.paddingBottom = `${bottomHeight + bannerSpace + 36}px`;
  if (wasAtEnd) messageList.scrollTop = messageList.scrollHeight;
}

// Chamada ao abrir uma conversa: limpa o campo e, se a conversa
// estiver fechada, desliga o campo. Se estiver pendente, troca o
// campo pelo aviso com o botão "Aceitar".
function resetComposer() {
  const isClosed  = currentTab === "closed";
  const isPending = currentTab === "pending";
  composer.hidden     = isPending;
  acceptBar.hidden    = !isPending;
  composerInput.value = "";
  composerInput.disabled = isClosed;
  composerInput.placeholder = isClosed
    ? "Atendimento encerrado: não é possível enviar mensagens"
    : "Escreva uma mensagem...";
  attachToggle.disabled = isClosed;
  emojiToggle.disabled  = isClosed;
  setEmojiPanelOpen(false);
  setAttachMenuOpen(false);
  setNoteMode(false);
  updateComposer();
}

// ----- Modo "nota interna" -----
// Escolhido no menu do "+". O campo fica amarelo, com um aviso em cima,
// e a próxima mensagem enviada vira uma nota interna: só a equipe vê,
// o cliente não recebe. Depois de enviar a nota (ou em "Cancelar" /
// tecla Esc), o campo volta a enviar mensagens normais.
// Quando houver um servidor, a nota deve ser guardada nele, mas NUNCA
// enviada ao cliente.
const noteBanner = document.getElementById("note-banner");
let isNoteMode = false;

function setNoteMode(isOn) {
  isNoteMode = isOn;
  composer.classList.toggle("note-mode", isOn);
  noteBanner.hidden = !isOn;
  if (!composerInput.disabled) {
    composerInput.placeholder = isOn
      ? "Escreva uma nota interna para a equipe..."
      : "Escreva uma mensagem...";
  }
  updateComposer();
}

document.getElementById("note-cancel").addEventListener("click", () => {
  setNoteMode(false);
  composerInput.focus();
});

function sendMessage() {
  const text = composerInput.value.trim();
  if (!text || !openedConversation || composerInput.disabled) return;

  const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const message = isNoteMode
    ? { from: "agent", type: "note", text, time } // nota interna: só a equipe vê
    : { from: "agent", text, time };
  addMessage(currentTab, openedConversation, message);

  composerInput.value = "";
  setNoteMode(false); // a próxima mensagem volta a ser normal
  composerInput.focus();
}

composer.addEventListener("submit", (event) => {
  event.preventDefault(); // não recarrega a página
  sendMessage();
});

composerInput.addEventListener("input", updateComposer);

composerInput.addEventListener("keydown", (event) => {
  // isComposing: não envia no meio de um acento sendo digitado
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage();
  }
});


// ----- Aceitar atendimento (conversas pendentes) -----
// Tira a conversa de Pendentes, coloca no topo de Ativos, muda para a
// aba Ativos e deixa a conversa aberta, já com o campo para escrever.
// Quando houver um servidor, avise ele aqui (com fetch) que este
// atendente aceitou a conversa.
acceptButton.addEventListener("click", () => {
  const conversation = openedConversation;
  if (!conversation) return;

  const position = conversations.pending.indexOf(conversation);
  if (position !== -1) conversations.pending.splice(position, 1);
  conversations.active.unshift(conversation);

  renderCounts();
  selectTab("active");
  openConversation(conversation);
});


// ---------------------------------------------------------
// 7. BOTÃO "+": ENVIAR IMAGEM, VÍDEO, ARQUIVOS OU NOTA INTERNA
// O "+" abre um menuzinho acima dele. Cada opção abre a janela do
// computador para escolher um ou mais arquivos daquele tipo
// ("Nota interna" não abre janela: muda o campo para o modo nota, na seção 6).
// Cada arquivo escolhido vira uma mensagem do atendente na conversa.
// O menu fecha ao escolher, ao clicar fora ou com a tecla Esc.
// Por enquanto o arquivo só aparece na tela (URL.createObjectURL cria
// um endereço temporário, que some ao recarregar a página). Quando
// houver um servidor, o arquivo deve ser enviado para ele aqui.
// ---------------------------------------------------------
const attachToggle = document.getElementById("attach-toggle");
const attachMenu   = document.getElementById("attach-menu");
const fileInputs = {
  image: document.getElementById("file-image"),
  video: document.getElementById("file-video"),
  file:  document.getElementById("file-file"),
};

function setAttachMenuOpen(isOpen) {
  attachMenu.hidden = !isOpen;
  attachToggle.classList.toggle("open", isOpen); // o "+" gira e vira "×"
  attachToggle.setAttribute("aria-expanded", String(isOpen));
}

attachToggle.addEventListener("click", () => {
  const willOpen = attachMenu.hidden;
  setEmojiPanelOpen(false); // só um dos dois abertos por vez
  setAttachMenuOpen(willOpen);
  if (willOpen) attachMenu.querySelector("button").focus(); // teclado já entra no menu
});

attachMenu.addEventListener("click", (event) => {
  const option = event.target.closest("button[data-kind]");
  if (!option) return;
  setAttachMenuOpen(false);

  // Nota interna: não abre janela de arquivo, só muda o campo para o modo nota
  if (option.dataset.kind === "note") {
    setNoteMode(true);
    composerInput.focus();
    return;
  }
  fileInputs[option.dataset.kind].click(); // abre a janela de escolher arquivo
});

// Clicar fora do menu fecha ele
document.addEventListener("click", (event) => {
  if (!attachMenu.hidden && !event.target.closest(".attach")) setAttachMenuOpen(false);
});

// Esc fecha o menu e volta para o "+"; sem menu aberto, sai do modo nota
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!attachMenu.hidden) {
    setAttachMenuOpen(false);
    attachToggle.focus();
  } else if (isNoteMode && emojiPanel.hidden) { // com o painel de emojis aberto, Esc só fecha o painel
    setNoteMode(false);
  }
});

// Arquivos escolhidos: cada um vira uma mensagem
for (const [kind, input] of Object.entries(fileInputs)) {
  input.addEventListener("change", () => {
    if (!openedConversation) return;
    const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    for (const file of input.files) {
      addMessage(currentTab, openedConversation, {
        from: "agent",
        type: kind,
        url: URL.createObjectURL(file),
        fileName: file.name,
        fileSize: file.size,
        time,
      });
    }
    input.value = ""; // permite escolher o mesmo arquivo de novo depois
    composerInput.focus();
  });
}


// ---------------------------------------------------------
// 8. BOTÃO DE EMOJIS
// Abre um painel igual ao do WhatsApp: busca, tom de pele, abas de
// categorias (Recentes, Smileys e pessoas, Animais... Bandeiras) e
// todos os emojis do Unicode (a lista fica em emojis-dados.js e só é
// baixada na primeira vez que o painel abre — ver loadEmojiData).
// Clicar num emoji coloca ele no texto, onde está o cursor; o painel
// continua aberto para escolher mais. Fecha ao clicar fora, com Esc
// ou no botão de novo.
// ---------------------------------------------------------
const emojiToggle = document.getElementById("emoji-toggle");
const emojiPanel  = document.getElementById("emoji-panel");

const RECENT_KEY = "conversas.emojisRecentes"; // guardados no navegador
const TONE_KEY   = "conversas.tomDePele";
const RECENT_MAX = 36;

// Tons de pele: "" é o amarelo padrão, depois do mais claro ao mais escuro
const SKIN_TONES = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];

// Ícone de cada aba (as categorias vêm de emojis-dados.js)
const EMOJI_TAB_ICONS = {
  recentes: "🕘", smileys: "😀", animais: "🐻", comidas: "🍔", atividades: "⚽",
  viagens: "🚗", objetos: "💡", simbolos: "🔣", bandeiras: "🏳️",
};

let skinTone     = store.get(TONE_KEY) || "";
let emojiBuilt   = false; // o painel só é montado na primeira vez que abre
let emojiSearchIndex = []; // { button, text } para a busca
let emojiBody, emojiSearch, emojiRecentGrid, emojiResults, emojiResultsGrid, emojiEmpty;

// Coloca o tom de pele no emoji: entra logo depois do primeiro caractere
// (👍 + 🏽 = 👍🏽; 🏃‍♂️ vira 🏃🏽‍♂️)
function applySkinTone(emoji, tone) {
  if (!tone) return emoji;
  const chars = Array.from(emoji);
  const rest  = chars.slice(1);
  if (rest[0] === "️") rest.shift(); // o "seletor de emoji" sai quando entra o tom
  return chars[0] + tone + rest.join("");
}


// Descobre até que versão do Unicode o computador consegue desenhar.
// Emojis novos demais apareceriam como um quadradinho, então ficam de fora.
// O teste é demorado, então o resultado fica guardado no navegador e só
// é refeito quando o navegador/sistema muda (outro "userAgent").
const EMOJI_VERSIONS_KEY = "conversas.emojiVersoes";

function getSupportedEmojiVersions() {
  const saved = store.getJSON(EMOJI_VERSIONS_KEY);
  if (saved && saved.agent === navigator.userAgent && Array.isArray(saved.versions)) {
    return new Set(saved.versions);
  }
  const supported = testEmojiVersions();
  store.setJSON(EMOJI_VERSIONS_KEY, { agent: navigator.userAgent, versions: [...supported] });
  return supported;
}

function testEmojiVersions() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.font = '28px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textBaseline = "top";
  const refWidth = ctx.measureText("😀").width;

  function canDraw(emoji) {
    // ZWJ não suportado vira dois desenhos lado a lado: fica largo demais
    if (ctx.measureText(emoji).width > refWidth * 1.4) return false;
    ctx.clearRect(0, 0, 40, 40);
    ctx.fillText(emoji, 0, 0);
    const pixels = ctx.getImageData(0, 0, 40, 40).data;
    // Emoji de verdade é colorido; o quadradinho de "não sei desenhar" é cinza
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
      if (a > 0 && (Math.abs(r - g) > 30 || Math.abs(g - b) > 30)) return true;
    }
    return false;
  }

  // Testa um emoji de cada versão (o primeiro que não é bandeira)
  const samples = {};
  EMOJI_CATEGORIES.forEach((category) => {
    if (category.id === "bandeiras") return;
    category.emojis.forEach((item) => {
      const [emoji, version] = item.split("|");
      if (!samples[version]) samples[version] = emoji;
    });
  });

  const supported = new Set();
  for (const [version, emoji] of Object.entries(samples)) {
    if (canDraw(emoji)) supported.add(version);
  }
  return supported;
}

function createEmojiButton(emoji, name, hasTone) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.emoji = emoji;
  if (hasTone) button.dataset.tone = "1";
  button.textContent = hasTone ? applySkinTone(emoji, skinTone) : emoji;
  button.title = name;
  button.setAttribute("aria-label", name);
  return button;
}

function createEmojiSection(id, title) {
  const section = document.createElement("section");
  section.className = "emoji-section";
  section.dataset.category = id;
  const heading = document.createElement("p");
  heading.className = "emoji-group-title";
  heading.textContent = title;
  const grid = document.createElement("div");
  grid.className = "emoji-grid";
  section.append(heading, grid);
  return { section, grid };
}

// Monta o painel inteiro (busca, tons, abas e emojis)
function buildEmojiPanel() {
  emojiBuilt = true;
  const supported = getSupportedEmojiVersions();
  // Bandeiras: o Windows mostra só as letras (ex.: "BR"), mas o cliente
  // recebe a bandeira certinha no celular, então elas sempre aparecem.
  const isVisible = (version, categoryId) =>
    categoryId === "bandeiras" || supported.has(version);

  // Topo: busca e escolha do tom de pele
  const top = document.createElement("div");
  top.className = "emoji-top";
  emojiSearch = document.createElement("input");
  emojiSearch.type = "search";
  emojiSearch.className = "emoji-search";
  emojiSearch.placeholder = "Pesquisar emoji";
  emojiSearch.setAttribute("aria-label", "Pesquisar emoji");

  const toneToggle = document.createElement("button");
  toneToggle.type = "button";
  toneToggle.className = "emoji-tone-toggle";
  toneToggle.title = "Tom de pele";
  toneToggle.setAttribute("aria-label", "Tom de pele");
  toneToggle.setAttribute("aria-expanded", "false");
  toneToggle.textContent = applySkinTone("✋", skinTone);

  const toneMenu = document.createElement("div");
  toneMenu.className = "emoji-tones";
  toneMenu.hidden = true;
  const toneNames = ["Padrão", "Pele clara", "Pele morena clara", "Pele morena", "Pele morena escura", "Pele escura"];
  SKIN_TONES.forEach((tone, index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.textContent = applySkinTone("✋", tone);
    option.title = toneNames[index];
    option.setAttribute("aria-label", toneNames[index]);
    option.classList.toggle("selected", tone === skinTone);
    option.addEventListener("click", () => {
      skinTone = tone;
      store.set(TONE_KEY, tone);
      toneToggle.textContent = applySkinTone("✋", tone);
      toneMenu.querySelectorAll("button").forEach((b) => b.classList.toggle("selected", b === option));
      // Troca o tom de todos os emojis que aceitam tom
      emojiPanel.querySelectorAll(".emoji-section button[data-tone]").forEach((b) => {
        b.textContent = applySkinTone(b.dataset.emoji, tone);
      });
      toneMenu.hidden = true;
      toneToggle.setAttribute("aria-expanded", "false");
    });
    toneMenu.append(option);
  });
  toneToggle.addEventListener("click", () => {
    toneMenu.hidden = !toneMenu.hidden;
    toneToggle.setAttribute("aria-expanded", String(!toneMenu.hidden));
  });
  top.append(emojiSearch, toneToggle, toneMenu);

  // Abas das categorias
  const tabs = document.createElement("div");
  tabs.className = "emoji-tabs";
  const tabList = [{ id: "recentes", name: "Recentes" }, ...EMOJI_CATEGORIES];
  tabList.forEach((category) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.dataset.category = category.id;
    tab.textContent = EMOJI_TAB_ICONS[category.id];
    tab.title = category.name;
    tab.setAttribute("aria-label", category.name);
    tabs.append(tab);
  });

  // Corpo com rolagem: Recentes, cada categoria e o resultado da busca
  emojiBody = document.createElement("div");
  emojiBody.className = "emoji-body";

  const recent = createEmojiSection("recentes", "Recentes");
  emojiRecentGrid = recent.grid;
  emojiBody.append(recent.section);

  EMOJI_CATEGORIES.forEach((category) => {
    const { section, grid } = createEmojiSection(category.id, category.name);
    category.emojis.forEach((item) => {
      const [emoji, version, tone, name, keywords] = item.split("|");
      if (!isVisible(version, category.id)) return;
      const button = createEmojiButton(emoji, name, tone === "1");
      grid.append(button);
      emojiSearchIndex.push({ emoji, name, tone: tone === "1", text: normalizeText(`${name} ${keywords}`) });
    });
    // O navegador só desenha as categorias que estão aparecendo (ver
    // content-visibility no styles.css). Para a rolagem e as abas
    // continuarem certas, ele precisa saber a altura das que não desenhou:
    // título (30px) + linhas de 9 emojis (38px cada).
    const rows = Math.ceil(grid.children.length / 9);
    section.style.containIntrinsicSize = `auto ${30 + rows * 38}px`;
    section.classList.add("emoji-section-lazy");
    emojiBody.append(section);
  });

  const results = createEmojiSection("busca", "Resultados da pesquisa");
  emojiResults = results.section;
  emojiResultsGrid = results.grid;
  emojiResults.hidden = true;
  emojiEmpty = document.createElement("p");
  emojiEmpty.className = "emoji-empty";
  emojiEmpty.textContent = "Nenhum emoji encontrado";
  emojiEmpty.hidden = true;
  emojiResults.append(emojiEmpty);
  emojiBody.append(emojiResults);

  emojiPanel.append(top, tabs, emojiBody);

  // Clicar numa aba rola até a categoria
  tabs.addEventListener("click", (event) => {
    const tab = event.target.closest("button");
    if (!tab) return;
    if (emojiSearch.value) {
      emojiSearch.value = "";
      runEmojiSearch();
    }
    const section = emojiBody.querySelector(`.emoji-section[data-category="${tab.dataset.category}"]`);
    if (section && !section.hidden) emojiBody.scrollTop = section.offsetTop;
  });

  // Ao rolar, marca a aba da categoria que está aparecendo
  function updateActiveTab() {
    let current = null;
    emojiBody.querySelectorAll(".emoji-section").forEach((section) => {
      if (!section.hidden && section.offsetTop <= emojiBody.scrollTop + 8) current = section.dataset.category;
    });
    tabs.querySelectorAll("button").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.category === current);
    });
  }
  emojiBody.addEventListener("scroll", updateActiveTab);

  emojiSearch.addEventListener("input", () => {
    runEmojiSearch();
    updateActiveTab();
  });

  emojiPanel.updateActiveTab = updateActiveTab;
}

// Busca: cada palavra digitada precisa aparecer no nome ou nas palavras-chave
function runEmojiSearch() {
  const words = normalizeText(emojiSearch.value).split(/\s+/).filter(Boolean);
  const searching = words.length > 0;

  emojiBody.querySelectorAll(".emoji-section").forEach((section) => {
    section.hidden = section === emojiResults ? !searching
      : searching || (section.dataset.category === "recentes" && !emojiRecentGrid.children.length);
  });
  if (!searching) return;

  emojiResultsGrid.replaceChildren();
  emojiSearchIndex
    .filter((item) => words.every((word) => item.text.includes(word)))
    .forEach((item) => emojiResultsGrid.append(createEmojiButton(item.emoji, item.name, item.tone)));
  emojiEmpty.hidden = emojiResultsGrid.children.length > 0;
  emojiBody.scrollTop = 0;
}

// Recentes: os últimos emojis usados, guardados no navegador
function getRecentEmojis() {
  const list = store.getJSON(RECENT_KEY);
  return Array.isArray(list) ? list : [];
}

function saveRecentEmoji(emoji) {
  store.setJSON(RECENT_KEY, [emoji, ...getRecentEmojis().filter((item) => item !== emoji)].slice(0, RECENT_MAX));
}

// A lista de recentes só é redesenhada ao abrir o painel,
// para os emojis não mudarem de lugar enquanto a pessoa clica
function renderRecentEmojis() {
  emojiRecentGrid.replaceChildren(...getRecentEmojis().map((emoji) => createEmojiButton(emoji, emoji, false)));
  emojiRecentGrid.parentElement.hidden = emojiRecentGrid.children.length === 0 || Boolean(emojiSearch.value);
}

function setEmojiPanelOpen(isOpen) {
  if (isOpen && !emojiBuilt) buildEmojiPanel();
  emojiPanel.hidden = !isOpen;
  emojiToggle.classList.toggle("open", isOpen);
  emojiToggle.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    renderRecentEmojis();
    emojiBody.scrollTop = 0;
    emojiPanel.updateActiveTab();
  } else if (emojiBuilt) {
    // Ao fechar, limpa a busca e o menu de tons para a próxima vez
    emojiPanel.querySelector(".emoji-tones").hidden = true;
    if (emojiSearch.value) {
      emojiSearch.value = "";
      runEmojiSearch();
    }
  }
}

// A lista de emojis (emojis-dados.js, uns 180 KB) só é baixada quando
// precisa, para a tela de Conversas abrir mais rápido. Começa a baixar
// já quando o mouse passa por cima do botão, para o painel abrir na hora.
let emojiDataLoading = null;
function loadEmojiData() {
  if (!emojiDataLoading) {
    emojiDataLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "emojis-dados.js";
      script.onload = resolve;
      script.onerror = () => {
        emojiDataLoading = null; // deixa tentar de novo no próximo clique
        script.remove();
        reject(new Error("não foi possível carregar os emojis"));
      };
      document.body.append(script);
    });
  }
  return emojiDataLoading;
}
// Prepara o painel inteiro (baixa a lista e monta os emojis) sem mostrar,
// para o clique no botão abrir na hora.
function prepareEmojiPanel() {
  loadEmojiData()
    .then(() => {
      if (emojiBuilt) return;
      buildEmojiPanel();
      whenIdle(warmUpEmojiImages);
    })
    .catch(() => {}); // sem a lista, tenta de novo no clique
}

// Na primeira vez que um emoji colorido aparece, o navegador precisa
// "desenhar" a imagem dele, e isso é lento (o painel demorava quase
// 1 segundo para abrir). Aqui o próprio painel é mostrado por um
// instante, invisível e atrás da página; quando a pessoa abrir, o
// navegador já tem as imagens prontas.
function warmUpEmojiImages() {
  if (!emojiPanel.hidden) return; // já está aberto de verdade
  const home = emojiPanel.parentElement;
  const next = emojiPanel.nextSibling;
  emojiPanel.classList.add("emoji-warmup");
  emojiPanel.setAttribute("aria-hidden", "true");
  emojiPanel.hidden = false;
  document.body.append(emojiPanel);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    // Se a pessoa abriu o painel bem neste instante, ele continua aberto
    emojiPanel.hidden = !emojiToggle.classList.contains("open");
    emojiPanel.classList.remove("emoji-warmup");
    emojiPanel.removeAttribute("aria-hidden");
    home.insertBefore(emojiPanel, next);
  }));
}

// Prepara quando o computador estiver livre, depois que a tela abriu
// (ou antes, se o mouse passar por cima do botão)
const whenIdle = window.requestIdleCallback || ((callback) => setTimeout(callback, 1000));
window.addEventListener("load", () => whenIdle(prepareEmojiPanel, { timeout: 3000 }), { once: true });
["pointerenter", "focus"].forEach((type) =>
  emojiToggle.addEventListener(type, prepareEmojiPanel, { once: true }));

emojiToggle.addEventListener("click", async () => {
  const willOpen = emojiPanel.hidden;
  setAttachMenuOpen(false); // só um dos dois abertos por vez
  if (willOpen) {
    try {
      await loadEmojiData();
    } catch {
      return; // sem a lista não dá para montar o painel
    }
  }
  setEmojiPanelOpen(willOpen);
  if (willOpen) emojiSearch.focus({ preventScroll: true });
});

// Coloca o emoji no texto, no lugar do cursor (ou no lugar do texto selecionado)
emojiPanel.addEventListener("click", (event) => {
  const button = event.target.closest(".emoji-grid button");
  if (!button || composerInput.disabled) return;

  const emoji = button.textContent;
  const start = composerInput.selectionStart;
  const end   = composerInput.selectionEnd;
  composerInput.setRangeText(emoji, start, end, "end"); // cursor vai para depois do emoji
  composerInput.focus();
  updateComposer(); // liga o botão de enviar e ajusta a altura
  saveRecentEmoji(emoji);
});

// Clicar fora do painel fecha ele
document.addEventListener("click", (event) => {
  if (!emojiPanel.hidden && !event.target.closest(".emoji")) setEmojiPanelOpen(false);
});

// Esc fecha o painel e volta para o botão de emojis
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !emojiPanel.hidden) {
    setEmojiPanelOpen(false);
    emojiToggle.focus();
  }
});


// ---------------------------------------------------------
// 9. TROCA DE ABA
// A aba escolhida fica no endereço da página (?aba=pending),
// assim ela continua a mesma quando a página recarrega sozinha.
// Ativos, Pendentes e Grupos ficam à mostra; as outras abas
// (Fechados e as próximas) ficam no botão ⋮ ao lado de Grupos.
// As setas ← e → do teclado trocam entre as abas à mostra.
// Trocar de aba fecha a conversa que estava aberta.
// ---------------------------------------------------------
const tabButtons    = document.querySelectorAll(".tab[data-tab]");   // abas à mostra
const moreItems     = document.querySelectorAll(".tab-more-item");   // abas dentro do ⋮
const moreToggle    = document.getElementById("tab-more-toggle");
const moreMenu      = document.getElementById("tab-more-menu");

function setMoreMenuOpen(isOpen) {
  moreMenu.hidden = !isOpen;
  moreToggle.classList.toggle("open", isOpen);
  moreToggle.setAttribute("aria-expanded", String(isOpen));
}

function selectTab(tab, { focus = false } = {}) {
  currentTab = tab;
  tabButtons.forEach((button) => {
    const isSelected = button.dataset.tab === tab;
    button.classList.toggle("selected", isSelected);
    button.setAttribute("aria-selected", String(isSelected));
    button.tabIndex = isSelected ? 0 : -1; // Tab entra só na aba escolhida
    if (isSelected && focus) button.focus();
  });

  // Aba de dentro do ⋮: o botão ⋮ fica verde e diz qual aba está aberta
  let hiddenTabName = "";
  moreItems.forEach((item) => {
    const isSelected = item.dataset.tab === tab;
    item.classList.toggle("selected", isSelected);
    item.setAttribute("aria-checked", String(isSelected));
    if (isSelected) hiddenTabName = item.firstChild.textContent.trim();
  });
  moreToggle.classList.toggle("selected", Boolean(hiddenTabName));
  const label = hiddenTabName ? `Mais abas (aberta: ${hiddenTabName})` : "Mais abas";
  moreToggle.setAttribute("aria-label", label);
  moreToggle.title = label;

  setMoreMenuOpen(false);
  closeConversation();

  const url = new URL(location.href);
  url.searchParams.set("aba", tab);
  history.replaceState(null, "", url);
}

tabButtons.forEach((button, index) => {
  button.addEventListener("click", () => selectTab(button.dataset.tab));

  button.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabButtons[(index + step + tabButtons.length) % tabButtons.length];
    selectTab(next.dataset.tab, { focus: true });
  });
});

// Botão ⋮ abre e fecha a lista das outras abas
moreToggle.addEventListener("click", () => {
  const willOpen = moreMenu.hidden;
  setMoreMenuOpen(willOpen);
  if (willOpen) moreItems[0].focus();
});

moreItems.forEach((item) => {
  item.addEventListener("click", () => {
    selectTab(item.dataset.tab);
    moreToggle.focus();
  });
});

// Clicar fora fecha a lista
document.addEventListener("click", (event) => {
  if (!moreMenu.hidden && !event.target.closest("#tab-more-menu, #tab-more-toggle")) setMoreMenuOpen(false);
});

// Esc fecha a lista e volta para o botão ⋮
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !moreMenu.hidden) {
    setMoreMenuOpen(false);
    moreToggle.focus();
  }
});


// ---------------------------------------------------------
// 10. PERFIL DO CONTATO (painel à direita da conversa)
// Clicar no nome/bolinha em cima da conversa abre o perfil do
// contato: nome, telefone, e-mail, empresa, etiquetas e anotações.
// O perfil é o mesmo da tela Contatos (../../Compartilhado/Scripts/perfil-contato.js):
// editou aqui, muda lá. Grupos não têm perfil.
// Em telas médias o painel fica por cima da conversa; no celular,
// ocupa a tela toda (o × volta para a conversa).
// ---------------------------------------------------------
const chatLayout   = document.getElementById("chat-layout");
const contactPanel = document.getElementById("contact-panel");

const profile = createContactProfile(contactPanel, {
  onSaved() {
    renderChatHeader(); // nome novo em cima da conversa
    renderList();       // e na lista
  },
  onClose() {
    setProfileOpen(false);
    chatContact.focus();
  },
  link: (contact) => ({ href: `../Contatos/index.html?id=${contact.id}`, text: "Abrir em Contatos →" }),
});

function isProfileOpen() {
  return !contactPanel.hidden;
}

function showProfile(conversation) {
  const contact = contactOf(conversation);
  if (contact) profile.show(contact.id);
}

function setProfileOpen(isOpen) {
  contactPanel.hidden = !isOpen;
  chatLayout.classList.toggle("profile-open", isOpen);
  chatContact.setAttribute("aria-expanded", String(isOpen));
}

chatContact.addEventListener("click", () => {
  if (!openedConversation || chatContact.disabled) return;
  if (isProfileOpen()) {
    setProfileOpen(false);
    return;
  }
  showProfile(openedConversation);
  setProfileOpen(true);
});

// Esc dentro do perfil fecha ele e volta para o nome da conversa
contactPanel.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setProfileOpen(false);
    chatContact.focus();
  }
});

// Contatos mudaram em outra aba (ex.: na tela Contatos): atualiza os nomes.
// O perfil aberto não é recarregado, para não apagar o que está sendo digitado.
Contacts.onChange(() => {
  renderList();
  renderChatHeader();
});


// ---------------------------------------------------------
// 11. MONTANDO A TELA
// Sem aba no endereço, começa em "Ativos".
// ---------------------------------------------------------
const tabFromUrl = new URLSearchParams(location.search).get("aba");
searchInput.value = new URLSearchParams(location.search).get("busca") || "";

// Todo cliente das conversas (de qualquer aba) vira um contato na tela Contatos
Object.values(conversations).flat().forEach(contactOf);

renderCounts();
selectTab(Object.hasOwn(TABS, tabFromUrl || "") ? tabFromUrl : "active");
