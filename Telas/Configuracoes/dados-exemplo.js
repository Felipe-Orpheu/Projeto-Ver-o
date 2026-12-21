// =========================================================
// USUÁRIOS E DEPARTAMENTOS DE EXEMPLO (FAKE) — só para ver a tela funcionando
// Nada aqui é real: os nomes, e-mails e telefones são inventados.
// Só são usados enquanto nenhuma alteração foi salva no navegador.
//
// PARA TIRAR OS EXEMPLOS: apague este arquivo e a linha
//   <script src="dados-exemplo.js"></script>
// no Configuracoes/index.html. As listas começam vazias.
// =========================================================

window.exampleUsers = [
  // departmentId = id do departamento (lista abaixo); null = sem departamento
  { id: 1, name: "Atendente Exemplo 1", email: "atendente1@exemplo.com", phone: "(11) 91234-5678", departmentId: 1 },
  { id: 2, name: "Atendente Exemplo 2", email: "atendente2@exemplo.com", phone: "(21) 99876-5432", departmentId: 2 },
  { id: 3, name: "Atendente Exemplo 3", email: "atendente3@exemplo.com", phone: "", departmentId: null },
];

window.exampleDepartments = [
  { id: 1, name: "Atendimento", description: "Primeiro contato com os clientes" },
  { id: 2, name: "Comercial",   description: "Vendas e orçamentos" },
  { id: 3, name: "Financeiro",  description: "" },
];
