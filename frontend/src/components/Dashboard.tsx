import { useCallback, useEffect, useState } from "react";
import { api, ApiError, Link } from "../api";
import Analytics from "./Analytics";
import LinkForm from "./LinkForm";
import LinkList from "./LinkList";

export default function Dashboard({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [links, setLinks] = useState<Link[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadLinks = useCallback(async () => {
    try {
      setLinks(await api<Link[]>("/api/links"));
      setError("");
    } catch (err) {
      // Token expired: go back to the login screen
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
      else setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  async function remove(link: Link) {
    if (!window.confirm(`Delete ${link.shortUrl}? Its analytics will be deleted too.`)) return;
    try {
      await api(`/api/links/${link.id}`, "DELETE");
      if (selectedId === link.id) setSelectedId(null);
      await loadLinks();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const selected = links.find((link) => link.id === selectedId);

  return (
    <div className="space-y-6">
      <LinkForm onCreated={loadLinks} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <LinkList links={links} selectedId={selectedId} onSelect={setSelectedId} onDelete={remove} onRefresh={loadLinks} />
      {/* key: start fresh when a different link is selected */}
      {selected && <Analytics key={selected.id} link={selected} />}
    </div>
  );
}
