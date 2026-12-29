/**
 * Single source of truth for portfolio content.
 * Update this file as your career develops; pages and the résumé read from it.
 * Australian English throughout.
 */

export const site = {
  name: 'Om Shah',
  url: 'https://omshahinfo.com',
  title: 'Om Shah · Cybersecurity graduate and software developer',
  description:
    'Om Shah is a UTS cybersecurity graduate in Sydney who builds software. He is building Loopi, an app that teaches coding by having you work with real code. He also built EightScope, an external attack-surface monitoring platform, and Python automation used in production at Migrate Zone.',
  locale: 'en_AU',
};

export const identity = {
  name: 'Om Shah',
  location: 'Sydney, Australia',
  email: 'contact@omshahinfo.com',
  github: 'https://github.com/0m-5hah',
  githubHandle: '0m-5hah',
  website: 'omshahinfo.com',
  resumePdf: '/om-shah-resume.pdf',
};

/** Accepted offer. Copy uses data-date swaps so it reads correctly before and after the start date. */
export const next = {
  role: 'Digital Graduate',
  organisation: 'NSW Electoral Commission',
  starts: '1 February 2027',
  startsISO: '2027-02-01',
  program: 'NSW Government Graduate Program',
  // Public sources for the program and the organisation. Keep claims to what these say.
  programSource: 'https://www.insidestategovernment.com.au/national-win-for-nsw-government-graduate-program/',
  organisationUrl: 'https://elections.nsw.gov.au/about-us/what-we-do',
};

export const education = {
  degree: 'Bachelor of Cybersecurity',
  school: 'University of Technology Sydney',
  short: 'UTS',
  years: '2023–2026',
  relevantStudy: [
    'Network security',
    'System security',
    'Cloud security',
    'Digital forensics',
    'Incident response',
    'Cyber threat intelligence',
  ],
  coursework: [
    {
      title: 'Threat modelling',
      text: 'Built STRIDE threat models for sample applications and documented a mitigation for each threat class.',
    },
    {
      title: 'System security',
      text: 'Hardened Linux virtual machines (services, permissions, updates) and compared access-control models.',
    },
    {
      title: 'Cloud security on AWS',
      text: 'Deployed small workloads with IAM roles, security groups and least-privilege reviews.',
    },
    {
      title: 'Digital forensics',
      text: 'Imaged virtual disks, extracted timelines and artefacts, and wrote reports with documented handling steps.',
    },
  ],
  writing: [
    {
      title: 'Cloud governance and threat assessment',
      meta: 'Cloud security, 2025',
      text: 'A compliance-driven evaluation of cloud workloads on AWS: scope, threats, risk analysis and control trade-offs.',
      href: '/papers/om-shah-cloud-threat-assessment-2025.pdf',
    },
    {
      title: 'Ethical and technical challenges of lethal autonomous weapons systems',
      meta: 'Ethics of data and AI, 2024',
      text: 'Accountability, international law, sensor limits and dataset bias, argued through open-source case studies.',
      href: '/papers/om-shah-laws-ethics-2024.pdf',
    },
    {
      title: 'SMS spam classification: comparing Naive Bayes, SVM and a 1D CNN',
      meta: 'Data analytics in cybersecurity, 2026',
      text: 'Why accuracy misleads on imbalanced data, and how precision, recall, F1 and ROC-AUC give a truer comparison.',
      href: null,
    },
    {
      title: 'Project ethics: a resort guest hospitality system',
      meta: 'Ethics and professional practice, 2025',
      text: 'Data retention, RFID location tracking and childcare safety checks, measured against ACS, PMI and IEEE codes.',
      href: null,
    },
  ],
};

export type Role = {
  title: string;
  org: string;
  dates: string;
  kind: string;
  points: string[];
};

export const experience: Role[] = [
  {
    title: 'Website backend, SEO and analytics',
    org: 'Sydney Roof Painting & Restoration',
    dates: 'Ongoing',
    kind: 'Freelance, for a local business',
    points: [
      'Run the backend of sydneyroofpainting.com.au.',
      'Handle the site’s search engine optimisation and analytics.',
      'Manage the business’s Google Business Profile.',
    ],
  },
  {
    title: 'Automation Engineer',
    org: 'Migrate Zone',
    dates: 'Dec 2024 – May 2026',
    kind: 'Part-time. Promoted from Junior Automation Engineer.',
    points: [
      'Co-built Python workflows for document validation, file naming, risk flagging and case routing that cut average case-processing time from about 8.0 hours to 5.3 hours.',
      'Combined the financial audit checks and Excel pre-fill into one workflow, removing duplicate reviews and repeated data entry.',
      'Built a monitor for government policy update pages that replaced repeated manual checks.',
      'Wrote internal guides so non-technical staff could run the tools without a developer.',
    ],
  },
  {
    title: 'Junior Automation Engineer',
    org: 'Migrate Zone',
    dates: 'Jul 2023 – Nov 2024',
    kind: 'Part-time',
    points: [
      'Wrote Python scripts that automated case data entry across visa workflows.',
      'Co-developed a PDF collation and OCR process that flagged missing, expired and unreadable documents before lodgement.',
    ],
  },
  {
    title: 'Python Backend Developer Intern',
    org: 'ITonKey',
    dates: 'Aug – Oct 2024',
    kind: 'Part-time',
    points: [
      'Built a Python tool that turns structured business data into branded, multi-page PDF invoices.',
      'Contributed stock-tracking and reporting features to an inventory platform for small business clients.',
    ],
  },
];

/** Case-processing figures from Migrate Zone (Om's résumé). */
export const caseTime = { before: 8.0, after: 5.3, unit: 'hours' };

export type LabProject = {
  id: string;
  title: string;
  kind: string;
  year: string;
  oneLine: string;
  problem: string;
  did: string[];
  decisions: string[];
  learned: string[];
  stack: string[];
  links: { label: string; href: string }[];
  image?: 'sentinel' | 'mitmproxy' | 'wellness-pulse';
  imageAlt?: string;
};

export const labProjects: LabProject[] = [
  {
    id: 'sentinel',
    title: 'Sentinel',
    kind: 'UTS capstone',
    year: '2025',
    oneLine: 'A Python network vulnerability scanner that turns Nmap results into prioritised, checkable findings.',
    problem:
      'A raw Nmap scan lists open ports and service banners. Someone still has to work out which of those services have known vulnerabilities, and which hosts to look at first.',
    did: [
      'Wrote the scanner in Python around Nmap and NSE: host discovery, service fingerprinting, then CVE matching against a local index of NVD data.',
      'Improved fingerprinting for SMB, RDP, nested Nmap output and host-level script results, including SMB signing and RDP NLA checks.',
      'Produced risk-prioritised JSON grouped by asset, with a command to verify each finding by hand.',
      'Built and documented the lab it ran against: Kali, Ubuntu and Windows Server across VMware and VirtualBox.',
    ],
    decisions: [
      'Matches without a confirmed version are labelled “no version, verify” instead of being reported as fact, because people stop trusting a scanner that over-claims.',
      'NVD data is indexed locally by CPE (13,491 products in the demo run), so repeat scans stay fast and work on an isolated lab network.',
    ],
    learned: [
      'Most of the time I lost went on the environment rather than the code. Virtual environments broke on VMware shared folders, and the isolated lab couldn’t reach PyPI, so I moved the venvs to local disk and installed packages from a wheel cache.',
      'Early on, an untrusted Windows ISO failed its integrity check. Since then I verify hashes against the official source before installing anything.',
    ],
    stack: ['Python', 'Nmap / NSE', 'NVD / CPE', 'JSON'],
    links: [{ label: 'Watch the demo', href: 'https://www.youtube.com/watch?v=PYdyxlkMpVw' }],
    image: 'sentinel',
    imageAlt:
      'Sentinel terminal output scanning a lab subnet: five hosts discovered, a services table with SMB signing and RDP NLA columns, and potential CVE matches marked for verification.',
  },
  {
    id: 'sms',
    title: 'SMS bulk-message classifier',
    kind: 'Applied machine learning',
    year: '2026',
    oneLine: 'A text classifier served from a live API, built to show how a model reaches its score.',
    problem:
      'Spam filters are usually judged by accuracy. On an imbalanced dataset that number can look excellent while the model still misses the messages that matter.',
    did: [
      'Compared Naive Bayes, an SVM and a 1D convolutional network, using precision, recall, F1, confusion matrices and ROC-AUC.',
      'Deployed the CNN behind an API on Hugging Face Spaces as a plain NumPy forward pass, with the tokeniser and weights from training.',
      'Each score comes with a trace showing the tokens, padding, model architecture and the words that moved the probability most.',
    ],
    decisions: [
      'I chose the CNN because it had the best balance of precision and recall. Naive Bayes had the highest spam precision, 99.2%, but missed more spam.',
      'The demo explains that the score measures how much a message reads like bulk or automated text. It doesn’t detect scams.',
    ],
    learned: [
      'All three models scored well on accuracy, so accuracy couldn’t tell them apart. Spam recall and F1 showed the real differences.',
    ],
    stack: ['Python', 'TensorFlow / Keras', 'GloVe', 'NumPy', 'Hugging Face Spaces'],
    links: [],
  },
  {
    id: 'tls',
    title: 'TLS interception lab',
    kind: 'Security lab',
    year: '2025',
    oneLine: 'Reading HTTPS traffic from a machine that trusts a rogue certificate authority.',
    problem:
      'HTTPS is only as safe as the certificate authorities a device trusts. I wanted to see what an attacker can read once a device trusts a rogue CA.',
    did: [
      'Generated a rogue CA with mitmproxy on Kali and imported it into a Windows 10 VM’s trusted root store.',
      'Proxied the VM’s traffic through Kali and inspected decrypted HTTPS requests, including test form submissions.',
      'Documented the steps and the defensive takeaways in a public write-up and video.',
    ],
    decisions: ['Everything ran on two lab virtual machines, and I only typed credentials into test forms.'],
    learned: [
      'Many corporate security appliances inspect traffic with the same technique malware uses. Whoever controls a device’s trust store can read its HTTPS traffic, however strong the encryption is.',
    ],
    stack: ['Kali Linux', 'mitmproxy', 'Windows 10', 'Wireshark'],
    links: [
      {
        label: 'Read the write-up',
        href: 'https://github.com/0m-5hah/TLS-Interception-and-Credential-Capture-via-Proxy-based-MITM-Attack',
      },
      { label: 'Watch the demo', href: 'https://www.youtube.com/watch?v=Y03m1uaIHTQ' },
    ],
    image: 'mitmproxy',
    imageAlt: 'A VMware lab: Kali Linux network configuration on the left and a mitmproxy flow list of intercepted HTTPS requests on the right.',
  },
  {
    id: 'notification-listener',
    title: 'Notification listener risk demo',
    kind: 'Android, education',
    year: '',
    oneLine: 'A harmless-looking Android app that shows what one permission lets an app read.',
    problem:
      'Android’s notification listener permission lets an app read alerts from every other app, including one-time codes. Most people grant it without knowing that.',
    did: [
      'Built “Wellness Pulse”, a Kotlin app that requests notification listener access the way a sketchy app would.',
      'Added an in-app notice explaining that the app is built this way on purpose, so it can be used to teach consent and permission risk.',
    ],
    decisions: ['Tested on my own device and an emulator only.'],
    learned: ['This attack needs no exploit, only a user who grants the permission without knowing what it allows. Clear permission prompts are part of security.'],
    stack: ['Android', 'Kotlin'],
    links: [{ label: 'Watch the demo', href: 'https://youtu.be/kOetCv9GY7I' }],
    image: 'wellness-pulse',
    imageAlt: 'The Wellness Pulse demo app with a dialog titled “Educational build” explaining that it requests Android notification listener access.',
  },
  {
    id: 'ids',
    title: 'Intrusion detection models',
    kind: 'Detection research',
    year: '',
    oneLine: 'Multi-class attack detection on network flow data with Random Forest and MLP models.',
    problem: 'Detection rules miss traffic they weren’t written for. I wanted to see how well models trained on flow features separate attack classes.',
    did: [
      'Built the pipeline in Python and pandas: train/test splits, scaling, Random Forest and MLP models.',
      'Evaluated with confusion matrices and per-class results, so weak classes weren’t hidden by an overall score.',
    ],
    decisions: ['I kept it to an offline benchmark for detection research. It isn’t connected to a live SIEM.'],
    learned: ['An overall accuracy figure can hide failures on rare attack classes, so the per-class results are the ones to check.'],
    stack: ['Python', 'pandas', 'Random Forest', 'MLP'],
    links: [],
  },
];

export const skills = [
  {
    area: 'Security',
    items: [
      { name: 'Vulnerability assessment', where: 'Sentinel, EightScope' },
      { name: 'Nmap and NSE', where: 'Sentinel' },
      { name: 'DNS, email and TLS assessment', where: 'EightScope' },
      { name: 'Network traffic analysis with Wireshark', where: 'DNS tunnelling lab, TLS lab' },
      { name: 'Detection logic and MITRE ATT&CK mapping', where: 'DNS tunnelling lab' },
      { name: 'Threat modelling (STRIDE)', where: 'UTS' },
      { name: 'Incident response fundamentals', where: 'UTS' },
    ],
  },
  {
    area: 'Engineering',
    items: [
      { name: 'Python', where: 'Migrate Zone, ITonKey, Sentinel, EightScope' },
      { name: 'FastAPI and REST APIs', where: 'EightScope' },
      { name: 'PostgreSQL', where: 'EightScope' },
      { name: 'TypeScript and Next.js', where: 'EightScope' },
      { name: 'React Native with Expo', where: 'Loopi' },
      { name: 'OCR, PDF and Excel automation', where: 'Migrate Zone, ITonKey' },
      { name: 'Git', where: 'Everywhere' },
    ],
  },
  {
    area: 'Product',
    items: [
      { name: 'Product and interaction design', where: 'Loopi, EightScope' },
      { name: 'Writing for non-technical readers', where: 'Loopi lessons, Migrate Zone guides' },
      { name: 'SEO, web analytics and Google Business Profile', where: 'Sydney Roof Painting & Restoration' },
      { name: 'Illustration and motion', where: 'Loopi' },
    ],
  },
  {
    area: 'Platforms',
    items: [
      { name: 'Linux and Windows', where: 'Labs and production' },
      { name: 'VMware and VirtualBox', where: 'Labs' },
      { name: 'AWS (IAM, security groups)', where: 'UTS' },
    ],
  },
];

export const dnsLab = {
  title: 'DNS tunnelling detection lab',
  year: '2025',
  topology: 'A Windows 11 VM (10.0.0.10) sends data out over DNS to a Kali host (10.0.0.20) on UDP port 53.',
  mitre: 'T1048.003',
  did: [
    'Built an isolated VMware lab and captured the exfiltration in Wireshark.',
    'Wrote detection logic from four signals: query entropy, subdomain length, burst timing and whether names repeat.',
    'Mapped the behaviour to MITRE ATT&CK T1048.003 and published the capture as an interactive walkthrough.',
  ],
  learned:
    'Entropy on its own is a weak signal. An ordinary Microsoft telemetry lookup in the same capture scored 3.1 bits per character. Adding name length, timing and repetition is what made the tunnel stand out clearly.',
};
