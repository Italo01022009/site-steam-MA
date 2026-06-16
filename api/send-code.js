const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const sendGridSend = async ({ to, subject, text, html }) => {
	const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${SENDGRID_API_KEY}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			personalizations: [
				{
					to: [{ email: to }],
					subject,
				},
			],
			from: { email: SENDGRID_FROM_EMAIL, name: 'MA Site' },
			content: [
				{ type: 'text/plain', value: text },
				{ type: 'text/html', value: html },
			],
		}),
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`SendGrid error: ${response.status} ${errorText}`);
	}
};

const insertCodeRecord = async (email, code, type) => {
	const response = await fetch(`${SUPABASE_URL}/rest/v1/verification_codes`, {
		method: 'POST',
		headers: {
			apikey: SUPABASE_SERVICE_ROLE_KEY,
			Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
			'Content-Type': 'application/json',
			Prefer: 'return=minimal',
		},
		body: JSON.stringify([
			{
				email,
				code,
				type,
				expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
				used: false,
			},
		]),
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Supabase insert error: ${response.status} ${errorText}`);
	}
};

module.exports = async (req, res) => {
	if (req.method !== 'POST') {
		res.status(405).json({ error: 'Only POST allowed' });
		return;
	}

	if (!SENDGRID_API_KEY || !SENDGRID_FROM_EMAIL || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
		res.status(500).json({ error: 'Missing environment variables in the server.' });
		return;
	}

	try {
		const { email, type } = req.body;
		if (!email || !type || !['verify', 'reset'].includes(type)) {
			res.status(400).json({ error: 'Email and type (verify|reset) are required.' });
			return;
		}

		const code = String(Math.floor(100000 + Math.random() * 900000));
		const subject = type === 'verify' ? 'Código de verificação MA Site' : 'Código para redefinição de senha';
		const text = type === 'verify'
			? `Seu código de verificação é: ${code}`
			: `Seu código para redefinir a senha é: ${code}`;
		const html = `<p>Olá,</p><p>Seu código ${type === 'verify' ? 'de verificação' : 'de redefinição de senha'} é: <strong>${code}</strong></p>`;

		await insertCodeRecord(email, code, type);
		await sendGridSend({ to: email, subject, text, html });

		res.status(200).json({ ok: true });
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: error.message || 'Internal error sending code.' });
	}
};
