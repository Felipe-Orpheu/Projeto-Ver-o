// =========================================================
// CONTATOS DE EXEMPLO (FAKE) — só para ver as telas funcionando
// Nada aqui é real: os nomes, telefones e e-mails são inventados.
// Os telefones são os mesmos das conversas de exemplo
// (Conversas/dados-exemplo.js), para cada conversa achar o seu perfil.
// Só são usados enquanto nenhum contato foi salvo no navegador.
//
// PARA TIRAR OS EXEMPLOS: apague este arquivo e as linhas
//   <script src="../../Compartilhado/Dados-exemplo/contatos-exemplo.js"></script>
// em Conversas/index.html e Contatos/index.html.
// =========================================================

window.exampleContacts = [
  {
    id: 1,
    name: "Cliente Exemplo 1",
    phone: "(11) 90000-0001",
    email: "cliente1@exemplo.com",
    company: "Empresa Exemplo A",
    origin: "whatsapp",
    status: "ganho",
    tags: [1, 2],             // ids das etiquetas (etiquetas-exemplo.js)
    description: "Pedido 4821 enviado. Prefere contato pela manhã.",
    createdAt: "2026-11-02",
  },
  {
    id: 2,
    name: "Cliente Exemplo 2",
    phone: "(21) 90000-0002",
    origin: "instagram",
    status: "novo",
    tags: [3],
    description: "",
    createdAt: "2026-12-01",
  },
  {
    id: 3,
    name: "Cliente Exemplo 3",
    phone: "(31) 90000-0003",
    email: "cliente3@exemplo.com",
    origin: "site",
    status: "atendimento",
    tags: [4],
    description: "",
    createdAt: "2026-12-08",
  },
  {
    id: 4,
    name: "Cliente Exemplo 4",
    phone: "(41) 90000-0004",
    company: "Empresa Exemplo B",
    origin: "indicacao",
    status: "perdido",
    tags: [],
    description: "Atendimento resolvido.",
    createdAt: "2026-10-15",
  },
];
