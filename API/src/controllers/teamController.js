import { pool } from '../config/db.js';

// Estatísticas gerais do time, calculadas a partir das partidas concluídas.
// Fora dos torneios o time não tem pontos: só vitórias, derrotas e torneios jogados.
// (Os pontos existem apenas na classificação de cada torneio — ver tournamentController.)
const SELECT_TIME = `
  SELECT t.id, t.nome, t.capitao_id AS "capitaoId",
    (SELECT COUNT(*)::int FROM matches m
      WHERE m.status = 'concluída'
        AND ((m.time1_id = t.id AND m.placar_time1 > m.placar_time2)
          OR (m.time2_id = t.id AND m.placar_time2 > m.placar_time1))) AS vitorias,
    (SELECT COUNT(*)::int FROM matches m
      WHERE m.status = 'concluída'
        AND ((m.time1_id = t.id AND m.placar_time1 < m.placar_time2)
          OR (m.time2_id = t.id AND m.placar_time2 < m.placar_time1))) AS derrotas,
    (SELECT COUNT(*)::int FROM tournament_participants tp
      WHERE tp.team_id = t.id) AS "torneiosJogados"
  FROM teams t`;

const buscarJogadores = async (teamId) => {
  const { rows } = await pool.query(
    'SELECT jogador_id FROM team_players WHERE team_id = $1 ORDER BY jogador_id',
    [teamId]
  );
  return rows.map(r => r.jogador_id);
};

const montarTime = async (team) => ({
  ...team,
  jogadores: await buscarJogadores(team.id)
});

// Busca um time completo (estatísticas + line-up) pelo ID; retorna null se não existir
const buscarTime = async (id) => {
  const { rows } = await pool.query(`${SELECT_TIME} WHERE t.id = $1`, [id]);
  return rows.length ? montarTime(rows[0]) : null;
};

// GET: Listar times (ordenados por vitórias)
export const lerTimes = async (req, res) => {
  try {
    const { rows } = await pool.query(`${SELECT_TIME} ORDER BY vitorias DESC, derrotas ASC, t.nome`);
    const times = await Promise.all(rows.map(montarTime));
    res.json(times);
  } catch (erro) {
    res.status(500).json({ message: 'Erro ao buscar times' });
  }
};

// GET: Buscar time por ID
export const lerTimePorId = async (req, res) => {
  try {
    const time = await buscarTime(parseInt(req.params.id));

    if (!time) {
      return res.status(404).json({ message: 'Time não encontrado' });
    }
    res.json(time);
  } catch (erro) {
    res.status(500).json({ message: 'Erro ao buscar time' });
  }
};

// POST: Fundar time
export const addTime = async (req, res) => {
  try {
    const { nome, capitaoId } = req.body;

    if (!nome || !capitaoId) {
      return res.status(400).json({ message: 'Nome do time e ID do capitão são obrigatórios!' });
    }

    const nomeJaExiste = await pool.query('SELECT id FROM teams WHERE nome = $1', [nome]);

    if (nomeJaExiste.rows.length > 0) {
      return res.status(400).json({ message: 'Já existe um time cadastrado com este nome!' });
    }

    const { rows } = await pool.query(
      'INSERT INTO teams (nome, capitao_id) VALUES ($1, $2) RETURNING id',
      [nome, capitaoId]
    );

    res.status(201).json(await buscarTime(rows[0].id));
  } catch (erro) {
    if (erro.code === '23503') {
      return res.status(400).json({ message: 'ID do capitão não corresponde a um usuário existente' });
    }
    res.status(500).json({ message: 'Erro ao fundar time' });
  }
};

// PUT: Atualizar time (nome/capitão)
export const attTime = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { nome, capitaoId } = req.body;

    const atual = await pool.query('SELECT id, nome, capitao_id AS "capitaoId" FROM teams WHERE id = $1', [id]);

    if (atual.rows.length === 0) {
      return res.status(404).json({ message: 'Time não encontrado' });
    }

    const timeAtual = atual.rows[0];

    await pool.query(
      'UPDATE teams SET nome = $1, capitao_id = $2 WHERE id = $3',
      [nome || timeAtual.nome, capitaoId || timeAtual.capitaoId, id]
    );

    res.json(await buscarTime(id));
  } catch (erro) {
    if (erro.code === '23503') {
      return res.status(400).json({ message: 'ID do capitão não corresponde a um usuário existente' });
    }
    if (erro.code === '23505') {
      return res.status(400).json({ message: 'Já existe um time cadastrado com este nome!' });
    }
    res.status(500).json({ message: 'Erro ao atualizar time' });
  }
};

// DELETE: Desfazer time
export const delTime = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { rowCount } = await pool.query('DELETE FROM teams WHERE id = $1', [id]);

    if (rowCount === 0) {
      return res.status(404).json({ message: 'Time não encontrado' });
    }
    res.status(204).send();
  } catch (erro) {
    if (erro.code === '23503') {
      return res.status(400).json({ message: 'Não é possível remover: este time está vinculado a partidas ou torneios existentes' });
    }
    res.status(500).json({ message: 'Erro ao remover time' });
  }
};

// POST: Adicionar jogador na line-up
export const addJogador = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { jogadorId } = req.body;

    const time = await pool.query('SELECT id FROM teams WHERE id = $1', [id]);
    if (time.rows.length === 0) {
      return res.status(404).json({ message: 'Time não encontrado' });
    }

    if (!jogadorId) {
      return res.status(400).json({ message: 'ID do jogador é obrigatório!' });
    }

    const jaNaLineup = await pool.query(
      'SELECT 1 FROM team_players WHERE team_id = $1 AND jogador_id = $2',
      [id, jogadorId]
    );
    if (jaNaLineup.rows.length > 0) {
      return res.status(400).json({ message: 'Jogador já está na line-up deste time!' });
    }

    await pool.query('INSERT INTO team_players (team_id, jogador_id) VALUES ($1, $2)', [id, jogadorId]);

    res.status(201).json(await buscarTime(id));
  } catch (erro) {
    if (erro.code === '23503') {
      return res.status(400).json({ message: 'ID do jogador não corresponde a um usuário existente' });
    }
    res.status(500).json({ message: 'Erro ao adicionar jogador' });
  }
};

// DELETE: Remover jogador da line-up
export const removeJogador = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const jogadorId = parseInt(req.params.jogadorId);

    const time = await pool.query('SELECT id FROM teams WHERE id = $1', [id]);
    if (time.rows.length === 0) {
      return res.status(404).json({ message: 'Time não encontrado' });
    }

    const { rowCount } = await pool.query(
      'DELETE FROM team_players WHERE team_id = $1 AND jogador_id = $2',
      [id, jogadorId]
    );

    if (rowCount === 0) {
      return res.status(404).json({ message: 'Jogador não está na line-up deste time' });
    }

    res.json(await buscarTime(id));
  } catch (erro) {
    res.status(500).json({ message: 'Erro ao remover jogador' });
  }
};
