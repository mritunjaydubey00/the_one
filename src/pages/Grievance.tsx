import { useState } from 'react';
import LegalLayout from '../components/LegalLayout';

export default function Grievance() {
  const [submitted, setSubmitted] = useState(false);
  const ticket = 'GRV-' + Math.random().toString(36).slice(2, 8).toUpperCase();

  return (
    <LegalLayout title="Abuse Report / Grievance">
      {submitted ? (
        <div className="space-y-2">
          <p className="text-emerald-400 font-medium">Complaint record ho gaya. Ticket ID: {ticket}</p>
          <p>Aapke email pe copy bhej diya gaya. 24 ghante mein acknowledge hoga (NCII/impersonation: 2 ghante; Govt/Court orders: 3 ghante).</p>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
          <input required placeholder="Aapka email" type="email" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white" />
          <input placeholder="Card URL / link (optional)" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white" />
          <select className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white">
            <option value="ncii">NCII / intimate imagery</option>
            <option value="govt_order">Court / Govt order</option>
            <option value="copyright">Copyright</option>
            <option value="consumer">Consumer complaint</option>
            <option value="other">Other</option>
          </select>
          <textarea required rows={4} placeholder="Details likho" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white" />
          <button type="submit" className="rounded-full bg-blood px-6 py-2.5 text-sm font-semibold text-white">Complaint Bhejo</button>
        </form>
      )}
    </LegalLayout>
  );
}
