import LegalDoc from '../components/LegalDoc'

const SECTIONS = [
  {
    heading: '1. Introduction',
    body: 'JK No Jokes Financials ("we," "us," or "our") operates jknojokes.com and provides bookkeeping, client portals, and an assistant that answers from your books over WhatsApp or text message. This Privacy Policy explains what information we collect, how we use it, and which outside companies handle it for us.',
  },
  {
    heading: '2. Information We Collect',
    items: [
      { label: 'Information you provide', bullets: ['Full name, email address, phone number, and business name', 'Financial and accounting data you share with us', 'Anything you send through the contact form on this site'] },
      { label: 'Information from the systems you connect', bullets: ['QuickBooks data for your company, including invoices, bills, customers, vendors, account balances, and bank and card transactions that already appear in your QuickBooks', 'Sales data from your register or sales system (for example Clover)', 'Supplier invoices and order records that you or your suppliers provide'] },
      { label: 'Information from the assistant (WhatsApp or text message)', bullets: ['Your phone number and the text of every message you send to the assistant, and every reply it sends', 'Photos and files you send, such as receipts, bills, and checks', 'Voice notes you send, and the written transcript made from them', 'If you message our number and you are not a client, we keep your phone number and the first part of your message'] },
      { label: 'Information collected automatically', bullets: ['Usage and log information when you use your client portal', 'Basic visit statistics for this website'] },
    ],
  },
  {
    heading: '3. How We Use Your Information',
    bullets: [
      'Keep your books and build and run your client portal',
      'Answer the questions you ask the WhatsApp assistant, using your own books and sales data',
      'Record entries in your QuickBooks that you approved',
      'Generate financial reports and summaries',
      'Communicate with you about your account',
      'Fix problems and improve our services',
    ],
    footer: 'We do not use your information for advertising, and we do not use one client\'s data to answer another client\'s questions.',
  },
  {
    heading: '4. The WhatsApp Assistant and Automated Answers',
    body: 'The WhatsApp assistant is an automated system. When you send it a message, the message and the parts of your books and sales data needed to answer it are sent to an AI model, which writes the reply. Photos and PDF files you send are read by the same AI model. Voice notes are sent to a transcription service that turns them into text. These providers process your information on our behalf to produce your answer.',
    footer: 'The assistant only answers phone numbers that we have set up for your business. Messages on WhatsApp also pass through WhatsApp, which is operated by Meta, under its own terms and privacy policy.',
  },
  {
    heading: '5. Data Storage and How Long We Keep It',
    body: 'Your data is stored with Supabase, a cloud database provider, and is encrypted at rest and in transit. This includes a log of your WhatsApp conversations with the assistant and a daily copy of the transactions waiting for review in your QuickBooks. We keep your data while you are a client and as long as needed to provide our services or as required by law. You can ask us to delete your message history at any time.',
  },
  {
    heading: '6. Third Party Services',
    body: 'We use the following outside companies to operate our services. Each one receives only what it needs for its job:',
    boldItems: [
      { label: 'Supabase', desc: 'database and file storage for your portal data, message logs, and files' },
      { label: 'Intuit QuickBooks', desc: 'your accounting records, which we read and, with your approval, write to' },
      { label: 'Twilio', desc: 'delivers WhatsApp messages and text messages between you and the assistant, including photos, files, and voice notes' },
      { label: 'Anthropic', desc: 'the AI model that writes answers from your messages, files, and books' },
      { label: 'OpenAI', desc: 'turns voice notes into text' },
      { label: 'Clover and other register systems', desc: 'sales data, when you ask us to connect your register' },
      { label: 'Stripe', desc: 'card payments, when an invoice is paid online through a payment page we provide' },
      { label: 'Resend and our email providers', desc: 'deliver contact form messages, invoices, and statements by email' },
      { label: 'Vercel', desc: 'website hosting and basic visit statistics' },
    ],
    footer: 'Each of these companies has its own privacy policy governing how it handles data. We do not connect directly to your bank accounts.',
  },
  {
    heading: '7. Text Messages (SMS)',
    body: 'Clients can choose to use the assistant by text message and to get an automatic daily summary of their own numbers by text. We only text people who asked us to, and agreeing to texts is not a condition of doing business with us.',
    bullets: [
      'You agree by telling us directly that you want the texts and giving us the mobile number to use',
      'You get up to one automatic summary a day, plus replies to the questions you send',
      'Message and data rates may apply',
      'Reply STOP to end all texts, START to turn them back on, or HELP for help. You can also call (917) 589-8455',
    ],
    footer: 'We do not sell or share your mobile number, your text message consent, or your messages with third parties or affiliates for marketing. They go only to the service providers listed above, to deliver and answer your texts.',
  },
  {
    heading: '8. Data Sharing',
    body: 'We do not sell your personal or financial data to any third party. We only share data with the service providers listed above as necessary to operate our services. We may disclose your information if required by law or legal process.',
  },
  {
    heading: '9. Sample Pages on This Website',
    body: 'The sample portals and demos on jknojokes.com use invented businesses and invented numbers. They do not show any client\'s data.',
  },
  {
    heading: '10. Your Rights (New Jersey Residents)',
    body: 'As a New Jersey resident you have the right to:',
    bullets: ['Access the personal data we hold about you', 'Request correction of inaccurate data', 'Request deletion of your data, including your WhatsApp message history', 'Opt out of any data sharing', 'Ask us to turn off the WhatsApp assistant for your number'],
    footer: 'To exercise any of these rights contact us at jk@jknojokes.com.',
  },
  {
    heading: '11. Security',
    body: 'We take reasonable technical and organizational measures to protect your data including encryption, secure access controls, and regular security reviews. However no system is completely secure and we cannot guarantee absolute security. Anyone holding a phone that is set up for the assistant can ask it about your business, so tell us right away if a phone is lost or a person should no longer have access.',
  },
  {
    heading: '12. Children\'s Privacy',
    body: 'Our services are not directed at children under 13. We do not knowingly collect personal information from children.',
  },
  {
    heading: '13. Changes to This Policy',
    body: 'We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page with an updated date.',
  },
  {
    heading: '14. Contact Us',
    body: 'If you have any questions about this Privacy Policy please contact us:',
    contact: true,
  },
]

export default function Privacy() {
  return <LegalDoc title="Privacy Policy" sections={SECTIONS} />
}
