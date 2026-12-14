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
    <section className="rounded-lg bg-white p-4 shadow">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Your links</h2>
        <button onClick={onRefresh} className="text-sm text-indigo-700 underline">
          Refresh
        </button>
      </div>

      {links.length === 0 && <p className="text-sm text-slate-500">No links yet. Create one above.</p>}

      <ul className="divide-y divide-slate-200">
        {links.map((link) => {
          const expired = link.expiresAt !== null && new Date(link.expiresAt) <= new Date();
          return (
            <li key={link.id} className={`flex flex-col gap-2 p-2 sm:flex-row sm:items-center ${link.id === selectedId ? "bg-indigo-50" : ""}`}>
              <div className="min-w-0 flex-1">
                <a href={link.shortUrl} target="_blank" rel="noreferrer" className="break-all font-medium text-indigo-700">
                  {link.shortUrl}
                </a>
                <p className="truncate text-sm text-slate-500">{link.originalUrl}</p>
                {link.expiresAt && (
                  <p className={`text-xs ${expired ? "text-red-600" : "text-slate-500"}`}>
                    {expired ? "Expired" : "Expires"} {new Date(link.expiresAt).toLocaleString()}
                  </p>
                )}
              </div>
              <span className="text-sm text-slate-600">{link.totalClicks} clicks</span>
              <div className="flex gap-3 text-sm">
                <button onClick={() => onSelect(link.id)} className="text-indigo-700 underline">
                  Analytics
                </button>
                <button onClick={() => onDelete(link)} className="text-red-600 underline">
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
