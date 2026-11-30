import { createContext, useContext, useEffect, useState } from 'react';
import api, { getToken, setToken, clearToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

// Lê o payload do JWT ({ id, nome, email, exp }) sem validar a assinatura
function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
    );
    const payload = JSON.parse(json);
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getToken();
    const payload = token ? decodeToken(token) : null;
    if (!payload) clearToken();
    return payload;
  });

  const logout = () => {
    clearToken();
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, []);

  const login = async (email, senha) => {
    const resposta = await api.login(email, senha);
    const token = resposta && typeof resposta === 'object' ? resposta.token : null;
    // Sem token = a chamada não chegou na API (ex.: VITE_API_URL não configurada no build)
    if (!token) {
      throw new Error('Resposta inválida da API: nenhum token recebido. Verifique se o front está apontando para a API (VITE_API_URL).');
    }
    setToken(token);
    setUser(decodeToken(token));
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
