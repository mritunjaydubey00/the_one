import LegalLayout from '../components/LegalLayout';

export default function Terms() {
  return (
    <LegalLayout
      title="Seva ki Shartein"
      titleEnglish="Terms of Service"
      childrenEnglish={
        <>
          <p><strong>18+ only.</strong> By using The One, you confirm that you are at least 18 years old. We do not knowingly collect personal data from anyone under 18.</p>
          <h2 className="serif text-xl text-gold mt-4">Acceptable Use</h2>
          <p>Do not upload non-consensual, morphed, deepfake, or intimate imagery. Do not impersonate others. Do not use the service to harass, threaten, or defame anyone. Violations may result in immediate card freezing and account termination.</p>
          <h2 className="serif text-xl text-gold mt-4">Quarterly reminder</h2>
          <p>These terms are shown to active users again every three months, as required by IT Rules 2021, Rule 3(1)(c).</p>
          <h2 className="serif text-xl text-gold mt-4">Governing law</h2>
          <p>These terms are governed by the laws of India. Courts in Gwalior, Madhya Pradesh have jurisdiction.</p>
          <h2 className="serif text-xl text-gold mt-4">Liability cap</h2>
          <p>Our liability is limited to fees paid during the preceding 12 months. The service is provided "as is".</p>
        </>
      }
    >
      <p><strong>18+ only.</strong> The One use karke aap confirm karte hain ki aap kam se kam 18 saal ke hain. Hum 18 se kam umr ke kisi se knowingly data collect nahi karte.</p>
      <h2 className="serif text-xl text-gold mt-4">Acceptable Use</h2>
      <p>Kisi ki non-consensual, morphed, deepfake, ya intimate imagery upload mat karo. Dusron ko impersonate mat karo. Service ka use harass, threaten, ya defame karne ke liye mat karo. Violations pe turant card freeze aur account termination hoga.</p>
      <h2 className="serif text-xl text-gold mt-4">Quarterly reminder</h2>
      <p>Ye terms active users ko har 3 mahine mein dobara dikhaye jate hain IT Rules 2021 Rule 3(1)(c) ke hisaab se.</p>
      <h2 className="serif text-xl text-gold mt-4">Governing law</h2>
      <p>India ke laws se governed; jurisdiction: courts at Gwalior, Madhya Pradesh.</p>
      <h2 className="serif text-xl text-gold mt-4">Liability cap</h2>
      <p>Liability pehle 12 mahine mein diye gaye fees tak limited. Service "as is" provide kiya jata hai.</p>
    </LegalLayout>
  );
}
