export interface OpportunityItem {
  id: string;
  name: string;
  organization: string;
  country: { en: string; es: string };
  type: { en: string; es: string };
  eligibility: { en: string; es: string };
  requirements: { en: string; es: string };
  deadline: { en: string; es: string };
  coverage: { en: string; es: string };
  url: string;
  verified: string;
}

export type OpportunityCategory =
  | "scholarship"
  | "certification"
  | "internship"
  | "apprenticeship"
  | "competition"
  | "research"
  | "mentorship"
  | "university_course"
  | "entrepreneurship";

export type OpportunityLevel = "secondary" | "undergraduate" | "master" | "phd" | "research" | "any";

export interface OpportunityMeta {
  category: OpportunityCategory;
  /** Host or named countries from the verified record. "multiple" means a partner list controls eligibility. */
  countryCodes: string[] | "multiple";
  /** null means the verified record does not state an age limit. We never infer one. */
  ageMin: number | null;
  ageMax: number | null;
  levels: OpportunityLevel[];
  interests: string[];
  coverageType: "full" | "partial" | "varies";
  costs: { en: string; es: string };
  process: { en: string; es: string };
  language: { en: string; es: string };
}

export const OPPORTUNITY_META: Record<string, OpportunityMeta> = {
  daad: {
    category: "scholarship",
    countryCodes: ["DE"],
    ageMin: null,
    ageMax: null,
    levels: ["master", "phd", "research"],
    interests: ["study", "research", "science", "engineering"],
    coverageType: "varies",
    language: {
      en: "English or German depending on the programme. Check the chosen course.",
      es: "Inglés o alemán según el programa. Revisa el curso elegido.",
    },
    costs: {
      en: "Funding depends on the scholarship. Confirm whether travel, insurance and fees are included in each database entry.",
      es: "El financiamiento depende de la beca. Confirma si viaje, seguro y tasas están incluidos en cada entrada de la base.",
    },
    process: {
      en: "Choose a programme in the DAAD database, read its requirements and deadline, prepare the documents and apply through the route it lists.",
      es: "Elige un programa en la base de DAAD, lee sus requisitos y fecha, prepara los documentos y aplica por la vía indicada.",
    },
  },
  "erasmus-mundus": {
    category: "scholarship",
    countryCodes: "multiple",
    ageMin: null,
    ageMax: null,
    levels: ["master"],
    interests: ["study", "research", "science", "technology"],
    coverageType: "full",
    language: {
      en: "Each joint master's programme sets its language requirement.",
      es: "Cada máster conjunto define su requisito de idioma.",
    },
    costs: {
      en: "Scholarships usually cover tuition, travel and a living allowance. Confirm details for the specific programme.",
      es: "Las becas suelen cubrir matrícula, viaje y una asignación para vivir. Confirma los detalles del programa específico.",
    },
    process: {
      en: "Open the official catalogue, choose a master's programme, check its deadline and apply directly to that programme.",
      es: "Abre el catálogo oficial, elige un máster, revisa su fecha y aplica directamente a ese programa.",
    },
  },
  "mastercard-foundation": {
    category: "scholarship",
    countryCodes: "multiple",
    ageMin: null,
    ageMax: null,
    levels: ["undergraduate", "master"],
    interests: ["study", "leadership", "business", "science"],
    coverageType: "varies",
    language: {
      en: "Language requirements depend on the partner university.",
      es: "Los requisitos de idioma dependen de la universidad asociada.",
    },
    costs: {
      en: "Support varies by partner. It may include tuition, accommodation, books and living costs.",
      es: "El apoyo varía según el socio. Puede incluir matrícula, alojamiento, libros y gastos de vida.",
    },
    process: {
      en: "Check the official programme page, choose a partner university and follow that partner's admission and scholarship steps.",
      es: "Revisa la página oficial, elige una universidad asociada y sigue sus pasos de admisión y beca.",
    },
  },
  "commonwealth-scholarships": {
    category: "scholarship",
    countryCodes: ["GB"],
    ageMin: null,
    ageMax: null,
    levels: ["master", "phd"],
    interests: ["study", "research", "leadership", "science"],
    coverageType: "full",
    language: {
      en: "Proof of English ability is usually requested. Check the scholarship page.",
      es: "Suele pedirse prueba de nivel de inglés. Revisa la página de la beca.",
    },
    costs: {
      en: "Usually includes tuition, airfare, a living allowance and other approved costs. Confirm on the official page.",
      es: "Suele incluir matrícula, vuelo, asignación para vivir y otros costos aprobados. Confirma en la página oficial.",
    },
    process: {
      en: "Check the eligible-country list and scholarship themes, get an offer from a UK university and apply through the official route.",
      es: "Revisa la lista de países elegibles y temas de beca, obtén una oferta de una universidad del Reino Unido y aplica por la vía oficial.",
    },
  },
  educanada: {
    category: "scholarship",
    countryCodes: ["CA"],
    ageMin: null,
    ageMax: null,
    levels: ["undergraduate", "master", "phd", "research"],
    interests: ["study", "research", "science", "technology"],
    coverageType: "varies",
    language: {
      en: "English or French requirements depend on the institution and scholarship.",
      es: "Los requisitos de inglés o francés dependen de la institución y la beca.",
    },
    costs: {
      en: "Varies by scholarship. Some cover tuition, travel or research costs.",
      es: "Varía según la beca. Algunas cubren matrícula, viaje o costos de investigación.",
    },
    process: {
      en: "Use the official EduCanada search, open each scholarship record and follow the institution's application instructions.",
      es: "Usa la búsqueda oficial de EduCanada, abre cada registro de beca y sigue las instrucciones de la institución.",
    },
  },
};

export const OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "daad",
    name: "DAAD Study and Research Scholarships",
    organization: "German Academic Exchange Service (DAAD)",
    country: { en: "Germany", es: "Alemania" },
    type: { en: "Scholarship", es: "Beca" },
    eligibility: {
      en: "International students and graduates. Specific eligibility depends on the programme and your country.",
      es: "Estudiantes y graduados internacionales. La elegibilidad depende del programa y de tu país.",
    },
    requirements: {
      en: "Requirements vary by scholarship: academic records, language ability and a study or research plan may be requested.",
      es: "Los requisitos varían: pueden pedir expediente académico, nivel de idioma y un plan de estudio o investigación.",
    },
    deadline: {
      en: "Deadlines vary by scholarship. Check each entry in the official database.",
      es: "Las fechas varían según la beca. Revisa cada entrada en la base oficial.",
    },
    coverage: {
      en: "Varies by scholarship. Some include monthly payments, travel and insurance.",
      es: "Varía según la beca. Algunas incluyen pago mensual, viaje y seguro.",
    },
    url: "https://www.daad.de/en/study-and-research-in-germany/scholarships/",
    verified: "2026-12-16",
  },
  {
    id: "erasmus-mundus",
    name: "Erasmus Mundus Master's Scholarships",
    organization: "European Commission / EACEA",
    country: { en: "European Union countries", es: "Países de la Unión Europea" },
    type: { en: "Scholarship for a joint master's programme", es: "Beca para un máster conjunto" },
    eligibility: {
      en: "Applicants of any nationality who meet the requirements of a specific joint master's programme.",
      es: "Personas de cualquier nacionalidad que cumplan los requisitos de un máster conjunto específico.",
    },
    requirements: {
      en: "A recognised bachelor's degree, language ability and the documents listed by the chosen programme.",
      es: "Título universitario reconocido, nivel de idioma y los documentos que pida el programa elegido.",
    },
    deadline: {
      en: "Each master's programme sets its own application deadline. Check the official catalogue.",
      es: "Cada máster fija su propia fecha de solicitud. Revisa el catálogo oficial.",
    },
    coverage: {
      en: "Scholarships usually cover tuition, travel and a living allowance.",
      es: "Las becas suelen cubrir matrícula, viaje y una asignación para vivir.",
    },
    url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
    verified: "2026-12-16",
  },
  {
    id: "mastercard-foundation",
    name: "Mastercard Foundation Scholars Program",
    organization: "Mastercard Foundation",
    country: { en: "Multiple countries in Africa and other regions", es: "Varios países de África y otras regiones" },
    type: { en: "Scholarship and education support", es: "Beca y apoyo educativo" },
    eligibility: {
      en: "Young people with financial barriers and strong academic or leadership potential. Partner universities and programmes set local criteria.",
      es: "Jóvenes con barreras económicas y buen potencial académico o de liderazgo. Las universidades y programas asociados definen los criterios locales.",
    },
    requirements: {
      en: "Admission to a partner university or programme, plus the application steps for that partner.",
      es: "Admisión a una universidad o programa asociado y los pasos de solicitud de ese socio.",
    },
    deadline: {
      en: "Deadlines depend on each partner university. Check the official programme page and your chosen partner.",
      es: "Las fechas dependen de cada universidad asociada. Revisa la página oficial y el socio que elijas.",
    },
    coverage: {
      en: "Varies by partner. Support may include tuition, accommodation, books and living costs.",
      es: "Varía según el socio. El apoyo puede incluir matrícula, alojamiento, libros y gastos de vida.",
    },
    url: "https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/",
    verified: "2026-12-16",
  },
  {
    id: "commonwealth-scholarships",
    name: "Commonwealth Scholarships",
    organization: "Commonwealth Scholarship Commission in the UK",
    country: { en: "United Kingdom", es: "Reino Unido" },
    type: { en: "Scholarship for master's and PhD study", es: "Beca para máster y doctorado" },
    eligibility: {
      en: "Citizens of eligible Commonwealth countries with a strong academic record and financial need.",
      es: "Personas de países elegibles de la Mancomunidad con buen historial académico y necesidad económica.",
    },
    requirements: {
      en: "An offer from a UK university, references, a study plan and proof of English ability. Check each theme and country page.",
      es: "Una oferta de una universidad del Reino Unido, referencias, plan de estudio y prueba de inglés. Revisa cada tema y país.",
    },
    deadline: {
      en: "Deadlines vary by scholarship theme and country. Check the official scholarships page.",
      es: "Las fechas varían según el tema y el país. Revisa la página oficial de becas.",
    },
    coverage: {
      en: "Usually includes tuition, airfare, a living allowance and other approved costs.",
      es: "Suele incluir matrícula, vuelo, asignación para vivir y otros costos aprobados.",
    },
    url: "https://cscuk.fcdo.gov.uk/scholarships/",
    verified: "2026-12-16",
  },
  {
    id: "educanada",
    name: "EduCanada Scholarships",
    organization: "Government of Canada",
    country: { en: "Canada", es: "Canadá" },
    type: { en: "Scholarship information and search", es: "Información y búsqueda de becas" },
    eligibility: {
      en: "International students. Eligibility depends on each scholarship and institution.",
      es: "Estudiantes internacionales. La elegibilidad depende de cada beca e institución.",
    },
    requirements: {
      en: "Varies by scholarship and institution. Check the official EduCanada listings.",
      es: "Varía según la beca y la institución. Revisa los listados oficiales de EduCanada.",
    },
    deadline: {
      en: "Each scholarship sets its own deadline. Check the official search page.",
      es: "Cada beca tiene su propia fecha. Revisa la página oficial de búsqueda.",
    },
    coverage: {
      en: "Varies by scholarship. Some cover tuition, travel or research costs.",
      es: "Varía según la beca. Algunas cubren matrícula, viaje o investigación.",
    },
    url: "https://www.educanada.ca/scholarships-bourses/index.aspx?lang=eng",
    verified: "2026-12-16",
  },
];
