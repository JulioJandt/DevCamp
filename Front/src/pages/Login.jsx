import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Alert, Field } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, senha);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card form" onSubmit={submit}>
        <div className="brand brand-lg">
          <span className="brand-mark">DC</span>
          <span>DevCamp</span>
        </div>
        <p className="muted">Gestão de torneios de e-sports</p>

        <Alert onClose={() => setError('')}>{error}</Alert>

        <Field label="E-mail">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Field>
        <Field label="Senha">
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </Field>

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Entrando…' : 'Entrar'}
        </button>

        <p className="hint">
          Teste com <code>fallen@cs.com</code> / <code>123</code>
        </p>
      </form>
    </div>
  );
}
