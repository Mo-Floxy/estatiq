import { Link } from 'react-router-dom'

const content = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This policy explains how ESTATIQ handles information in this development build.',
    sections: [
      ['Information we collect', 'In this demo phase, account details, saved properties, inquiries and viewing requests are stored only in your browser’s local storage. They are not transmitted to a server.'],
      ['How information is used', 'Information is used solely to demonstrate dashboard, favorites, comparison and inquiry workflows. Phase 4 moves this data to a secured MySQL database behind the Express API.'],
      ['Cookies and tracking', 'ESTATIQ does not use advertising or analytics cookies in this development build.'],
      ['Your choices', 'You can clear all locally stored demo data at any time by clearing your browser storage for this site.'],
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    intro: 'Please read these terms before using the ESTATIQ demo platform.',
    sections: [
      ['Demo content', 'All properties, prices, agents and imagery in this build are sample data for development and demonstration. No listing is a verified real-world offer.'],
      ['No financial advice', 'Nothing on this platform constitutes investment, legal or financial advice. Always conduct independent due diligence.'],
      ['Accounts', 'Demo accounts are local to your browser. Production accounts and authorization are introduced with the backend API.'],
      ['Contact', 'Questions about this demo can be directed to hello@estatiq.example.'],
    ],
  },
}

export default function Legal({ type }) {
  const page = content[type] || content.privacy

  return (
    <div className="legal-page">
      <section className="page-hero page-hero--list">
        <div className="container">
          <span className="eyebrow eyebrow--light">Legal</span>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
        </div>
      </section>
      <div className="container container--padded legal-content">
        {page.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        <Link to="/" className="btn btn--outline-dark">Return Home</Link>
      </div>
    </div>
  )
}
