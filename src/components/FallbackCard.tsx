const COLORS = [
  'from-blue-600 to-indigo-800',
  'from-emerald-600 to-teal-800',
  'from-violet-600 to-purple-800',
  'from-amber-600 to-orange-800',
  'from-rose-600 to-pink-800',
  'from-cyan-600 to-sky-800',
];

export function FallbackCard({ title, keywords }: { title: string; keywords: string[] }) {
  const gradient = COLORS[title.length % COLORS.length];

  return (
    <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-8`}>
      <span className="text-4xl font-bold text-white/80 mb-4">{title}</span>
      <div className="flex flex-wrap gap-2 justify-center">
        {keywords.slice(0, 3).map((kw) => (
          <span key={kw} className="px-3 py-1 rounded-full bg-white/20 text-white/70 text-xs">
            {kw}
          </span>
        ))}
      </div>
    </div>
  );
}
