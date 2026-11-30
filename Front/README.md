# DevCamp - Front-end

Interface em React (Vite) para a API de gestão de torneios.

## Como rodar

1. Suba a API (pasta `API/`): `docker compose up --build` → `http://localhost:3000`
2. Nesta pasta:

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173` e entre com `fallen@cs.com` / `123`.

> Em desenvolvimento o Vite faz proxy de `/api/*` para `http://localhost:3000/*` (ver `vite.config.js`).
> Em produção (Render), defina `VITE_API_URL` com a URL da API antes do build, ex.: `VITE_API_URL=https://devcamp-api-k2wx.onrender.com`.

## Telas

| Tela | O que faz |
|---|---|
| Login | Autentica e guarda o JWT no `localStorage` (logout automático se o token expirar) |
| Painel | Contadores, top 5 do ranking, próximas partidas e torneios |
| Torneios | Listar, buscar, criar, editar status e remover; detalhe com classificação (pontos por torneio), inscrição de times e geração de confrontos |
| Partidas | Filtrar por torneio/status, gerar confronto, registrar placar (conta na classificação do torneio), remover |
| Times | Vitórias, derrotas e torneios jogados (sem pontos); fundar/editar/remover; detalhe com line-up, pontos em cada torneio e histórico |
| Jogos | Catálogo: adicionar e remover |
| Usuários | Listar, buscar, criar, editar e remover |

## Estrutura

```
src/
  services/api.js        # todas as chamadas HTTP da API
  context/AuthContext.jsx
  components/            # Layout, modais, campos, partidas
  pages/                 # uma página por recurso
  styles.css
```
