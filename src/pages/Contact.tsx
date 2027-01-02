import LegalLayout from '../components/LegalLayout';

export default function Contact() {
  return (
    <LegalLayout
      title="Sampark aur Shikayat Adhikari"
      titleEnglish="Contact & Grievance Officer"
      childrenEnglish={
        <>
          <p><strong>Business identity:</strong> The One is operated by Mritunjay Dubey, C-3, Shakuntala Puri, Thatiput, 474011, Gwalior, Madhya Pradesh, India.</p>
          <p>
            <strong>Customer Care:</strong>{' '}
            <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">mad.mritunjaydubey00@gmail.com</a>
            {' '}·{' '}
            <a href="tel:+919993328674" className="text-gold hover:underline">+91 9993328674</a>
          </p>
          <p>
            <strong>Grievance Officer (IT Rules & E-Commerce Rules) / Privacy Contact:</strong>{' '}
            Mritunjay Dubey, Developer and Manager ·{' '}
            <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">mad.mritunjaydubey00@gmail.com</a>
          </p>
          <p>Complaints are acknowledged within 24 hours (maximum 48 hours for consumer complaints) and resolved within 7 days. NCII/impersonation: 2 hours. Government/court orders: 3 hours.</p>
          <p><a href="/grievance" className="text-gold hover:underline">Report abuse / request removal →</a></p>
        </>
      }
    >
      <p><strong>Business identity:</strong> The One ko operate karte hain Mritunjay Dubey, C-3, Shakuntala Puri, Thatiput, 474011, Gwalior, Madhya Pradesh, India.</p>
      <p>
        <strong>Customer Care:</strong>{' '}
        <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">mad.mritunjaydubey00@gmail.com</a>
        {' '}·{' '}
        <a href="tel:+919993328674" className="text-gold hover:underline">+91 9993328674</a>
      </p>
      <p>
        <strong>Grievance Officer (IT Rules & E-Commerce Rules) / Privacy Contact:</strong>{' '}
        Mritunjay Dubey, Developer and Manager ·{' '}
        <a href="mailto:mad.mritunjaydubey00@gmail.com" className="text-gold hover:underline">mad.mritunjaydubey00@gmail.com</a>
      </p>
      <p>Complaints 24 ghante mein acknowledge (max 48 ghante consumer) aur 7 din mein resolve. NCII/impersonation: 2 ghante. Govt/Court orders: 3 ghante.</p>
      <p><a href="/grievance" className="text-gold hover:underline">Abuse Report Karo / Removal Request Karo →</a></p>
    </LegalLayout>
  );
}
