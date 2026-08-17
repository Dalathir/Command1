const API_BASE = '/api';

export async function chatWithAgent(query, topK = 8) {
  const resp = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, top_k: topK }),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Ошибка ${resp.status}: ${text}`);
  }
  return resp.json();
}
