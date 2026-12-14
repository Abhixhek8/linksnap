import { useState } from "react";
import AuthForm from "./components/AuthForm";
import CodeParticles from "./components/CodeParticles";
import Dashboard from "./components/Dashboard";
import Hero from "./components/Hero";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  function login(newToken: string) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  return (
    <main className="mx-auto max-w-5xl p-4">
      <CodeParticles />
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-mono text-2xl font-bold text-cyan-300">LinkSnap</h1>
        {token && (
          <button onClick={logout} className="text-sm text-slate-400 underline">
            Log out
          </button>
        )}
      </header>
      {token ? (
        <Dashboard onUnauthorized={logout} />
      ) : (
        <div className="grid items-center gap-10 py-8 md:grid-cols-2 md:py-16">
          <Hero />
          <AuthForm onLogin={login} />
        </div>
      )}
    </main>
  );
}
