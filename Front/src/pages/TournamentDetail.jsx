import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { Alert, Empty, Field, FormModal, Loading, PageHeader, StatusBadge, useLoad } from '../components/ui';
import { MatchForm, MatchRow, ScoreForm } from '../components/MatchParts';
import { TournamentForm } from './Tournaments';

function EnrollForm({ torneio, times, onClose, onSaved }) {
  const disponiveis = times.filter((t) => !torneio.participantes.includes(t.id));
  const [idEquipe, setIdEquipe] = useState(disponiveis[0]?.id || '');

  const salvar = async () => {
    await api.tournaments.enroll(torneio.id, Number(idEquipe));
    onSaved();
  };

  return (
    <FormModal title="Inscrever time" onClose={onClose} onSubmit={salvar} submitLabel="Inscrever">
      {disponiveis.length === 0 ? <p className="hint">Todos os times já estão inscritos.</p> : (
        <Field label="Time">
          <select value={idEquipe} onChange={(e) => setIdEquipe(e.target.value)} required>
            {disponiveis.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </Field>
      )}
    </FormModal>
  );
}

export default function TournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload, setError } = useLoad(async () => {
    const [torneio, times, partidas, jogos, classificacao] = await Promise.all([
      api.tournaments.get(id),
      api.teams.list(),
      api.matches.list(id),
      api.games.list(),
      api.tournaments.standings(id)
    ]);
    return { torneio, times, partidas, jogos, classificacao };
  }, [id]);
  const [modal, setModal] = useState(null); // 'editar' | 'inscrever' | 'partida' | { placar: partida }

  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;

  const { torneio, times, partidas, jogos, classificacao } = data;
  const nomeTime = (tid) => times.find((t) => t.id === tid)?.nome || `Time #${tid}`;

  const removerTorneio = async () => {
    if (!confirm(`Remover o torneio "${torneio.nome}"?`)) return;
    try {
      await api.tournaments.remove(torneio.id);
      navigate('/torneios');
    } catch (e) { setError(e.message); }
  };

  const removerPartida = async (p) => {
    if (!confirm('Remover esta partida? (Pontos já distribuídos não são desfeitos.)')) return;
    try {
      await api.matches.remove(p.id);
      reload();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <Link to="/torneios" className="back">← Torneios</Link>
      <PageHeader title={torneio.nome} subtitle={`🎮 ${torneio.jogo}`}>
        <StatusBadge status={torneio.status} />
        <button className="btn btn-ghost" onClick={() => setModal('editar')}>Editar</button>
        <button className="btn btn-danger" onClick={removerTorneio}>Remover</button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <section className="card">
        <div className="card-head">
          <h2>Classificação</h2>
          <button className="btn btn-sm btn-primary" onClick={() => setModal('inscrever')}>+ Inscrever time</button>
        </div>
        {classificacao.length === 0 ? <Empty>Nenhum time inscrito.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Time</th>
                  <th className="num" title="Pontos">Pts</th>
                  <th className="num" title="Jogos">J</th>
                  <th className="num" title="Vitórias">V</th>
                  <th className="num" title="Empates">E</th>
                  <th className="num" title="Derrotas">D</th>
                  <th className="num" title="Saldo de placar">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {classificacao.map((c) => (
                  <tr key={c.timeId}>
                    <td><span className={`pos pos-${c.posicao}`}>{c.posicao}</span></td>
                    <td><Link to={`/times/${c.timeId}`}><strong>{c.nome}</strong></Link></td>
                    <td className="num"><strong className="pts">{c.pontos}</strong></td>
                    <td className="num">{c.jogos}</td>
                    <td className="num win">{c.vitorias}</td>
                    <td className="num">{c.empates}</td>
                    <td className="num loss">{c.derrotas}</td>
                    <td className="num">{c.saldo > 0 ? `+${c.saldo}` : c.saldo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint spaced-top">Vitória = 3 pts · Empate = 1 pt · Derrota = 0. Desempate por vitórias e saldo.</p>
      </section>

      <section className="card">
          <div className="card-head">
            <h2>Partidas ({partidas.length})</h2>
            <button className="btn btn-sm btn-primary" onClick={() => setModal('partida')} disabled={times.length < 2}>
              + Gerar confronto
            </button>
          </div>
          {partidas.length === 0 ? <Empty>Nenhuma partida neste torneio.</Empty> : (
            <div className="matches">
              {partidas.map((p) => (
                <MatchRow key={p.id} partida={p} nomeTime={nomeTime}
                  onScore={(m) => setModal({ placar: m })} onRemove={removerPartida} />
              ))}
            </div>
          )}
      </section>

      {modal === 'editar' && (
        <TournamentForm torneio={torneio} jogos={jogos} onClose={() => setModal(null)} onSaved={reload} />
      )}
      {modal === 'inscrever' && (
        <EnrollForm torneio={torneio} times={times} onClose={() => setModal(null)} onSaved={reload} />
      )}
      {modal === 'partida' && (
        <MatchForm torneios={[torneio]} torneioFixo={torneio} times={times}
          onClose={() => setModal(null)} onSaved={reload} />
      )}
      {modal?.placar && (
        <ScoreForm partida={modal.placar} nomeTime={nomeTime} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </>
  );
}
