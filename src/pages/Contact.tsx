import LegalLayout from '../components/LegalLayout';

export default function Contact() {
  return (
    <LegalLayout title="Contact & Grievance Officer">
      <p><strong>Business identity:</strong> The One is operated by [Your Full Legal Name], [Principal City, State, PIN, India].</p>
      <p><strong>Customer Care:</strong> support@yourdomain.in · [+91-XXXXXXXXXX]</p>
      <p><strong>Grievance Officer (IT Rules & E-Commerce Rules) / Privacy Contact:</strong> [Name], [Designation], grievance@yourdomain.in</p>
      <p>Complaints acknowledged within 24 hours (max 48h consumer) and resolved within 7 days. NCII/impersonation: 2h. Govt/Court orders: 3h.</p>
      <p><a href="/grievance" className="text-gold hover:underline">Report Abuse / Request Removal →</a></p>
    </LegalLayout>
  );
}
