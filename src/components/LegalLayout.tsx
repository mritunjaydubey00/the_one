import { ReactNode } from 'react';

export default function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-deep px-6 py-12 text-slate-200 safe-bottom">
      <div className="max-w-2xl mx-auto">
        <a href="/" className="text-gold text-sm hover:underline">← Wapas The One pe</a>
        <h1 className="serif text-3xl text-gold mt-6 mb-6">{title}</h1>
        <div className="prose prose-invert prose-sm max-w-none space-y-4 text-slate-300 leading-relaxed">
          {children}
        </div>
        <footer className="mt-12 pt-6 border-t border-white/10 text-xs text-slate-400">
          The One · Operated by [Aapka Poora Legal Naam], [Principal City, State, PIN, India] ·
          Customer Care: support@yourdomain.in · Grievance Officer: grievance@yourdomain.in
        </footer>
      </div>
    </main>
  );
}
