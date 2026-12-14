import { Link } from "../api";

interface Props {
  links: Link[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (link: Link) => void;
  onRefresh: () => void;
}

export default function LinkList({ links, selectedId, onSelect, onDelete, onRefresh }: Props) {
  return (
    <section className="panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Your links</h2>
        <button onClick={onRefresh} className="text-sm text-cyan-300 underline">
          Refresh
        </button>
      </div>

      {links.length === 0 && <p className="text-sm text-slate-400">No links yet. Create one above.</p>}

      <ul className="divide-y divide-white/10">
        {links.map((link) => {
          const expired = link.expiresAt !== null && new Date(link.expiresAt) <= new Date();
          return (
            <li key={link.id} className={`flex flex-col gap-2 p-2 sm:flex-row sm:items-center ${link.id === selectedId ? "bg-cyan-400/10" : ""}`}>
              <div className="min-w-0 flex-1">
                <a href={link.shortUrl} target="_blank" rel="noreferrer" className="break-all font-medium text-cyan-300">
                  {link.shortUrl}
                </a>
                <p className="truncate text-sm text-slate-400">{link.originalUrl}</p>
                {link.expiresAt && (
                  <p className={`text-xs ${expired ? "text-red-400" : "text-slate-400"}`}>
                    {expired ? "Expired" : "Expires"} {new Date(link.expiresAt).toLocaleString()}
                  </p>
                )}
              </div>
              <span className="text-sm text-slate-300">{link.totalClicks} clicks</span>
              <div className="flex gap-3 text-sm">
                <button onClick={() => onSelect(link.id)} className="text-cyan-300 underline">
                  Analytics
                </button>
                <button onClick={() => onDelete(link)} className="text-red-400 underline">
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
