import type { PageContent } from '../../types';

export default function Page5({ content, animate = false }: { content: PageContent; animate?: boolean; slug?: string; passcode?: string }) {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 py-16 text-center">
      <h2 className="serif text-4xl text-gold">{content.title}</h2>
      <p className="max-w-lg leading-relaxed text-slate-300">{content.text}</p>
      <p className="font-hand text-4xl text-neon">{content.caption}</p>
    </section>
  );
}
