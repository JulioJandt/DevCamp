// Cliente HTTP da API DevCamp.
// Em produção, VITE_API_URL aponta para a API (ex.: https://devcamp-api-k2wx.onrender.com).
// Sem ela (desenvolvimento), as chamadas vão para /api/... e o Vite repassa para
// http://localhost:3000 (ver vite.config.js).
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'devcamp_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Disparado quando a API responde 401 (token inválido/expirado)
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error(`Não foi possível conectar à API (${BASE_URL}). Ela está no ar?`);
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    if (res.status === 401 && path !== '/login') onUnauthorized();
    // A API usa "message" em alguns controllers e "erro" em outros
    const msg = (data && (data.message || data.erro)) ||
      (res.status >= 500 ? 'Erro no servidor. A API está conectada ao banco?' : `Erro ${res.status}`);
    throw new Error(msg);
  }
  return data;
}

const api = {
  login: (email, senha) => request('POST', '/login', { email, senha }),

  users: {
    list: () => request('GET', '/users'),
    get: (id) => request('GET', `/users/${id}`),
    create: (dados) => request('POST', '/users', dados),
    update: (id, dados) => request('PUT', `/users/${id}`, dados),
    remove: (id) => request('DELETE', `/users/${id}`)
  },

  teams: {
    list: () => request('GET', '/teams'),
    get: (id) => request('GET', `/teams/${id}`),
    create: (dados) => request('POST', '/teams', dados),
    update: (id, dados) => request('PUT', `/teams/${id}`, dados),
    remove: (id) => request('DELETE', `/teams/${id}`),
    addPlayer: (id, jogadorId) => request('POST', `/teams/${id}/jogadores`, { jogadorId }),
    removePlayer: (id, jogadorId) => request('DELETE', `/teams/${id}/jogadores/${jogadorId}`)
  },

  matches: {
    list: (torneioId) => request('GET', torneioId ? `/matches?torneioId=${torneioId}` : '/matches'),
    get: (id) => request('GET', `/matches/${id}`),
    create: (dados) => request('POST', '/matches', dados),
    setScore: (id, placarTime1, placarTime2) =>
      request('PUT', `/matches/${id}/placar`, { placarTime1, placarTime2 }),
    remove: (id) => request('DELETE', `/matches/${id}`)
  },

  tournaments: {
    list: () => request('GET', '/tournaments'),
    get: (id) => request('GET', `/tournaments/${id}`),
    create: (dados) => request('POST', '/tournaments', dados),
    update: (id, dados) => request('PUT', `/tournaments/${id}`, dados),
    remove: (id) => request('DELETE', `/tournaments/${id}`),
    enroll: (id, idEquipe) => request('POST', `/tournaments/${id}/inscrever`, { idEquipe }),
    standings: (id) => request('GET', `/tournaments/${id}/classificacao`)
  },

  games: {
    list: () => request('GET', '/games'),
    get: (id) => request('GET', `/games/${id}`),
    create: (dados) => request('POST', '/games', dados),
    remove: (id) => request('DELETE', `/games/${id}`)
  }
};

export default api;
