import LegalLayout from '../components/LegalLayout';

export default function Privacy() {
  return (
    <LegalLayout
      title="Gopniyata ki Jaankari"
      titleEnglish="Privacy Notice"
      childrenEnglish={
        <>
          <p><strong>Data we collect:</strong> email, display name, couple photos, custom messages, reply notes, and payment IDs.</p>
          <p><strong>Purpose:</strong> to host and deliver your private letter card.</p>
          <p><strong>Retention:</strong> cards expire according to your plan (30 days / 1 year); media is purged 7 days after expiry unless extended. Registration metadata is retained for 180 days after account deletion under IT Rules 2021, Rule 3(1)(h).</p>
          <p><strong>Withdrawal:</strong> delete your card or account from the Dashboard, or contact our <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">privacy/grievance contact</a>. Withdrawing consent takes no more steps than giving it.</p>
          <p><strong>Data residency:</strong> Supabase Mumbai (ap-south-1), Cloudflare R2 APAC. Logs are retained for 12 months in Indian jurisdiction.</p>
          <p><strong>Children:</strong> The service is for people aged 18 and older. We do not track minors or serve targeted ads to them.</p>
        </>
      }
    >
      <p><strong>Data hum collect karte hain:</strong> email, display name, couple photos, custom messages, reply notes, payment IDs.</p>
      <p><strong>Maksad:</strong> aapka private letter card host aur deliver karna.</p>
      <p><strong>Retention:</strong> cards plan ke hisaab se expire hote hain (30 din / 1 saal); media expiry ke 7 din baad purge hota hai unless extend kiya jaye. Registration metadata account deletion ke 180 din tak rakha jata hai IT Rules 2021 Rule 3(1)(h) ke hisaab se.</p>
      <p><strong>Withdrawal:</strong> Dashboard se apna card ya account delete karo; <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">privacy/grievance contact</a> pe contact karo. Consent dene se zyada steps nahi hain.</p>
      <p><strong>Data residency:</strong> Supabase Mumbai (ap-south-1), Cloudflare R2 APAC. Logs 12 mahine Indian jurisdiction mein retain hote hain.</p>
      <p><strong>Bachche:</strong> 18+ only. Minors ke liye koi tracking ya targeted ads nahi.</p>
    </LegalLayout>
  );
}
