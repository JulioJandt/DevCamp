import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Alert, Empty, Field, FormModal, Loading, PageHeader, useLoad } from '../components/ui';

export const nomeUsuario = (u) => (u ? (u.nick ? `${u.nick} (${u.nome})` : u.nome) : '—');

export function TeamForm({ time, usuarios, onClose, onSaved }) {
  const [nome, setNome] = useState(time?.nome || '');
  const [capitaoId, setCapitaoId] = useState(time?.capitaoId || usuarios[0]?.id || '');

  const salvar = async () => {
    const dados = { nome, capitaoId: Number(capitaoId) };
    if (time) await api.teams.update(time.id, dados);
    else await api.teams.create(dados);
    onSaved();
  };

  return (
    <FormModal title={time ? 'Editar time' : 'Fundar time'} onClose={onClose} onSubmit={salvar}>
      <Field label="Nome do time">
        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </Field>
      <Field label="Capitão">
        <select value={capitaoId} onChange={(e) => setCapitaoId(e.target.value)} required>
          {usuarios.map((u) => <option key={u.id} value={u.id}>{nomeUsuario(u)}</option>)}
        </select>
      </Field>
    </FormModal>
  );
}

export default function Teams() {
  const { data, loading, error, reload, setError } = useLoad(async () => {
    const [times, usuarios] = await Promise.all([api.teams.list(), api.users.list()]);
    return { times, usuarios };
  });
  const [modal, setModal] = useState(null);

  const usuarios = data?.usuarios || [];
  const capitao = (id) => usuarios.find((u) => u.id === id);

  const remover = async (t) => {
    if (!confirm(`Desfazer o time "${t.nome}"?`)) return;
    try {
      await api.teams.remove(t.id);
      reload();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <PageHeader title="Times" subtitle="Desempenho geral — os pontos contam apenas dentro de cada torneio">
        <button className="btn btn-primary" onClick={() => setModal('novo')} disabled={usuarios.length === 0}>
          + Fundar time
        </button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      {loading && !data ? <Loading /> : data?.times.length === 0 ? <Empty>Nenhum time cadastrado.</Empty> : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Capitão</th>
                <th className="num">Jogadores</th>
                <th className="num">Vitórias</th>
                <th className="num">Derrotas</th>
                <th className="num">Torneios jogados</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data?.times.map((t) => (
                <tr key={t.id}>
                  <td><Link to={`/times/${t.id}`}><strong>{t.nome}</strong></Link></td>
                  <td>{nomeUsuario(capitao(t.capitaoId))}</td>
                  <td className="num">{t.jogadores.length}</td>
                  <td className="num win"><strong>{t.vitorias}</strong></td>
                  <td className="num loss"><strong>{t.derrotas}</strong></td>
                  <td className="num">{t.torneiosJogados}</td>
                  <td className="row-actions">
                    <Link to={`/times/${t.id}`} className="btn btn-sm">Line-up</Link>
                    <button className="btn btn-sm btn-ghost" onClick={() => setModal(t)}>Editar</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remover(t)}>Remover</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <TeamForm time={modal === 'novo' ? null : modal} usuarios={usuarios}
          onClose={() => setModal(null)} onSaved={reload} />
      )}
    </>
  );
}
