import LegalLayout from '../components/LegalLayout';

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Notice">
      <p><strong>Data hum collect karte hain:</strong> email, display name, couple photos, custom messages, reply notes, payment IDs.</p>
      <p><strong>Maksad:</strong> aapka private letter card host aur deliver karna.</p>
      <p><strong>Retention:</strong> cards plan ke hisaab se expire hote hain (30 din / 1 saal); media expiry ke 7 din baad purge hota hai unless extend kiya jaye. Registration metadata account deletion ke 180 din tak rakha jata hai IT Rules 2021 Rule 3(1)(h) ke hisaab se.</p>
      <p><strong>Withdrawal:</strong> Dashboard se apna card ya account delete karo; grievance@yourdomain.in pe contact karo. Consent dene se zyada steps nahi hain.</p>
      <p><strong>Data residency:</strong> Supabase Mumbai (ap-south-1), Cloudflare R2 APAC. Logs 12 mahine Indian jurisdiction mein retain hote hain.</p>
      <p><strong>Bachche:</strong> 18+ only. Minors ke liye koi tracking ya targeted ads nahi.</p>
    </LegalLayout>
  );
}
