"use client";

import { useState } from "react";
import {
  CalendarDays,
  Eye,
  EyeOff,
  LockKeyhole,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function LoginForm({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const email = String(form.get("email") || "").trim().toLowerCase();
      const password = String(form.get("password") || "");
      const result =
        mode === "register"
          ? await authClient.signUp.email({
              name: String(form.get("name") || "").trim(),
              email,
              password,
            })
          : await authClient.signIn.email({ email, password });
      if (result.error)
        throw new Error(
          result.error.status >= 500
            ? "No se pudo conectar al servicio de acceso. Inténtalo más tarde."
            : result.error.status === 429
              ? "Demasiados intentos. Espera un minuto."
              : mode === "register"
                ? "No se pudo crear la cuenta. Comprueba el correo y prueba con otro."
                : "Correo o contraseña incorrectos.",
        );
      window.location.assign("/");
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo acceder. Inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <a href="/login" className="brand login-brand">
        <span>
          <CalendarDays size={23} />
        </span>
        Calendario<span className="brand-suffix">de exámenes</span>
      </a>
      <div className="login-layout">
        <section className="login-intro" aria-labelledby="intro-title">
          <span className="eyebrow">
            <span className="mini-line" /> TU CLASE, EN SINTONÍA
          </span>
          <h1 id="intro-title">
            Todo a tiempo.
            <br />
            <span>Todo más claro.</span>
          </h1>
          <p>
            Un lugar para organizar los exámenes.
            <br />Y tener la cabeza en lo que importa.
          </p>
          <div className="glass-illustration" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="floating-tile tile-back">
              <Users size={32} />
              <span>Tu clase</span>
            </div>
            <div className="floating-tile tile-calendar">
              <div className="illustration-top">
                <CalendarDays size={22} />
                <span>Todo organizado</span>
                <Users size={18} />
              </div>
              <div className="mini-calendar">
                {Array.from({ length: 21 }, (_, i) => (
                  <i
                    key={i}
                    className={[3, 9, 16].includes(i) ? "marked" : ""}
                  />
                ))}
              </div>
            </div>
            <div className="floating-tile tile-front">
              <span className="check-icon">
                <LockKeyhole size={18} />
              </span>
              Una fecha. Cero dudas.
            </div>
          </div>
          <div className="intro-caption">
            <LockKeyhole size={15} /> Cada aportación muestra quién la publica
          </div>
        </section>
        <section className="login-card" aria-labelledby="login-title">
          <span className="card-symbol">
            <Users size={26} />
          </span>
          <span className="eyebrow">CALENDARIO COMPARTIDO</span>
          <h2 id="login-title">
            {mode === "login" ? "Entra en tu cuenta" : "Crea tu cuenta"}
          </h2>
          <p>
            {mode === "login"
              ? "Continúa organizando los exámenes de tu clase."
              : "Únete a una clase y comparte sus exámenes."}
          </p>
          <div className="login-tabs" aria-label="Acceso">
            <button
              type="button"
              disabled={busy}
              aria-pressed={mode === "login"}
              onClick={() => {
                setMode("login");
                setError("");
                setShowPassword(false);
              }}
            >
              Entrar
            </button>
            <button
              type="button"
              disabled={busy}
              aria-pressed={mode === "register"}
              onClick={() => {
                setMode("register");
                setError("");
                setShowPassword(false);
              }}
            >
              Crear cuenta
            </button>
          </div>
          <form onSubmit={submit} key={mode} aria-busy={busy}>
            <fieldset disabled={busy || !configured}>
              {mode === "register" && (
                <label>
                  Nombre
                  <input
                    name="name"
                    required
                    maxLength={70}
                    autoComplete="name"
                    placeholder="Tu nombre"
                  />
                </label>
              )}
              <label>
                Correo electrónico
                <input
                  name="email"
                  required
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="tu@correo.com"
                />
              </label>
              <label htmlFor="password">Contraseña</label>
              <div className="password-field">
                <input
                  id="password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={128}
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                  placeholder={
                    mode === "register"
                      ? "Mínimo 12 caracteres"
                      : "Tu contraseña"
                  }
                />
                <button
                  type="button"
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button
                className="primary full login-submit"
                disabled={busy || !configured}
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    {mode === "login" ? "Entrando…" : "Creando cuenta…"}
                  </>
                ) : mode === "login" ? (
                  "Entrar"
                ) : (
                  "Crear cuenta"
                )}
              </button>
            </fieldset>
          </form>
          <p className="login-footnote">
            <LockKeyhole size={14} />
            Tu nombre aparecerá junto a los exámenes que publiques.
          </p>
          {!configured && (
            <div className="setup-notice" role="status">
              <strong>Acceso todavía no disponible</strong>
              <p>
                El administrador está terminando de configurar el calendario.
              </p>
            </div>
          )}
        </section>
      </div>
      <footer className="login-footer">
        <span>Menos mensajes. Más organización.</span>
        <span>Calendario de exámenes</span>
      </footer>
    </main>
  );
}
