export default function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 text-center">
      <p className="script text-7xl text-gold">The One</p>
      <h1 className="serif text-3xl leading-tight text-white">
        Someone made a letter just for you
      </h1>
      <p className="max-w-md text-slate-300">
        A private moment, sealed until it’s time. Share it via WhatsApp or Instagram.
      </p>
      <button
        type="button"
        onClick={onEnter}
        className="rounded-full bg-blood px-6 py-3 font-semibold text-white transition hover:bg-blood-dark"
      >
        Open a demo letter
      </button>
    </main>
  );
}
