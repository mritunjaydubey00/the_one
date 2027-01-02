import type { PageContent } from '../../types';
import R2Image from './R2Image';

export default function Page5({ content, animate = false, slug, passcode }: { content: PageContent; animate?: boolean; slug?: string; passcode?: string }) {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 py-16 text-center safe-bottom">
      <h2 className="serif text-4xl text-gold text-balance">{content.title}</h2>
      <R2Image photoKey={content.photoKey} slug={slug} passcode={passcode} placeholderVariant={4} className="rounded-2xl object-cover max-h-64 w-full max-w-sm border border-white/20 shadow-lg" />
      <p className="max-w-lg leading-relaxed text-slate-200">{content.text}</p>
      <p className="font-hand text-4xl text-neon">{content.caption}</p>
    </section>
  );
}
