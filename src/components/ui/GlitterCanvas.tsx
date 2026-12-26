export default function GlitterCanvas() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-30"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 30%, rgba(255,209,102,0.5) 0 1px, transparent 1px), radial-gradient(circle at 80% 70%, rgba(255,0,110,0.5) 0 1px, transparent 1px)',
        backgroundSize: '90px 90px',
      }}
    />
  );
}
