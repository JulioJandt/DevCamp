import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Alert, Empty, Loading, PageHeader, StatusBadge, useLoad } from '../components/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useLoad(async () => {
    const [torneios, times, partidas, jogos, usuarios] = await Promise.all([
      api.tournaments.list(),
      api.teams.list(),
      api.matches.list(),
      api.games.list(),
      api.users.list()
    ]);
    return { torneios, times, partidas, jogos, usuarios };
  });

  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;

  const { torneios, times, partidas, jogos, usuarios } = data;
  const nomeTime = (id) => times.find((t) => t.id === id)?.nome || `#${id}`;
  const pendentes = partidas.filter((p) => p.status !== 'concluída');

  const stats = [
    { label: 'Torneios', value: torneios.length, to: '/torneios' },
    { label: 'Times', value: times.length, to: '/times' },
    { label: 'Partidas pendentes', value: pendentes.length, to: '/partidas' },
    { label: 'Jogos', value: jogos.length, to: '/jogos' },
    { label: 'Usuários', value: usuarios.length, to: '/usuarios' }
  ];

  return (
    <>
      <PageHeader title={`Olá, ${user?.nome}`} subtitle="Visão geral da plataforma" />

      <div className="stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="stat">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Times com mais vitórias</h2>
            <Link to="/times" className="link">Ver todos</Link>
          </div>
          {times.length === 0 ? <Empty>Nenhum time cadastrado.</Empty> : (
            <ol className="ranking">
              {times.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <Link to={`/times/${t.id}`}>{t.nome}</Link>
                  <span className="record">
                    <span className="win">{t.vitorias}V</span>
                    <span className="loss">{t.derrotas}D</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Próximas partidas</h2>
            <Link to="/partidas" className="link">Ver todas</Link>
          </div>
          {pendentes.length === 0 ? <Empty>Nenhuma partida pendente.</Empty> : (
            <ul className="list">
              {pendentes.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <span>{nomeTime(p.time1Id)} <span className="muted">vs</span> {nomeTime(p.time2Id)}</span>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Torneios</h2>
          <Link to="/torneios" className="link">Ver todos</Link>
        </div>
        {torneios.length === 0 ? <Empty>Nenhum torneio criado ainda.</Empty> : (
          <ul className="list">
            {torneios.slice(0, 5).map((t) => (
              <li key={t.id}>
                <Link to={`/torneios/${t.id}`}>{t.nome}</Link>
                <span className="muted">{t.jogo} · {t.participantes.length} times</span>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
