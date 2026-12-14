import Link from "next/link";

const policies = [
  { title: "1. Who operates the service and document status", paragraphs: [
    "These documents describe the intended operating rules for DRIX STUDIO, including its web workspace and desktop application. They are a product policy draft for review, not a representation that every clause has been approved by a lawyer or that every described control is already available in the product.",
    "Before public launch, the operator must publish its full legal entity name, registered or principal business address, verified support email, privacy contact, governing-law selection and any required registration details. Those details are intentionally not invented here. Replace each launch placeholder with verified information and obtain legal review in every market where the service will be offered."
  ]},
  { title: "2. Privacy and personal information", paragraphs: [
    "The service may process account identifiers, contact details, profile information, authentication events, workspace and project metadata, media files users choose to upload, production settings, support messages, usage records and technical diagnostics. The precise categories depend on the feature used and the configuration of the deployment. Do not collect information merely because it may be useful later; define a purpose, access rule and retention period for each category.",
    "Personal information should be used to authenticate users, provide requested production features, maintain workspaces, secure the service, process payments where enabled, respond to support requests and meet legal obligations. Where consent is the appropriate legal basis, obtain it before the relevant processing and make withdrawal practical. Do not describe a processing activity as local-only, never uploaded, end-to-end encrypted or anonymous unless the implementation has been technically verified.",
    "The operator must maintain a data inventory covering Supabase authentication, database records, storage buckets, render infrastructure, analytics if enabled, payment providers, AI providers, transcription services, crash reporting and publishing integrations. Identify the data each provider receives, its purpose, retention, region, security commitments and applicable contractual terms. Update this notice when providers or data flows change."
  ]},
  { title: "3. User content, ownership and licence", paragraphs: [
    "As between the user and the operator, users retain their rights in original footage, recordings, photographs, graphics, project files, captions, brand assets and exported work, subject to rights held by other people and organisations. Uploading content does not transfer ownership to DRIX STUDIO.",
    "Users grant the operator a limited, non-exclusive permission to host, transmit, reproduce, process and display user content only as reasonably necessary to provide the features the user requests, protect the service, create requested previews or exports, and provide support. This permission ends when the content is deleted or the account is closed, except for temporary backups, legal retention, dispute resolution or other lawful grounds described in the final approved privacy notice.",
    "Users are responsible for obtaining permissions and licences for music, footage, fonts, photographs, performances, trademarks, voices, likenesses and other third-party material. Users must not assume that access to an asset in a project grants permission to publish it. The operator should provide a clear reporting channel for credible intellectual-property complaints and a documented process for reviewing disputed content."
  ]},
  { title: "4. Acceptable use and account responsibility", paragraphs: [
    "Users must use the service lawfully, respect other people's rights and follow the rules of the platforms to which they publish. Prohibited conduct includes unauthorised access, credential theft, security-control circumvention, abusive automated traffic, malicious code, unlawful surveillance, harassment, impersonation, infringement, deliberate service disruption and attempts to access another user's private projects.",
    "Users must keep login credentials, recovery codes, API credentials, OAuth tokens, stream keys and signing materials confidential. Users should promptly report suspected account compromise. The operator may temporarily restrict access where reasonably necessary to protect accounts, infrastructure, other users or legal rights, and should provide an appropriate review route where doing so does not create additional risk."
  ]},
  { title: "5. AI-assisted features and third-party providers", paragraphs: [
    "AI-assisted functions may generate transcripts, summaries, suggestions, captions, edits, metadata or other outputs. These outputs can be incomplete, inaccurate, biased or unsuitable for publication. Users must review generated material before relying on it, sending it to a client or publishing it. The application must not imply that an AI output is guaranteed to be correct or that an automated suggestion is a completed human review.",
    "Where configured, DRIX STUDIO uses Groq and Google Gemini as its selected hosted AI providers. Before launch, the operator must document the exact endpoints, request fields, retention settings, provider terms and whether uploaded audio, text, images or project data are sent to each provider. Do not send private project content to a provider unless the feature requires it and the user has been informed in an appropriate notice."
  ]},
  { title: "6. Storage, retention, export and deletion", paragraphs: [
    "The operator should publish retention periods for account data, active project media, render outputs, logs, support records, backups and billing records. Retention should be limited to the period required for the stated purpose or applicable law. A deletion request may not immediately remove encrypted backups, security logs or records that must be retained; explain the actual deletion timetable and exceptions.",
    "Users should be able to export or download their work where the product supports it. Users should maintain independent backups of irreplaceable originals and final masters. Closing an account may affect access to projects, team workspaces, media, connected providers and paid entitlements; the final policy must explain the sequence, grace period and consequences before a user confirms deletion."
  ]},
  { title: "7. Security, incidents and service integrity", paragraphs: [
    "The operator should apply least-privilege access, server-side authorization, database row-level security, private storage by default, secret management, dependency maintenance, secure transport, audit logging and incident response appropriate to the data and risks. Security statements must match the deployed configuration and be reviewed after material infrastructure changes.",
    "If a personal-information incident occurs, the operator must investigate, contain, preserve relevant evidence, assess affected data subjects and follow notification duties and timelines required by applicable law. Do not promise that a system is completely secure or immune to outages, breaches or data loss."
  ]},
  { title: "8. Cookies, local storage and device permissions", paragraphs: [
    "Essential cookies and local storage may be used for authentication, session continuity, security and user-selected preferences. The final cookie notice must identify actual cookie and storage keys, purposes, providers, lifetimes and whether they are essential or optional. Do not claim that no analytics or tracking is used until the deployed application and all connected providers have been audited.",
    "Camera, microphone, screen capture, file access and local workspace access must be initiated through the relevant browser or operating-system permission flow. Users can manage permissions through their device settings. Explain whether a feature processes media locally, sends it to a cloud service, or stores a copy in a project. A permission prompt is not by itself a complete privacy explanation."
  ]},
  { title: "9. Plans, payments, cancellations and refunds", paragraphs: [
    "Where paid plans are offered, the checkout must display the plan, price, currency, billing interval, renewal terms, taxes where applicable, included usage, overage rules and cancellation method before payment. The product should not promise unlimited processing or storage unless the plan terms expressly provide it.",
    "Cancellation, refunds, failed payments, chargebacks, trial periods, subscription pauses and statutory consumer rights must be described in a separate approved billing policy. No clause in this draft is intended to waive rights that cannot lawfully be waived. The operator must align the policy with the payment processor configuration and consumer-protection law in each supported territory."
  ]},
  { title: "10. Availability, warranty and liability", paragraphs: [
    "The service may depend on internet connectivity, cloud infrastructure, operating-system permissions, third-party APIs, payment providers and publishing platforms. Maintenance, outages, provider changes and compatibility issues may affect availability. The operator should publish a status and incident communication process if it offers a service-level commitment.",
    "Any warranty disclaimer, liability cap, indemnity, dispute process and governing-law clause must be reviewed by qualified counsel and adapted to mandatory local law. Do not publish a blanket exclusion that purports to remove consumer rights or liability that cannot legally be excluded."
  ]},
  { title: "11. Children, age requirements and safeguarding", paragraphs: [
    "The operator must set and enforce a minimum age appropriate to the service, the data processed and the laws of the territories in which it operates. If a service is not intended for children, the signup flow and public notices must say so clearly and provide a process for a parent or guardian to raise a concern. Do not knowingly collect children's personal information contrary to applicable law.",
    "Production teams must obtain appropriate permission before recording or publishing another person's voice, image or personal information, especially where the person is a child or otherwise vulnerable. The operator should provide a practical route to report misuse and review the report promptly."
  ]},
  { title: "12. Changes, contact and complaints", paragraphs: [
    "The operator may revise these policies as the product, law or service providers change. Material changes should be announced in a way appropriate to their impact, with a revised effective date and any consent or notice required by law. Keep an accessible archive of previous versions.",
    "Before launch, insert verified contact details for privacy requests, security reports, copyright complaints, billing disputes and general support. The final version must identify the responsible operator and explain how users can exercise applicable access, correction, deletion, objection, portability and complaint rights."
  ]}
];

export default function PoliciesPage() {
  return <main className="min-h-screen bg-[#090a0d] px-5 py-10 text-[#e8eaf0] sm:px-8">
    <article className="mx-auto max-w-4xl space-y-8">
      <header className="border-b border-[#54232a] pb-7">
        <Link href="/login" className="text-xs text-[#ff7a84] hover:underline">← Back to DRIX STUDIO</Link>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.22em] text-[#f04452]">DRIX STUDIO · POLICY CENTRE</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Platform policies and service notices</h1>
        <p className="mt-4 text-sm leading-7 text-[#b6bdc8]">A consolidated policy framework covering privacy, content, acceptable use, AI-assisted features, security, cookies, payments and service operation.</p>
        <div className="mt-5 rounded-lg border border-[#805c2a] bg-[#241d12] p-4 text-sm leading-6 text-[#f1d6a8]"><strong>Pre-launch legal review required.</strong> This is a comprehensive product-policy draft, not legal advice or a claim of legal compliance. The operator identity, contact details, actual data flows, retention periods, payment terms and governing law must be verified and completed before publication.</div>
        <p className="mt-4 text-xs text-[#858b96]">Draft version 1.0 · Prepared 14 December 2026 · Replace this date and version when formally approved.</p>
      </header>
      <nav className="rounded-xl border border-[#2c3039] bg-[#15171d] p-5"><h2 className="text-sm font-semibold text-white">Policy contents</h2><ol className="mt-3 grid gap-2 text-sm text-[#c2c7d0] sm:grid-cols-2">{policies.map((p,i)=><li key={p.title}><a href={`#policy-${i+1}`} className="hover:text-white hover:underline">{p.title}</a></li>)}</ol></nav>
      {policies.map((p,i)=><section id={`policy-${i+1}`} key={p.title} className="scroll-mt-6 rounded-xl border border-[#2b303a] bg-[#14171d] p-6 sm:p-8"><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#e44b57]">POLICY {String(i+1).padStart(2,"0")}</p><h2 className="mt-2 text-xl font-semibold text-white">{p.title}</h2><div className="mt-4 space-y-4 text-sm leading-7 text-[#b7bec9]">{p.paragraphs.map((paragraph,j)=><p key={j}>{paragraph}</p>)}</div></section>)}
      <footer className="border-t border-[#303541] pt-6 text-sm text-[#9da5b2]"><p>Related documents: <Link className="text-[#ff7a84] hover:underline" href="/legal/privacy">Privacy</Link> · <Link className="text-[#ff7a84] hover:underline" href="/legal/terms">Terms</Link> · <Link className="text-[#ff7a84] hover:underline" href="/legal/cookies">Cookies</Link> · <Link className="text-[#ff7a84] hover:underline" href="/help/complete-guide">Complete Help Centre</Link></p></footer>
    </article>
  </main>;
}
