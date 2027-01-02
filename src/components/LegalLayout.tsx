import { createContext, useContext, useState, type ReactNode } from 'react';

export type LegalLanguage = 'hinglish' | 'english';

const LANGUAGE_KEY = 'the-one-legal-language';
const LegalLanguageContext = createContext<LegalLanguage>('hinglish');

export function useLegalLanguage() {
  return useContext(LegalLanguageContext);
}

export default function LegalLayout({
  title,
  titleEnglish,
  children,
  childrenEnglish,
  languageToggle = false,
}: {
  title: string;
  titleEnglish?: string;
  children: ReactNode;
  childrenEnglish?: ReactNode;
  languageToggle?: boolean;
}) {
  const [language, setLanguage] = useState<LegalLanguage>(() =>
    localStorage.getItem(LANGUAGE_KEY) === 'english' ? 'english' : 'hinglish'
  );
  const supportsEnglish = languageToggle || childrenEnglish !== undefined;

  function chooseLanguage(nextLanguage: LegalLanguage) {
    localStorage.setItem(LANGUAGE_KEY, nextLanguage);
    setLanguage(nextLanguage);
  }

  return (
    <LegalLanguageContext.Provider value={language}>
      <main id="main-content" tabIndex={-1} lang={language === 'english' ? 'en' : 'hi-Latn'} className="min-h-dvh bg-deep px-6 py-12 text-slate-200 safe-bottom">
        <div className="max-w-2xl mx-auto">
          <a href="/" className="text-gold text-sm hover:underline">
            {language === 'english' ? '← Back to The One' : '← Wapas The One pe'}
          </a>
          {supportsEnglish && (
            <div role="group" aria-label="Bhasha / Language" className="mt-6 flex items-center gap-2">
              <span className="mr-1 text-xs text-slate-400">Bhasha / Language</span>
              {(['hinglish', 'english'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={language === option}
                  onClick={() => chooseLanguage(option)}
                  className={`rounded-full px-3 py-1.5 text-xs transition ${
                    language === option ? 'bg-gold text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {option === 'hinglish' ? 'Hinglish' : 'English'}
                </button>
              ))}
            </div>
          )}
          <h1 className="serif text-3xl text-gold mt-6 mb-6">
            {language === 'english' ? titleEnglish || title : title}
          </h1>
          <div className="prose prose-invert prose-sm max-w-none space-y-4 text-slate-300 leading-relaxed">
            {language === 'english' && childrenEnglish !== undefined ? childrenEnglish : children}
          </div>
          <footer className="mt-12 pt-6 border-t border-white/10 text-xs text-slate-400">
            <p>
              {language === 'english'
                ? 'The One is operated by Mritunjay Dubey,'
                : 'The One · Mritunjay Dubey dwara sanchalit,'}{' '}
              C-3, Shakuntala Puri, Thatiput, 474011, Gwalior, Madhya Pradesh, India.
            </p>
            <p className="mt-2">
              {language === 'english' ? 'Customer Care:' : 'Sahayata:'}{' '}
              <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">
                mad.mritunjaydubey00@gmail.com
              </a>
              {' '}·{' '}
              <a href="tel:+919993328674" className="text-gold hover:underline">
                +91 9993328674
              </a>
            </p>
            <p className="mt-2">
              {language === 'english' ? 'Grievance Officer:' : 'Shikayat Adhikari:'} Mritunjay Dubey (Developer and Manager) ·{' '}
              <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">
                mad.mritunjaydubey00@gmail.com
              </a>
            </p>
          </footer>
        </div>
      </main>
    </LegalLanguageContext.Provider>
  );
}
