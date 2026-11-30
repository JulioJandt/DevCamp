import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Alert, Empty, Field, FormModal, Loading, PageHeader, StatusBadge, useLoad } from '../components/ui';

export const STATUS_TORNEIO = ['Aberto', 'Em andamento', 'Finalizado'];

export function TournamentForm({ torneio, jogos, onClose, onSaved }) {
  const [nome, setNome] = useState(torneio?.nome || '');
  const [jogo, setJogo] = useState(torneio?.jogo || jogos[0]?.nome || '');
  const [status, setStatus] = useState(torneio?.status || 'Aberto');

  const salvar = async () => {
    const dados = { nome, jogo, status };
    if (torneio) await api.tournaments.update(torneio.id, dados);
    else await api.tournaments.create(dados);
    onSaved();
  };

  return (
    <FormModal title={torneio ? 'Editar torneio' : 'Novo torneio'} onClose={onClose} onSubmit={salvar}>
      <Field label="Nome">
        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </Field>
      <Field label="Jogo">
        {jogos.length > 0 ? (
          <select value={jogo} onChange={(e) => setJogo(e.target.value)} required>
            {!jogos.some((j) => j.nome === jogo) && jogo && <option value={jogo}>{jogo}</option>}
            {jogos.map((j) => <option key={j.id} value={j.nome}>{j.nome}</option>)}
          </select>
        ) : (
          <input value={jogo} onChange={(e) => setJogo(e.target.value)} required />
        )}
      </Field>
      <Field label="Status">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {!STATUS_TORNEIO.includes(status) && <option value={status}>{status}</option>}
          {STATUS_TORNEIO.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
    </FormModal>
  );
}

export default function Tournaments() {
  const { data, loading, error, reload, setError } = useLoad(async () => {
    const [torneios, jogos] = await Promise.all([api.tournaments.list(), api.games.list()]);
    return { torneios, jogos };
  });
  const [modal, setModal] = useState(null); // null | 'novo' | torneio
  const [filtro, setFiltro] = useState('');

  const remover = async (t) => {
    if (!confirm(`Remover o torneio "${t.nome}"? As partidas dele também serão removidas.`)) return;
    try {
      await api.tournaments.remove(t.id);
      reload();
    } catch (e) {
      setError(e.message);
    }
  };

  const torneios = (data?.torneios || []).filter((t) =>
    `${t.nome} ${t.jogo} ${t.status}`.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <>
      <PageHeader title="Torneios" subtitle="Crie torneios, inscreva times e gere confrontos">
        <button className="btn btn-primary" onClick={() => setModal('novo')}>+ Novo torneio</button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <input className="search" placeholder="Buscar por nome, jogo ou status…" value={filtro}
        onChange={(e) => setFiltro(e.target.value)} />

      {loading ? <Loading /> : torneios.length === 0 ? <Empty>Nenhum torneio encontrado.</Empty> : (
        <div className="cards">
          {torneios.map((t) => (
            <div key={t.id} className="card tournament-card">
              <div className="card-head">
                <StatusBadge status={t.status} />
                <span className="muted">#{t.id}</span>
              </div>
              <h3><Link to={`/torneios/${t.id}`}>{t.nome}</Link></h3>
              <p className="muted">🎮 {t.jogo}</p>
              <p>{t.participantes.length} time(s) inscrito(s)</p>
              <div className="card-actions">
                <Link to={`/torneios/${t.id}`} className="btn btn-sm">Abrir</Link>
                <button className="btn btn-sm btn-ghost" onClick={() => setModal(t)}>Editar</button>
                <button className="btn btn-sm btn-danger" onClick={() => remover(t)}>Remover</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <TournamentForm
          torneio={modal === 'novo' ? null : modal}
          jogos={data?.jogos || []}
          onClose={() => setModal(null)}
          onSaved={reload}
        />
      )}
    </>
  );
}
