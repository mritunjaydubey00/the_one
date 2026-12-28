import LegalLayout from '../components/LegalLayout';

export default function Terms() {
  return (
    <LegalLayout title="Terms of Service">
      <p><strong>18+ only.</strong> By using The One you confirm you are at least 18 years old. We do not knowingly collect data from anyone under 18.</p>
      <h2 className="serif text-xl text-gold mt-4">Acceptable Use</h2>
      <p>Do not upload non-consensual, morphed, deepfake, or intimate imagery of any person. Do not impersonate others. Do not use the service to harass, threaten, or defame. Violations result in immediate card freeze and account termination.</p>
      <h2 className="serif text-xl text-gold mt-4">Quarterly reminder</h2>
      <p>These terms are re-surfaced to active users every 3 months per IT Rules 2021 Rule 3(1)(c).</p>
      <h2 className="serif text-xl text-gold mt-4">Governing law</h2>
      <p>Governed by the laws of India; jurisdiction: [Your City] courts.</p>
      <h2 className="serif text-xl text-gold mt-4">Liability cap</h2>
      <p>Liability limited to fees paid in the preceding 12 months. Service provided "as is".</p>
    </LegalLayout>
  );
}
