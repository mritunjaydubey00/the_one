type Theme = 'blood' | 'neon' | 'gold';

const OPTIONS: { value: Theme; label: string; className: string }[] = [
  { value: 'blood', label: 'Blood Red', className: 'bg-blood' },
  { value: 'neon', label: 'Neon Pink', className: 'bg-neon' },
  { value: 'gold', label: 'Gold', className: 'bg-gold' },
];

export default function ThemeButtons({
  value,
  onChange,
}: {
  value: Theme;
  onChange: (t: Theme) => void;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Card theme">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-label={o.label}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 w-8 rounded-full border border-white/20 transition ${o.className} ${
            value === o.value ? 'scale-110 ring-2 ring-white' : 'opacity-60 hover:opacity-100'
          }`}
        />
      ))}
    </div>
  );
}
