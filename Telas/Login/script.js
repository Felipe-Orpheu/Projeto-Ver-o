// =========================================================
// TELA DE LOGIN — LinkOn Chatbot
// O login aqui é SIMULADO: não existe servidor ainda.
// =========================================================


// ---------------------------------------------------------
// 1. PEGANDO OS ELEMENTOS DA PÁGINA
// document.getElementById("x") busca no HTML o elemento com id="x"
// ---------------------------------------------------------
const loginForm      = document.getElementById("login-form");
const emailInput     = document.getElementById("email");
const passwordInput  = document.getElementById("password");
const rememberMe     = document.getElementById("remember-me");
const togglePassword = document.getElementById("toggle-password");
const loginMessage   = document.getElementById("login-message");

const forgotForm    = document.getElementById("forgot-form");
const forgotEmail   = document.getElementById("forgot-email");
const forgotMessage = document.getElementById("forgot-message");

const loginScreen  = document.getElementById("tela-login");
const forgotScreen = document.getElementById("tela-forgot");


// ---------------------------------------------------------
// 2. USUÁRIO DE TESTE
// Enquanto não há servidor, só este usuário consegue entrar.
// ---------------------------------------------------------
const TEST_USER = {
  name: "Usuário Teste",
  email: "teste@exemplo.com",
  password: "123456",
};


// ---------------------------------------------------------
// 3. FUNÇÕES DE VALIDAÇÃO
// Cada uma devolve um texto de erro, ou "" (vazio) se estiver tudo certo.
// ---------------------------------------------------------
function validateEmail(email) {
  if (email === "") return "Informe seu e-mail.";
  if (!email.includes("@") || !email.includes(".")) return "Digite um e-mail válido.";
  return "";
}

function validatePassword(password) {
  if (password === "") return "Informe sua senha.";
  if (password.length < 6) return "A senha deve ter pelo menos 6 caracteres.";
  return "";
}


// ---------------------------------------------------------
// 4. MENSAGENS
// O erro embaixo de cada campo é mostrado por showFieldError
// (ver ../../Compartilhado/Scripts/util.js).
// ---------------------------------------------------------

// Mostra a mensagem geral do formulário (verde = sucesso, vermelho = falha)
function showMessage(element, text, type) {
  element.textContent = text;
  element.className = "message " + type;
}

// Apaga o erro assim que a pessoa volta a digitar
emailInput.addEventListener("input", () => showFieldError(emailInput, ""));
passwordInput.addEventListener("input", () => showFieldError(passwordInput, ""));
forgotEmail.addEventListener("input", () => showFieldError(forgotEmail, ""));


// ---------------------------------------------------------
// 5. BOTÃO "MOSTRAR / OCULTAR" SENHA
// Trocar o type do campo de "password" para "text" revela a senha.
// ---------------------------------------------------------
togglePassword.addEventListener("click", () => {
  const show = passwordInput.type === "password";
  passwordInput.type = show ? "text" : "password";
  togglePassword.textContent = show ? "Ocultar" : "Mostrar";
});


// ---------------------------------------------------------
// 6. "LEMBRAR DE MIM"
// O localStorage guarda dados no navegador mesmo depois de fechar a página.
// Guardamos SOMENTE o e-mail — nunca a senha!
// ---------------------------------------------------------
const savedEmail = store.get("rememberedEmail");

if (savedEmail) {
  emailInput.value = savedEmail;
  rememberMe.checked = true;
}


// ---------------------------------------------------------
// 7. ENVIO DO FORMULÁRIO DE LOGIN
// ---------------------------------------------------------
loginForm.addEventListener("submit", (event) => {
  // Impede o navegador de recarregar a página ao enviar
  event.preventDefault();

  // .trim() remove espaços sobrando no começo e no fim
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  // Valida os dois campos e mostra os erros (se houver)
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  showFieldError(emailInput, emailError);
  showFieldError(passwordInput, passwordError);

  // Se algum campo tem erro, para por aqui
  if (emailError || passwordError) return;

  // Simula a espera da resposta de um servidor (0,8 segundo)
  const button = loginForm.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Entrando...";

  setTimeout(() => {
    // Confere se o e-mail e a senha batem com o usuário de teste
    if (email === TEST_USER.email && password === TEST_USER.password) {
      showMessage(loginMessage, "Login realizado com sucesso!", "success");

      // Salva ou apaga o e-mail, conforme a caixinha "Lembrar de mim"
      if (rememberMe.checked) store.set("rememberedEmail", email);
      else store.remove("rememberedEmail");

      // Guarda quem entrou, para o nome e a foto aparecerem no fim do
      // menu lateral (ver ../../Compartilhado/Scripts/layout.js). Nunca a senha!
      store.setJSON("contaLogada", { name: TEST_USER.name, email: TEST_USER.email });

      // Leva o usuário para a tela inicial (pasta Inicio), após 0,6 segundo
      // para dar tempo de ler a mensagem de sucesso
      setTimeout(() => {
        window.location.href = "../Inicio/index.html";
      }, 600);
    } else {
      showMessage(loginMessage, "E-mail ou senha incorretos.", "fail");
    }

    // Volta o botão ao normal
    button.disabled = false;
    button.textContent = "Entrar";
  }, 800);
});


// ---------------------------------------------------------
// 8. TROCA ENTRE AS TELAS "LOGIN" E "ESQUECI MINHA SENHA"
// O atributo hidden esconde um elemento.
// ---------------------------------------------------------
document.getElementById("go-forgot").addEventListener("click", (event) => {
  event.preventDefault(); // o link não deve navegar para outra página
  loginScreen.hidden = true;
  forgotScreen.hidden = false;
  forgotEmail.value = emailInput.value; // aproveita o e-mail já digitado
});

document.getElementById("go-login").addEventListener("click", (event) => {
  event.preventDefault();
  forgotScreen.hidden = true;
  loginScreen.hidden = false;
});


// ---------------------------------------------------------
// 9. ENVIO DO FORMULÁRIO "ESQUECI MINHA SENHA"
// ---------------------------------------------------------
forgotForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const email = forgotEmail.value.trim();
  const emailError = validateEmail(email);
  showFieldError(forgotEmail, emailError);
  if (emailError) return;

  // A mensagem não diz se o e-mail existe ou não — isso protege as contas
  showMessage(
    forgotMessage,
    "Se houver uma conta com este e-mail, você receberá um link para redefinir a senha.",
    "success"
  );
});
