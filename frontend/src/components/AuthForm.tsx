import { FormEvent, useState } from "react";
import { api } from "../api";

export default function AuthForm({ onLogin }: { onLogin: (token: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<{ token: string }>(`/api/auth/${mode}`, "POST", { email, password });
      onLogin(data.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel mx-auto w-full max-w-sm space-y-4 p-6">
      <h2 className="text-lg font-semibold">{mode === "login" ? "Log in" : "Create account"}</h2>

      <label className="block text-sm">
        Email
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      </label>

      <label className="block text-sm">
        Password
        <input
          type="password"
          required
          minLength={mode === "register" ? 8 : 1}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
        />
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button disabled={busy} className="button w-full">
        {mode === "login" ? "Log in" : "Register"}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError("");
        }}
        className="w-full text-sm text-cyan-300 underline"
      >
        {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
      </button>
    </form>
  );
}
