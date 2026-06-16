const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const headers = {
	apikey: SUPABASE_SERVICE_ROLE_KEY,
	Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
	'Content-Type': 'application/json',
};

const getCodeRecord = async (email, code) => {
	const response = await fetch(
		`${SUPABASE_URL}/rest/v1/verification_codes?email=eq.${encodeURIComponent(email)}&code=eq.${encodeURIComponent(code)}&type=eq.verify&used=eq.false&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`,
		{ headers }
	);
	if (!response.ok) {
		throw new Error(`Error querying code: ${response.status}`);
	}
	return response.json();
};

const getUserByEmail = async (email) => {
	const response = await fetch(
		`${SUPABASE_URL}/auth/v1/admin/users?email=eq.${encodeURIComponent(email)}`,
		{ headers }
	);
	if (!response.ok) {
		throw new Error(`Error querying user: ${response.status}`);
	}
	return response.json();
};

const updateUserVerified = async (userId) => {
	const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
		method: 'PATCH',
		headers,
		body: JSON.stringify({ email_confirmed_at: new Date().toISOString() }),
	});
	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(`Error confirming email: ${response.status} ${errorText}`);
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
		throw new Error(`Error marking code used: ${response.status} ${errorText}`);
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
		const { email, code } = req.body;
		if (!email || !code) {
			res.status(400).json({ error: 'Email and code are required.' });
			return;
		}

		const records = await getCodeRecord(email, code);
		if (!records || records.length === 0) {
			res.status(400).json({ error: 'Invalid or expired code.' });
			return;
		}

		const userList = await getUserByEmail(email);
		if (!userList || userList.length === 0) {
			res.status(400).json({ error: 'User not found.' });
			return;
		}

		const [record] = records;
		const [user] = userList;
		await updateUserVerified(user.id);
		await markCodeUsed(record.id);

		res.status(200).json({ ok: true });
	} catch (error) {
		console.error(error);
		res.status(500).json({ error: error.message || 'Internal error.' });
	}
};
