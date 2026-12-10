// =========================================================
// CONVERSAS DE EXEMPLO (FAKE) — só para ver a tela funcionando
// Nada aqui é real: os nomes, números e mensagens são inventados.
//
// PARA TIRAR OS EXEMPLOS: apague este arquivo e a linha
//   <script src="dados-exemplo.js"></script>
// no Conversas/index.html. A tela volta a ficar vazia.
// =========================================================

window.exampleConversations = {

  // ----- Ativos: em atendimento agora -----
  active: [
    {
      name: "Cliente Exemplo 1",
      phone: "(11) 90000-0001",
      lastMessage: "Perfeito, muito obrigada!",
      time: "10:42",
      unread: 0,
      messages: [
        { from: "contact", text: "Bom dia! Fiz um pedido ontem e ainda não recebi o código de rastreio.", time: "10:31" },
        { from: "agent",   text: "Bom dia! Claro, vou verificar para você. Pode me passar o número do pedido?", time: "10:33" },
        { from: "contact", text: "É o pedido 4821.", time: "10:34" },
        { from: "agent",   text: "Encontrei aqui. O pedido foi enviado hoje cedo, o código de rastreio é BR123456789.", time: "10:39" },
        { from: "agent",   text: "A previsão de entrega é de 3 a 5 dias úteis.", time: "10:40" },
        { from: "contact", text: "Perfeito, muito obrigada!", time: "10:42" },
      ],
    },
    {
      name: "Cliente Exemplo 2",
      phone: "(21) 90000-0002",
      lastMessage: "Vocês têm esse modelo na cor preta?",
      time: "10:15",
      unread: 2,
      messages: [
        { from: "contact", text: "Oi, tudo bem?", time: "10:14" },
        { from: "contact", text: "Vocês têm esse modelo na cor preta?", time: "10:15" },
      ],
    },
  ],

  // ----- Pendentes: esperando um atendente -----
  pending: [
    {
      name: "Cliente Exemplo 3",
      phone: "(31) 90000-0003",
      lastMessage: "Gostaria de falar sobre uma troca",
      time: "09:58",
      unread: 1,
      messages: [
        { from: "contact", text: "Gostaria de falar sobre uma troca", time: "09:58" },
      ],
    },
  ],

  // ----- Grupos: conversas em grupo -----
  groups: [
    {
      name: "Grupo Exemplo — Equipe de Vendas",
      lastMessage: "Reunião às 15h",
      time: "Ontem",
      unread: 0,
      messages: [
        { from: "contact", text: "Pessoal, lembrando da reunião de amanhã.", time: "Ontem 17:20" },
        { from: "agent",   text: "Combinado!", time: "Ontem 17:25" },
        { from: "contact", text: "Reunião às 15h", time: "Ontem 17:26" },
      ],
    },
  ],

  // ----- Fechados: atendimentos encerrados -----
  closed: [
    {
      name: "Cliente Exemplo 4",
      phone: "(41) 90000-0004",
      lastMessage: "Atendimento encerrado. Obrigado!",
      time: "Ontem",
      unread: 0,
      messages: [
        { from: "contact", text: "Consegui resolver, obrigado pela ajuda!", time: "Ontem 16:02" },
        { from: "agent",   text: "Que bom! Qualquer coisa é só chamar.", time: "Ontem 16:03" },
        { from: "agent",   text: "Atendimento encerrado. Obrigado!", time: "Ontem 16:03" },
      ],
    },
  ],
};


// ---------------------------------------------------------
// SIMULAÇÃO: UM CLIENTE CHAMANDO
// 5 segundos depois de abrir a tela, um cliente novo manda uma
// mensagem: ele aparece no topo de "Pendentes", com o número da aba
// aumentando e a bolinha de não lidas. 4 segundos depois ele manda
// mais uma mensagem. Se a conversa estiver aberta, a mensagem
// aparece direto nela.
// (receiveMessage fica no script.js)
// ---------------------------------------------------------
function exampleTimeNow() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

setTimeout(() => {
  receiveMessage("pending", { name: "Cliente Novo (exemplo)", phone: "(51) 90000-0005" }, {
    from: "contact",
    text: "Olá! Vi o anúncio de vocês e queria saber os preços, por favor.",
    time: exampleTimeNow(),
  });
}, 5000);

setTimeout(() => {
  receiveMessage("pending", { name: "Cliente Novo (exemplo)", phone: "(51) 90000-0005" }, {
    from: "contact",
    text: "Vocês entregam no meu bairro?",
    time: exampleTimeNow(),
  });
}, 9000);
