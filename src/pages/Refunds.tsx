import LegalLayout from '../components/LegalLayout';

export default function Refunds() {
  return (
    <LegalLayout
      title="Daam, Expiry aur Refunds"
      titleEnglish="Pricing, Expiry & Refunds"
      childrenEnglish={
        <>
          <p><strong>Base access:</strong> 30 days from unlock_at (or 1 year with the Validity Boost for +₹59).</p>
          <p><strong>Grace period:</strong> media is deleted 7 days after expiry unless extended (+₹59). During the grace period, recipients will see: "This letter has closed — ask the sender to restore it."</p>
          <p><strong>Pricing (INR):</strong> Base 3-Page ₹49 · Pages 4&5 ₹49 · Scheduled Unlock ₹29 · Audio Loop ₹29 · Reply Note ₹29 · Passcode Lock ₹19 · 1-Year Boost ₹59 · Complete Story Bundle ₹149 (vs ₹263 à la carte).</p>
          <p><strong>Refunds:</strong> duplicate charges, failed webhook activations, and services not delivered are refunded. We do not apply a blanket "no refunds" clause.</p>
        </>
      }
    >
      <p><strong>Base access:</strong> unlock_at se 30 din (ya 1 saal Validity Boost ke saath +₹59).</p>
      <p><strong>Grace period:</strong> media expiry ke 7 din baad delete hoga unless extend kiya jaye (+₹59). Receivers ko "Ye letter band ho gaya — sender se restore karne ko kaho" dikhega grace period mein.</p>
      <p><strong>Pricing (INR):</strong> Base 3-Page ₹49 · Pages 4&5 ₹49 · Scheduled Unlock ₹29 · Audio Loop ₹29 · Reply Note ₹29 · Passcode Lock ₹19 · 1-Year Boost ₹59 · Complete Story Bundle ₹149 (vs ₹263 à la carte).</p>
      <p><strong>Refunds:</strong> duplicate charges, failed webhook activations, aur non-delivered services refund hote hain. Koi blanket "no refunds" clause nahi.</p>
    </LegalLayout>
  );
}
