import { FormEvent, useState } from "react";
import { api } from "../api";

export default function LinkForm({ onCreated }: { onCreated: () => void }) {
  const [url, setUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/links", "POST", {
        url,
        alias: alias || undefined,
        // the input gives local time, the API wants ISO (UTC)
        expiresAt: expiry ? new Date(expiry).toISOString() : undefined,
      });
      setUrl("");
      setAlias("");
      setExpiry("");
      onCreated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded border border-slate-300 px-3 py-2";

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-4">
      <label className="text-sm md:col-span-4">
        Long URL
        <input type="url" required placeholder="https://example.com/a/very/long/page" value={url} onChange={(e) => setUrl(e.target.value)} className={input} />
      </label>
      <label className="text-sm md:col-span-2">
        Custom alias (optional)
        <input value={alias} onChange={(e) => setAlias(e.target.value)} className={input} />
      </label>
      <label className="text-sm">
        Expires (optional)
        <input type="datetime-local" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={input} />
      </label>
      <button disabled={busy} className="self-end rounded bg-indigo-600 py-2 text-white disabled:opacity-50">
        Shorten
      </button>
      {error && <p className="text-sm text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}
