import type { RoadmapCompany, RoadmapStage } from "@/features/roadmaps/model";

function stages(
  prefix: string,
  entries: readonly [string, string[], string, number, number][],
): RoadmapStage[] {
  return entries.map(([title, topicIds, purpose, min, max], index) => ({
    id: `${prefix}-${["foundation", "practice", "technical", "interview"][index]}`,
    title,
    purpose,
    topicIds,
    sessions: { min, max },
  }));
}

export const COMPANY_ROADMAPS: RoadmapCompany[] = [
  {
    slug: "tcs",
    name: "TCS",
    summary:
      "Build an NQT foundation, then choose the depth of coding preparation relevant to the invitation and target role.",
    sourceIds: ["tcs-nqt"],
    tracks: [
      {
        id: "nqt-foundation",
        title: "NQT Foundation",
        audience:
          "A Foundation-first preparation route based on the historical 2026 NQT drive. Its registration period has passed. This is not a current hiring announcement or a guarantee of a Ninja offer.",
        priorities: [
          "Numerical, verbal and reasoning accuracy",
          "Reliable programming fundamentals",
          "Explainable projects and technical foundations",
        ],
        claims: [
          {
            id: "foundation-outline",
            label: "Official hiring information",
            text: "The published NQT Foundation section covers Numerical Ability, Verbal Ability and Reasoning Ability.",
            sourceIds: ["tcs-nqt"],
          },
          {
            id: "role-allocation",
            label: "Role-dependent",
            text: "The published drive focuses on Prime and Digital interviews; Ninja offers may depend on performance. A preparation track is not an offer category or selection promise.",
            sourceIds: ["tcs-nqt"],
          },
          {
            id: "foundation-advice",
            label: "General preparation recommendation",
            text: "Use the shared programming and CS foundation alongside assessment practice so you can also explain your work in an interview.",
            sourceIds: [],
          },
        ],
        stages: stages("tcs-foundation", [
          [
            "Foundation",
            ["programming", "quant-reasoning", "verbal"],
            "Establish language fluency and review the published Foundation areas before timed practice.",
            5,
            8,
          ],
          [
            "Practice",
            ["arrays-hashing", "search-stack"],
            "Use small coding problems to practise correctness, testing and explaining an approach.",
            5,
            8,
          ],
          [
            "Technical preparation",
            ["systems", "databases", "oop-design"],
            "Prepare concise conceptual explanations with a working example; follow the actual role invitation.",
            5,
            8,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Rehearse project evidence and honest behavioral answers without assuming a fixed interview format.",
            3,
            5,
          ],
        ]),
        mockChecklist: [
          "Explain an aptitude mistake, including the assumption or unit that caused it.",
          "Write a small function, test an edge case and explain its cost.",
          "Walk through a project contribution and a technical concept used in it.",
          "Read the current drive invitation before choosing which assessment sections to attempt.",
        ],
      },
      {
        id: "digital-prime",
        title: "Advanced (Digital / Prime)",
        audience:
          "Advanced-section preparation associated with Digital and Prime in the historical 2026 NQT drive. Its registration period has passed; follow your current invitation, not this older drive's instructions.",
        priorities: [
          "Advanced quantitative and reasoning practice",
          "Coding fluency and deeper DSA reasoning",
          "Technical tradeoffs and project depth",
        ],
        claims: [
          {
            id: "advanced-outline",
            label: "Official hiring information",
            text: "The published Advanced section includes Advanced Quantitative & Reasoning Ability and Advanced Coding. The page associates Advanced participation with Digital and Prime aspirations.",
            sourceIds: ["tcs-nqt"],
          },
          {
            id: "advanced-roles",
            label: "Role-dependent",
            text: "Prime, Digital and Ninja describe distinct role opportunities in this drive. Performance and the employer's process determine consideration, not completing this guide.",
            sourceIds: ["tcs-nqt"],
          },
          {
            id: "advanced-advice",
            label: "General preparation recommendation",
            text: "Extend the Foundation route with traversal, recurrence reasoning and clearer technical tradeoff discussions. These practice topics are not a claimed company question list.",
            sourceIds: [],
          },
        ],
        stages: stages("tcs-advanced", [
          [
            "Foundation",
            ["programming", "quant-reasoning", "verbal"],
            "Retain the published Foundation areas while extending quantitative and reasoning practice.",
            5,
            8,
          ],
          [
            "Practice",
            ["arrays-hashing", "search-stack", "graphs-dp"],
            "Work from a baseline to a justified algorithm and test it under deliberate practice conditions.",
            8,
            14,
          ],
          [
            "Technical preparation",
            ["systems", "databases", "oop-design"],
            "Explain systems behaviour, data correctness and design choices using concrete examples.",
            6,
            10,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Prepare for deeper follow-ups about your own engineering decisions, not memorised role labels.",
            3,
            6,
          ],
        ]),
        mockChecklist: [
          "Explain the invariant or recurrence before writing code.",
          "Test an alternative approach and discuss time/space tradeoffs.",
          "Defend a project design choice and describe a limitation.",
          "Check the current Advanced-section instructions rather than relying on this historical drive.",
        ],
      },
    ],
  },
  {
    slug: "infosys",
    name: "Infosys",
    summary:
      "Start with broad graduate software preparation or take a coding-intensive path for Specialist Programmer and HackWithInfy contexts.",
    sourceIds: ["infosys-graduates", "infosys-power", "infosys-hackwithinfy"],
    tracks: [
      {
        id: "graduate",
        title: "Graduate software",
        audience:
          "Students targeting graduate software opportunities. This is a preparation recommendation, not a published general-graduate syllabus.",
        priorities: [
          "Programming and algorithmic thinking",
          "Core technical concepts with examples",
          "Clear project and interview explanations",
        ],
        claims: [
          {
            id: "graduate-portal",
            label: "Official hiring information",
            text: "The graduate careers page links graduate opportunities, training and specialist programmes, including Power Programmers and HackWithInfy.",
            sourceIds: ["infosys-graduates"],
          },
          {
            id: "graduate-pattern",
            label: "Not independently verified",
            text: "These sources do not establish a universal current campus assessment sequence for general graduate software hiring. Follow the job description and invitation.",
            sourceIds: ["infosys-graduates"],
          },
          {
            id: "graduate-advice",
            label: "General preparation recommendation",
            text: "Prepare programming, reasoning, core CS and communication together, then adjust emphasis to the specific opportunity.",
            sourceIds: [],
          },
        ],
        stages: stages("infosys-graduate", [
          [
            "Foundation",
            ["programming", "quant-reasoning", "verbal"],
            "Build programming clarity and broad assessment readiness without assuming a fixed graduate test.",
            5,
            8,
          ],
          [
            "Practice",
            ["arrays-hashing", "search-stack"],
            "Practise explaining an algorithm, writing correct code and testing unusual input.",
            5,
            9,
          ],
          [
            "Technical preparation",
            ["systems", "databases", "oop-design"],
            "Connect concepts to a practical program and a data flow you can describe.",
            5,
            8,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Rehearse clear explanations and evidence of learning from feedback.",
            3,
            5,
          ],
        ]),
        mockChecklist: [
          "Write and explain a correct collection-based solution.",
          "Explain a CS concept using a project rather than a definition alone.",
          "Give an honest example of learning from feedback.",
          "Check the actual graduate invitation for assessment requirements.",
        ],
      },
      {
        id: "specialist",
        title: "Specialist / HackWithInfy",
        audience:
          "Coding-intensive preparation; Power Programmer hiring and the HackWithInfy 2026 competition are related contexts, not interchangeable processes. Competition details refer to that edition, not a current registration announcement.",
        priorities: [
          "DSA depth and coding under constraints",
          "Hands-on technical explanations",
          "Problem decomposition and testing",
        ],
        claims: [
          {
            id: "power-process",
            label: "Official hiring information",
            text: "The Power Programmers page describes coding assessments and hands-on technical interviews in its programme-specific process, with a Specialist Programmer career path.",
            sourceIds: ["infosys-power"],
          },
          {
            id: "hack-context",
            label: "Role-dependent",
            text: "The HackWithInfy 2026 programme describes coding competition stages and potential pre-placement interviews for specialised roles. Participation does not guarantee an interview or offer.",
            sourceIds: ["infosys-hackwithinfy"],
          },
          {
            id: "specialist-advice",
            label: "General preparation recommendation",
            text: "Use the deeper coding sequence below to practise algorithm selection, recurrences and explaining alternatives. GrindBoard's chosen problems are practice recommendations, not verified Infosys questions.",
            sourceIds: [],
          },
        ],
        stages: stages("infosys-specialist", [
          [
            "Foundation",
            ["programming", "arrays-hashing"],
            "Make implementation and complexity analysis reliable before increasing algorithmic depth.",
            4,
            7,
          ],
          [
            "Practice",
            ["search-stack", "graphs-dp"],
            "Work through traversal and recurrence problems, explaining state, correctness and constraints aloud.",
            8,
            14,
          ],
          [
            "Technical preparation",
            ["oop-design", "systems", "databases"],
            "Support coding fluency with concrete technical explanations and testable design decisions.",
            5,
            8,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Rehearse a live coding discussion and a project deep dive; check the programme's current instructions.",
            3,
            6,
          ],
        ]),
        mockChecklist: [
          "Decompose an unfamiliar problem before selecting a known pattern.",
          "Explain a recurrence, base case and memory tradeoff.",
          "Respond to a changed constraint without patching blindly.",
          "Distinguish competition information from the specific role's interview invitation.",
        ],
      },
    ],
  },
  {
    slug: "capgemini",
    name: "Capgemini",
    summary:
      "Balance assessment fundamentals, programming and communication, then adapt to the exact graduate technology role and drive.",
    sourceIds: ["capgemini-india"],
    tracks: [
      {
        id: "graduate-technology",
        title: "Graduate technology preparation",
        audience:
          "India fresher technology opportunities; assessment choices vary by position and recruitment process.",
        priorities: [
          "Quantitative, logical and verbal preparation",
          "Programming and technical fundamentals",
          "Communication, project and behavioral discussion",
        ],
        claims: [
          {
            id: "fresher-guidance",
            label: "Official hiring information",
            text: "The India recruitment page's fresher FAQ describes aptitude, coding or technical assessment, technical discussion and HR or behavioral evaluation.",
            sourceIds: ["capgemini-india"],
          },
          {
            id: "conditional-assessments",
            label: "Role-dependent",
            text: "The page makes technical or language assessments conditional where applicable and mentions group discussion for select roles. Do not assume every candidate has the same assessments.",
            sourceIds: ["capgemini-india"],
          },
          {
            id: "capgemini-advice",
            label: "General preparation recommendation",
            text: "Practise a balanced sequence, then use the invitation to decide whether additional language or discussion preparation is relevant.",
            sourceIds: [],
          },
        ],
        stages: stages("capgemini-graduate", [
          [
            "Foundation",
            ["programming", "quant-reasoning", "verbal"],
            "Prepare calculation, constraints, language clarity and small correct programs.",
            6,
            9,
          ],
          [
            "Practice",
            ["arrays-hashing", "search-stack"],
            "Practise coding accuracy and explain tests; do not infer the actual assessment platform.",
            5,
            8,
          ],
          [
            "Technical preparation",
            ["oop-design", "databases", "systems"],
            "Use short examples to explain concepts likely to arise in a software discussion, not a claimed syllabus.",
            5,
            8,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Practise structured conversation and project evidence; add discussion practice only if your process calls for it.",
            3,
            5,
          ],
        ]),
        mockChecklist: [
          "Explain a reasoning answer, including the assumptions.",
          "Debug a small program and describe the test that caught the bug.",
          "Present a project contribution clearly and listen before responding.",
          "If a group discussion is specified, practise building on another person's point respectfully.",
        ],
      },
    ],
  },
  {
    slug: "jpmorgan-chase",
    name: "JPMorgan Chase",
    summary:
      "Prepare for entry-level software engineering with coding, small design decisions, project evidence and behavioral examples.",
    sourceIds: ["jpmorgan-faq"],
    tracks: [
      {
        id: "software-engineering",
        title: "Entry-level software engineering",
        audience:
          "Graduate software roles, not investment banking, finance examinations or operations hiring.",
        priorities: [
          "DSA and technical assessment reasoning",
          "Graduate-level software design and testing",
          "Project tradeoffs and collaboration examples",
        ],
        claims: [
          {
            id: "assessment-guidance",
            label: "Official hiring information",
            text: "The hiring FAQ says applicants are notified when a position requires an assessment; a technical coding assessment may be online or in a live technical interview.",
            sourceIds: ["jpmorgan-faq"],
          },
          {
            id: "role-format",
            label: "Role-dependent",
            text: "The FAQ covers different roles and assessment formats. The actual software-engineering job and invitation determine what applies.",
            sourceIds: ["jpmorgan-faq"],
          },
          {
            id: "software-pattern",
            label: "Not independently verified",
            text: "This general FAQ does not establish a current India graduate software-engineering round sequence or guaranteed coding topics.",
            sourceIds: ["jpmorgan-faq"],
          },
          {
            id: "software-advice",
            label: "General preparation recommendation",
            text: "The coding, design, project and behavioral sequence below is GrindBoard's graduate software preparation advice, not a bank-wide assessment syllabus.",
            sourceIds: [],
          },
        ],
        stages: stages("jpmorgan-software", [
          [
            "Foundation",
            ["programming", "arrays-hashing"],
            "Build implementation fluency and clarify input constraints before choosing an approach.",
            4,
            7,
          ],
          [
            "Practice",
            ["search-stack", "graphs-dp"],
            "Explain correctness, complexity and tests while solving unfamiliar coding problems.",
            7,
            12,
          ],
          [
            "Technical preparation",
            ["oop-design", "systems", "databases"],
            "Discuss a small service's responsibilities, data flow, tests and failure behaviour at a graduate-appropriate depth.",
            6,
            9,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Practise project tradeoffs and evidence of collaboration; follow the specific software role description.",
            4,
            6,
          ],
        ]),
        mockChecklist: [
          "Clarify requirements and walk through a coding solution with tests.",
          "Sketch a small service boundary and discuss one failure case.",
          "Explain a technical tradeoff you actually made.",
          "Describe a disagreement, your contribution and what you learned.",
        ],
      },
    ],
  },
  {
    slug: "oracle",
    name: "Oracle",
    summary:
      "Build coding fluency and technical depth across OOP, databases and systems, with project explanations grounded in real tradeoffs.",
    sourceIds: ["oracle-graduates", "oracle-interview"],
    tracks: [
      {
        id: "graduate-development",
        title: "Graduate software development",
        audience:
          "Development roles, kept separate from consulting, sales and solution-engineering career paths. The supporting interview advice is from 2024, not a current graduate hiring policy.",
        priorities: [
          "Coding, DSA and clear problem decomposition",
          "OOP, DBMS, SQL and systems reasoning",
          "Project depth, alternatives and technical communication",
        ],
        claims: [
          {
            id: "development-careers",
            label: "Official hiring information",
            text: "Oracle's graduate portal distinguishes development opportunities from consulting, sales and solution engineering. The technical-interview article advises coding preparation, clarifying questions and explaining an approach.",
            sourceIds: ["oracle-graduates", "oracle-interview"],
          },
          {
            id: "oracle-format",
            label: "Not independently verified",
            text: "The portal and historical advice article do not establish a universal current graduate hiring sequence or guarantee particular questions.",
            sourceIds: ["oracle-graduates", "oracle-interview"],
          },
          {
            id: "oracle-advice",
            label: "General preparation recommendation",
            text: "Give extra attention to databases, OOP and systems tradeoffs alongside coding, guided by the actual development job description. These emphases are not a verified company syllabus.",
            sourceIds: [],
          },
        ],
        stages: stages("oracle-development", [
          [
            "Foundation",
            ["programming", "arrays-hashing"],
            "Make coding and explanation reliable; practise asking questions before implementing.",
            4,
            7,
          ],
          [
            "Practice",
            ["search-stack", "graphs-dp"],
            "Use data structures and recurrence reasoning with explicit tests and alternative approaches.",
            7,
            12,
          ],
          [
            "Technical preparation",
            ["databases", "oop-design", "systems"],
            "Go deeper on query behaviour, data integrity, composition and program execution with concrete examples.",
            7,
            11,
          ],
          [
            "Interview readiness",
            ["project-explanation", "resume", "behavioral"],
            "Defend an engineering choice, discuss what you would change and tailor examples to the actual development role.",
            4,
            6,
          ],
        ]),
        mockChecklist: [
          "Explain a coding approach, an alternative and its complexity.",
          "Predict a SQL result with missing matches and explain an index tradeoff.",
          "Describe how a project component uses composition or isolates a dependency.",
          "Discuss a failure mode and the test or observation that would reveal it.",
        ],
      },
    ],
  },
];
