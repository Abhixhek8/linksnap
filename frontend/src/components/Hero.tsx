// Numbers come from this project's own code and local load test (see README)
const STATS = [
  { value: "8.8k", label: "redirects/s in a local load test" },
  { value: "62⁷", label: "possible short codes" },
  { value: "30d", label: "of daily click history" },
];

export default function Hero() {
  return (
    <section>
      <p className="mb-3 font-mono text-sm text-cyan-300">&gt; shorten --track</p>
      <h2 className="font-mono text-4xl leading-tight font-bold text-white md:text-5xl">
        Short links.
        <br />
        <span className="bg-linear-to-r from-cyan-300 to-indigo-400 bg-clip-text text-transparent">
          Live signals.
        </span>
      </h2>
      <p className="mt-4 max-w-md text-slate-300">
        Turn a long URL into a short one, then see when it is clicked, where visitors came from and what they use.
      </p>
      <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
        {STATS.map((stat) => (
          <div key={stat.value}>
            <dt className="font-mono text-2xl font-bold text-cyan-300">{stat.value}</dt>
            <dd className="text-xs text-slate-400">{stat.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
