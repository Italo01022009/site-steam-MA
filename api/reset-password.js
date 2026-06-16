const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
};

const getCodeRecord = async (email, code) => {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/verification_codes?email=eq.${encodeURIComponent(email)}&code=eq.${encodeURIComponent(code)}&type=eq.reset&used=eq.false&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`,
    { headers }
  );
  if (!response.ok) {
    throw new Error(`Erro ao consultar código: ${response.status}`);
  }
  return response.json();
};

const getUserByEmail = async (email) => {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/admin/users?email=eq.${encodeURIComponent(email)}`,
    { headers }
  );
  if (!response.ok) {
    throw new Error(`Erro ao consultar usuário: ${response.status}`);
  }
  return response.json();
};

const updatePassword = async (userId, password) => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ password, email_confirmed_at: new Date().toISOString() }),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro ao atualizar senha: ${response.status} ${errorText}`);
  }
};

const markCodeUsed = async (id) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/verification_codes?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ used: true }),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro ao marcar código como usado: ${response.status} ${errorText}`);
  }
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Only POST allowed' });
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    res.status(500).json({ error: 'Missing environment variables.' });
    return;
  }

  try {
    const { email, code, password } = req.body;
    if (!email || !code || !password) {
      res.status(400).json({ error: 'Email, código e nova senha são obrigatórios.' });
      return;
    }

    const records = await getCodeRecord(email, code);
    if (!records || records.length === 0) {
      res.status(400).json({ error: 'Código inválido ou expirado.' });
      return;
    }

    const users = await getUserByEmail(email);
    if (!users || users.length === 0) {
      res.status(400).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const [record] = records;
    const [user] = users;

    await updatePassword(user.id, password);
    await markCodeUsed(record.id);

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || 'Erro interno.' });
  }
};
