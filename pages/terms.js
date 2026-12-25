import LegalDoc from '../components/LegalDoc'

const SECTIONS = [
  {
    heading: '1. Agreement to Terms',
    body: 'By accessing or using jknojokes.com or any JK No Jokes Financials services you agree to be bound by these Terms of Service. If you do not agree to these terms do not use our services.',
  },
  {
    heading: '2. Description of Services',
    body: 'JK No Jokes Financials provides:',
    bullets: [
      'Bookkeeping and financial reporting services',
      'Custom client portals that bring your business systems into one place',
      'A WhatsApp assistant that answers questions from your books and sales data and can record entries you approve',
      'Connections to QuickBooks, register systems (Clover and others), and supplier records',
    ],
    footer: 'The sample portals and demos on jknojokes.com are illustrations built on invented businesses and numbers. They are not a promise of specific features or results for your business.',
  },
  {
    heading: '3. Client Accounts and Authorized Phones',
    body: 'To access your client portal you must have an account, and to use the WhatsApp assistant your phone number must be set up by us. You are responsible for:',
    bullets: [
      'Maintaining the confidentiality of your login credentials',
      'All activity that occurs under your account or from a phone number set up for your business',
      'Telling us which people may use the assistant, and telling us promptly when a person should be removed or a phone is lost',
      'Notifying us immediately of any unauthorized access at jk@jknojokes.com',
    ],
  },
  {
    heading: '4. Access to Your QuickBooks and Business Systems',
    body: 'By connecting your QuickBooks company, register, or other systems you authorize JK No Jokes Financials to:',
    bullets: [
      'Read your accounting and sales data, including bank and card transactions that appear in your QuickBooks',
      'Store and process that data to provide our services',
      'Display it in your client portal and use it to answer your questions on WhatsApp',
      'Create and edit records in your QuickBooks as part of the bookkeeping work you hired us for',
    ],
    footer: 'We do not connect directly to your bank accounts, and we cannot move, transfer, or initiate transactions in them.',
  },
  {
    heading: '5. The WhatsApp Assistant',
    body: 'The WhatsApp assistant is an automated system that uses AI models to read your messages, photos, files, and voice notes and to write its replies. By using it you agree that:',
    bullets: [
      'Its answers are generated automatically and can be wrong or incomplete. Voice notes and photos can be misread',
      'When it drafts an entry, nothing is saved until you reply yes. Your yes is your instruction to us to record that entry in your QuickBooks, so read the summary before you approve it',
      'Your messages and the data needed to answer them are processed by the outside providers named in our Privacy Policy',
      'It is provided through WhatsApp and Twilio, and it may be unavailable when those services or QuickBooks are unavailable',
      'You will not use it for anything unrelated to your own business',
      'If you choose text messages (SMS), you agree to get replies to your questions and, if you asked for it, one automatic summary a day at the number you gave us. Message and data rates may apply. Reply STOP to end texts or HELP for help. Mobile carriers are not responsible for delayed or undelivered texts',
    ],
    footer: 'For anything important, confirm the number with us before you rely on it.',
  },
  {
    heading: '6. Accuracy of Financial Information',
    body: 'While we strive to provide accurate financial reporting and insights:',
    bullets: [
      'Our services are not a substitute for professional accounting or tax advice',
      'You are responsible for verifying the accuracy of all financial data, including answers from the WhatsApp assistant',
      'We are not responsible for decisions made based on information displayed in your portal or sent by the assistant',
      'Always consult a licensed accountant or CPA for tax preparation and compliance',
    ],
  },
  {
    heading: '7. Payment and Fees',
    body: 'Service fees are agreed upon separately in your client agreement. We reserve the right to modify fees with 30 days written notice. Failure to pay may result in suspension of access to your client portal.',
  },
  {
    heading: '8. Confidentiality',
    body: 'We treat all client financial data as strictly confidential. We will not share, sell, or disclose your financial information to any third party except as described in our Privacy Policy or as required by law.',
  },
  {
    heading: '9. Intellectual Property',
    body: 'The JK No Jokes Financials platform, dashboard technology, and all associated software are our proprietary property. You may not copy, reproduce, or reverse engineer any part of our platform.',
  },
  {
    heading: '10. Limitation of Liability',
    body: 'To the maximum extent permitted by law JK No Jokes Financials shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of our services. Our total liability shall not exceed the fees paid by you in the three months prior to the claim.',
  },
  {
    heading: '11. Termination',
    body: 'Either party may terminate services with 30 days written notice. Upon termination you will have 30 days to export your data. After that, when you ask us in writing, we delete your portal data and your WhatsApp message history from our systems, except records we are required by law to keep. Your QuickBooks company stays yours, and records already entered in it are not removed.',
  },
  {
    heading: '12. Governing Law',
    body: 'These Terms shall be governed by the laws of the State of New Jersey without regard to its conflict of law provisions.',
  },
  {
    heading: '13. Changes to Terms',
    body: 'We reserve the right to modify these Terms at any time. Material changes will be communicated via email. Continued use of our services after changes constitutes acceptance of the new Terms.',
  },
  {
    heading: '14. Contact',
    body: 'Questions about these Terms? Contact us:',
    contact: true,
  },
]

export default function Terms() {
  return <LegalDoc title="Terms of Service" sections={SECTIONS} />
}
