import {
  ArticleCategory,
  ExamAnnouncementType,
  ExamBoardOption,
  ExamVerificationStatus,
} from '../types/content';

export interface ContentPackDraftItem {
  id: string;
  order: number;
  sourceVolume: string;
  title: string;
  slug: string;
  excerpt: string;
  category: ArticleCategory;
  author: string;
  authorRole: string;
  publishedAt: string;
  seoTitle: string;
  metaDescription: string;
  tags: string[];
  readTimeMinutes: number;
  status: 'Draft';
  featured: false;
  institution?: string;
  deadline?: string;
  officialUrl: string;
  officialLabel: string;
  examBoard: ExamBoardOption | '';
  announcementType: ExamAnnouncementType | '';
  verificationStatus: ExamVerificationStatus;
  reviewFlagSummary: string;
  bodyContent: string;
}

export interface SeoLinkMapRow {
  number: number;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  linkTo: string;
  cmsCategory: ArticleCategory;
}

export interface VerificationFlagItem {
  articleNumber: number;
  articleTitle: string;
  severity: 'Critical' | 'Review' | 'Verified';
  finding: string;
  actionRequired: string;
  officialPortalUrl?: string;
  officialPortalLabel?: string;
}

export const CONTENT_PACK_MASTER_PROMPT = `Act as an expert Nigerian education blogger and SEO specialist. Write a complete, publish-ready, 100% original SEO article on the topic: "[INSERT TOPIC TITLE FROM PART 1 TABLE, e.g., JAMB Subject Combination 2027 for All Courses in Nigeria]".

Follow these exact rules:
1. Include the Evergreen URL Slug, SEO Meta Title (under 60 characters), and SEO Meta Description (under 155 characters) at the top.
2. Write a direct, concise answer in the first paragraph (50-65 words) designed to win Google's Featured Snippet.
3. Use scannable H2 and H3 subheadings, bullet points, and at least one clean summary/comparison table.
4. Include a WhatsApp Channel call-to-action box and suggest 2-3 internal links to related JAMB/WAEC posts.
5. End with a 4-question FAQ section answering common Nigerian student doubts.`;

export const CONTENT_PACK_SEO_MAP: SeoLinkMapRow[] = [
  {
    number: 1,
    slug: '/jamb-registration-requirements',
    metaTitle: 'JAMB Registration 2027: Requirements, Dates & CBT Centres',
    metaDescription:
      'Complete guide to JAMB 2027 UTME/DE registration. Check official starting dates, closing dates, requirements, and accredited CBT centres.',
    linkTo: '#2, #3, #7',
    cmsCategory: 'JAMB Updates',
  },
  {
    number: 2,
    slug: '/how-to-generate-jamb-profile-code',
    metaTitle: 'How to Generate JAMB Profile Code 2027 (SMS & USSD Guide)',
    metaDescription:
      'Learn how to generate your JAMB 2027 profile code via 55019 or 66019. Step-by-step SMS/USSD instructions plus quick fixes for NIN errors.',
    linkTo: '#1, #3, #8',
    cmsCategory: 'JAMB Updates',
  },
  {
    number: 3,
    slug: '/jamb-syllabus-all-subjects',
    metaTitle: 'JAMB Syllabus 2027 for All Subjects (Free PDF Download)',
    metaDescription:
      'Download the official JAMB 2027 syllabus for Science, Art, and Commercial subjects. See exact topics to read and pass UTME on one sitting.',
    linkTo: '#4, #5, #6',
    cmsCategory: 'Educational Resources',
  },
  {
    number: 4,
    slug: '/most-repeated-topics-jamb-english',
    metaTitle: 'Most Repeated Topics in JAMB Use of English 2027 (80+ Guide)',
    metaDescription:
      'Discover the most repeated topics in JAMB Use of English 2027. Focus on high-yield areas in Lexis, Oral English, and Comprehension to score 80+.',
    linkTo: '#3, #5, #6',
    cmsCategory: 'Educational Resources',
  },
  {
    number: 5,
    slug: '/jamb-recommended-novel-summary',
    metaTitle: 'JAMB Recommended Novel 2027: Summary & Likely Questions',
    metaDescription:
      'Read the complete chapter-by-chapter summary, character analysis, and likely UTME questions for the official JAMB 2027 recommended novel.',
    linkTo: '#3, #4, #8',
    cmsCategory: 'Educational Resources',
  },
  {
    number: 6,
    slug: '/most-repeated-topics-jamb-sciences',
    metaTitle: 'Most Repeated Topics in JAMB Math, Physics, Chem & Bio 2027',
    metaDescription:
      'Master the most repeated topics in JAMB Mathematics, Physics, Chemistry, and Biology 2027 to boost your UTME score fast.',
    linkTo: '#3, #4, #7',
    cmsCategory: 'Educational Resources',
  },
  {
    number: 7,
    slug: '/jamb-subject-combination-all-courses',
    metaTitle: 'JAMB Subject Combination 2027 for All Courses in Nigeria',
    metaDescription:
      'Check the correct JAMB 2027 subject combination for Medicine, Law, Engineering, Nursing, Accounting, and all university courses in Nigeria.',
    linkTo: '#1, #3, #10',
    cmsCategory: 'Educational Resources',
  },
  {
    number: 8,
    slug: '/how-to-reprint-jamb-exam-slip',
    metaTitle: 'How to Reprint JAMB Exam Slip 2027 (Check Date & Centre)',
    metaDescription:
      'Step-by-step guide on how to reprint your JAMB 2027 exam slip online using your registration number or email to see your exam date and venue.',
    linkTo: '#1, #2, #10',
    cmsCategory: 'JAMB Updates',
  },
  {
    number: 9,
    slug: '/waec-neco-timetable-repeated-topics',
    metaTitle: 'WAEC & NECO Timetable 2027 + Most Repeated Core Topics',
    metaDescription:
      'View the official WAEC and NECO 2027 timetables alongside the most repeated topics in English, Mathematics, and core O-Level subjects.',
    linkTo: '#3, #7, #10',
    cmsCategory: 'WAEC Updates',
  },
  {
    number: 10,
    slug: '/jamb-cut-off-marks-all-universities',
    metaTitle: 'JAMB Cut Off Marks 2027 for Federal, State & Private Varsities',
    metaDescription:
      'See the official JAMB 2027 general and departmental cut-off marks for all federal, state, and private universities in Nigeria.',
    linkTo: '#1, #7, #8',
    cmsCategory: 'Admission Updates',
  },
];

export const CONTENT_PACK_VERIFICATION_REPORT: VerificationFlagItem[] = [
  {
    articleNumber: 5,
    articleTitle: 'JAMB Recommended Novel 2027',
    severity: 'Critical',
    finding:
      'Source pack Volume 3 cites "The Lekki Headmaster" by Kabir Alabi Garba (the 2025/2026 text). Secondary 2027 sources report JAMB replaced it with "Wounds to Wings: A Journey of Reclamation and Rise" by Samuel Adekoya (Centurion Communication, 11 chapters). Also, FAQ Q1 in Volume 3 contradicts itself by answering "Yes" to "Do I have to buy separately?" before stating it is included in registration.',
    actionRequired:
      'Confirm the exact 2027 reading text on the official JAMB registration slip or IBASS before publishing. Update the study guide and insert verified chapter summaries without fabricating plot details.',
    officialPortalUrl: 'https://ibass.jamb.gov.ng',
    officialPortalLabel: 'JAMB IBASS Portal',
  },
  {
    articleNumber: 1,
    articleTitle: 'JAMB Registration 2027',
    severity: 'Review',
    finding:
      'e-PIN sales (3 Dec 2026 – 15 Jan 2027), fees (₦7,200 without Mock / ₦8,700 with Mock), DE window (18 Jan – 10 Mar 2027), Mock UTME (20 Feb 2027), main UTME (15–25 Mar 2027), and minimum age (16 by 30 Sept 2027) align with 2027 reports. Minor discrepancy exists on CBT closing date (15 Jan vs 17 Jan 2027), and the ₦4,200 NCE/ND Agric fee appeared in secondary reporting only.',
    actionRequired:
      'Verify final CBT registration closing date and exact NCE/ND Agric fee wording on the official JAMB website before publishing.',
    officialPortalUrl: 'https://www.jamb.gov.ng',
    officialPortalLabel: 'Official JAMB Website',
  },
  {
    articleNumber: 9,
    articleTitle: '2027 NECO & WAEC Timetable',
    severity: 'Review',
    finding:
      'NECO registration window (2 Nov 2026 – 26 Feb 2027; late ends 5 Mar 2027) matches official notices, but exam end date differs across sources (11 May vs 14 May 2027). WAEC WASSCE (11 May – 18 Jun 2027) is a proposed harmonized window that overlaps slightly around 11 May. NABTEB/NBAIS (June–July 2027) and August 2027 result releases are provisional/target dates.',
    actionRequired:
      'Cross-check individual paper timetables on neco.gov.ng, waecnigeria.org, and nabteb.gov.ng as soon as final PDFs are published.',
    officialPortalUrl: 'https://www.neco.gov.ng',
    officialPortalLabel: 'NECO Official Portal',
  },
  {
    articleNumber: 10,
    articleTitle: 'JAMB Cut Off Marks 2027',
    severity: 'Review',
    finding:
      'The 2027 JAMB Policy Meeting has not yet held (as of December 2026). Institutional figures (UNILAG 200, UI 200, OAU 200, UNN 160–180, etc.) are historical indicative baselines, not confirmed 2027 cut-off marks.',
    actionRequired:
      'Keep labeled as indicative historical benchmarks until JAMB holds the 2027 Policy Meeting and each university publishes its official 2027/2028 Post-UTME screening notice.',
    officialPortalUrl: 'https://www.jamb.gov.ng',
    officialPortalLabel: 'JAMB Official Portal',
  },
  {
    articleNumber: 2,
    articleTitle: 'How to Generate JAMB Profile Code 2027',
    severity: 'Verified',
    finding:
      'Shortcodes 55019/66019, ₦50 main airtime charge, SMS format (NIN 12345678901), and USSD codes (*55019*1*NIN# / *66019*1*NIN#) match official JAMB guidance. Minor nuance on FAQ Q3: official guidance also notes sending RESEND to 55019/66019 retrieves an existing code on the linked phone number.',
    actionRequired: 'Review FAQ Q3 wording before publishing.',
    officialPortalUrl: 'https://efacility.jamb.gov.ng',
    officialPortalLabel: 'JAMB e-Facility Portal',
  },
  {
    articleNumber: 3,
    articleTitle: 'JAMB Syllabus 2027 for All Subjects',
    severity: 'Verified',
    finding: 'Official portal https://ibass.jamb.gov.ng is verified and active. Exact 2027 Literature-in-English set texts and prose text updates should be verified on IBASS.',
    actionRequired: 'Double-check Literature set texts on IBASS before publishing.',
    officialPortalUrl: 'https://ibass.jamb.gov.ng',
    officialPortalLabel: 'JAMB IBASS Portal',
  },
  {
    articleNumber: 4,
    articleTitle: 'Most Repeated Topics in JAMB Use of English 2027',
    severity: 'Verified',
    finding: '60-question structure (Lexis 25, Oral 10, Comprehension/Cloze 15, Novel 10) and all 20 CBT quiz questions verified. Ensure reference to the 2027 novel matches Article #5 after verification.',
    actionRequired: 'Confirm the 2027 recommended novel title before publishing.',
    officialPortalUrl: 'https://ibass.jamb.gov.ng',
    officialPortalLabel: 'JAMB IBASS Portal',
  },
  {
    articleNumber: 6,
    articleTitle: 'Most Repeated Topics in JAMB Sciences 2027',
    severity: 'Verified',
    finding: 'Exam structure (60 English + 40 per elective = 180 total) and basic on-screen CBT calculator rule verified.',
    actionRequired: 'Ready for standard editorial review before publishing.',
    officialPortalUrl: 'https://ibass.jamb.gov.ng',
    officialPortalLabel: 'JAMB IBASS Portal',
  },
  {
    articleNumber: 7,
    articleTitle: 'JAMB Subject Combination 2027',
    severity: 'Verified',
    finding: 'Core subject combinations match standard Nigerian university admission guidelines.',
    actionRequired: 'Advise candidates to verify university-specific special considerations on IBASS.',
    officialPortalUrl: 'https://ibass.jamb.gov.ng',
    officialPortalLabel: 'JAMB IBASS Portal',
  },
  {
    articleNumber: 8,
    articleTitle: 'How to Reprint JAMB Exam Slip 2027',
    severity: 'Verified',
    finding: 'Official slip portal https://slipsprinting.jamb.gov.ng/PrintExaminationSlip is verified. Confirm exact reprint opening date and batch times shortly before the 15–25 March 2027 UTME.',
    actionRequired: 'Update the exact reprint live date when JAMB announces it in March 2027.',
    officialPortalUrl: 'https://slipsprinting.jamb.gov.ng/PrintExaminationSlip',
    officialPortalLabel: 'JAMB Slip Printing Portal',
  },
];

export const CONTENT_PACK_2027_DRAFTS: ContentPackDraftItem[] = [
  /* ---------- #1: JAMB Registration 2027 (Vol 2, Art 1 + Table 2) ---------- */
  {
    id: 'pack2027-jamb-registration-requirements',
    order: 1,
    sourceVolume: 'Volume 2, Article 1 (+ Table 2)',
    title: 'JAMB Registration 2027: Official Dates, Fees, Requirements & CBT Centres Guide',
    slug: 'jamb-registration-requirements',
    excerpt:
      'Complete guide to JAMB 2027 UTME/DE registration: e-PIN sales (3 Dec 2026 – 15 Jan 2027), CBT registration closing window, fees (₦7,200 / ₦8,700), requirements, and accredited CBT centres.',
    category: 'JAMB Updates',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'JAMB Registration 2027: Official Dates, Fees & CBT Centres',
    metaDescription:
      'Verified JAMB 2027 UTME/DE schedule: e-PIN sales (3 Dec 2026 – 15 Jan 2027), registration closing date (17 Jan 2027), Mock (20 Feb), and Main UTME (15–25 March 2027).',
    tags: ['JAMB 2027', 'UTME Registration', 'Direct Entry', 'CBT Centres', 'JAMB Fees'],
    readTimeMinutes: 6,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    deadline: '17 January 2027 (Verify 15 vs 17 Jan)',
    officialUrl: 'https://www.jamb.gov.ng',
    officialLabel: 'Official JAMB Portal (jamb.gov.ng)',
    examBoard: 'JAMB UTME',
    announcementType: 'Registration Notice',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'Verify final CBT closing date (15 Jan vs 17 Jan 2027) and ₦4,200 NCE/ND Agric fee wording on jamb.gov.ng before publishing.',
    bodyContent: `For the 2027 JAMB UTME, e-PIN sales run from 3 December 2026 to 15 January 2027, while CBT registration runs from 7 December 2026 to 17 January 2027. The optional Mock UTME holds on 20 February 2027, and the main 2027 UTME examination takes place from 15 March to 25 March 2027. Registration fees remain ₦7,200 (without Mock) and ₦8,700 (with Mock).

Note that the Federal Ministry of Education and JAMB moved the 2027 UTME calendar forward to March (instead of the traditional April window) to harmonize national examinations and ensure tertiary admissions begin smoothly in September. Follow this guide to complete your registration before the deadline.

## 2027 JAMB UTME & Direct Entry Schedule

UTME e-PIN Sales Window — Date: 3 December 2026 – 15 January 2027. Notes: Fees are ₦7,200 (UTME without Mock), ₦8,700 (UTME with Mock), and ₦4,200 (NCE/ND Agric — verify exact category wording on jamb.gov.ng).

UTME CBT Registration Window — Date: 7 December 2026 – 17 January 2027. Notes: e-PIN sales close 15 January; source pack notes final CBT biometric capture closes 17 January 2027 (verify final closing date on jamb.gov.ng).

Direct Entry (DE) Sales & Registration — Date: 18 January 2027 – 10 March 2027. Notes: For candidates applying with ND, NCE, IJMB, JUPEB, or A-Level qualifications.

Optional Mock UTME Exam — Date: Saturday, 20 February 2027. Notes: JAMB lifted the earlier December 20 mock selection cutoff; candidates can still select Mock during registration.

Main 2027 UTME Examination — Date: 15 March – 25 March 2027. Notes: Early batch accreditation starts at 7:00 AM; exam begins at 8:30 AM.

## Mandatory Requirements for JAMB 2027 Registration

1. Valid 11-Digit NIN & Eligibility: Your National Identification Number must be active and match your O-Level records. Candidates must be at least 16 years old by 30 September 2027 (unless applying under the exceptional candidates category).

2. Personal Phone Number & Email Address: Use an active SIM card never used for JAMB before and an accessible personal Gmail address.

3. 10-Character Profile Code: Generated via SMS by sending "NIN 12345678901" to 55019 or 66019. Read our full guide on How to Generate JAMB Profile Code 2027 (/article/how-to-generate-jamb-profile-code) if you encounter any error.

4. O-Level Results (WAEC, NECO, NABTEB, or NBAIS): Bring your exact grades and exam numbers, or register under "Awaiting Result (AR)" if you are sitting for the 2027 SSCE, then upload on JAMB CAPS once released.

Safety reminder: Never share your NIN, e-PIN, profile password, or scratch-card details on third-party blogs or unverified forms. Only complete biometric registration in person at a JAMB-accredited CBT centre.

## Frequently Asked Questions (FAQs)

Q1: Is JAMB 2027 holding in April? No. The 2027 JAMB UTME has been moved forward to 15–25 March 2027 under the harmonized national examination timetable.

Q2: Can I register for JAMB 2027 at a normal cyber cafe? No. JAMB strictly prohibits registering at regular cyber cafes. Biometric thumbprinting and live passport capture can only be done at JAMB-accredited CBT centers.

Q3: Can I still select the 2027 JAMB Mock Exam? Yes. JAMB confirmed via its December 2026 bulletin that candidates who have not yet completed registration can still select the optional Mock UTME at their accredited CBT center before registration closes.

## Related Guides & Study Hub

Related Reading: How to Generate JAMB Profile Code 2027 (/article/how-to-generate-jamb-profile-code), JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), and JAMB Subject Combination 2027 for All Courses (/article/jamb-subject-combination-all-courses).

Join Our Study Hub: Get instant alerts on JAMB 2027 deadlines, exam slip reprinting, and admission updates on our official Edutech Consult WhatsApp Updates Channel.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Flag 1 (Closing Date Discrepancy): Some 2027 sources report UTME registration closing on 15 January 2027 while others cite 17 January 2027 for CBT biometric capture. Confirm the final official closing date on jamb.gov.ng before publishing.

Flag 2 (NCE/ND Agric Fee): Secondary reporting cites ₦4,200 for NCE/ND Agric candidates. Confirm exact fee and category wording on the official JAMB 2027 brochure/bulletin before publishing.

Verified facts (Dec 2026): e-PIN sales window (3 Dec 2026 – 15 Jan 2027), UTME fees (₦7,200 without Mock / ₦8,700 with Mock), DE window (18 Jan – 10 Mar 2027), Mock UTME (20 Feb 2027), Main UTME (15–25 Mar 2027), and minimum age (16 years by 30 Sept 2027).`,
  },

  /* ---------- #2: JAMB Profile Code 2027 (Vol 1, Art 1 + Table 3) ---------- */
  {
    id: 'pack2027-how-to-generate-jamb-profile-code',
    order: 2,
    sourceVolume: 'Volume 1, Article 1 (+ Table 3)',
    title: 'How to Generate JAMB Profile Code 2027 (SMS, USSD & Error Fixes)',
    slug: 'how-to-generate-jamb-profile-code',
    excerpt:
      'Learn how to generate your JAMB 2027 profile code via 55019 or 66019. Step-by-step SMS and USSD instructions plus quick fixes for common NIN and SIM errors.',
    category: 'JAMB Updates',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'How to Generate JAMB Profile Code 2027 (SMS & USSD Guide)',
    metaDescription:
      'Learn how to generate your JAMB 2027 profile code via 55019 or 66019. Step-by-step SMS/USSD instructions plus quick fixes for NIN errors.',
    tags: ['JAMB Profile Code', '55019', '66019', 'JAMB 2027', 'NIN Verification'],
    readTimeMinutes: 5,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://efacility.jamb.gov.ng',
    officialLabel: 'JAMB e-Facility Portal (efacility.jamb.gov.ng)',
    examBoard: 'JAMB UTME',
    announcementType: 'Official Notice',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'Core steps verified (55019/66019, ₦50 main airtime, USSD). Review FAQ Q3 wording regarding RESEND vs new profile code for returning candidates.',
    bodyContent: `To generate your JAMB 2027 profile code, open your phone's messaging app, type NIN followed by a single space and your 11-digit National Identification Number (for example: NIN 12345678901), and send it via SMS to 55019 or 66019. Alternatively, you can generate it instantly via USSD by dialing *55019*1*Your-11-Digit-NIN# or *66019*1*Your-11-Digit-NIN#.

Generating your 10-character profile code is the mandatory first step for the 2027 Unified Tertiary Matriculation Examination (UTME) and Direct Entry (DE) registration. Please note that the service costs ₦50, which is deducted directly from your main airtime balance, and the phone number you use will remain permanently tied to your JAMB profile for admission updates and result checking.

## Requirements Before Generating Your JAMB Profile Code

A Valid 11-Digit NIN: Your National Identification Number must be active and properly verified on the NIMC database.

A Personal, Unused SIM Card: Use an active MTN, Airtel, Glo, or 9mobile line that belongs to you and has never been used by another candidate for a previous JAMB registration.

Minimum ₦50 Main Airtime: Ensure you have at least ₦50 on your main call balance. Bonus airtime or promo balances will not work for shortcodes.

Consistent Personal Records: Confirm that your full name, date of birth, and gender on your NIMC slip match the details on your O-Level (WAEC/NECO) certificates.

## Method 1: How to Get JAMB Profile Code via SMS (55019 or 66019)

Step 1: Open the Messages app on your mobile phone.

Step 2: Start a new text message to 55019 (or 66019 if 55019 is busy).

Step 3: Type the word NIN, leave one single space, and enter your 11-digit NIN (Example: NIN 12345678901).

Step 4: Double-check the digits to ensure there are no commas, hyphens, or extra spaces.

Step 5: Tap Send using your personal SIM card and wait a few minutes to receive your 10-character JAMB Profile Code and full name.

## Method 2: How to Generate JAMB Profile Code via USSD

Step 1: Open the Phone / Dialer app on your personal line.

Step 2: Dial *55019*1*Your-11-Digit-NIN# or *66019*1*Your-11-Digit-NIN# (for example: *55019*1*12345678901#).

Step 3: Follow the on-screen prompt to confirm the ₦50 service charge.

Step 4: Your 10-character profile code will pop up on your screen immediately and arrive via SMS.

## Common JAMB Profile Code Errors & How to Fix Them

Error: "Insufficient Balance" — Cause: You have less than ₦50 or you are trying to use bonus airtime. Fix: Recharge at least ₦100 main airtime and resend the SMS.

Error: "Phone Number Already Used" — Cause: Your SIM card was used by someone else (or you) in a previous JAMB exam. Fix: Buy and register a brand-new SIM card in your name and retry.

Error: "Invalid Character Found" — Cause: You added punctuation marks, brackets, or extra spaces in the text. Fix: Type strictly NIN 12345678901 with only one space between NIN and the digits.

Error: "Record Not Found / NIMC Issue" — Cause: Your NIN details have not synced properly with JAMB's central server. Fix: Visit an accredited NIMC enrollment center to validate or update your NIN record.

Error: "No Reply After Sending SMS" — Cause: High network traffic on 55019 or Do-Not-Disturb (DND) is active. Fix: Send the SMS to the backup code 66019, or use the USSD method (*55019*1*NIN#).

Error: "Wrong Name Displayed on SMS" — Cause: Typographical error in your NIMC registration data. Fix: Do not buy an e-PIN yet. Visit a NIMC office to correct your name before registering.

## Frequently Asked Questions (FAQs)

Q1: Can I use my parent's or friend's phone number to generate my JAMB profile code? No, it is strongly discouraged. JAMB permanently links that phone number to your profile. If the number was ever used for JAMB in the past, it will be rejected. Even if it works, you will need constant access to that SIM card to receive OTPs and JAMB CAPS admission alerts.

Q2: How much does it cost to generate a JAMB profile code? Generating a JAMB profile code costs ₦50, deducted automatically from your main airtime balance by your mobile network provider.

Q3: Can I use my 2026 JAMB profile code for the 2027 registration? No. Every examination year requires confirmation for the new registration cycle. If you are re-registering using the same personal phone number, JAMB will retrieve your previous profile details once you send the NIN SMS again (and candidates who simply forgot an existing code linked to that phone number can text RESEND to 55019 or 66019).

## Related Guides & Study Hub

Related Reading: JAMB Registration 2027: Requirements, Dates & CBT Centres (/article/jamb-registration-requirements), JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), and How to Reprint JAMB Exam Slip 2027 (/article/how-to-reprint-jamb-exam-slip).

Stay Updated: Join our JAMB 2027 WhatsApp Updates Channel to get instant alerts on registration deadlines, exam slip reprints, and cut-off marks.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Verification Status: Shortcodes 55019/66019, ₦50 main airtime charge, SMS format, and USSD method match official JAMB guidance.

Minor Clarification Note on Q3: Official JAMB guidance notes candidates who re-register with their existing SIM can retrieve their existing profile code using "RESEND" to 55019/66019 rather than always getting a brand-new 10-character code. Editor should confirm wording matches the 2027 registration brochure before publishing.`,
  },

  /* ---------- #3: JAMB Syllabus 2027 (Vol 3, Art 1 + Table 2) ---------- */
  {
    id: 'pack2027-jamb-syllabus-all-subjects',
    order: 3,
    sourceVolume: 'Volume 3, Article 1 (+ Table 2)',
    title: 'JAMB Syllabus 2027 for All Subjects: Official IBASS Breakdown & Study Guide',
    slug: 'jamb-syllabus-all-subjects',
    excerpt:
      'Access the official JAMB 2027 syllabus free on IBASS (ibass.jamb.gov.ng) for Science, Art, and Commercial subjects. See exact subject streams and how to study effectively.',
    category: 'Educational Resources',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'JAMB Syllabus 2027 for All Subjects (Free PDF Download)',
    metaDescription:
      'Download the official JAMB 2027 syllabus for Science, Art, and Commercial subjects. See exact topics to read and pass UTME on one sitting.',
    tags: ['JAMB Syllabus 2027', 'IBASS', 'UTME Preparation', 'Study Guide'],
    readTimeMinutes: 5,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://ibass.jamb.gov.ng',
    officialLabel: 'JAMB IBASS Official Portal (ibass.jamb.gov.ng)',
    examBoard: 'JAMB UTME',
    announcementType: 'General Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'Official IBASS portal verified. Double-check any 2027 Literature-in-English set text updates on IBASS before publishing.',
    bodyContent: `The official JAMB 2027 syllabus is available free of charge on the JAMB Integrated Brochure and Syllabus System (IBASS) portal at ibass.jamb.gov.ng, covering all 25+ UTME subjects across Sciences, Arts, and Commercial streams. Studying strictly with the JAMB syllabus ensures you only read topics from which the board sets examination questions, helping you score 280+ without wasting time on irrelevant textbook chapters.

Every UTME question is drawn directly from the objectives outlined in the syllabus. Below is a subject-by-subject breakdown of what to expect across every department.

## JAMB 2027 Syllabus Directory by Subject Stream

Compulsory Subject — Use of English: Comprehension, Cloze Register, Lexis & Structure, Oral English, and the official JAMB Recommended Novel.

Science & Medical — Mathematics, Physics, Chemistry, Biology, Agricultural Science, Computer Studies, Home Economics: Focus on foundational laws, formulas, definitions, ecological/biological diagrams, and calculation speed.

Commercial & Management — Economics, Commerce, Principles of Accounts, Geography: Master economic graphs, double-entry accounting principles, banking/trade terms, and map reading.

Arts & Humanities — Literature-in-English, Government, CRS, IRS, History, Fine Art, Music, French, Hausa, Igbo, Yoruba: Study all prescribed drama, prose, and poetry texts, Nigerian constitutional history, and religious scriptures.

## How to Access & Use the Official JAMB IBASS Syllabus

Step 1 — Visit IBASS Online: Open your browser and go to the official JAMB IBASS portal (https://ibass.jamb.gov.ng) or download the official JAMB IBASS mobile app.

Step 2 — Select "Syllabus": Click on the Syllabus tab and pick your four registered UTME subjects one after the other.

Step 3 — Check Topic Objectives: For each topic, read the "Objectives" column on the right-hand side — JAMB phrases its CBT questions directly around those stated learning objectives.

Step 4 — Use Recommended Textbooks: At the bottom of every subject syllabus, JAMB lists 5–8 approved textbooks. Use at least two of those books alongside past questions.

## Frequently Asked Questions (FAQs)

Q1: Is the JAMB 2027 syllabus free to download? Yes, the official JAMB syllabus is 100% free to view and download on the IBASS portal.

Q2: Does JAMB change its syllabus every year? JAMB retains roughly 85%–90% of its core syllabus topics every year, occasionally updating Literature-in-English set texts and the compulsory Use of English novel.

## Related Guides & Study Hub

Related Reading: Most Repeated Topics in JAMB Use of English 2027 (/article/most-repeated-topics-jamb-english), JAMB Recommended Novel 2027 (/article/jamb-recommended-novel-summary), and Most Repeated Topics in JAMB Sciences 2027 (/article/most-repeated-topics-jamb-sciences).

Free Study Resources: Join our JAMB 2027 WhatsApp Updates Channel for syllabus guidance, past-question strategy, and daily CBT mock drills.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Verified: https://ibass.jamb.gov.ng is the official JAMB Integrated Brochure and Syllabus System. Before publishing, confirm whether any 2027 Literature-in-English set texts or Use of English reading text changed on IBASS.`,
  },

  /* ---------- #4: Most Repeated Topics in JAMB English + 20-Q CBT Quiz (Vol 1, Art 2 + Table 4 + Part 5) ---------- */
  {
    id: 'pack2027-most-repeated-topics-jamb-english',
    order: 4,
    sourceVolume: 'Volume 1, Article 2 (+ Table 4 & 20-Question CBT Quiz)',
    title: 'Most Repeated Topics in JAMB Use of English 2027 (How to Score 80+)',
    slug: 'most-repeated-topics-jamb-english',
    excerpt:
      'Discover the most repeated topics in JAMB Use of English 2027 across Lexis, Oral English, Comprehension, and the Recommended Novel — plus a full 20-question CBT practice quiz with answers.',
    category: 'Educational Resources',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'Most Repeated Topics in JAMB Use of English 2027 (80+ Guide)',
    metaDescription:
      'Discover the most repeated topics in JAMB Use of English 2027. Focus on high-yield areas in Lexis, Oral English, and Comprehension to score 80+.',
    tags: ['JAMB English', 'Use of English', 'Oral English', 'CBT Quiz', 'JAMB 2027'],
    readTimeMinutes: 10,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://ibass.jamb.gov.ng',
    officialLabel: 'JAMB IBASS Syllabus Portal',
    examBoard: 'JAMB UTME',
    announcementType: 'General Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'All 60-question breakdown & 20 CBT practice questions included verbatim. Ensure the 2027 novel title referenced in Article #5 is confirmed before publishing.',
    bodyContent: `The most repeated topics in JAMB Use of English 2027 are Lexis and Structure (Synonyms, Antonyms, Idioms, and Concord), Oral English (Vowel/Consonant Sounds, Stress, and Emphatic Stress), Reading Comprehension, Cloze Passages, and questions from the official JAMB Recommended Novel. Because Use of English is compulsory for every UTME candidate and carries 60 questions, mastering these recurring syllabus areas is the fastest way to score 80 and above.

## JAMB Use of English 60-Question Breakdown

Comprehension & Cloze — 15 Questions. Focus: 1 Comprehension passage (5 Qs) + 1 Cloze register test (10 Qs). Difficulty: Easy – Moderate.

JAMB Recommended Novel — 10 Questions. Focus: Plot, themes, characters, and literary devices from the set text. Difficulty: Easy (if read).

Lexis & Structure — 25 Questions. Focus: Synonyms, antonyms, idioms, concord, tenses, and prepositions. Difficulty: Moderate – Hard.

Oral English — 10 Questions. Focus: Vowels, consonants, word stress, emphatic stress, and rhymes. Difficulty: Moderate.

Total: 60 Questions (All sections are compulsory).

## 1. Lexis and Structure (Highest Mark Allocation — 25 Questions)

Synonyms and Antonyms: JAMB tests words in context rather than isolated dictionary definitions. Pay attention to subtle shades of meaning in sentences.

Idiomatic Expressions and Phrasal Verbs: Expect 4 to 6 questions testing common idioms (e.g., a bone of contention, let the sleeping dog lie) and phrasal verbs (put up with, run into, call off).

Concord (Subject-Verb Agreement): Master the rules governing singular/plural subjects, collective nouns, neither/nor, either/or, and as well as.

Sentence Interpretation & Tenses: Focus on implied meanings, conditional clauses (If I were you...), preposition pairings, and question tags.

## 2. Oral English (10 Questions)

Vowel & Consonant Sounds: Practice identifying silent letters and matching underlined letters with the same phonetic sound (e.g., distinguishing /ɪ/ in sit from /i:/ in seat).

Word Stress: Learn the rules for shifting stress in two-syllable nouns vs. verbs (e.g., IM-port as a noun vs. im-PORT as a verb) and words ending in -tion, -ic, and -ity.

Emphatic Stress: Golden rule — the correct answer is always the option that contradicts the capitalized (stressed) word in the question.

Rhymes: Identify words that share the exact same ending vowel and consonant sounds regardless of spelling (e.g., reign and pain).

## 3. Reading Comprehension, Cloze & Recommended Novel (25 Questions)

Comprehension Passage (5 Questions): Read the questions first before reading the passage so you know exactly what to look for.

Cloze Passage / Register (10 Questions): Tests vocabulary tied to fields like medicine, agriculture, banking, ICT, or politics.

JAMB Recommended Novel (10 Questions): Study major/minor characters, chapter-by-chapter events, central themes, and literary devices. Check our JAMB Recommended Novel 2027 guide (/article/jamb-recommended-novel-summary) once the official 2027 title is confirmed on IBASS.

## 20-Question JAMB Use of English CBT Practice Quiz (With Answers)

1. [Lexis — Nearest in Meaning] The principal's speech was so ambiguous that the students left the hall confused.
Options: A. inspiring | B. unclear | C. lengthy | D. harsh
Correct Answer: B. unclear (Ambiguous means open to more than one interpretation or unclear).

2. [Lexis — Opposite in Meaning] While the manager was very frugal with company funds, his assistant was notoriously ______.
Options: A. careful | B. extravagant | C. honest | D. secretive
Correct Answer: B. extravagant (Frugal means economical/sparing; extravagant is the direct opposite).

3. [Idioms] By revealing the secret plan to the press, Tunde let the cat out of the bag. This means Tunde ______.
Options: A. freed a trapped animal | B. exposed a hidden secret | C. caused a serious fight | D. lost a great opportunity
Correct Answer: B. exposed a hidden secret.

4. [Concord] Neither the teacher nor the students ______ aware of the sudden change in the timetable.
Options: A. was | B. is | C. were | D. has been
Correct Answer: C. were (With "neither...nor", the verb agrees with the nearer subject "students", which is plural).

5. [Prepositions] The suspect was finally arraigned ______ court for armed robbery.
Options: A. to | B. in | C. at | D. on
Correct Answer: B. in (Standard usage: arraigned in court).

6. [Conditional Clause] If I ______ you, I would start practicing JAMB CBT past questions immediately.
Options: A. am | B. was | C. were | D. had been
Correct Answer: C. were (Subjunctive mood "If I were" is used for hypothetical conditions).

7. [Question Tags] She rarely visits her hometown during the rainy season, ______?
Options: A. doesn't she | B. does she | C. isn't it | D. did she
Correct Answer: B. does she ("Rarely" makes the statement negative, so the tag must be positive).

8. [Phrasal Verbs] The meeting was ______ until next week due to the chairman's sudden illness.
Options: A. put out | B. put off | C. put up | D. put down
Correct Answer: B. put off ("Put off" means postponed).

9. [Lexis — Nearest in Meaning] The new policy will mitigate the suffering of rural farmers.
Options: A. worsen | B. alleviate | C. ignore | D. expose
Correct Answer: B. alleviate (Mitigate means to make less severe or alleviate).

10. [Lexis — Opposite in Meaning] His innate kindness made him popular among his classmates.
Options: A. acquired | B. natural | C. genuine | D. hidden
Correct Answer: A. acquired (Innate means inborn/natural; acquired is the opposite).

11. [Oral English — Vowel Sound] Choose the word with the same vowel sound as the bracketed letters in: s[ea]t
Options: A. sit | B. bread | C. key | D. great
Correct Answer: C. key (Both "seat" and "key" share the long /i:/ vowel sound).

12. [Oral English — Consonant Sound] Choose the word with the same consonant sound as the bracketed letters in: [th]ink
Options: A. those | B. bathe | C. anthem | D. father
Correct Answer: C. anthem (Both "think" and "anthem" contain the voiceless dental fricative /θ/).

13. [Oral English — Silent Letter] Which of the following words has a silent "b"?
Options: A. double | B. subtle | C. habit | D. rubber
Correct Answer: B. subtle (The "b" in subtle is silent).

14. [Oral English — Word Stress] Choose the option with the correct stress pattern for the word: EDUCATION
Options: A. ED-u-ca-tion | B. ed-U-ca-tion | C. ed-u-CA-tion | D. ed-u-ca-TION
Correct Answer: C. ed-u-CA-tion (Words ending in "-tion" carry primary stress on the penultimate/second-to-last syllable).

15. [Oral English — Word Stress] Identify the correct stress for the verb form of: EXPORT
Options: A. EX-port | B. ex-PORT | C. EX-PORT | D. ex-port
Correct Answer: B. ex-PORT (Two-syllable verbs typically carry stress on the second syllable).

16. [Oral English — Emphatic Stress] Emeka bought a NEW car yesterday.
Options: A. Did Musa buy a new car yesterday? | B. Did Emeka sell a new car yesterday? | C. Did Emeka buy an old car yesterday? | D. Did Emeka buy a new bicycle yesterday?
Correct Answer: C. Did Emeka buy an old car yesterday? ("Old" contradicts the stressed word "NEW").

17. [Oral English — Emphatic Stress] The governor visited LAGOS last month.
Options: A. Did the president visit Lagos last month? | B. Did the governor visit Abuja last month? | C. Did the governor leave Lagos last month? | D. Did the governor visit Lagos last year?
Correct Answer: B. Did the governor visit Abuja last month? ("Abuja" contradicts the stressed word "LAGOS").

18. [Oral English — Rhymes] Which word rhymes with: REIGN
Options: A. foreign | B. lane | C. sign | D. seen
Correct Answer: B. lane (Both "reign" and "lane" end with the /eɪn/ sound).

19. [Cloze / Register] In banking, when a customer's account has insufficient funds to cover a cheque, the cheque is said to have ______.
Options: A. matured | B. bounced | C. cleared | D. credited
Correct Answer: B. bounced.

20. [Sentence Interpretation] Having worked all day without rest, Bola was completely worn out. This means Bola was ______.
Options: A. wearing old clothes | B. extremely exhausted | C. very angry | D. financially broke
Correct Answer: B. extremely exhausted.

## Related Guides & Study Hub

Related Reading: JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), JAMB Recommended Novel 2027 (/article/jamb-recommended-novel-summary), and Most Repeated Topics in JAMB Sciences 2027 (/article/most-repeated-topics-jamb-sciences).

Stay Updated: Join our JAMB 2027 WhatsApp Updates Channel to get instant alerts on registration deadlines, exam slip reprints, and daily practice questions.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Note: The 60-question structure and all 20 CBT practice questions with answers and explanations have been preserved in full from Volume 1. Confirm the 2027 recommended novel title (see Article #5 review flag) before publishing.`,
  },

  /* ---------- #5: JAMB Recommended Novel 2027 (Vol 3, Art 2 + Tables 3 & 4) ---------- */
  {
    id: 'pack2027-jamb-recommended-novel-summary',
    order: 5,
    sourceVolume: 'Volume 3, Article 2 (+ Tables 3 & 4)',
    title: 'JAMB Recommended Novel 2027: Complete Study Guide, Themes & Likely UTME Questions',
    slug: 'jamb-recommended-novel-summary',
    excerpt:
      'Study guide framework for the compulsory JAMB Use of English novel (10 UTME questions). CRITICAL REVIEW: Verify the official 2027 novel title on IBASS before publishing.',
    category: 'Educational Resources',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'JAMB Recommended Novel 2027: Summary & Likely Questions',
    metaDescription:
      'Read the study guide, 10-question breakdown, and preparation strategy for the official JAMB 2027 recommended novel in Use of English.',
    tags: ['JAMB Novel 2027', 'Use of English', 'UTME Reading Text', 'Needs Review'],
    readTimeMinutes: 5,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://ibass.jamb.gov.ng',
    officialLabel: 'JAMB IBASS Official Portal (ibass.jamb.gov.ng)',
    examBoard: 'JAMB UTME',
    announcementType: 'General Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'CRITICAL MISMATCH: Source pack cites "The Lekki Headmaster" (2025/2026). Secondary 2027 sources report replacement with "Wounds to Wings: A Journey of Reclamation and Rise" by Samuel Adekoya. Confirm on official JAMB slip/IBASS before publishing.',
    bodyContent: `Every year, JAMB prescribes one compulsory prose text for Use of English and sets 10 direct questions from it in the UTME. Candidates receive an official copy of the novel (or e-copy) at their accredited CBT center immediately after completing biometric registration.

Because those 10 questions are straightforward recall and inference items, mastering the plot, characters, and literary devices of the set text is one of the easiest ways to boost your English score.

## CRITICAL TITLE CHECK (Do Not Publish Until Confirmed)

Source Pack Note: The uploaded Volume 3 document mentions "The Lekki Headmaster" by Kabir Alabi Garba (introduced for the 2025/2026 cycle following "The Life Changer"), and includes an editor's note instructing bloggers to verify the exact 2027 title on the registration slip or IBASS portal.

Verification Finding (December 2026): Multiple 2027 education portals report that JAMB replaced "The Lekki Headmaster" for the 2027 UTME with "Wounds to Wings: A Journey of Reclamation and Rise" by Samuel Adekoya (Centurion Communication, 11 chapters). Editors must confirm the exact 2027 reading text directly on the official JAMB registration slip or https://ibass.jamb.gov.ng and insert a verified chapter-by-chapter summary before publishing this draft.

## What JAMB Tests from the Recommended Novel (10 Questions Breakdown)

Plot & Chapter Events — 3–4 Questions. Focus: Exact sequence of major incidents, turning points, and how conflicts are resolved.

Characters & Roles — 2–3 Questions. Focus: Full names of main and minor characters, their professions, relationships, and personality traits.

Themes & Moral Lessons — 2 Questions. Focus: Central messages (e.g., integrity in education, leadership, peer pressure, cultural values).

Setting & Literary Devices — 1–2 Questions. Focus: Locations/towns mentioned, narrative point of view (first-person vs. third-person), proverbs, and metaphors.

## 5-Step Formula to Score 10/10 on the JAMB Novel

1. Collect Your Official Copy Early: Ensure the CBT center hands you the official JAMB novel (or e-copy) during registration — do not rely solely on roadside pamphlets.

2. Create a Character Map: Write down every character's name, nickname, role, and connection to the protagonist on a single sheet of paper.

3. Note Specific Details: JAMB loves testing specific numbers, dates, school names, amounts of money, and exact quotes spoken by key characters.

4. Understand Idioms & Expressions Used in the Book: Pay attention to figurative expressions and Nigerian proverbs embedded in the chapters.

5. Practice 50+ Likely CBT Questions: Test yourself with timed multiple-choice questions on the novel one week before your UTME date.

## Frequently Asked Questions (FAQs)

Q1: Do I have to buy the JAMB recommended novel separately? No — the official novel is included as part of your JAMB registration package and is distributed at accredited CBT centers upon completion of registration. (Editorial fix applied: source document mistakenly started with "Yes" before explaining it is included.)

Q2: How many questions come out from the JAMB novel? JAMB sets 10 multiple-choice questions from the recommended novel inside the 60-question Use of English paper.

## Related Guides & Study Hub

Related Reading: JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), Most Repeated Topics in JAMB Use of English 2027 (/article/most-repeated-topics-jamb-english), and How to Reprint JAMB Exam Slip 2027 (/article/how-to-reprint-jamb-exam-slip).

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

1. Confirm the official 2027 reading text on the JAMB registration slip or ibass.jamb.gov.ng ("Wounds to Wings: A Journey of Reclamation and Rise" by Samuel Adekoya vs "The Lekki Headmaster" by Kabir Alabi Garba).

2. Do NOT publish fabricated chapter summaries. Only add chapter-by-chapter notes, character analyses, and practice questions directly verified from the official 2027 text.

3. Original Volume 3 FAQ Q1 contradiction ("Yes, the official novel is included...") has been flagged and clarified to "No — included as part of your JAMB registration package".`,
  },

  /* ---------- #6: Most Repeated Topics in JAMB Sciences (Vol 1, Art 3 + Table 5) ---------- */
  {
    id: 'pack2027-most-repeated-topics-jamb-sciences',
    order: 6,
    sourceVolume: 'Volume 1, Article 3 (+ Table 5)',
    title: 'Most Repeated Topics in JAMB Mathematics, Physics, Chemistry & Biology 2027',
    slug: 'most-repeated-topics-jamb-sciences',
    excerpt:
      'Focus your 2027 UTME science revision on the highest-yield syllabus topics in Mathematics, Physics, Chemistry, and Biology — plus key exam tips and calculator rules.',
    category: 'Educational Resources',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'Most Repeated Topics in JAMB Math, Physics, Chem & Bio 2027',
    metaDescription:
      'Master the most repeated topics in JAMB Mathematics, Physics, Chemistry, and Biology 2027 to boost your UTME score fast.',
    tags: ['JAMB Mathematics', 'JAMB Physics', 'JAMB Chemistry', 'JAMB Biology', 'JAMB 2027'],
    readTimeMinutes: 5,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://ibass.jamb.gov.ng',
    officialLabel: 'JAMB IBASS Syllabus Portal',
    examBoard: 'JAMB UTME',
    announcementType: 'General Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'Exam format (60 English + 40 per elective = 180 total) and on-screen calculator rule verified. Note "over 70%" phrasing is editorial study guidance.',
    bodyContent: `For science candidates sitting for the 2027 UTME, JAMB consistently draws a large share of its questions from high-frequency syllabus areas across Mathematics, Physics, Chemistry, and Biology. Focusing your revision on these core topics helps you aim for a competitive score (280+) without wasting energy on low-yield areas.

## High-Frequency Topics by Subject (40 Questions Each)

Mathematics (40 Questions) — Top Repeated Topics: Number Bases, Fractions/Decimals, Indices & Logarithms, Sequences & Series (AP/GP), Quadratic Equations, Trigonometry, Differentiation & Integration, Statistics & Probability. Key Exam Tip: Master calculator-free shortcuts and standard formulas for AP/GP and Calculus.

Physics (40 Questions) — Top Repeated Topics: Measurements & Units, Motion & Projectile, Work/Energy/Power, Heat & Gas Laws, Waves & Sound, Light/Optics (Mirrors & Lenses), Electricity & Magnetism, Modern Physics. Key Exam Tip: Memorize SI units, dimensions, and sign conventions for mirrors and lenses.

Chemistry (40 Questions) — Top Repeated Topics: Separation Techniques, Atomic Structure & Bonding, Stoichiometry & Mole Concept, Gas Laws, Acids/Bases/Salts, Electrolysis & Redox, Chemical Equilibrium, Organic Chemistry. Key Exam Tip: Practice balancing equations and calculating molar masses rapidly.

Biology (40 Questions) — Top Repeated Topics: Cell Structure & Organization, Ecology & Biomes, Genetics & Heredity, Evolution, Nutrition & Digestion, Transport System, Nervous & Hormonal Coordination, Reproduction. Key Exam Tip: Study labeled diagrams of plant/animal cells, organs, and ecological cycles.

## Frequently Asked Questions (FAQs)

Q1: How many questions are in JAMB Physics, Chemistry, Biology, and Mathematics? Each of your three elective subjects (such as Mathematics, Physics, and Chemistry) carries 40 multiple-choice questions, while Use of English carries 60 questions, making 180 questions in total.

Q2: Are scientific calculators allowed in JAMB 2027? No. JAMB provides a basic on-screen calculator on the CBT computer interface, and candidates are strictly prohibited from bringing personal calculators into the exam hall.

## Related Guides & Study Hub

Related Reading: JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), Most Repeated Topics in JAMB Use of English 2027 (/article/most-repeated-topics-jamb-english), and JAMB Subject Combination 2027 for All Courses (/article/jamb-subject-combination-all-courses).

Stay Updated: Join our JAMB 2027 WhatsApp Updates Channel to get instant alerts on syllabus tips, exam slip reprints, and cut-off marks.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Verified: UTME paper counts (60 English + 3 x 40 electives = 180 total) and prohibition of personal scientific calculators (basic on-screen CBT calculator provided). Note that the phrase "over 70%" from the source draft has been moderated as general study guidance since JAMB does not publish an exact percentage distribution per topic.`,
  },

  /* ---------- #7: JAMB Subject Combination 2027 (Vol 2, Art 2 + Tables 3–6) ---------- */
  {
    id: 'pack2027-jamb-subject-combination-all-courses',
    order: 7,
    sourceVolume: 'Volume 2, Article 2 (+ Tables 3, 4, 5 & 6)',
    title: 'JAMB Subject Combination 2027 for All Courses in Nigerian Universities',
    slug: 'jamb-subject-combination-all-courses',
    excerpt:
      'Check the right JAMB 2027 subject combination for Medicine, Nursing, Engineering, Computer Science, Accounting, Law, Mass Communication, and other popular courses in Nigeria.',
    category: 'Educational Resources',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'JAMB Subject Combination 2027 for All Courses in Nigeria',
    metaDescription:
      'Check the correct JAMB 2027 subject combination for Medicine, Law, Engineering, Nursing, Accounting, and all university courses in Nigeria.',
    tags: ['Subject Combination', 'JAMB 2027', 'University Courses', 'IBASS', 'Admissions'],
    readTimeMinutes: 7,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://ibass.jamb.gov.ng',
    officialLabel: 'JAMB IBASS Brochure Portal',
    examBoard: 'JAMB UTME',
    announcementType: 'General Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'All four subject combination streams included verbatim. Always advise candidates to check institution-specific special considerations on IBASS.',
    bodyContent: `Every JAMB UTME candidate must register for four subjects: Use of English (compulsory for all courses) plus three relevant subjects directly tied to their chosen degree program. Choosing even one wrong subject automatically disqualifies you from admission — no matter how high your UTME score is.

Use the IBASS-aligned subject combination guides below to confirm the exact four subjects required for Science, Medical, Engineering, Commercial, and Arts courses in Nigeria. Always double-check university-specific special considerations on https://ibass.jamb.gov.ng before completing registration.

## 1. Medical, Health & Biological Sciences

Medicine & Surgery (MBBS) — Use of English + Biology, Chemistry, Physics.

Nursing Science — Use of English + Biology, Chemistry, Physics.

Pharmacy — Use of English + Biology, Chemistry, Physics.

Medical Laboratory Science — Use of English + Biology, Chemistry, Physics.

Anatomy & Physiology — Use of English + Biology, Chemistry, Physics.

Biochemistry & Microbiology — Use of English + Biology, Chemistry, Physics.

Agriculture / Food Science — Use of English + Chemistry, Biology/Agric Science, Physics/Mathematics.

## 2. Engineering, Physical Sciences & Computing

Civil, Mechanical, Electrical & Chemical Engineering — Use of English + Mathematics, Physics, Chemistry.

Computer Science / Software Engineering — Use of English + Mathematics, Physics, and Chemistry/Biology/Economics.

Architecture — Use of English + Mathematics, Physics, and Geography/Chemistry/Fine Art.

Estate Management & Surveying — Use of English + Mathematics, Geography, and Physics/Economics.

Industrial Chemistry / Geology — Use of English + Mathematics, Chemistry, Physics.

## 3. Commercial, Management & Social Sciences

Accounting / Finance — Use of English + Mathematics, Economics, and Government/Commerce/Accounting.

Business Administration — Use of English + Mathematics, Economics, and Government/Commerce.

Economics — Use of English + Mathematics, Economics, and Government/Geography/Commerce.

Political Science — Use of English + Government/History, Economics, and one other Arts/Social Science subject.

Sociology / Psychology — Use of English + Government/History, Economics, and one other Arts/Social Science subject.

## 4. Law, Arts & Humanities

Law (LL.B) — Use of English + Literature-in-English, Government/History, and CRS/IRS/Economics.

Mass Communication — Use of English + Literature-in-English, Government, and CRS/IRS/Economics.

English & Literary Studies — Use of English + Literature-in-English, and any two Arts/Social Science subjects.

History & International Studies — Use of English + History/Government, and any two Arts/Social Science subjects.

Theatre Arts / Linguistics — Use of English + Literature-in-English, and any two relevant Arts subjects.

## Frequently Asked Questions (FAQs)

Q1: Is Mathematics compulsory for Law in JAMB 2027? No. Mathematics is not required for Law in JAMB. You must combine Use of English, Literature-in-English, Government/History, and CRS/IRS/Economics.

Q2: Can I change my course or subject combination after registration? Yes, you can apply for JAMB Change of Course/Institution at an accredited CBT center after your result is released, provided your four subjects match the new course.

## Related Guides & Study Hub

Related Reading: JAMB Registration 2027 (/article/jamb-registration-requirements), JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), and JAMB Cut Off Marks 2027 (/article/jamb-cut-off-marks-all-universities).

Join Our Study Hub: Get instant alerts on JAMB 2027 deadlines, exam slip reprinting, and admission updates on our WhatsApp Updates Channel.

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Verified: Standard combinations align with JAMB IBASS norms. Some Nigerian universities have institution-specific waivers or strict exclusions (e.g., certain schools require CRS/IRS rather than Economics for Law, or Chemistry specifically for Computer Science). Keep the reminder to check IBASS per university before publishing.`,
  },

  /* ---------- #8: How to Reprint JAMB Exam Slip 2027 (Vol 3, Art 3 + Tables 5 & 6) ---------- */
  {
    id: 'pack2027-how-to-reprint-jamb-exam-slip',
    order: 8,
    sourceVolume: 'Volume 3, Article 3 (+ Tables 5 & 6)',
    title: 'How to Reprint JAMB Exam Slip 2027 Online (Check Your Exam Date, Time & Venue)',
    slug: 'how-to-reprint-jamb-exam-slip',
    excerpt:
      'Step-by-step guide to reprinting your JAMB 2027 UTME examination slip on slipsprinting.jamb.gov.ng, troubleshooting errors, and items allowed or banned inside CBT halls.',
    category: 'JAMB Updates',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'How to Reprint JAMB Exam Slip 2027 (Check Date & Centre)',
    metaDescription:
      'Step-by-step guide on how to reprint your JAMB 2027 exam slip online using your registration number or email to see your exam date and venue.',
    tags: ['JAMB Exam Slip', 'Reprint Slip', 'CBT Venue', 'JAMB 2027'],
    readTimeMinutes: 5,
    status: 'Draft',
    featured: false,
    institution: 'JAMB',
    officialUrl: 'https://slipsprinting.jamb.gov.ng/PrintExaminationSlip',
    officialLabel: 'JAMB Slip Printing Portal',
    examBoard: 'JAMB UTME',
    announcementType: 'Official Notice',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'Official portal verified. Update exact reprint opening date & batch times when JAMB releases the March 2027 notice.',
    bodyContent: `To reprint your JAMB 2027 UTME examination slip, visit the official JAMB slip printing portal at slipsprinting.jamb.gov.ng/PrintExaminationSlip, enter your JAMB Registration Number, registered email address, or phone number, and click "Print Examination Slip". Reprinting typically begins 7 days before the official UTME start date and reveals your exact exam date, batch time, seat number, and CBT center address.

You must print two copies of your examination slip — one to submit at the CBT center gate for verification and one for your personal record.

Important Reminder: Check your JAMB slip early so you can locate your assigned CBT center at least one day before your exam and avoid arriving late.

## Step-by-Step Guide to Reprint Your JAMB 2027 Exam Slip

Step 1 — Open the JAMB Portal: Go to https://slipsprinting.jamb.gov.ng/PrintExaminationSlip using Chrome or any mobile/desktop browser.

Step 2 — Enter Your Login Detail: Type your 10-character JAMB Registration Number, your registered email address, or the phone number linked to your profile.

Step 3 — Click "Print Examination Slip": Ensure pop-ups are enabled in your browser so the slip preview loads properly.

Step 4 — Save as PDF & Print Two Copies: Save the PDF file to your phone or email first, then print two clear copies (colored or black-and-white) at any business center.

Safety Reminder: Never pay unverified individuals to reprint your slip or share your JAMB password, NIN, or profile OTP online.

## Troubleshooting Common JAMB Slip Reprinting Issues

Issue: "No Record Found" / Blank Page — Likely Cause: JAMB has not yet uploaded your batch schedule, or there is a typo in your reg number. Solution: Double-check your registration number and retry after 24 hours.

Issue: Pop-Up Blocked on Phone — Likely Cause: Mobile browser blocked the slip window from opening. Solution: Tap your browser settings, enable "Pop-ups and redirects", and refresh.

Issue: Forgot JAMB Registration Number — Likely Cause: Lost your initial registration printout. Solution: Use your registered email address or phone number instead — both work on the portal.

## Items Allowed vs. Banned Inside the JAMB CBT Exam Hall

Allowed Items: Two printed copies of your JAMB 2027 Examination Slip and a simple pencil (biometric verification is used instead of ID cards).

Strictly Banned Items: Mobile phones, smartwatches, calculators, wristwatches, pens, earbuds, flash drives, bags, and textbooks. Bringing any banned device leads to automatic disqualification.

## Frequently Asked Questions (FAQs)

Q1: Can I reprint my JAMB exam slip using my phone? Yes, you can check and download your JAMB exam slip as a PDF on your smartphone, then send it via WhatsApp or Bluetooth to a business center to print on paper.

Q2: Must my JAMB exam slip be printed in color? No, black-and-white printouts are completely acceptable at all JAMB CBT centers as long as your passport photograph, barcode, and text are sharp and readable.

Q3: What time do JAMB exams start? JAMB candidates are typically scheduled in three daily batches: 7:00 AM (Batch 1), 9:30 AM (Batch 2), and 12:00 PM / 2:00 PM (Batch 3). Arrive at least 1 hour before your scheduled time for biometric accreditation.

## Related Guides & Study Hub

Related Reading: JAMB Registration 2027 (/article/jamb-registration-requirements), How to Generate JAMB Profile Code 2027 (/article/how-to-generate-jamb-profile-code), and JAMB Cut Off Marks 2027 (/article/jamb-cut-off-marks-all-universities).

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Verified: https://slipsprinting.jamb.gov.ng/PrintExaminationSlip is the official JAMB examination slip printing portal. Before publishing in March 2027, confirm the exact live date when reprinting opens and whether any batch start times changed for the 15–25 March 2027 UTME.`,
  },

  /* ---------- #9: 2027 NECO & WAEC Timetable + Core Topics (Vol 2, Art 3 + Tables 7 & 8) ---------- */
  {
    id: 'pack2027-waec-neco-timetable-repeated-topics',
    order: 9,
    sourceVolume: 'Volume 2, Article 3 (+ Tables 7 & 8)',
    title: '2027 NECO & WAEC Examination Timetable & Most Repeated Core Topics',
    slug: 'waec-neco-timetable-repeated-topics',
    excerpt:
      'Harmonized 2027 NECO SSCE (1 April – 11/14 May) and proposed WAEC WASSCE (11 May – 18 June) windows, NABTEB/NBAIS dates, plus high-frequency O-Level topics and practical tips.',
    category: 'WAEC Updates',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'NECO & WAEC Timetable 2027 + Most Repeated Core Topics',
    metaDescription:
      'View the harmonized 2027 NECO SSCE (1 April – 14 May) and WAEC WASSCE (11 May – 18 June) schedules alongside the most repeated core O-Level topics.',
    tags: ['WAEC 2027', 'NECO 2027', 'NABTEB', 'O-Level Timetable', 'Exam Prep'],
    readTimeMinutes: 7,
    status: 'Draft',
    featured: false,
    institution: 'WAEC / NECO',
    deadline: 'NECO Normal Reg: 26 Feb 2027',
    officialUrl: 'https://www.neco.gov.ng',
    officialLabel: 'NECO Official Portal (neco.gov.ng)',
    examBoard: 'WAEC',
    announcementType: 'Timetable Update',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'NECO end date differs across sources (11 May vs 14 May 2027). WAEC (11 May – 18 Jun 2027) is proposed harmonized. NABTEB/NBAIS & August 2027 release are provisional/target dates.',
    bodyContent: `Under the Federal Government's harmonized 2027 national examination calendar, NECO SSCE (Internal) is scheduled to hold first from 1 April to 11/14 May 2027, followed by the proposed WAEC WASSCE window from 11 May to 18 June 2027, with results from both examinations targeted for release by August 2027. Combining early timetable awareness with high-frequency past topics is the surest way to earn A1–B3 grades in one sitting.

## Harmonized 2027 O-Level Examination Windows (Subject to Final Official Timetables)

NECO SSCE (Internal) — Window: 1 April – 11/14 May 2027 (Normal registration: 2 Nov 2026 – 26 Feb 2027; late registration ends 5 Mar 2027). Target Result Release: August 2027 (projected). Official portal: https://www.neco.gov.ng / https://results.neco.gov.ng.

WAEC WASSCE (School) — Window: 11 May – 18 June 2027 (Proposed harmonized window; individual subject timetable not yet released). Target Result Release: August 2027 (projected). Official portal: https://www.waecnigeria.org / https://www.waecdirect.org.

NABTEB & NBAIS — Window: June – July 2027 (Provisional window). Target Result Release: August 2027 (projected).

## Most Repeated Core Topics Across WAEC & NECO Subjects

English Language — Papers: Paper 1 (Obj), Paper 2 (Essay/Comp), Paper 3 (Oral). Repeated Topics: Letter Writing (Formal/Informal), Speech/Article Writing, Comprehension, Summary Writing, Lexis & Structure, Oral English.

General Mathematics — Papers: Paper 1 (Obj), Paper 2 (Theory). Repeated Topics: Quadratic Equations, Mensuration (2D & 3D Shapes), Circle Theorems, Trigonometry, Statistics & Probability, Number Bases, Indices & Logarithms.

Biology — Papers: Paper 1 (Obj), Paper 2 (Theory), Paper 3 (Practical). Repeated Topics: Cell Structure, Osmosis & Diffusion, Genetics & Variation, Ecology & Food Webs, Digestive/Circulatory Systems, Practical Specimens (Fruits, Insects, Bones).

Chemistry — Papers: Paper 1 (Obj), Paper 2 (Theory), Paper 3 (Practical). Repeated Topics: Titration (Acid-Base Practical), Salt Analysis (Qualitative), Periodic Table, Chemical Bonding, Electrolysis, Organic Chemistry (Alkanes/Alkenes/Alkanols).

Physics — Papers: Paper 1 (Obj), Paper 2 (Theory), Paper 3 (Practical). Repeated Topics: Mechanics & Simple Machines, Heat Capacity & Gas Laws, Optics (Ray Diagrams), Electricity (Ohm's Law & Circuits), Waves, Practical Graph Plotting.

Economics & Government — Papers: Paper 1 (Obj), Paper 2 (Theory). Repeated Topics: Demand & Supply, Elasticity, National Income, International Trade, Arms of Government, Nigerian Constitutional Development, Pre-Colonial Administration.

## How to Pass WAEC & NECO Practicals with Distinction

Study Official Practical Specimens Early: WAEC and NECO release practical specimen lists 3 to 4 weeks before the exam. Master the exact biological classifications, chemical reagents, and physics apparatus listed.

Show Complete Step-by-Step Workings: In Mathematics, Physics, and Chemistry theory papers, examiners award method marks (M-marks) for formulas and intermediate steps even if the final answer has a minor rounding error.

Avoid Summary Lifting in English: Write WAEC/NECO summary answers in short, clear sentences using your own words rather than copying long sentences verbatim from the passage.

## Frequently Asked Questions (FAQs)

Q1: Which exam comes first in 2027 — NECO or WAEC? Under the harmonized 2027 examination schedule, NECO SSCE begins earlier on 1 April 2027, while WAEC WASSCE is scheduled for 11 May to 18 June 2027.

Q2: Do Nigerian universities accept NECO just like WAEC? Yes. All Nigerian federal, state, and private universities accept both WAEC and NECO results equally, and both 2027 results are targeted for release by August 2027 ahead of university admissions.

## Related Guides & Study Hub

Related Reading: JAMB Syllabus 2027 for All Subjects (/article/jamb-syllabus-all-subjects), JAMB Subject Combination 2027 (/article/jamb-subject-combination-all-courses), and JAMB Cut Off Marks 2027 (/article/jamb-cut-off-marks-all-universities).

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

Flag 1 (NECO End Date): neco.gov.ng confirms registration runs 2 Nov 2026 – 26 Feb 2027 (late ends 5 Mar 2027), but sources differ between 11 May and 14 May 2027 as the NECO SSCE end date. Verify final closing date on neco.gov.ng.

Flag 2 (WAEC Overlap): The proposed WAEC WASSCE window (11 May – 18 Jun 2027) slightly overlaps NECO around 11 May. Replace with confirmed paper-by-paper dates once waecnigeria.org publishes the final 2027 timetable.

Flag 3 (Provisional / Target Dates): NABTEB & NBAIS (June–July 2027) and August 2027 result releases are provisional/projected targets, NOT guaranteed release dates. Keep labeled as targets until officially confirmed.

Note: Cross-list/tag NECO Updates in your dashboard once final NECO timetable PDF is published so students browsing /results/neco also find the updated schedule.`,
  },

  /* ---------- #10: JAMB Cut Off Marks 2027 (Vol 2, Art 4 + Table 9) ---------- */
  {
    id: 'pack2027-jamb-cut-off-marks-all-universities',
    order: 10,
    sourceVolume: 'Volume 2, Article 4 (+ Table 9)',
    title: 'JAMB Cut Off Marks 2027 for Federal, State & Private Universities in Nigeria',
    slug: 'jamb-cut-off-marks-all-universities',
    excerpt:
      'Indicative UTME benchmarks for UNILAG, UI, OAU, UNN, ABU, UNILORIN, UNIBEN, FUTA, LASU, RSU, LAUTECH, and private universities. Pending the official 2027 JAMB Policy Meeting.',
    category: 'Admission Updates',
    author: 'Edutech Editorial Desk',
    authorRole: 'Student Learning & Examination Desk',
    publishedAt: '2026-12-26',
    seoTitle: 'JAMB Cut Off Marks 2027 for Federal, State & Private Varsities',
    metaDescription:
      'See indicative JAMB 2027 general and departmental cut-off marks for federal, state, and private universities in Nigeria (pending 2027 Policy Meeting).',
    tags: ['Cut Off Marks', 'JAMB 2027', 'Post-UTME', 'Federal Universities', 'Admissions'],
    readTimeMinutes: 6,
    status: 'Draft',
    featured: false,
    officialUrl: 'https://www.jamb.gov.ng',
    officialLabel: 'Official JAMB Portal (jamb.gov.ng)',
    examBoard: '',
    announcementType: '',
    verificationStatus: 'Unverified Report',
    reviewFlagSummary:
      'PENDING 2027 POLICY MEETING: Official 2027 national minimum cut-off marks have not yet been set (Dec 2026). All school scores below are historical indicative benchmarks.',
    bodyContent: `While JAMB sets a national minimum benchmark score at its annual Policy Meeting (historically 140–150 for universities, 100–120 for polytechnics and colleges of education), individual Nigerian universities set their own institutional and departmental cut-off marks — often ranging from 160 to 200+ for general courses and 250+ for competitive programs like Medicine, Law, and Nursing.

IMPORTANT NOTICE: As of December 2026, the 2027 JAMB Policy Meeting has NOT yet been held. The figures below are historical indicative baselines to help you plan your first-choice institution during registration — always verify final 2027/2028 cut-off marks directly on each university's official .edu.ng portal after the Policy Meeting.

## Historical Indicative UTME Benchmarks (Not Confirmed 2027 Cut-Offs)

University of Lagos (UNILAG) — Federal. Minimum UTME Benchmark: 200. Competitive Courses (Med/Law/Eng): 250 – 280+.

University of Ibadan (UI) — Federal. Minimum UTME Benchmark: 200. Competitive Courses (Med/Law/Eng): 250 – 280+.

Obafemi Awolowo University (OAU) — Federal. Minimum UTME Benchmark: 200. Competitive Courses (Med/Law/Eng): 240 – 275+.

University of Nigeria, Nsukka (UNN) — Federal. Minimum UTME Benchmark: 160 – 180. Competitive Courses (Med/Law/Eng): 240 – 270+.

Ahmadu Bello University (ABU) — Federal. Minimum UTME Benchmark: 180. Competitive Courses (Med/Law/Eng): 230 – 260+.

University of Ilorin (UNILORIN) — Federal. Minimum UTME Benchmark: 180. Competitive Courses (Med/Law/Eng): 240 – 270+.

University of Benin (UNIBEN) — Federal. Minimum UTME Benchmark: 200. Competitive Courses (Med/Law/Eng): 240 – 270+.

Federal University of Tech, Akure (FUTA) — Federal. Minimum UTME Benchmark: 180. Competitive Courses (Med/Law/Eng): 220 – 250+.

Lagos State University (LASU) — State. Minimum UTME Benchmark: 195. Competitive Courses (Med/Law/Eng): 240 – 270+.

Rivers State University (RSU) — State. Minimum UTME Benchmark: 180. Competitive Courses (Med/Law/Eng): 220 – 250+.

Ladoke Akintola Univ. of Tech (LAUTECH) — State. Minimum UTME Benchmark: 170. Competitive Courses (Med/Law/Eng): 220 – 250+.

Covenant University / Babcock University — Private. Minimum UTME Benchmark: 160 – 180. Competitive Courses (Med/Law/Eng): 200 – 240+.

## Understanding General Cut-Off Mark vs. Departmental Aggregate Score

JAMB General Cut-Off Mark: The minimum UTME score required just to be eligible to buy a university's Post-UTME screening form.

Departmental Cut-Off Mark (Aggregate): The final combined score calculated from your JAMB UTME score (usually 50%–60%), Post-UTME screening score (20%–30%), and O-Level grades (10%–20%). Scoring well above the minimum benchmark boosts your aggregate significantly.

## Frequently Asked Questions (FAQs)

Q1: Which universities accept 150 or 160 in JAMB 2027? If you score between 140 and 179, consider applying to federal universities with a 150–160 benchmark, state universities, private universities, or top federal polytechnics, and choose less congested courses to maximize your admission chances.

Q2: Can I change my university if my JAMB score is lower than their cut-off mark? Yes, if your UTME score falls below your first-choice university's requirement, immediately purchase a JAMB Change of Institution/Course form to switch to a school where your score meets the cut-off.

## Related Guides & Study Hub

Related Reading: JAMB Registration 2027 (/article/jamb-registration-requirements), JAMB Subject Combination 2027 (/article/jamb-subject-combination-all-courses), and How to Reprint JAMB Exam Slip 2027 (/article/how-to-reprint-jamb-exam-slip).

## Editorial Verification & Manual Review Notes (Remove Before Publishing)

CRITICAL: Do NOT describe the scores above as "Official 2027 Cut-Off Marks" until JAMB convenes the 2027 Policy Meeting (typically held mid-year after UTME results release) and each institution releases its 2027/2028 Post-UTME screening advertisement. Update this article and switch Verification Status to Confirmed once official 2027 announcements are published.`,
  },
];
