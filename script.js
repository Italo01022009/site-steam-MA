import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, API_BASE } from './config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const sections = {
  login: document.getElementById('login-card'),
  register: document.getElementById('register-card'),
  verify: document.getElementById('verify-card'),
  resetRequest: document.getElementById('reset-request-card'),
  resetCode: document.getElementById('reset-code-card'),
  welcome: document.getElementById('welcome-card'),
};

const messageBox = document.getElementById('message');
const welcomeText = document.getElementById('welcome-text');

const showSection = (sectionKey) => {
  Object.values(sections).forEach((section) => {
    section.classList.add('hidden');
  });
  sections[sectionKey].classList.remove('hidden');
};

const showMessage = (text, type = 'info') => {
  messageBox.textContent = text;
  messageBox.className = `message ${type}`;
  messageBox.classList.remove('hidden');
};

const hideMessage = () => {
  messageBox.textContent = '';
  messageBox.className = 'message hidden';
};

const apiPost = async (endpoint, body) => {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  return response.json();
};

const handleSignIn = async (event) => {
  event.preventDefault();
  hideMessage();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value.trim();

  if (!email || !password) {
    showMessage('Preencha o e-mail e a senha.', 'error');
    return;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    showMessage(error.message, 'error');
    return;
  }

  if (data.session) {
    showWelcome(email);
    return;
  }

  showMessage('Login realizado. Aguarde a confirmação ou tente novamente.', 'success');
};

const handleRegister = async (event) => {
  event.preventDefault();
  hideMessage();

  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value.trim();

  if (!email || !password) {
    showMessage('Preencha o e-mail e a senha.', 'error');
    return;
  }

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    showMessage(error.message, 'error');
    return;
  }

  await sendCode(email, 'verify');
  document.getElementById('verify-email').value = email;
  showMessage('Cadastro criado. Verifique o código enviado ao e-mail.', 'success');
  showSection('verify');
};

const handleVerify = async (event) => {
  event.preventDefault();
  hideMessage();

  const email = document.getElementById('verify-email').value.trim();
  const code = document.getElementById('verify-code').value.trim();

  if (!email || !code) {
    showMessage('Preencha o e-mail e o código.', 'error');
    return;
  }

  const result = await apiPost('verify-code', { email, code });

  if (result.error) {
    showMessage(result.error, 'error');
    return;
  }

  showMessage('Conta verificada com sucesso. Faça login agora.', 'success');
  showSection('login');
};

const handleResetRequest = async (event) => {
  event.preventDefault();
  hideMessage();

  const email = document.getElementById('reset-email').value.trim();
  if (!email) {
    showMessage('Informe o e-mail cadastrado.', 'error');
    return;
  }

  await sendCode(email, 'reset');
  document.getElementById('reset-code-email').value = email;
  showMessage('Código de redefinição enviado para o e-mail.', 'success');
  showSection('resetCode');
};

const handleResetPassword = async (event) => {
  event.preventDefault();
  hideMessage();

  const email = document.getElementById('reset-code-email').value.trim();
  const code = document.getElementById('reset-code').value.trim();
  const password = document.getElementById('reset-new-password').value.trim();

  if (!email || !code || !password) {
    showMessage('Preencha o e-mail, o código e a nova senha.', 'error');
    return;
  }

  const result = await apiPost('reset-password', { email, code, password });

  if (result.error) {
    showMessage(result.error, 'error');
    return;
  }

  showMessage('Senha redefinida com sucesso. Faça login novamente.', 'success');
  showSection('login');
};

const handleGoogleLogin = async () => {
  hideMessage();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });

  if (error) {
    showMessage(error.message, 'error');
  }
};

const sendCode = async (email, type) => {
  const result = await apiPost('send-code', { email, type });
  if (result.error) throw new Error(result.error || 'Erro ao enviar código.');
};

const showWelcome = (email) => {
  welcomeText.textContent = `Você está logado como ${email}.`; 
  showSection('welcome');
};

const restoreSession = async () => {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user?.email) {
    showWelcome(data.session.user.email);
  }
};

const logout = async () => {
  await supabase.auth.signOut();
  hideMessage();
  showSection('login');
};

// Event binding
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const verifyForm = document.getElementById('verify-form');
const resetRequestForm = document.getElementById('reset-request-form');
const resetCodeForm = document.getElementById('reset-code-form');

loginForm.addEventListener('submit', handleSignIn);
registerForm.addEventListener('submit', handleRegister);
verifyForm.addEventListener('submit', handleVerify);
resetRequestForm.addEventListener('submit', handleResetRequest);
resetCodeForm.addEventListener('submit', handleResetPassword);

document.getElementById('go-register').addEventListener('click', () => showSection('register'));
document.getElementById('go-reset').addEventListener('click', () => showSection('resetRequest'));
document.getElementById('back-to-login').addEventListener('click', () => showSection('login'));
document.getElementById('back-to-login-from-verify').addEventListener('click', () => showSection('login'));
document.getElementById('back-to-login-from-reset').addEventListener('click', () => showSection('login'));
document.getElementById('back-to-login-from-reset-code').addEventListener('click', () => showSection('login'));
document.getElementById('google-button').addEventListener('click', handleGoogleLogin);
document.getElementById('logout-button').addEventListener('click', logout);

restoreSession();
