import "./Auth.css";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../services/api.js";
import { useAuth } from "./useAuth.js";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      login(response.data.user, response.data.accessToken);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" aria-hidden="true" />
      <div className="auth-decoration auth-decoration-two" aria-hidden="true" />

      <section className="auth-card">
        <header className="auth-brand">
          <div className="auth-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path d="M4 17 24 7l20 10-20 10L4 17Z" fill="currentColor" />
              <path
                d="M11 21v11c7 6 19 6 26 0V21l-13 7-13-7Z"
                fill="currentColor"
              />
              <path
                d="M43 18v13"
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="43" cy="34" r="2.5" fill="#fbbf24" />
            </svg>
          </div>
          <span>GestionApp</span>
        </header>

        <div className="auth-heading">
          <h1>Bienvenido de nuevo</h1>
          <p>Ingresá a tu cuenta para gestionar tus cursos y calificaciones.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nombre@ejemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Tu contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <div className="auth-forgot">
            <Link to="/forgot-password">¿Olvidaste tu contraseña?</Link>
          </div>

          {error && <p role="alert">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="auth-footer">
          ¿No tenés una cuenta? <Link to="/register">Registrate</Link>
        </p>
      </section>

      <p className="auth-legal">GestionApp · Gestión académica</p>
    </main>
  );
}

export default Login;
