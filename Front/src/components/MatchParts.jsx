import { useState } from 'react';
import api from '../services/api';
import { Field, FormModal, StatusBadge } from './ui';

// Modal para criar um confronto. Se "torneioFixo" vier, o torneio não pode ser trocado.
export function MatchForm({ torneios, times, torneioFixo, onClose, onSaved }) {
  const [torneioId, setTorneioId] = useState(torneioFixo?.id || torneios[0]?.id || '');
  const acharTorneio = (tid) => torneioFixo || torneios.find((t) => t.id === Number(tid));

  // Prioriza os times inscritos no torneio; se houver menos de 2, mostra todos
  const inscritosDe = (t) => times.filter((time) => t?.participantes?.includes(time.id));
  const opcoesDe = (t) => (inscritosDe(t).length >= 2 ? inscritosDe(t) : times);

  const torneio = acharTorneio(torneioId);
  const inscritos = inscritosDe(torneio);
  const opcoes = opcoesDe(torneio);

  const [time1Id, setTime1Id] = useState(opcoes[0]?.id || '');
  const [time2Id, setTime2Id] = useState(opcoes[1]?.id || '');

  const trocarTorneio = (tid) => {
    setTorneioId(tid);
    const novas = opcoesDe(acharTorneio(tid));
    setTime1Id(novas[0]?.id || '');
    setTime2Id(novas[1]?.id || '');
  };

  const salvar = async () => {
    if (Number(time1Id) === Number(time2Id)) throw new Error('Um time não pode enfrentar ele mesmo!');
    await api.matches.create({
      torneioId: Number(torneioId),
      time1Id: Number(time1Id),
      time2Id: Number(time2Id)
    });
    onSaved();
  };

  return (
    <FormModal title="Gerar confronto" onClose={onClose} onSubmit={salvar} submitLabel="Criar partida">
      {!torneioFixo && (
        <Field label="Torneio">
          <select value={torneioId} onChange={(e) => trocarTorneio(e.target.value)} required>
            {torneios.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </Field>
      )}
      {inscritos.length < 2 && (
        <p className="hint">Este torneio tem menos de 2 times inscritos — mostrando todos os times.</p>
      )}
      <div className="row">
        <Field label="Time 1">
          <select value={time1Id} onChange={(e) => setTime1Id(e.target.value)} required>
            {opcoes.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </Field>
        <span className="vs">VS</span>
        <Field label="Time 2">
          <select value={time2Id} onChange={(e) => setTime2Id(e.target.value)} required>
            {opcoes.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </Field>
      </div>
    </FormModal>
  );
}

export function ScoreForm({ partida, nomeTime, onClose, onSaved }) {
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);

  const salvar = async () => {
    await api.matches.setScore(partida.id, Number(p1), Number(p2));
    onSaved();
  };

  return (
    <FormModal title="Registrar placar" onClose={onClose} onSubmit={salvar} submitLabel="Concluir partida">
      <div className="row">
        <Field label={nomeTime(partida.time1Id)}>
          <input type="number" min="0" value={p1} onChange={(e) => setP1(e.target.value)} required />
        </Field>
        <span className="vs">×</span>
        <Field label={nomeTime(partida.time2Id)}>
          <input type="number" min="0" value={p2} onChange={(e) => setP2(e.target.value)} required />
        </Field>
      </div>
      <p className="hint">Na classificação do torneio: vitória = 3 pts · empate = 1 pt para cada. A partida não poderá ser editada depois.</p>
    </FormModal>
  );
}

export function MatchRow({ partida, nomeTime, nomeTorneio, onScore, onRemove }) {
  const concluida = partida.status === 'concluída';
  const v1 = concluida && partida.placarTime1 > partida.placarTime2;
  const v2 = concluida && partida.placarTime2 > partida.placarTime1;

  return (
    <div className="match">
      {nomeTorneio && <div className="match-tournament muted">{nomeTorneio}</div>}
      <div className="match-body">
        <span className={`match-team ${v1 ? 'winner' : ''}`}>{nomeTime(partida.time1Id)}</span>
        <span className="match-score">
          {concluida ? `${partida.placarTime1} × ${partida.placarTime2}` : 'vs'}
        </span>
        <span className={`match-team right ${v2 ? 'winner' : ''}`}>{nomeTime(partida.time2Id)}</span>
      </div>
      <div className="match-foot">
        <StatusBadge status={partida.status} />
        <div className="card-actions">
          {!concluida && <button className="btn btn-sm btn-primary" onClick={() => onScore(partida)}>Placar</button>}
          <button className="btn btn-sm btn-danger" onClick={() => onRemove(partida)}>Remover</button>
        </div>
      </div>
    </div>
  );
}
