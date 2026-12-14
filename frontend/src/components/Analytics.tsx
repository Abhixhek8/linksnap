import { useCallback, useEffect, useState } from "react";
import { api, Link, Stats } from "../api";
import Breakdown from "./Breakdown";
import ClicksChart from "./ClicksChart";

export default function Analytics({ link }: { link: Link }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setStats(await api<Stats>(`/api/links/${link.id}/stats`));
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }, [link.id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Analytics for /{link.code}</h2>
        <button onClick={load} className="text-sm text-cyan-300 underline">
          Refresh
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {!stats && !error && <p className="text-sm text-slate-400">Loading...</p>}

      {stats && (
        <>
          <p className="mb-4">
            <span className="font-mono text-3xl font-bold text-cyan-300">{stats.totalClicks}</span>{" "}
            <span className="text-slate-400">total clicks</span>
          </p>
          <ClicksChart data={stats.clicksPerDay} />
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <Breakdown title="Top referrers" items={stats.referrers} />
            <Breakdown title="Browsers" items={stats.browsers} />
            <Breakdown title="Devices" items={stats.devices} />
          </div>
        </>
      )}
    </section>
  );
}
