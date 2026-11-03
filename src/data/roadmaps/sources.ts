import type { RoadmapSource } from "@/features/roadmaps/model";

// Public primary pages retrieved with TLS on 4 November 2026 (Asia/Calcutta).
// A checked page is evidence for the scoped summary, not a universal hiring promise.
export const ROADMAP_SOURCES: RoadmapSource[] = [
  {
    id: "tcs-nqt",
    company: "tcs",
    title: "TCS All India NQT hiring",
    url: "https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring",
    type: "Official hiring page",
    roleTrack:
      "Published 2026 All India NQT drive; Foundation and Advanced; Ninja, Digital and Prime distinctions",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "Historical 2026 drive for the listed 2024, 2025 and 2026 batches. Not a live recruitment announcement.",
    limitations:
      "The listed registration period has passed. Assessment instructions and role allocation belong to that drive. The current invitation takes precedence; do not infer eligibility, compensation or selection guarantees.",
  },
  {
    id: "infosys-graduates",
    company: "infosys",
    title: "Infosys graduate careers",
    url: "https://www.infosys.com/careers/graduates.html",
    type: "Official hiring page",
    roleTrack:
      "Graduate career entry points, training and specialist programmes",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "Graduate careers portal as checked; no single assessment pattern published here.",
    limitations:
      "Programme links do not establish the rounds, syllabus or eligibility of every campus graduate drive.",
  },
  {
    id: "infosys-power",
    company: "infosys",
    title: "Infosys Power Programmers",
    url: "https://www.infosys.com/careers/power-programmers.html",
    type: "Official programme page",
    roleTrack: "Coding-intensive Power Programmer / Specialist Programmer path",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "Programme-specific coding assessments and hands-on technical interviews.",
    limitations:
      "This is not a universal graduate hiring sequence. Numbered page sections are not evidence of a fixed number of assessment rounds.",
  },
  {
    id: "infosys-hackwithinfy",
    company: "infosys",
    title: "HackWithInfy 2026",
    url: "https://www.infosys.com/careers/hackwithinfy.html",
    type: "Official programme page",
    roleTrack:
      "2026 coding competition and potential specialised-role interview opportunities",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "2026 programme edition, not an assertion that registration is currently open.",
    limitations:
      "Competition stages and potential pre-placement interviews do not guarantee an interview or offer, and are not the general graduate selection process.",
  },
  {
    id: "capgemini-india",
    company: "capgemini",
    title: "Capgemini India recruitment process",
    url: "https://www.capgemini.com/in-en/careers/join-capgemini/recruitment-process/",
    type: "Official hiring page",
    roleTrack:
      "India hiring overview and fresher FAQ; assessments depend on the position",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "General India recruitment guidance as checked; not a dated campus-drive announcement.",
    limitations:
      "The FAQ describes possible fresher assessments. Group discussion and language assessments are conditional, not mandatory for every role or drive.",
  },
  {
    id: "jpmorgan-faq",
    company: "jpmorgan-chase",
    title: "JPMorgan Chase hiring FAQs",
    url: "https://www.jpmorganchase.com/careers/how-we-hire/faqs",
    type: "Official hiring page",
    roleTrack:
      "General applicant guidance; conditional skills and technical assessments",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "Global, cross-role FAQ. Not an India graduate software-engineering assessment blueprint.",
    limitations:
      "Coding assessments may be online or live, depending on the role. This page does not establish fixed round counts, guaranteed topics or a current campus pattern.",
  },
  {
    id: "oracle-graduates",
    company: "oracle",
    title: "Oracle India students and graduates",
    url: "https://www.oracle.com/in/careers/students-grads/",
    type: "Official hiring page",
    roleTrack:
      "Graduate development opportunities, distinct from consulting, sales and solution engineering",
    checkedOn: "2026-11-04",
    publishedOn: null,
    context:
      "Career-family overview as checked; use the actual development job description for requirements.",
    limitations:
      "The portal does not establish a universal coding test, hiring sequence or graduate eligibility rule.",
  },
  {
    id: "oracle-interview",
    company: "oracle",
    title: "Ace your technical interview",
    url: "https://blogs.oracle.com/jobsatoracle/ace-your-technical-interview",
    type: "Official interview guidance",
    roleTrack:
      "General technical-interview preparation, not a role-specific selection policy",
    checkedOn: "2026-11-04",
    publishedOn: "2024-09-04",
    context:
      "Historical guidance published 4 September 2024; not a 2026 graduate hiring policy.",
    limitations:
      "Advice about coding, data structures, clarifying questions and explaining an approach does not guarantee particular questions or interview rounds.",
  },
];
