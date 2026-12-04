import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

// Caminho do script com as tabelas e os dados iniciais (API/db/init.sql)
const INIT_SQL = fileURLToPath(new URL('../../db/init.sql', import.meta.url));

// Cria as tabelas e os dados iniciais se o banco ainda estiver vazio.
// No docker-compose o próprio Postgres já roda o init.sql; em hospedagens como
// o Render (banco criado vazio) é a API que faz isso na primeira vez que sobe.
export async function inicializarBanco() {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS tabela");

  if (rows[0].tabela) {
    console.log('Conectado ao Postgres com sucesso (tabelas já existem)');
    return;
  }

  console.log('Banco vazio: criando tabelas e dados iniciais (db/init.sql)...');
  const sql = await readFile(INIT_SQL, 'utf8');
  await pool.query(sql);
  console.log('Conectado ao Postgres com sucesso (tabelas criadas)');
}
