// auth.js — módulo que integra com Supabase quando configurado
import { SUPABASE_URL, SUPABASE_ANON_KEY, API_BASE } from './config.js';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const usingSupabase = SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes('YOUR_');
const supabase = usingSupabase ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const storageKey = 'ma_user';
const verificationStorageKey = 'ma_verification';

const getUserLocal = () => {
  try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; }
};
const setUserLocal = (user) => localStorage.setItem(storageKey, JSON.stringify(user));
const clearUserLocal = () => localStorage.removeItem(storageKey);

const getVerificationLocal = () => {
  try { return JSON.parse(localStorage.getItem(verificationStorageKey)); } catch { return null; }
};
const setVerificationLocal = (value) => localStorage.setItem(verificationStorageKey, JSON.stringify(value));
const clearVerificationLocal = () => localStorage.removeItem(verificationStorageKey);

const showMessage = (message, type = 'info') => {
  const element = document.getElementById('pageMessage');
  if (!element) return;
  element.textContent = message;
  element.className = `message show ${type}`;
};

const signUp = async (email, password) => {
  if (usingSupabase) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    return { ok: true, data };
  }

  setUserLocal({ email, password });
  return { ok: true };
};

const signIn = async (email, password) => {
  if (usingSupabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { ok: true, data };
  }

  const user = getUserLocal();
  if (user && user.email === email && user.password === password) return { ok: true };
  return { error: 'E-mail ou senha incorretos. Cadastre-se primeiro ou verifique os dados.' };
};

const signInWithGoogle = async () => {
  if (usingSupabase) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/dashboard.html` },
    });
    if (error) {
      return { error: error.message };
    }
    return { ok: true };
  }

  setUserLocal({ email: 'usuario-google@ma-steam.local' });
  location.href = 'dashboard.html';
  return { ok: true };
};

const signOut = async () => {
  if (usingSupabase) {
    await supabase.auth.signOut();
    return;
  }
  clearUserLocal();
};

const sendVerificationCode = async (email, type = 'verify') => {
  if (!email) return { error: 'Informe um e-mail válido.' };

  if (usingSupabase) {
    const response = await fetch(`${API_BASE}/send-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, type }),
    });
    const data = await response.json();
    if (!response.ok) return { error: data?.error || 'Falha ao enviar o código.' };
    return { ok: true };
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  setVerificationLocal({ email, code, type, expiresAt: Date.now() + 15 * 60 * 1000, used: false });
  console.log(`Código de verificação para ${email}: ${code}`);
  return { ok: true, code };
};

const verifyEmailCode = async (email, code, type = 'verify') => {
  if (!email || !code) return { error: 'E-mail e código são obrigatórios.' };

  if (usingSupabase) {
    const response = await fetch(`${API_BASE}/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    });
    const data = await response.json();
    if (!response.ok) return { error: data?.error || 'Código inválido ou expirado.' };
    return { ok: true };
  }

  const record = getVerificationLocal();
  if (!record || record.email !== email || record.code !== code || record.used || record.type !== type || record.expiresAt < Date.now()) {
    return { error: 'Código inválido ou expirado.' };
  }

  clearVerificationLocal();
  return { ok: true };
};

const resetPassword = async (email, code, password) => {
  if (usingSupabase) {
    const response = await fetch(`${API_BASE}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, password }),
    });
    const data = await response.json();
    if (!response.ok) {
      return { error: data?.error || 'Falha ao redefinir senha.' };
    }
    return { ok: true };
  }

  const record = getVerificationLocal();
  if (!record || record.email !== email || record.code !== code || record.used || record.type !== 'reset' || record.expiresAt < Date.now()) {
    return { error: 'Código inválido ou expirado.' };
  }

  const user = getUserLocal();
  if (!user || user.email !== email) {
    return { error: 'Usuário não encontrado.' };
  }

  setUserLocal({ email, password });
  clearVerificationLocal();
  return { ok: true };
};

const attachVerificationHandlers = (role) => {
  const sendCodeBtn = document.getElementById('sendCodeBtn');
  const verifyCodeBtn = document.getElementById('verifyCodeBtn');
  const verifyEmailInput = document.getElementById('verify-email');
  const verifyCodeInput = document.getElementById('verify-code');

  if (sendCodeBtn) {
    sendCodeBtn.addEventListener('click', async () => {
      const email = verifyEmailInput.value.trim();
      const res = await sendVerificationCode(email, 'verify');
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }
      showMessage(`Código enviado para ${email}. Verifique a caixa de entrada.`, 'success');
    });
  }

  if (verifyCodeBtn) {
    verifyCodeBtn.addEventListener('click', async () => {
      const email = verifyEmailInput.value.trim();
      const code = verifyCodeInput.value.trim();
      const res = await verifyEmailCode(email, code);
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }
      showMessage('E-mail verificado com sucesso. Agora você pode entrar.', 'success');
      if (role === 'login') {
        location.href = 'dashboard.html';
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const path = location.pathname.split('/').pop();

  if (path === 'login.html') {
    const form = document.getElementById('loginForm');
    const googleBtn = document.getElementById('googleLoginBtn');

    attachVerificationHandlers('login');

    googleBtn?.addEventListener('click', async () => {
      const res = await signInWithGoogle();
      if (res.error) {
        showMessage(res.error, 'error');
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value.trim();
      const res = await signIn(email, password);
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }
      location.href = 'dashboard.html';
    });
  }

  if (path === 'register.html') {
    const form = document.getElementById('registerForm');
    const googleBtn = document.getElementById('googleRegisterBtn');

    attachVerificationHandlers('register');

    googleBtn?.addEventListener('click', async () => {
      const res = await signInWithGoogle();
      if (res.error) {
        showMessage(res.error, 'error');
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value.trim();
      const res = await signUp(email, password);
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }
      const sendRes = await sendVerificationCode(email, 'verify');
      if (sendRes.error) {
        showMessage(sendRes.error, 'error');
        return;
      }
      showMessage('Conta criada. Código enviado por e-mail para confirmação.', 'success');
    });
  }

  if (path === 'reset-password.html') {
    const form = document.getElementById('resetForm');
    const sendCodeBtn = document.getElementById('resetSendCodeBtn');

    sendCodeBtn?.addEventListener('click', async () => {
      const email = document.getElementById('reset-send-email').value.trim();
      const res = await sendVerificationCode(email, 'reset');
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }
      showMessage(`Código de redefinição enviado para ${email}.`, 'success');
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('reset-email').value.trim();
      const code = document.getElementById('reset-code').value.trim();
      const password = document.getElementById('reset-password').value.trim();

      if (!code || !password) {
        showMessage('Código e nova senha são obrigatórios.', 'error');
        return;
      }

      const res = await resetPassword(email, code, password);
      if (res.error) {
        showMessage(res.error, 'error');
        return;
      }

      showMessage('Senha redefinida com sucesso. Faça login novamente.', 'success');
      setTimeout(() => {
        location.href = 'login.html';
      }, 2000);
    });
  }

  if (path === 'dashboard.html') {
    const logoutBtn = document.getElementById('logoutBtn');
    const welcome = document.getElementById('welcome');

    const updateWelcome = (email) => {
      if (welcome) welcome.textContent = `Você está logado como ${email}`;
    };

    if (usingSupabase) {
      (async () => {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user ?? null;
        if (!user) {
          location.href = 'login.html';
          return;
        }
        updateWelcome(user.email);
      })();
    } else {
      const user = getUserLocal();
      if (!user) {
        location.href = 'login.html';
        return;
      }
      updateWelcome(user.email);
    }

    logoutBtn?.addEventListener('click', async () => {
      await signOut();
      location.href = 'index.html';
    });
  }
});

export { signIn, signUp, signOut };

