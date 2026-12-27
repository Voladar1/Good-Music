import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginRequest, meRequest, registerRequest } from "../services/apiClient.js";
import { clearAccessToken, getAccessToken, setAccessToken } from "../services/authStorage.js";

export function AuthPage({ initialSessionExpired }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ kind: "", message: "" });
  const [showSessionExpired, setShowSessionExpired] = useState(initialSessionExpired);
  const [form, setForm] = useState({
    login: "",
    password: "",
    signupUsername: "",
    signupEmail: "",
    signupPassword: ""
  });

  const helperText = useMemo(() => (mode === "login" ? "Тестовый вход: demo / demo123" : ""), [mode]);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const token = getAccessToken();

      if (!token) {
        return;
      }

      try {
        await meRequest(token);

        if (active) {
          navigate("/music", { replace: true });
        }
      } catch {
        clearAccessToken();
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    setShowSessionExpired(initialSessionExpired);
  }, [initialSessionExpired]);

  useEffect(() => {
    if (!showSessionExpired) {
      return;
    }

    const timerId = setTimeout(() => setShowSessionExpired(false), 2600);
    return () => clearTimeout(timerId);
  }, [showSessionExpired]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleLogin(event) {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ kind: "", message: "" });

    try {
      const payload = await loginRequest(form.login.trim(), form.password);
      setAccessToken(payload.accessToken);
      await meRequest(payload.accessToken);
      navigate("/music", { replace: true });
    } catch (error) {
      setStatus({ kind: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ kind: "", message: "" });

    try {
      const payload = await registerRequest(
        form.signupUsername.trim(),
        form.signupEmail.trim(),
        form.signupPassword
      );

      setMode("login");
      setForm((current) => ({
        ...current,
        login: payload.user.login,
        password: "",
        signupUsername: "",
        signupEmail: "",
        signupPassword: ""
      }));

      setStatus({ kind: "success", message: `Регистрация успешна. Теперь войдите как ${payload.user.login}.` });
    } catch (error) {
      setStatus({ kind: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell app-shell-auth">
      <div className={`session-popup ${showSessionExpired ? "show" : ""}`}>Session expired</div>

      <div className="auth-card">
        <h1>Good Music</h1>
        <p>{mode === "login" ? "Войдите, чтобы начать слушать" : "Создайте аккаунт, чтобы начать слушать"}</p>

        <div className="auth-switcher">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setStatus({ kind: "", message: "" });
            }}
          >
            Log in
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => {
              setMode("signup");
              setStatus({ kind: "", message: "" });
            }}
          >
            Sign up
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="auth-form">
            <label>
              Логин
              <input
                type="text"
                value={form.login}
                onChange={(event) => updateField("login", event.target.value)}
                placeholder="Введите логин или email"
                required
              />
            </label>
            <label>
              Пароль
              <input
                type="password"
                value={form.password}
                onChange={(event) => updateField("password", event.target.value)}
                placeholder="Введите пароль"
                required
              />
            </label>
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Проверка..." : "Войти"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="auth-form">
            <label>
              Username
              <input
                type="text"
                value={form.signupUsername}
                onChange={(event) => updateField("signupUsername", event.target.value)}
                placeholder="Введите username"
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={form.signupEmail}
                onChange={(event) => updateField("signupEmail", event.target.value)}
                placeholder="Введите email"
                required
              />
            </label>
            <label>
              Пароль
              <input
                type="password"
                value={form.signupPassword}
                onChange={(event) => updateField("signupPassword", event.target.value)}
                placeholder="Введите пароль"
                required
              />
            </label>
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Регистрация..." : "Зарегистрироваться"}
            </button>
          </form>
        )}

        <div className={`status ${status.kind}`}>{status.message}</div>
        {helperText && <p className="helper-text">{helperText}</p>}
      </div>
    </div>
  );
}