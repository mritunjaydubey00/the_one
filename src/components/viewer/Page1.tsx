import type { PageContent } from '../../types';

export default function Page1({ content, animate = false }: { content: PageContent; animate?: boolean }) {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 py-16 text-center">
      <div className="script text-7xl text-gold animate-pulse">{content.text}</div>
      <p className="max-w-lg font-display text-lg leading-relaxed text-slate-300">
        {content.caption}
      </p>
    </section>
  );
}
