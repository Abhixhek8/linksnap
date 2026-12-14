// A bar chart made with plain divs, so no chart library is needed.
export default function ClicksChart({ data }: { data: { date: string; count: number }[] }) {
  // The API only returns days that had clicks, so fill in the zero days (UTC)
  const counts = new Map(data.map((day) => [day.date, day.count]));
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - (29 - index));
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: counts.get(key) ?? 0 };
  });
  const max = Math.max(1, ...days.map((day) => day.count));

  return (
    <figure>
      <figcaption className="mb-2 flex justify-between text-sm text-slate-600">
        <span>Clicks per day, last 30 days (UTC)</span>
        <span>Peak: {Math.max(0, ...days.map((day) => day.count))}</span>
      </figcaption>
      <div className="flex h-40 items-end gap-px border-b border-slate-300">
        {days.map((day) => (
          <div
            key={day.date}
            title={`${day.date}: ${day.count} clicks`}
            className="flex-1 rounded-t bg-indigo-500 hover:bg-indigo-700"
            style={{ height: `${(day.count / max) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>{days[0].date}</span>
        <span>{days[days.length - 1].date}</span>
      </div>
    </figure>
  );
}
