import { NavLink, Outlet } from 'react-router-dom';

const linkBase = 'px-2.5 py-1.5 rounded-md text-slate-400 hover:text-slate-100';
const linkActive = 'border border-slate-700 bg-slate-900 text-slate-100';

export function AppLayout() {
  return (
    <div className="grid grid-rows-[52px_1fr] h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between px-3 border-b border-slate-800 bg-slate-950">
        <div className="font-semibold tracking-tight">Function Lock Map</div>
        <nav className="flex gap-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
          >
            Map
          </NavLink>
          <NavLink
            to="/docs"
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
          >
            Docs
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
          >
            Settings
          </NavLink>
        </nav>
      </header>
      <main className="h-[calc(100vh-52px)]">
        <Outlet />
      </main>
    </div>
  );
}
