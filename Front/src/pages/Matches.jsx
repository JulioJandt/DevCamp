import { useState } from 'react';
import api from '../services/api';
import { Alert, Empty, Loading, PageHeader, useLoad } from '../components/ui';
import { MatchForm, MatchRow, ScoreForm } from '../components/MatchParts';

export default function Matches() {
  const [torneioId, setTorneioId] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload, setError } = useLoad(async () => {
    const [partidas, torneios, times] = await Promise.all([
      api.matches.list(torneioId || undefined),
      api.tournaments.list(),
      api.teams.list()
    ]);
    return { partidas, torneios, times };
  }, [torneioId]);
  const [modal, setModal] = useState(null);

  const times = data?.times || [];
  const torneios = data?.torneios || [];
  const nomeTime = (id) => times.find((t) => t.id === id)?.nome || `Time #${id}`;
  const nomeTorneio = (id) => torneios.find((t) => t.id === id)?.nome || `Torneio #${id}`;
  const partidas = (data?.partidas || []).filter((p) => !status || p.status === status);

  const remover = async (p) => {
    if (!confirm('Remover esta partida? (Pontos já distribuídos não são desfeitos.)')) return;
    try {
      await api.matches.remove(p.id);
      reload();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <PageHeader title="Partidas" subtitle="Confrontos entre times e registro de placares">
        <button className="btn btn-primary" onClick={() => setModal('nova')}
          disabled={torneios.length === 0 || times.length < 2}>
          + Gerar confronto
        </button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>
      {data && torneios.length === 0 && (
        <Alert type="info">Crie um torneio antes de gerar partidas.</Alert>
      )}

      <div className="filters">
        <select value={torneioId} onChange={(e) => setTorneioId(e.target.value)}>
          <option value="">Todos os torneios</option>
          {torneios.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="pendente">Pendentes</option>
          <option value="concluída">Concluídas</option>
        </select>
      </div>

      {loading && !data ? <Loading /> : partidas.length === 0 ? <Empty>Nenhuma partida encontrada.</Empty> : (
        <div className="matches matches-grid">
          {partidas.map((p) => (
            <MatchRow key={p.id} partida={p} nomeTime={nomeTime} nomeTorneio={nomeTorneio(p.torneioId)}
              onScore={(m) => setModal({ placar: m })} onRemove={remover} />
          ))}
        </div>
      )}

      {modal === 'nova' && (
        <MatchForm torneios={torneios} times={times} onClose={() => setModal(null)} onSaved={reload} />
      )}
      {modal?.placar && (
        <ScoreForm partida={modal.placar} nomeTime={nomeTime} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </>
  );
}
