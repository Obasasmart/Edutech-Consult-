import {
  Article,
  ArticleCategory,
  EXAM_ARTICLE_CATEGORIES,
  ExamBoardOption,
} from '../types/content';

export interface OfficialExamLink {
  label: string;
  url: string;
  description: string;
}

export interface ExamFaq {
  question: string;
  answer: string;
}

export interface ExamProfile {
  slug: string;
  board: ExamBoardOption;
  shortTitle: string;
  fullTitle: string;
  category: ArticleCategory;
  summary: string;
  seoTitle: string;
  metaDescription: string;
  officialLinks: OfficialExamLink[];
  smsCheckInfo?: string;
  howToCheckSteps: string[];
  registrationInfo: string[];
  timetableGuidance: string;
  guidelines: string[];
  faqs: ExamFaq[];
  keywords: string[];
}

export const EXAM_DIRECTORY: ExamProfile[] = [
  {
    slug: 'waec',
    board: 'WAEC',
    shortTitle: 'WAEC (WASSCE)',
    fullTitle: 'West African Senior School Certificate Examination (School Candidates)',
    category: 'WAEC Updates',
    summary:
      'Verified result-checking instructions, registration guidance, examination rules, and official WAEC Nigeria links for May/June school candidates.',
    seoTitle: 'How to Check WAEC Results & Latest WASSCE Updates',
    metaDescription:
      'Official guide on how to check WAEC WASSCE results safely on waecdirect.org, registration steps, timetable guidance, and verified WAEC Nigeria updates.',
    officialLinks: [
      {
        label: 'WAECDirect Results Portal',
        url: 'https://www.waecdirect.org',
        description: 'Official portal for checking WASSCE school and private candidate results.',
      },
      {
        label: 'WAEC Nigeria Official Website',
        url: 'https://www.waecnigeria.org',
        description: 'Official West African Examinations Council (Nigeria) notices and candidate information.',
      },
    ],
    howToCheckSteps: [
      'Confirm you are visiting the official WAEC results portal at https://www.waecdirect.org (verify the padlock icon and exact spelling).',
      'Enter your 10-digit WAEC Examination Number (your 7-digit centre number followed by your 3-digit candidate number).',
      'Select your Examination Year and choose Examination Type: School Candidate Results (May/June).',
      'Enter the serial number and PIN printed on the authorized result checker card directly on the WAEC portal only—never share them with anyone else.',
      'Submit to view your result slip, save or print a copy, and upload verified grades to JAMB CAPS at an accredited CBT centre.',
    ],
    registrationInfo: [
      'WASSCE for School Candidates (May/June) is conducted through accredited public and private secondary schools across Nigeria.',
      'Candidates must confirm their correct full name, date of birth, passport photograph, and subject combination with their school examination officer before final submission.',
      'Keep your examination number and school-issued registration confirmation safely after registration closes.',
    ],
    timetableGuidance:
      'No confirmed future result release date is assumed here. Always rely on the official timetable distributed to accredited schools and confirmed notices published on waecnigeria.org. Any confirmed schedule or postponement updates published by our desk appear under Latest Announcements below.',
    guidelines: [
      'Arrive early at your examination hall with your approved photo card and permitted stationery only.',
      'Mobile phones, smartwatches, and unauthorized electronic devices are strictly prohibited in examination rooms.',
      'Do not pay third parties who promise to "upgrade" or "release" withheld results—only WAEC can review examination cases.',
      'Verify that your name and date of birth on WAEC match your NIN and JAMB profile to prevent admission clearance delays.',
    ],
    faqs: [
      {
        question: 'How do I check my WAEC results safely online?',
        answer:
          'Go directly to https://www.waecdirect.org, enter your 10-digit examination number, examination year, examination type, and your authorized card serial number and PIN only on the official WAEC site.',
      },
      {
        question: 'When is the WAEC result release date?',
        answer:
          'WAEC announces official release dates through its verified channels after marking and processing conclude. We only publish dates confirmed directly by WAEC and never speculate on unverified dates.',
      },
      {
        question: 'Should I share my WAEC scratch-card PIN with an adviser or website?',
        answer:
          'No. Never send your result-checking PIN, serial number, or password to Edutech Consult or any unverified third party. Check your result yourself strictly on waecdirect.org.',
      },
      {
        question: 'What if my WAEC result shows "Withheld" or "Held"?',
        answer:
          'Results flagged for review must be resolved strictly through WAEC’s official review channels via your school or the WAEC zonal office. Avoid anyone claiming they can clear withheld results for a fee.',
      },
    ],
    keywords: ['waec', 'wassce', 'waecdirect', 'may/june', 'school candidate'],
  },
  {
    slug: 'neco',
    board: 'NECO',
    shortTitle: 'NECO (SSCE)',
    fullTitle: 'National Examinations Council Senior School Certificate Examination (Internal)',
    category: 'NECO Updates',
    summary:
      'Step-by-step guide to checking NECO SSCE results with an official token, registration guidance, and verified NECO Nigeria announcements.',
    seoTitle: 'How to Check NECO Results & Latest SSCE Updates',
    metaDescription:
      'Learn how to check NECO SSCE results safely on results.neco.gov.ng, view official NECO Nigeria links, registration steps, and verified examination notices.',
    officialLinks: [
      {
        label: 'NECO Official Results Portal',
        url: 'https://results.neco.gov.ng',
        description: 'Official government portal for checking NECO SSCE results using a valid result token.',
      },
      {
        label: 'NECO Official Website',
        url: 'https://neco.gov.ng',
        description: 'Official National Examinations Council homepage for announcements, registration, and board notices.',
      },
    ],
    howToCheckSteps: [
      'Open your browser and go directly to the official portal: https://results.neco.gov.ng.',
      'Select your Examination Year and Examination Type (SSCE Internal).',
      'Enter your authorized NECO Result Checking Token directly on the portal only.',
      'Type your NECO Registration Number accurately and click "Check Result".',
      'Download or print your result slip and verify that all subjects and grades are correct before uploading to JAMB CAPS.',
    ],
    registrationInfo: [
      'NECO SSCE (Internal) registration is coordinated by accredited secondary schools using biometric verification.',
      'Confirm that your name spelling, date of birth, and subject list match your other official records (NIN and JAMB profile).',
      'Official result-checking tokens are purchased directly through NECO’s official portal—avoid unverified vendors.',
    ],
    timetableGuidance:
      'Edutech Consult does not invent or speculate on NECO result release dates or timetable changes. Check neco.gov.ng and your school’s examination officer for confirmed schedules, and review the verified updates published below.',
    guidelines: [
      'Attend all scheduled biometric verification sessions at your school before examinations begin.',
      'Bring your examination photo card and approved writing materials to every paper.',
      'Electronic devices, unauthorized notes, and impersonation attract strict examination sanctions.',
      'Protect your result token and never disclose it to websites or strangers requesting credentials.',
    ],
    faqs: [
      {
        question: 'How do I check my NECO results online?',
        answer:
          'Visit https://results.neco.gov.ng, select your examination year and type, enter your authorized NECO token and registration number directly on the official portal, and click "Check Result".',
      },
      {
        question: 'When is the NECO result release date?',
        answer:
          'NECO publishes official release announcements on neco.gov.ng and through its verified spokespersons. We only mark release notices as Confirmed when sourced from official NECO communications.',
      },
      {
        question: 'Can I combine NECO and WAEC results for university admission?',
        answer:
          'Many Nigerian universities accept a maximum of two O-Level sittings combining WAEC and NECO, though certain competitive programmes (such as Medicine at some schools) may specify one sitting. Always confirm on your target institution’s official portal.',
      },
      {
        question: 'Is my NECO token safe to enter on Edutech Consult?',
        answer:
          'Edutech Consult never collects or stores NECO tokens, PINs, or passwords. Only enter your token on https://results.neco.gov.ng.',
      },
    ],
    keywords: ['neco', 'ssce internal', 'neco token', 'results.neco.gov.ng'],
  },
  {
    slug: 'waec-gce',
    board: 'WAEC GCE',
    shortTitle: 'WAEC GCE',
    fullTitle: 'WASSCE for Private Candidates (WAEC GCE First & Second Series)',
    category: 'GCE Updates',
    summary:
      'Official WAEC GCE private candidate registration steps, result-checking guidance, examination guidelines, and verified updates.',
    seoTitle: 'WAEC GCE Registration, Results Guide & Updates',
    metaDescription:
      'Check WAEC GCE private candidate results safely on waecdirect.org, follow official registration steps on registration.waecdirect.org, and read verified GCE notices.',
    officialLinks: [
      {
        label: 'WAECDirect Results Portal',
        url: 'https://www.waecdirect.org',
        description: 'Official portal for checking WAEC GCE First and Second Series results.',
      },
      {
        label: 'WAEC Private Candidate Registration',
        url: 'https://registration.waecdirect.org',
        description: 'Official WAEC registration portal for private candidates (GCE).',
      },
      {
        label: 'WAEC Nigeria Official Website',
        url: 'https://www.waecnigeria.org',
        description: 'Official notices, circulars, and guidelines from WAEC Nigeria.',
      },
    ],
    howToCheckSteps: [
      'Navigate directly to https://www.waecdirect.org.',
      'Enter your 10-digit WAEC GCE Examination Number.',
      'Select your Examination Year and choose Private Candidate Results (First Series or Second Series).',
      'Enter the authorized card serial number and PIN strictly on the official WAEC page.',
      'Save or print your result statement for university, polytechnic, or JAMB CAPS upload.',
    ],
    registrationInfo: [
      'Private candidates register individually during WAEC’s published First Series or Second Series registration windows via https://registration.waecdirect.org.',
      'Biometric fingerprint capture and a recent passport photograph complying with WAEC specifications are required during registration.',
      'Review your selected examination town, subjects, and personal details thoroughly before final submission.',
    ],
    timetableGuidance:
      'WAEC releases separate timetables for First Series and Second Series private candidate examinations. Always confirm exact subject dates from your official admission notice and waecnigeria.org. Unconfirmed dates are never presented as official.',
    guidelines: [
      'Print your official admission notice and photo card before your first paper.',
      'Confirm whether your chosen series uses Computer-Based Testing (CB-WASSCE) or paper-based mode on the official WAEC portal.',
      'Carry valid identification matching the details printed on your admission notice.',
      'Never share your registration password, PIN, or serial number with third parties.',
    ],
    faqs: [
      {
        question: 'Where do I check WAEC GCE private candidate results?',
        answer:
          'Check both First Series and Second Series results exclusively on https://www.waecdirect.org by selecting the Private Candidate examination type.',
      },
      {
        question: 'Where is the official WAEC GCE registration link?',
        answer:
          'WAEC private candidate registration is handled through https://registration.waecdirect.org and announced on https://www.waecnigeria.org.',
      },
      {
        question: 'Can WAEC GCE results be used for JAMB UTME and university admission?',
        answer:
          'Yes. WAEC GCE carries the same academic standing as May/June school candidate WASSCE results for Nigerian tertiary admission requirements.',
      },
    ],
    keywords: ['waec gce', 'private candidate', 'first series', 'second series', 'cb-wassce'],
  },
  {
    slug: 'neco-gce',
    board: 'NECO GCE',
    shortTitle: 'NECO GCE',
    fullTitle: 'NECO SSCE External (Private Candidates / GCE)',
    category: 'GCE Updates',
    summary:
      'Verified result-checking instructions, external candidate registration notes, and official NECO Nigeria links for NECO GCE candidates.',
    seoTitle: 'NECO GCE (SSCE External) Results Guide & Updates',
    metaDescription:
      'Official guide to checking NECO GCE (SSCE External) results on results.neco.gov.ng, registration details, examination guidelines, and verified notices.',
    officialLinks: [
      {
        label: 'NECO Official Results Portal',
        url: 'https://results.neco.gov.ng',
        description: 'Official portal for checking NECO SSCE External (GCE) results.',
      },
      {
        label: 'NECO Official Website',
        url: 'https://neco.gov.ng',
        description: 'Official National Examinations Council portal for registration and external candidate notices.',
      },
    ],
    howToCheckSteps: [
      'Open https://results.neco.gov.ng directly in your browser.',
      'Select your Examination Year and choose Examination Type: SSCE External.',
      'Enter your authorized NECO Result Checking Token solely on the official NECO portal.',
      'Enter your NECO GCE Registration Number and click "Check Result".',
      'Print or download your official result slip and verify all details carefully.',
    ],
    registrationInfo: [
      'NECO SSCE External (GCE) registration is open to private candidates during NECO’s officially announced window through neco.gov.ng.',
      'Complete biometric capture at an approved registration centre and retain your printed photo card.',
      'Double-check your name, gender, date of birth, and subject selection before finalizing.',
    ],
    timetableGuidance:
      'Timetables and release dates for NECO SSCE External are set solely by the National Examinations Council and published on neco.gov.ng. Confirmed changes or notices posted by Edutech Consult appear below with source links.',
    guidelines: [
      'Keep your printed photo card and valid identification available for every examination paper.',
      'Check your designated examination centre location at least one day before your first paper.',
      'Observe all examination hall regulations; mobile phones and unauthorized materials are prohibited.',
      'Never disclose your NECO token or personal login credentials to third parties.',
    ],
    faqs: [
      {
        question: 'How do I check NECO GCE results?',
        answer:
          'Go to https://results.neco.gov.ng, select SSCE External and your examination year, enter your official NECO token and registration number, and view your result slip.',
      },
      {
        question: 'Can I use NECO GCE alongside WAEC or NECO Internal for admission?',
        answer:
          'Yes, where your target institution accepts two O-Level sittings. Check the specific faculty requirements of your chosen university, polytechnic, or college of education.',
      },
    ],
    keywords: ['neco gce', 'ssce external', 'neco external', 'private candidate'],
  },
  {
    slug: 'jamb-utme',
    board: 'JAMB UTME',
    shortTitle: 'JAMB UTME',
    fullTitle: 'Joint Admissions and Matriculation Board — UTME & Direct Entry',
    category: 'JAMB Updates',
    summary:
      'Official guide to checking JAMB UTME results, accessing JAMB CAPS, uploading O-Level results, and verifying official JAMB announcements.',
    seoTitle: 'How to Check JAMB Results, CAPS Guide & UTME Updates',
    metaDescription:
      'Verified guide on how to check JAMB UTME results via SMS (55019/66019) or efacility.jamb.gov.ng, access CAPS, upload O-Level grades, and follow JAMB updates.',
    officialLinks: [
      {
        label: 'JAMB e-Facility Portal (CAPS)',
        url: 'https://efacility.jamb.gov.ng',
        description: 'Official JAMB candidate portal for UTME results, CAPS admission status, and O-Level verification.',
      },
      {
        label: 'JAMB Official Website',
        url: 'https://www.jamb.gov.ng',
        description: 'Official Joint Admissions and Matriculation Board bulletins, news, and policy notices.',
      },
    ],
    smsCheckInfo:
      'Send "UTMERESULT" as an SMS from the exact phone number registered with your JAMB profile to 55019 or 66019 (standard network SMS charges apply).',
    howToCheckSteps: [
      'To check by SMS, text "UTMERESULT" from your JAMB-registered phone number to 55019 or 66019.',
      'To check online or inspect CAPS, navigate directly to https://efacility.jamb.gov.ng and sign in with your own registered email and password.',
      'Never share your JAMB profile password, profile code, or email login with unverified third parties.',
      'Open "Check Admission Status" → "Access my CAPS" (switch your mobile browser to Desktop Site if tabs are hidden).',
      'Check "My O-Level" to confirm your WAEC, NECO, or NABTEB results have been properly uploaded by an accredited CBT centre.',
    ],
    registrationInfo: [
      'Candidates generate a profile code via official JAMB SMS channels using a valid NIN before completing UTME or Direct Entry registration at an accredited CBT centre.',
      'Verify that your name, date of birth, state of origin, and subject combination match your O-Level records and target institution requirements.',
      'Any change of institution/course or O-Level upload must be completed through JAMB’s official portal or accredited CBT centres.',
    ],
    timetableGuidance:
      'JAMB announces UTME examination windows, mock dates, and official result release notices directly via jamb.gov.ng and its official bulletin. We never fabricate upcoming JAMB dates—check below for verified updates published by our desk.',
    guidelines: [
      'Print your official UTME Examination Slip from JAMB’s portal once announced to verify your venue and time slot.',
      'Arrive at your assigned CBT centre ahead of your scheduled verification time.',
      'Keep your JAMB-registered SIM card active for receiving official SMS alerts and profile communications.',
      'Accept or reject admission offers strictly through your own JAMB CAPS dashboard or official SMS shortcodes.',
    ],
    faqs: [
      {
        question: 'How do I check my JAMB UTME result?',
        answer:
          'Send "UTMERESULT" via SMS from the phone line linked to your JAMB profile to 55019 or 66019, or sign in directly on https://efacility.jamb.gov.ng to view your dashboard.',
      },
      {
        question: 'Why does JAMB CAPS show "Admission in Progress" or "Not Admitted"?',
        answer:
          'Admission status updates as institutions upload and process lists in batches. Ensure your O-Level result is uploaded on CAPS and monitor your chosen school’s official admission portal.',
      },
      {
        question: 'Does Edutech Consult need my JAMB password or profile code?',
        answer:
          'No. Never submit your JAMB password, profile code, or email login on this website or to any unauthorized person.',
      },
      {
        question: 'Where can I confirm official JAMB examination updates?',
        answer:
          'Always verify major announcements, fee notices, and timelines on https://www.jamb.gov.ng and https://efacility.jamb.gov.ng.',
      },
    ],
    keywords: ['jamb', 'utme', 'caps', 'efacility', '55019', '66019', 'direct entry'],
  },
  {
    slug: 'nabteb',
    board: 'NABTEB',
    shortTitle: 'NABTEB',
    fullTitle: 'National Business and Technical Examinations Board (NBC / NTC)',
    category: 'NABTEB Updates',
    summary:
      'Verified result-checking guidance, registration notes, and official NABTEB portal links for NBC/NTC school and private candidates.',
    seoTitle: 'How to Check NABTEB Results & Latest Updates',
    metaDescription:
      'Official guide on how to check NABTEB NBC/NTC results safely on eworld.nabteb.gov.ng, view nabteb.gov.ng links, and read verified examination notices.',
    officialLinks: [
      {
        label: 'NABTEB eWorld Results Portal',
        url: 'https://eworld.nabteb.gov.ng',
        description: 'Official NABTEB portal for checking NBC, NTC, ANBC, and ANTC results.',
      },
      {
        label: 'NABTEB Official Website',
        url: 'https://nabteb.gov.ng',
        description: 'Official National Business and Technical Examinations Board website and announcements.',
      },
    ],
    howToCheckSteps: [
      'Open your browser and go directly to https://eworld.nabteb.gov.ng.',
      'Enter your 8-digit NABTEB Candidate Identification Number.',
      'Select your Examination Type (May/June or Nov/Dec) and your Examination Year.',
      'Enter your authorized Card Serial Number and PIN directly on the official NABTEB portal only.',
      'Click "Submit" to display your result, then print or save your slip for JAMB CAPS upload.',
    ],
    registrationInfo: [
      'NABTEB conducts NBC/NTC examinations for technical colleges and private candidates across approved May/June and Nov/Dec cycles.',
      'Verify your trade/subject combination and personal details carefully before registration closes.',
      'Obtain result-checking cards only through authorized channels referenced by NABTEB.',
    ],
    timetableGuidance:
      'Official NABTEB timetables and release announcements are issued exclusively via nabteb.gov.ng. Confirmed notices published by Edutech Consult appear below without speculation on unconfirmed dates.',
    guidelines: [
      'Carry your approved examination photo card and permitted practical/drawing instruments as specified by your centre.',
      'Verify that your candidate details match your NIN and JAMB records to avoid admission screening issues.',
      'Never submit your NABTEB scratch-card serial number or PIN to any third-party site.',
    ],
    faqs: [
      {
        question: 'Where do I check NABTEB results officially?',
        answer:
          'Check NABTEB results exclusively on https://eworld.nabteb.gov.ng using your candidate ID, exam type, exam year, and authorized result-checker details entered only on the official portal.',
      },
      {
        question: 'Are NABTEB results accepted by Nigerian universities and polytechnics?',
        answer:
          'Yes, NBC and NTC qualifications are recognized O-Level equivalents by many Nigerian universities, polytechnics, and colleges of education. Always verify subject requirements with your target institution.',
      },
    ],
    keywords: ['nabteb', 'nbc', 'ntc', 'eworld', 'technical'],
  },
  {
    slug: 'other-exams',
    board: 'Other',
    shortTitle: 'Other Examinations',
    fullTitle: 'Other Nigerian National, Advanced-Level & Professional Examinations',
    category: 'Other Examinations',
    summary:
      'General guidance and verified updates covering IJMB, JUPEB, teacher/nursing council notices, and other recognized Nigerian examinations.',
    seoTitle: 'Other Nigerian Examinations & Verified Result Notices',
    metaDescription:
      'Read verified announcements and safety guidelines for other recognized Nigerian examinations including IJMB, JUPEB, and council assessments.',
    officialLinks: [],
    howToCheckSteps: [
      'Always confirm the exact official website domain issued directly by the examination council, university board, or regulatory body.',
      'Look for official Nigerian government (.gov.ng) or accredited institutional (.edu.ng) domains and active HTTPS padlock security.',
      'Never follow shortened links or social media messages asking for your examination PIN, password, or bank card details.',
      'Download or print official result slips directly from the issuing body’s portal and keep copies for institutional screening.',
    ],
    registrationInfo: [
      'Registration procedures vary by examination body (such as IJMB, JUPEB, or professional council assessments).',
      'Always register directly through accredited centres, host universities, or official portals published by the issuing council.',
      'Confirm fees, closing dates, and eligibility requirements directly with the examination body before paying.',
    ],
    timetableGuidance:
      'Because each council and host institution sets its own calendar, no universal timetable applies here. Verify dates strictly through official issuing-body circulars and check below for verified announcements posted by Edutech Consult.',
    guidelines: [
      'Retain all official payment receipts, confirmation slips, and candidate numbers.',
      'Verify accreditation of any study centre before enrolling in advanced-level or remedial programmes.',
      'Be cautious of rumours on messaging apps; treat unverified reports cautiously until confirmed officially.',
    ],
    faqs: [
      {
        question: 'Why are no external portal links pre-listed in this section?',
        answer:
          'To protect candidates from outdated or incorrect links, individual examination updates published by our editors attach the verified official source link directly to each specific notice.',
      },
      {
        question: 'How can I tell if an examination notice is confirmed?',
        answer:
          'Every update in our Results Information Centre carries a clear badge distinguishing "Confirmed" announcements (sourced from official bodies) from "Unverified Report" items awaiting official confirmation.',
      },
    ],
    keywords: ['ijmb', 'jupeb', 'other', 'professional', 'nursing', 'trcn', 'council'],
  },
];

export function getExamBySlug(slug: string): ExamProfile | undefined {
  const normalized = slug.trim().toLowerCase();
  return EXAM_DIRECTORY.find((item) => item.slug === normalized);
}

export function isExamArticle(article: Article): boolean {
  return (
    Boolean(article.examBoard) ||
    EXAM_ARTICLE_CATEGORIES.includes(article.category)
  );
}

export function isExamArticleExpired(article: Article): boolean {
  return Boolean(article.expired);
}

export function articleMatchesExam(article: Article, exam: ExamProfile): boolean {
  if (article.examBoard) {
    return article.examBoard === exam.board;
  }

  // Fallback mapping for existing articles published before examBoard was added
  const text = `${article.title} ${article.excerpt} ${article.institution || ''} ${(article.tags || []).join(' ')}`.toLowerCase();

  if (exam.board === 'WAEC GCE') {
    return (
      article.category === 'GCE Updates' &&
      (text.includes('waec') || !text.includes('neco'))
    );
  }
  if (exam.board === 'NECO GCE') {
    return article.category === 'GCE Updates' && text.includes('neco');
  }
  if (exam.board === 'WAEC') {
    return (
      article.category === 'WAEC Updates' ||
      (text.includes('waec') && !text.includes('gce') && article.category !== 'GCE Updates')
    );
  }
  if (exam.board === 'NECO') {
    return (
      article.category === 'NECO Updates' ||
      (text.includes('neco') && !text.includes('gce') && article.category !== 'GCE Updates')
    );
  }
  if (exam.board === 'JAMB UTME') {
    return (
      article.category === 'JAMB Updates' ||
      text.includes('jamb') ||
      text.includes('utme') ||
      text.includes('caps')
    );
  }
  if (exam.board === 'NABTEB') {
    return article.category === 'NABTEB Updates' || text.includes('nabteb');
  }
  return article.category === 'Other Examinations';
}
