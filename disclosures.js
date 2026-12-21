/* One list for both the homepage section and research.html. st: patched | ack | rep */
const DISCLOSURES=[
  {n:1,when:'Oct 2026',date:'12 October 2026',who:'iamneo',target:'iamneo / examly.io',cwe:'CWE-306, CWE-94, CWE-653, CWE-798',st:'patched',status:'Patched',reply:'Certificate of Appreciation from iamneo',
   l1:'Four critical flaws',l2:'in an online exam platform',
   sum:"Unauthenticated access to student records, and arbitrary code execution on production servers through the compiler.",
   what:["A student lookup returned records with no authentication. Testing the online compiler then showed arbitrary code execution on production servers, weak isolation between the container and its host, and database credentials hardcoded in the source.", "I reported all four issues. They were patched, and iamneo sent a formal Certificate of Appreciation."],
   why:"The lookup exposed student records to any unauthenticated client. The compiler flaw was the most serious: code that escapes its container can read whatever the host can read.",
   fix:"Enforce authentication on every lookup, run submitted code in a sandbox isolated from production, and move credentials out of the source into a secrets store."},
  {n:2,when:'Oct 2026',date:'8 October 2026',who:'Blue Yonder',target:'Blue Yonder',cwe:'CWE-798, CWE-862',st:'ack',status:'Acknowledged',reply:'All three reports acknowledged',
   l1:'Exposed key and records',l2:'at a supply chain company',
   sum:"An API key exposed in client-side code, and an API that returned employee records without proper authorization.",
   what:["In their public-facing applications I found an API key in client-side code, an API that returned employee records without proper authorization, and a server-side file read.", "All three reports were acknowledged. I have not confirmed a fix, so endpoints and payloads are left out."],
   why:"Client-side code is readable by anyone, so a key shipped in it is public. Leaked employee records support phishing and impersonation of staff.",
   fix:"Keep keys on the server and rotate any that were exposed. Enforce object-level authorization on every API request."},
  {n:3,when:'Sep 2026',date:'20 September 2026',who:'Government app',target:'Government application, name withheld',cwe:'CWE-73, CWE-862',st:'rep',status:'Reported',
   l1:'File read and broken access',l2:'in a government application',
   sum:"An arbitrary file read exposed the token-signing secret, which led to administrator access.",
   what:["A file parameter allowed arbitrary file reads on the server. The files exposed the secret used to sign login tokens, and combined with weak access control that gave administrative access.", "I stopped once the impact was demonstrated, and reported the full chain to the team responsible."],
   why:"A token signature is only as strong as its signing secret. Whoever holds the secret can forge a valid token for any account.",
   fix:"Restrict file access to an allowlist of paths, keep signing secrets in a secrets store and rotate them after exposure, and check authorization on every record."},
  {n:4,when:'Jul 2026',date:'31 July 2026',who:'SRM internship',target:'SRM Institute of Science and Technology',st:'rep',status:'Pending',scope:'Assigned project during my internship',
   l1:'Eight vulnerabilities',l2:'in three routers',
   sum:"Firmware, configuration and advisory review of three router models, with each finding scored in CVSS.",
   what:["During my internship I reviewed firmware, audited configurations and tested three consumer router models against published advisories. Each finding was documented with proof-of-concept evidence and scored with CVSS.", "Disclosure was still pending at the time of writing, so the models and details are not listed."],
   why:"A router carries the traffic of every device behind it. A compromise there allows interception, DNS tampering and lateral movement into the network.",
   fix:"Ship with secure defaults, and track third-party firmware components against published CVEs."},
  {n:5,when:'May 2026',date:'24 May 2026',who:'TNSTC',target:'TNSTC, Tamil Nadu state transport',cwe:'CWE-89',st:'patched',status:'Patched',reply:'Acknowledged by TNSTC',scope:'Tested with written permission',
   l1:'Blind SQL injection',l2:'in a state bus booking site',
   sum:"Unauthenticated, time-based blind SQL injection on a database of more than five million passenger records.",
   what:["A booking reference field reached a database query without parameterization, and no authentication was required. The injection was blind and confirmed through response timing. The database held more than five million passenger records.", "I reported it. TNSTC acknowledged the issue, and I confirmed that it was fixed."],
   why:"Blind injection returns no query output, but response timing reveals the result of one condition at a time. That is enough to extract records without anything appearing on the page.",
   fix:"Use parameterized queries, and grant the database account least privilege.",
   writeup:'https://medium.com/@padmesh77123/time-based-blind-sql-injection-in-a-government-bus-booking-platform-unauthenticated-access-to-4347c51b467d'},
  {n:6,when:'Sep 2025',date:'8 September 2025',who:'Amazon',target:'Amazon',cwe:'CWE-602',st:'rep',status:'Reported',
   l1:'A checkout that confirmed',l2:'orders without payment',
   sum:"Tampering with a payment response in the browser produced an order confirmation and an invoice.",
   what:["Modifying the payment response in the browser during checkout led to an order confirmation and an invoice, although no payment had completed. It reproduced across several product categories.", "I documented the behaviour and reported it."],
   why:"The client is untrusted. If order state depends on a response the buyer can edit, goods could ship without payment.",
   fix:"Verify payment state server-side with the payment provider before confirming an order."},
];
document.querySelectorAll('[data-ds]').forEach(e=>{e.textContent=DISCLOSURES.filter({all:()=>true,ack:d=>d.reply,fixed:d=>d.st==='patched'}[e.dataset.ds]).length;});
const disclosureRows=base=>DISCLOSURES.map(d=>`
    <a class="ds-hit" href="${base}#ch-${d.n}">
      <span class="ds-hit-id">${d.when}</span>
      <span class="ds-hit-t">${d.l1} ${d.l2}</span>
      <span class="ds-hit-sev st-${d.st}">${d.status}</span>
    </a>`).join('');
