import type { PageContent } from '../../types';
import R2Image from './R2Image';

export default function Page1({ content, animate = false, slug, passcode }: { content: PageContent; animate?: boolean; slug?: string; passcode?: string }) {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 py-16 text-center safe-bottom">
      <h1 className="script text-7xl text-gold text-balance animate-pulse">{content.text}</h1>
      <R2Image
        photoKey={content.photoKey}
        slug={slug}
        passcode={passcode}
        placeholderVariant={0}
        className="mt-4 rounded-2xl object-cover max-h-72 w-full max-w-sm border border-white/20 shadow-lg"
      />
      <p className="max-w-lg font-display text-lg leading-relaxed text-slate-200">
        {content.caption}
      </p>
    </section>
  );
}
