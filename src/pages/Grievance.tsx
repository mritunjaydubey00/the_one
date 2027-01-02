import { useState } from 'react';
import LegalLayout, { type LegalLanguage, useLegalLanguage } from '../components/LegalLayout';
import { supabase } from '../lib/supabase';

type TicketReceipt = {
  ticket_id: string;
  sla_deadline: string;
};

type SubmissionError =
  | { kind: 'invalid-card-link' }
  | { kind: 'save-failed'; detail: string }
  | { kind: 'invalid-confirmation' }
  | { kind: 'network-error'; detail: string };

function isTicketReceipt(value: unknown): value is TicketReceipt {
  if (!value || typeof value !== 'object' || !('ticket_id' in value) || !('sla_deadline' in value)) {
    return false;
  }

  return (
    typeof value.ticket_id === 'string' &&
    typeof value.sla_deadline === 'string' &&
    Number.isFinite(Date.parse(value.sla_deadline))
  );
}

function getCardSlug(cardUrl: string): string | null {
  try {
    const url = new URL(cardUrl);
    if (url.origin !== window.location.origin) return null;
    return url.pathname.match(/^\/c\/([a-zA-Z0-9_-]+)$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function GrievanceFormContent() {
  const language = useLegalLanguage();
  const [email, setEmail] = useState('');
  const [cardUrl, setCardUrl] = useState(() => new URLSearchParams(window.location.search).get('card') ?? '');
  const [category, setCategory] = useState('ncii');
  const [details, setDetails] = useState('');
  const [receipt, setReceipt] = useState<TicketReceipt | null>(null);
  const [submissionError, setSubmissionError] = useState<SubmissionError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmissionError(null);

    const cardSlug = cardUrl.trim() ? getCardSlug(cardUrl.trim()) : null;
    if (cardUrl.trim() && !cardSlug) {
      setSubmissionError({ kind: 'invalid-card-link' });
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('submit_grievance', {
        p_email: email.trim(),
        p_card_slug: cardSlug,
        p_category: category,
        p_details: details.trim(),
      });

      if (error) {
        setSubmissionError({ kind: 'save-failed', detail: error.message });
        return;
      }
      if (!isTicketReceipt(data)) {
        setSubmissionError({ kind: 'invalid-confirmation' });
        return;
      }

      setReceipt(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown network error';
      setSubmissionError({ kind: 'network-error', detail: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  function getSubmissionErrorMessage(error: SubmissionError, language: LegalLanguage) {
    if (error.kind === 'invalid-card-link') {
      return language === 'english'
        ? 'Enter a valid The One card link, or leave the field empty.'
        : 'Valid The One card link daalo, ya field khaali chhodo.';
    }
    if (error.kind === 'save-failed') {
      return language === 'english'
        ? `Report could not be saved: ${error.detail}`
        : `Report save nahi hua: ${error.detail}`;
    }
    if (error.kind === 'invalid-confirmation') {
      return language === 'english'
        ? 'Report could not be saved: the server did not return a valid ticket confirmation.'
        : 'Report save nahi hua: server ne valid ticket confirmation nahi diya.';
    }
    return language === 'english'
      ? `Report could not be saved: ${error.detail}`
      : `Report save nahi hua: ${error.detail}`;
  }

  return receipt ? (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="font-medium text-emerald-400">
          {language === 'english' ? 'Complaint recorded.' : 'Complaint record ho gaya.'}
        </p>
        <p className="break-all text-sm">
          Reference ID: GRV-{receipt.ticket_id.toUpperCase()}
        </p>
        <p className="text-sm">
          Acknowledgement target:{' '}
          {new Intl.DateTimeFormat('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Asia/Kolkata',
          }).format(new Date(receipt.sla_deadline))}{' '}
          IST. {language === 'english' ? 'Save this ID for follow-up.' : 'Follow-up ke liye ye ID save karo.'}
        </p>
        <p className="text-xs text-slate-400">
          {language === 'english'
            ? 'An email copy was not sent. Your submitted report details are shown below.'
            : 'Email copy nahi bheji gayi. Aapke submit kiye gaye report details neeche dikh rahe hain.'}
        </p>
      </div>
      <dl className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
        <div>
          <dt className="text-slate-400">Email</dt>
          <dd className="break-all">{email}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Category</dt>
          <dd>{category}</dd>
        </div>
        {cardUrl && (
          <div>
            <dt className="text-slate-400">{language === 'english' ? 'Card link' : 'Khat ka link'}</dt>
            <dd className="break-all">{cardUrl}</dd>
          </div>
        )}
        <div>
          <dt className="text-slate-400">Details</dt>
          <dd className="whitespace-pre-wrap break-words">{details}</dd>
        </div>
      </dl>
    </div>
  ) : (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        required
        type="email"
        name="email"
        maxLength={320}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={language === 'english' ? 'Your email' : 'Aapka email'}
        aria-label={language === 'english' ? 'Your email' : 'Aapka email'}
        autoComplete="email"
        spellCheck={false}
        className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
      />
      <input
        type="url"
        name="card-url"
        value={cardUrl}
        onChange={(e) => setCardUrl(e.target.value)}
        placeholder={language === 'english' ? 'Card URL / link (optional)' : 'Khat ka URL / link (optional)'}
        aria-label={language === 'english' ? 'Card URL / link (optional)' : 'Khat ka URL / link (optional)'}
        autoComplete="off"
        className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
      />
      <select
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        aria-label={language === 'english' ? 'Complaint category' : 'Shikayat ki category'}
        className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
      >
        <option value="ncii">{language === 'english' ? 'NCII / intimate imagery' : 'NCII / bina sahmati ki intimate tasveer'}</option>
        <option value="govt_order">{language === 'english' ? 'Court / Government order' : 'Court / Government order'}</option>
        <option value="copyright">{language === 'english' ? 'Copyright' : 'Copyright / adhikar'}</option>
        <option value="consumer">{language === 'english' ? 'Consumer complaint' : 'Customer ki shikayat'}</option>
        <option value="other">{language === 'english' ? 'Other' : 'Kuch aur'}</option>
      </select>
      <textarea
        required
        name="details"
        rows={4}
        maxLength={5000}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder={language === 'english' ? 'Describe the complaint' : 'Shikayat ki details likho'}
        aria-label={language === 'english' ? 'Complaint details' : 'Shikayat ki details'}
        autoComplete="off"
        className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
      />
      {submissionError && (
        <p role="alert" className="text-sm text-rose-300">
          {getSubmissionErrorMessage(submissionError, language)}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-full bg-blood px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
      >
        {isSubmitting
          ? language === 'english' ? 'Saving report…' : 'Report save ho raha hai…'
          : language === 'english' ? 'Submit complaint' : 'Complaint Bhejo'}
      </button>
    </form>
  );
}

export default function Grievance() {
  return (
    <LegalLayout title="Abuse Report / Shikayat" titleEnglish="Abuse Report / Grievance" languageToggle>
      <GrievanceFormContent />
    </LegalLayout>
  );
}
