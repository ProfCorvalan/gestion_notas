import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.js";
import "./MainLayout.css";

function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="main-layout">
      <header className="main-header">
        <h1>Gestión de Notas</h1>

        <div className="main-header-actions">
          {user?.email && <span>{user.email}</span>}
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="main-content">
        <main className="main-outlet">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
