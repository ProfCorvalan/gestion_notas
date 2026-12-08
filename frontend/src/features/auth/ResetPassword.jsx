
import { useEffect ,useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

import { apiRequest } from "../../services/api.js";

function ResetPassword() {
  const [token] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1)).get("token"),
  );

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          newPassword: password,
        }),
      });

      setSuccess(response.message);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Restablecer contraseña</h1>
          <p role="alert">
            El enlace es inválido o no contiene un token de recuperación.
          </p>
          <Link to="/forgot-password">Solicitar otro enlace</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Restablecer contraseña</h1>
        <p>Ingresá tu nueva contraseña.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="password">Nueva contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">
              Confirmar contraseña
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </div>

          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}

          {!success && (
            <button type="submit" disabled={loading}>
              {loading ? "Restableciendo..." : "Cambiar contraseña"}
            </button>
          )}
        </form>

        {success ? (
          <Link to="/login">Iniciar sesión</Link>
        ) : (
          <Link to="/forgot-password">Solicitar otro enlace</Link>
        )}
      </section>
    </main>
  );
}

export default ResetPassword;
