import { Count } from "../api";

// A list with a horizontal bar behind each value
export default function Breakdown({ title, items }: { title: string; items: Count[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {items.length === 0 && <p className="text-sm text-slate-400">No data yet</p>}
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.name} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="truncate">{item.name}</span>
              <span>{item.count}</span>
            </div>
            <div className="h-1.5 rounded bg-white/10">
              <div className="h-1.5 rounded bg-cyan-400/100" style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
