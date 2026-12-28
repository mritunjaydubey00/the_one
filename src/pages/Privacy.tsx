import LegalLayout from '../components/LegalLayout';

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Notice">
      <p><strong>Data we collect:</strong> email, display name, couple photos, custom messages, reply notes, payment IDs.</p>
      <p><strong>Purpose:</strong> hosting and delivering your private letter card.</p>
      <p><strong>Retention:</strong> cards expire per plan (30 days / 1 year); media purged 7 days after expiry unless extended. Registration metadata retained 180 days after account deletion per IT Rules 2021 Rule 3(1)(h).</p>
      <p><strong>Withdrawal:</strong> delete your card or account from the Dashboard; contact grievance@yourdomain.in. No more steps than giving consent.</p>
      <p><strong>Data residency:</strong> Supabase Mumbai (ap-south-1), Cloudflare R2 APAC. Logs retained 12 months within Indian jurisdiction.</p>
      <p><strong>Children:</strong> 18+ only. No tracking or targeted ads for minors.</p>
    </LegalLayout>
  );
}
