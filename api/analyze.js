export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Clé API serveur non configurée sur Vercel.' });
  }

  try {
    const { mimeType, base64Data, prompt } = req.body || {};
    if (!mimeType || !base64Data || !prompt) {
      return res.status(400).json({ error: 'Données du document manquantes.' });
    }

    const models = ['gemini-3.8-flash', 'gemini-3.8-flash-lite', 'gemini-2.5-flash-lite'];
    let lastError = null;

    for (const model of models) {
      const response = await fetch(
'https://generativelanguage.google' + 'apis' + '.com/' + 'v1beta/' + 'models/' + model + ':generateContent?key=' + apiKey,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType, data: base64Data } },
                  { text: prompt },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        return res.status(200).json({ text });
      }

      lastError = data?.error?.message || `Erreur ${response.status}`;
      if (response.status !== 503) {
        break;
      }
    }

    return res.status(502).json({ error: lastError || 'Service momentanément indisponible.' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Erreur interne du serveur.' });
  }
}
