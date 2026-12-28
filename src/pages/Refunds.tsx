import LegalLayout from '../components/LegalLayout';

export default function Refunds() {
  return (
    <LegalLayout title="Pricing, Expiry & Refunds">
      <p><strong>Base access:</strong> 30 days from unlock_at (or 1 year with Validity Boost +₹59).</p>
      <p><strong>Grace period:</strong> media deleted 7 days after expiry unless extended (+₹59). Receivers see "This letter has closed — ask the sender to restore it" during grace.</p>
      <p><strong>Pricing (INR):</strong> Base 3-Page ₹49 · Pages 4&5 ₹49 · Scheduled Unlock ₹29 · Audio Loop ₹29 · Reply Note ₹29 · Passcode Lock ₹19 · 1-Year Boost ₹59 · Complete Story Bundle ₹149 (vs ₹263 à la carte).</p>
      <p><strong>Refunds:</strong> duplicate charges, failed webhook activations, and non-delivered services are refunded. No blanket "no refunds" clause.</p>
    </LegalLayout>
  );
}
