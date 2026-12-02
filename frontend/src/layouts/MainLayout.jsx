
import { useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.js";
import { Outlet } from "react-router-dom";
import "./MainLayout.css";

function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="main-layout">
      <header className="main-header">
        <h1>Gestión de Notas</h1>

        <div className="main-header-actions">
          <span>{user.email}</span>
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="main-content">
        <aside className="main-sidebar">
          <nav aria-label="Navegación principal">
            <span>Panel principal</span>
          </nav>
        </aside>

        <main className="main-outlet">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
