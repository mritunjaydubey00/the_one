import LegalLayout from '../components/LegalLayout';

export default function Contact() {
  return (
    <LegalLayout title="Contact & Grievance Officer">
      <p><strong>Business identity:</strong> The One ko operate karta hai [Aapka Poora Legal Naam], [Principal City, State, PIN, India].</p>
      <p><strong>Customer Care:</strong> support@yourdomain.in · [+91-XXXXXXXXXX]</p>
      <p><strong>Grievance Officer (IT Rules & E-Commerce Rules) / Privacy Contact:</strong> [Naam], [Designation], grievance@yourdomain.in</p>
      <p>Complaints 24 ghante mein acknowledge (max 48 ghante consumer) aur 7 din mein resolve. NCII/impersonation: 2 ghante. Govt/Court orders: 3 ghante.</p>
      <p><a href="/grievance" className="text-gold hover:underline">Abuse Report Karo / Removal Request Karo →</a></p>
    </LegalLayout>
  );
}
