import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.js";
import "./MainLayout.css";

function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const logoutButtonRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const modalRef = useRef(null);

  useEffect(() => {
    if (!showLogoutModal) return;

    const logoutButton = logoutButtonRef.current;

    cancelButtonRef.current?.focus();

    return () => {
      logoutButton?.focus();
    };
  }, [showLogoutModal]);

  useEffect(() => {
    if (loggingOut) {
      modalRef.current?.focus();
    }
  }, [loggingOut]);

  useEffect(() => {
    if (!showLogoutModal) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (!loggingOut) {
          event.preventDefault();
          setShowLogoutModal(false);
        }
        return;
      }

      if (event.key !== "Tab") return;

      if (loggingOut) {
        event.preventDefault();
        modalRef.current?.focus();
        return;
      }

      const focusableElements = modalRef.current?.querySelectorAll(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );

      if (!focusableElements?.length) {
        event.preventDefault();
        modalRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (
        event.shiftKey &&
        (activeElement === firstElement ||
          !modalRef.current.contains(activeElement))
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (activeElement === lastElement ||
          !modalRef.current.contains(activeElement))
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showLogoutModal, loggingOut]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const handleCancelLogout = () => {
    if (!loggingOut) {
      setShowLogoutModal(false);
    }
  };

  return (
    <div className="main-layout">
      <header className="main-header">
        <h1>
          <Link to="/dashboard" className="main-header-brand">
            GestionApp
          </Link>
        </h1>

        <div className="main-header-actions">
          {user?.email && <span>{user.email}</span>}

          <button
            ref={logoutButtonRef}
            type="button"
            onClick={() => setShowLogoutModal(true)}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="main-content">
        <main className="main-outlet">
          <Outlet />
        </main>
      </div>

      {showLogoutModal && (
        <div
          className="logout-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCancelLogout();
            }
          }}
        >
          <section
            ref={modalRef}
            className="logout-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            aria-describedby="logout-modal-description"
            tabIndex={-1}
          >
            <header className="logout-modal-header">
              <h2 id="logout-modal-title">Cerrar sesión</h2>

              <button
                type="button"
                className="logout-modal-close"
                aria-label="Cerrar ventana"
                onClick={handleCancelLogout}
                disabled={loggingOut}
              >
                ×
              </button>
            </header>

            <div className="logout-modal-body">
              <p id="logout-modal-description">
                ¿Estás seguro de que querés cerrar tu sesión?
              </p>
            </div>

            <footer className="logout-modal-actions">
              <button
                ref={cancelButtonRef}
                type="button"
                className="logout-modal-cancel"
                onClick={handleCancelLogout}
                disabled={loggingOut}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="logout-modal-confirm"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

export default MainLayout;
