import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Alert, Empty, Field, FormModal, Loading, PageHeader, useLoad } from '../components/ui';

function UserForm({ usuario, onClose, onSaved }) {
  const [nome, setNome] = useState(usuario?.nome || '');
  const [nick, setNick] = useState(usuario?.nick || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [senha, setSenha] = useState('');
  const [tipo, setTipo] = useState(usuario?.tipo || '');

  const salvar = async () => {
    if (usuario) {
      // No PUT, campos vazios mantêm o valor atual
      await api.users.update(usuario.id, { nome, nick, email, senha: senha || undefined, tipo: tipo || undefined });
    } else {
      await api.users.create({ nome, nick, email, senha });
    }
    onSaved();
  };

  return (
    <FormModal title={usuario ? 'Editar usuário' : 'Novo usuário'} onClose={onClose} onSubmit={salvar}>
      <Field label="Nome">
        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </Field>
      <Field label="Nick">
        <input value={nick} onChange={(e) => setNick(e.target.value)} required={!usuario} />
      </Field>
      <Field label="E-mail">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label={usuario ? 'Nova senha (deixe em branco para manter)' : 'Senha'}>
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required={!usuario} />
      </Field>
      {usuario && (
        <Field label="Tipo">
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">—</option>
            <option value="jogador">Jogador</option>
            <option value="organizador">Organizador</option>
            <option value="admin">Admin</option>
            {tipo && !['jogador', 'organizador', 'admin'].includes(tipo) && <option value={tipo}>{tipo}</option>}
          </select>
        </Field>
      )}
    </FormModal>
  );
}

export default function Users() {
  const { user } = useAuth();
  const { data: usuarios, loading, error, reload, setError } = useLoad(() => api.users.list());
  const [modal, setModal] = useState(null);
  const [filtro, setFiltro] = useState('');

  const remover = async (u) => {
    if (!confirm(`Remover o usuário "${u.nome}"?`)) return;
    try {
      await api.users.remove(u.id);
      reload();
    } catch (e) { setError(e.message); }
  };

  const lista = (usuarios || []).filter((u) =>
    `${u.nome} ${u.nick || ''} ${u.email}`.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <>
      <PageHeader title="Usuários" subtitle="Jogadores e organizadores cadastrados">
        <button className="btn btn-primary" onClick={() => setModal('novo')}>+ Novo usuário</button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <input className="search" placeholder="Buscar por nome, nick ou e-mail…" value={filtro}
        onChange={(e) => setFiltro(e.target.value)} />

      {loading && !usuarios ? <Loading /> : lista.length === 0 ? <Empty>Nenhum usuário encontrado.</Empty> : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>Nick</th>
                <th>E-mail</th>
                <th>Tipo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((u) => (
                <tr key={u.id}>
                  <td className="muted">#{u.id}</td>
                  <td>
                    <strong>{u.nome}</strong>
                    {u.id === user?.id && <span className="badge badge-open">Você</span>}
                  </td>
                  <td>{u.nick || <span className="muted">—</span>}</td>
                  <td>{u.email}</td>
                  <td>{u.tipo || <span className="muted">—</span>}</td>
                  <td className="row-actions">
                    <button className="btn btn-sm btn-ghost" onClick={() => setModal(u)}>Editar</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remover(u)}
                      disabled={u.id === user?.id} title={u.id === user?.id ? 'Você não pode remover a si mesmo' : ''}>
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <UserForm usuario={modal === 'novo' ? null : modal} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </>
  );
}
