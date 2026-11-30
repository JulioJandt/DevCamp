import { useState } from 'react';
import api from '../services/api';
import { Alert, Empty, Field, FormModal, Loading, PageHeader, useLoad } from '../components/ui';

function GameForm({ onClose, onSaved }) {
  const [nome, setNome] = useState('');
  const [genero, setGenero] = useState('');
  const [publicadora, setPublicadora] = useState('');

  const salvar = async () => {
    await api.games.create({ nome, genero, publicadora });
    onSaved();
  };

  return (
    <FormModal title="Adicionar jogo" onClose={onClose} onSubmit={salvar} submitLabel="Adicionar">
      <Field label="Nome">
        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </Field>
      <Field label="Gênero">
        <input value={genero} onChange={(e) => setGenero(e.target.value)} placeholder="Ex.: FPS" />
      </Field>
      <Field label="Publicadora">
        <input value={publicadora} onChange={(e) => setPublicadora(e.target.value)} placeholder="Ex.: Valve" />
      </Field>
    </FormModal>
  );
}

export default function Games() {
  const { data: jogos, loading, error, reload, setError } = useLoad(() => api.games.list());
  const [novo, setNovo] = useState(false);

  const remover = async (j) => {
    if (!confirm(`Remover "${j.nome}" do catálogo?`)) return;
    try {
      await api.games.remove(j.id);
      reload();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <PageHeader title="Jogos" subtitle="Catálogo de jogos disponíveis para torneios">
        <button className="btn btn-primary" onClick={() => setNovo(true)}>+ Adicionar jogo</button>
      </PageHeader>

      <Alert onClose={() => setError('')}>{error}</Alert>

      {loading && !jogos ? <Loading /> : !jogos?.length ? <Empty>Nenhum jogo no catálogo.</Empty> : (
        <div className="cards">
          {jogos.map((j) => (
            <div key={j.id} className="card game-card">
              <div className="game-cover">{j.nome.slice(0, 2).toUpperCase()}</div>
              <h3>{j.nome}</h3>
              <p className="muted">{j.genero}</p>
              <p className="muted small">{j.publicadora}</p>
              <div className="card-actions">
                <button className="btn btn-sm btn-danger" onClick={() => remover(j)}>Remover</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {novo && <GameForm onClose={() => setNovo(false)} onSaved={reload} />}
    </>
  );
}
