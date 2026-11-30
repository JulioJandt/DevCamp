import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Painel', icon: '◆', end: true },
  { to: '/torneios', label: 'Torneios', icon: '🏆' },
  { to: '/partidas', label: 'Partidas', icon: '⚔' },
  { to: '/times', label: 'Times', icon: '🛡' },
  { to: '/jogos', label: 'Jogos', icon: '🎮' },
  { to: '/usuarios', label: 'Usuários', icon: '👤' }
];

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">DC</span>
          <span>DevCamp</span>
        </div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span className="nav-icon">{l.icon}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div>
            <strong>{user?.nome}</strong>
            <small className="muted">{user?.email}</small>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Sair</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
