import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { Alert, Empty, Loading, PageHeader, StatusBadge, useLoad } from '../components/ui';
import { TeamForm, nomeUsuario } from './Teams';

export default function TeamDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload, setError } = useLoad(async () => {
    const [time, usuarios, torneios, partidas, times] = await Promise.all([
      api.teams.get(id),
      api.users.list(),
      api.tournaments.list(),
      api.matches.list(),
      api.teams.list()
    ]);
    // Pontos e posição do time na classificação de cada torneio em que está inscrito
    const meus = torneios.filter((t) => t.participantes.includes(time.id));
    const tabelas = await Promise.all(meus.map((t) => api.tournaments.standings(t.id)));
    const classificacoes = {};
    meus.forEach((t, i) => {
      classificacoes[t.id] = tabelas[i].find((linha) => linha.timeId === time.id);
    });
    return { time, usuarios, torneios, partidas, times, classificacoes };
  }, [id]);
  const [editando, setEditando] = useState(false);
  const [novoJogador, setNovoJogador] = useState('');

  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;

  const { time, usuarios, torneios, partidas, times, classificacoes } = data;
  const usuario = (uid) => usuarios.find((u) => u.id === uid);
  const nomeTime = (tid) => times.find((t) => t.id === tid)?.nome || `#${tid}`;
  const disponiveis = usuarios.filter((u) => !time.jogadores.includes(u.id));
  const meusTorneios = torneios.filter((t) => t.participantes.includes(time.id));
  const minhasPartidas = partidas.filter((p) => p.time1Id === time.id || p.time2Id === time.id);

  const run = async (fn) => {
    try { await fn(); reload(); } catch (e) { setError(e.message); }
  };

  const adicionar = (e) => {
    e.preventDefault();
    if (!novoJogador) return;
    run(async () => {
      await api.teams.addPlayer(time.id, Number(novoJogador));
      setNovoJogador('');
    });
  };

  const removerTime = async () => {
    if (!confirm(`Desfazer o time "${time.nome}"?`)) return;
    try {
      await api.teams.remove(time.id);
      navigate('/times');
    } catch (e) { setError(e.message); }
  };

  const resultado = (p) => {
    if (p.status !== 'concluída') return null;
    const meu = p.time1Id === time.id ? p.placarTime1 : p.placarTime2;
    const deles = p.time1Id === time.id ? p.placarTime2 : p.placarTime1;
    if (meu > deles) return <span className="badge badge-done">Vitória</span>;
    if (meu < deles) return <span className="badge badge-loss">Derrota</span>;
    return <span className="badge">Empate</span>;
  };

  return (
    <>
      <Link to="/times" className="back">← Times</Link>
      <PageHeader title={time.nome} subtitle={`Capitão: ${nomeUsuario(usuario(time.capitaoId))}`}>
        <button className="btn btn-ghost" onClick={() => setEditando(true)}>Editar</button>
        <button className="btn btn-danger" onClick={removerTime}>Remover</button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <div className="stats">
        <div className="stat"><span className="stat-value win">{time.vitorias}</span><span className="stat-label">Vitórias</span></div>
        <div className="stat"><span className="stat-value loss">{time.derrotas}</span><span className="stat-label">Derrotas</span></div>
        <div className="stat"><span className="stat-value">{time.torneiosJogados}</span><span className="stat-label">Torneios jogados</span></div>
        <div className="stat"><span className="stat-value">{time.jogadores.length}</span><span className="stat-label">Jogadores</span></div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Line-up</h2></div>
          <form className="inline-form" onSubmit={adicionar}>
            <select value={novoJogador} onChange={(e) => setNovoJogador(e.target.value)}>
              <option value="">Selecione um jogador…</option>
              {disponiveis.map((u) => <option key={u.id} value={u.id}>{nomeUsuario(u)}</option>)}
            </select>
            <button className="btn btn-primary" disabled={!novoJogador}>Adicionar</button>
          </form>
          {time.jogadores.length === 0 ? <Empty>Nenhum jogador na line-up.</Empty> : (
            <ul className="list">
              {time.jogadores.map((jid) => {
                const u = usuario(jid);
                return (
                  <li key={jid}>
                    <span>
                      {nomeUsuario(u) === '—' ? `Usuário #${jid}` : nomeUsuario(u)}
                      {jid === time.capitaoId && <span className="badge badge-open">Capitão</span>}
                    </span>
                    <button className="btn btn-sm btn-danger"
                      onClick={() => run(() => api.teams.removePlayer(time.id, jid))}>Remover</button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head"><h2>Torneios</h2></div>
          {meusTorneios.length === 0 ? <Empty>Não está inscrito em nenhum torneio.</Empty> : (
            <ul className="list">
              {meusTorneios.map((t) => {
                const c = classificacoes[t.id];
                return (
                  <li key={t.id}>
                    <span>
                      <Link to={`/torneios/${t.id}`}>{t.nome}</Link>
                      <StatusBadge status={t.status} />
                    </span>
                    {c && <span className="muted">{c.posicao}º · <strong className="pts">{c.pontos} pts</strong></span>}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="card-head spaced"><h2>Histórico de partidas</h2></div>
          {minhasPartidas.length === 0 ? <Empty>Nenhuma partida.</Empty> : (
            <ul className="list">
              {minhasPartidas.map((p) => (
                <li key={p.id}>
                  <span>
                    {nomeTime(p.time1Id)}{' '}
                    <strong>{p.status === 'concluída' ? `${p.placarTime1} × ${p.placarTime2}` : 'vs'}</strong>{' '}
                    {nomeTime(p.time2Id)}
                  </span>
                  {resultado(p) || <StatusBadge status={p.status} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editando && (
        <TeamForm time={time} usuarios={usuarios} onClose={() => setEditando(false)} onSaved={reload} />
      )}
    </>
  );
}
