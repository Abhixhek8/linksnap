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

  const input = "mt-1 w-full rounded border border-slate-300 px-3 py-2";

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-lg bg-white p-6 shadow">
      <h2 className="text-lg font-semibold">{mode === "login" ? "Log in" : "Create account"}</h2>

      <label className="block text-sm">
        Email
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </label>

      <label className="block text-sm">
        Password
        <input
          type="password"
          required
          minLength={mode === "register" ? 8 : 1}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button disabled={busy} className="w-full rounded bg-indigo-600 py-2 text-white disabled:opacity-50">
        {mode === "login" ? "Log in" : "Register"}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError("");
        }}
        className="w-full text-sm text-indigo-700 underline"
      >
        {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
      </button>
    </form>
  );
}
