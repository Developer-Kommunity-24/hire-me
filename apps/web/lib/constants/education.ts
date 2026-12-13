export interface SearchableOption {
  value: string
  label?: string
  description?: string
  keywords?: string[]
}

export type SpecializationEntry = string | SearchableOption

export interface DegreeOffering {
  value: string
  label: string
  keywords: string[]
  aliases?: string[]
  specializations?: SpecializationEntry[]
}

/**
 * Curated list of colleges and universities across Mangaluru and Dakshina Kannada
 * (including DK24 network institutions) with abbreviations/locations for keyword search.
 */
export const MANGALORE_SCHOOL_OPTIONS: SearchableOption[] = [
  {
    value: 'St. Joseph Engineering College (SJEC), Vamanjoor',
    description: 'Vamanjoor, Mangaluru · VTU / Autonomous',
    keywords: ['sjec', 'st joseph', 'vamanjoor', 'sceptix', 'vtu', 'mangalore'],
  },
  {
    value: 'Sahyadri College of Engineering & Management (SCEM), Adyar',
    description: 'Adyar, Mangaluru · VTU / Autonomous',
    keywords: ['scem', 'sahyadri', 'adyar', 'vtu', 'mangalore'],
  },
  {
    value: 'National Institute of Technology Karnataka (NITK), Surathkal',
    description: 'Surathkal, Mangaluru · Institute of National Importance',
    keywords: ['nitk', 'nit', 'surathkal', 'mangalore'],
  },
  {
    value: 'Canara Engineering College (CEC), Benjanapadavu',
    description: 'Benjanapadavu, Bantwal · VTU',
    keywords: ['cec', 'canara', 'benjanapadavu', 'bantwal', 'vtu', 'mangalore'],
  },
  {
    value: 'N.M.A.M. Institute of Technology (NMAMIT), Nitte',
    description: 'Nitte · Nitte Deemed to be University',
    keywords: ['nmamit', 'nitte', 'flc', 'finite loop', 'karkala'],
  },
  {
    value: 'Mangalore Institute of Technology & Engineering (MITE), Moodabidri',
    description: 'Moodabidri · VTU / Autonomous',
    keywords: ['mite', 'moodabidri', 'moodbidri', 'vtu', 'mangalore'],
  },
  {
    value: 'Srinivas Institute of Technology (SIT), Valachil',
    description: 'Valachil, Mangaluru · VTU',
    keywords: ['sit', 'srinivas', 'valachil', 'techbots', 'vtu', 'mangalore'],
  },
  {
    value: 'Srinivas University — Institute of Engineering & Technology, Mukka',
    description: 'Mukka, Mangaluru · Srinivas University',
    keywords: ['srinivas university', 'su', 'mukka', 'surathkal', 'mangalore'],
  },
  {
    value: 'A.J. Institute of Engineering & Technology (AJIET), Kottara Chowki',
    description: 'Kottara Chowki, Mangaluru · VTU',
    keywords: ['ajiet', 'aj', 'kottara', 'vtu', 'mangalore'],
  },
  {
    value: 'P.A. College of Engineering (PACE), Nadupadav',
    description: 'Nadupadav, Deralakatte · VTU',
    keywords: ['pace', 'pa', 'nadupadav', 'deralakatte', 'vtu', 'mangalore'],
  },
  {
    value: 'Yenepoya Institute of Technology (YIT), Moodabidri',
    description: 'Moodabidri · VTU',
    keywords: ['yit', 'yenepoya', 'moodabidri', 'moodbidri', 'vtu'],
  },
  {
    value: 'Yenepoya (Deemed to be University), Deralakatte',
    description: 'Deralakatte, Mangaluru · Deemed University',
    keywords: ['yenepoya university', 'deralakatte', 'mangalore'],
  },
  {
    value: "Alva's Institute of Engineering & Technology (AIET), Moodabidri",
    description: 'Moodabidri · VTU',
    keywords: ['aiet', 'alvas', 'alvas engineering', 'moodabidri', 'moodbidri', 'vtu'],
  },
  {
    value: 'Shree Devi Institute of Technology (SDIT), Kenjar',
    description: 'Kenjar, Mangaluru · VTU',
    keywords: ['sdit', 'shree devi', 'kenjar', 'airport', 'vtu', 'mangalore'],
  },
  {
    value: 'Bearys Institute of Technology (BIT), Innoli',
    description: 'Innoli, Deralakatte · VTU',
    keywords: ['bit', 'bearys', 'innoli', 'deralakatte', 'vtu', 'mangalore'],
  },
  {
    value: 'Karavali Institute of Technology (KIT), Neermarga',
    description: 'Neermarga, Mangaluru · VTU',
    keywords: ['kit', 'karavali', 'neermarga', 'vtu', 'mangalore'],
  },
  {
    value: 'Vivekananda College of Engineering & Technology (VCET), Puttur',
    description: 'Puttur, Dakshina Kannada · VTU',
    keywords: ['vcet', 'vivekananda', 'puttur', 'vtu', 'dk'],
  },
  {
    value: 'K.V.G. College of Engineering (KVGCE), Sullia',
    description: 'Sullia, Dakshina Kannada · VTU',
    keywords: ['kvg', 'kvgce', 'sullia', 'vtu', 'dk'],
  },
  {
    value: 'St. Aloysius (Deemed to be University), Mangaluru',
    description: 'Light House Hill, Mangaluru',
    keywords: ['st aloysius', 'aloysius', 'sac', 'aimit', 'mangaluru', 'mangalore'],
  },
  {
    value: 'St. Agnes College (Autonomous), Mangaluru',
    description: 'Bendoor, Mangaluru',
    keywords: ['st agnes', 'agnes', 'bendoor', 'mangaluru', 'mangalore'],
  },
  {
    value: 'Mangalore University, Konaje',
    description: 'Mangalagangothri, Konaje',
    keywords: ['mangalore university', 'mu', 'konaje', 'mangalagangothri'],
  },
  {
    value: 'University College, Hampankatta',
    description: 'Hampankatta, Mangaluru · Mangalore University',
    keywords: ['university college', 'hampankatta', 'mangalore university'],
  },
  {
    value: 'Canara College, Kodialbail',
    description: 'Kodialbail, Mangaluru · Mangalore University',
    keywords: ['canara college', 'kodialbail', 'mangalore'],
  },
  {
    value: "Alva's College, Moodabidri",
    description: 'Moodabidri · Autonomous',
    keywords: ['alvas college', 'moodabidri', 'moodbidri'],
  },
  {
    value: 'SDM College (Autonomous), Ujire',
    description: 'Ujire, Dakshina Kannada',
    keywords: ['sdm', 'ujire', 'belthangady', 'dk'],
  },
  {
    value: 'SDM Postgraduate Centre for Management Studies & Research, Mangaluru',
    description: 'Kodialbail, Mangaluru',
    keywords: ['sdm mba', 'sdmpg', 'kodialbail', 'mangaluru'],
  },
  {
    value: "Besant Women's College, Mangaluru",
    description: 'Kodialbail, Mangaluru',
    keywords: ['besant', 'kodialbail', 'womens', 'mangalore'],
  },
  {
    value: 'Milagres College, Mangaluru',
    description: 'Hampankatta, Mangaluru',
    keywords: ['milagres', 'hampankatta', 'mangalore'],
  },
  {
    value: 'Padua College of Commerce & Management, Nanthoor',
    description: 'Nanthoor, Mangaluru',
    keywords: ['padua', 'nanthoor', 'mangalore'],
  },
  {
    value: 'Govinda Dasa College, Surathkal',
    description: 'Surathkal, Mangaluru',
    keywords: ['gdc', 'govinda dasa', 'surathkal', 'mangalore'],
  },
  {
    value: 'Karnataka (Govt.) Polytechnic (KPT), Kadri',
    description: 'Kadri Hills, Mangaluru · Diploma',
    keywords: ['kpt', 'polytechnic', 'kadri', 'diploma', 'mangalore'],
  },
]

const ENGINEERING_DEGREE_VALUE = 'B.E. / B.Tech'

export const BE_BTECH_SPECIALIZATIONS: SearchableOption[] = [
  {
    value: 'Aeronautical Engineering',
    keywords: ['ae', 'aero'],
  },
  {
    value: 'Aerospace Engineering',
    keywords: ['aerospace'],
  },
  {
    value: 'Artificial Intelligence & Data Science (AI & DS)',
    keywords: ['aids', 'ai & ds', 'ai/ds', 'ad'],
  },
  {
    value: 'Artificial Intelligence & Machine Learning (AI & ML)',
    keywords: ['aiml', 'ai & ml', 'ai/ml', 'ci'],
  },
  {
    value: 'Automobile Engineering',
    keywords: ['au', 'auto'],
  },
  {
    value: 'Biomedical Engineering',
    keywords: ['bme', 'biomedical'],
  },
  {
    value: 'Biotechnology',
    keywords: ['bt', 'biotech'],
  },
  {
    value: 'Chemical Engineering',
    keywords: ['ch', 'chem'],
  },
  {
    value: 'Civil Engineering',
    keywords: ['ce', 'civil'],
  },
  {
    value: 'Computational & Data Science (CDS)',
    keywords: ['cds'],
  },
  {
    value: 'Computer Science & Business Systems (CSBS)',
    keywords: ['csbs'],
  },
  {
    value: 'Computer Science & Design (CSD)',
    keywords: ['csd', 'cg'],
  },
  {
    value: 'Computer Science & Engineering (AI & ML)',
    keywords: ['cse(aiml)', 'cse (aiml)', 'cse aiml', 'ci'],
  },
  {
    value: 'Computer Science & Engineering (CSE)',
    keywords: ['cse', 'cs', 'computer science'],
  },
  {
    value: 'Computer Science & Engineering (Cyber Security)',
    keywords: ['cse(cs)', 'cse cyber', 'cy', 'cybersecurity', 'cyber security'],
  },
  {
    value: 'Computer Science & Engineering (Data Science)',
    keywords: ['cse(ds)', 'cse (ds)', 'cse ds', 'cd', 'data science'],
  },
  {
    value: 'Computer Science & Engineering (IoT & Cyber Security including Blockchain Technology)',
    keywords: [
      'cse(icb)',
      'cse (icb)',
      'cse icb',
      'cse-icb',
      'icb',
      'iot',
      'internet of things',
      'cyber security',
      'cybersecurity',
      'blockchain',
    ],
  },
  {
    value: 'Computer Science & Financial Technology',
    keywords: ['csft', 'fintech', 'financial technology'],
  },
  {
    value: 'Cyber Physical Systems',
    keywords: ['cps'],
  },
  {
    value: 'Electrical & Electronics Engineering (EEE)',
    keywords: ['eee', 'ee'],
  },
  {
    value: 'Electronics & Communication Engineering (ECE)',
    keywords: ['ece', 'ec'],
  },
  {
    value: 'Electronics & Computer Engineering',
    keywords: ['ecm'],
  },
  {
    value: 'Electronics Engineering (VLSI Design & Technology)',
    keywords: ['vlsi', 'evdt'],
  },
  {
    value: 'Industrial Engineering & Management',
    keywords: ['iem', 'industrial'],
  },
  {
    value: 'Industrial Production Engineering',
    keywords: ['ipe', 'ip', 'production'],
  },
  {
    value: 'Information Science & Engineering (ISE)',
    keywords: ['ise', 'is', 'information science'],
  },
  {
    value: 'Information Technology (IT)',
    keywords: ['it', 'information technology'],
  },
  {
    value: 'Mechanical Engineering',
    keywords: ['me', 'mech'],
  },
  {
    value: 'Mechatronics Engineering',
    keywords: ['mt', 'mechatronics'],
  },
  {
    value: 'Metallurgical & Materials Engineering',
    keywords: ['mme', 'metallurgy', 'materials'],
  },
  {
    value: 'Mining Engineering',
    keywords: ['mn', 'mining'],
  },
  {
    value: 'Robotics & Artificial Intelligence',
    keywords: ['rai', 'robotics'],
  },
  {
    value: 'Textile Technology',
    keywords: ['tx', 'textile'],
  },
]

export const DEGREE_OFFERINGS: DegreeOffering[] = [
  {
    value: ENGINEERING_DEGREE_VALUE,
    label: ENGINEERING_DEGREE_VALUE,
    keywords: [
      'be',
      'btech',
      'b.e',
      'b.tech',
      'bachelor of engineering',
      'bachelor of technology',
      'engineering',
    ],
    aliases: [
      'b.e',
      'b.e.',
      'b.tech',
      'b.tech.',
      'be',
      'btech',
      'bachelors in engineering',
      'bachelor of engineering',
      'bachelor of technology',
    ],
    specializations: BE_BTECH_SPECIALIZATIONS,
  },
  {
    value: 'B.C.A.',
    label: 'B.C.A.',
    keywords: ['bca', 'bachelor of computer applications', 'computer applications'],
    aliases: ['bca', 'b.c.a'],
  },
  {
    value: 'B.Sc.',
    label: 'B.Sc.',
    keywords: ['bsc', 'b.sc', 'b.s', 'bachelor of science', 'science'],
    aliases: ['bsc', 'b.sc', 'bs', 'b.s'],
  },
  {
    value: 'B.B.A.',
    label: 'B.B.A.',
    keywords: ['bba', 'b.b.a', 'bachelor of business administration', 'management'],
    aliases: ['bba', 'b.b.a'],
  },
  {
    value: 'B.Com.',
    label: 'B.Com.',
    keywords: ['bcom', 'b.com', 'bachelor of commerce', 'commerce'],
    aliases: ['bcom', 'b.com'],
  },
  {
    value: 'B.A.',
    label: 'B.A.',
    keywords: ['ba', 'b.a', 'bachelor of arts', 'arts'],
    aliases: ['ba', 'b.a'],
  },
  {
    value: 'M.Tech',
    label: 'M.Tech',
    keywords: ['mtech', 'm.tech', 'me', 'm.e', 'master of technology', 'master of engineering'],
    aliases: ['mtech', 'm.tech', 'me', 'm.e'],
  },
  {
    value: 'M.C.A.',
    label: 'M.C.A.',
    keywords: ['mca', 'm.c.a', 'master of computer applications'],
    aliases: ['mca', 'm.c.a'],
  },
  {
    value: 'M.Sc.',
    label: 'M.Sc.',
    keywords: ['msc', 'm.sc', 'ms', 'm.s', 'master of science'],
    aliases: ['msc', 'm.sc', 'ms', 'm.s'],
  },
  {
    value: 'M.B.A.',
    label: 'M.B.A.',
    keywords: ['mba', 'm.b.a', 'master of business administration'],
    aliases: ['mba', 'm.b.a'],
  },
  {
    value: 'Diploma',
    label: 'Diploma',
    keywords: ['diploma', 'polytechnic'],
    aliases: ['diploma'],
  },
  {
    value: 'Ph.D.',
    label: 'Ph.D.',
    keywords: ['phd', 'ph.d', 'doctorate', 'doctoral'],
    aliases: ['phd', 'ph.d'],
  },
]

export const DEGREE_OPTIONS: SearchableOption[] = DEGREE_OFFERINGS.map((degree) => ({
  value: degree.value,
  label: degree.label,
  keywords: degree.keywords,
}))

function toSpecializationOption(entry: SpecializationEntry): SearchableOption {
  return typeof entry === 'string' ? { value: entry } : entry
}

export function findDegreeOffering(degreeValue: string): DegreeOffering | undefined {
  const normalized = degreeValue.trim().toLowerCase()
  if (!normalized) return undefined

  return DEGREE_OFFERINGS.find(
    (offering) =>
      offering.value.toLowerCase() === normalized ||
      offering.label.toLowerCase() === normalized ||
      offering.aliases?.some((alias) => normalized === alias || normalized.startsWith(`${alias} `)),
  )
}

/**
 * Returns true when the given degree maps to B.E. / B.Tech, which offers a preset
 * dropdown of standard engineering branches. All other degrees use a plain text input.
 */
export function isEngineeringDegree(degreeValue: string): boolean {
  return findDegreeOffering(degreeValue)?.value === ENGINEERING_DEGREE_VALUE
}

/**
 * Returns specialization dropdown options tailored to the chosen degree.
 * Only B.E. / B.Tech provides curated branch options; other degrees return an empty list.
 */
export function getSpecializationOptionsForDegree(degreeValue: string): SearchableOption[] {
  const offering = findDegreeOffering(degreeValue)
  return offering?.specializations?.map(toSpecializationOption) ?? []
}

/**
 * Clears an existing specialization when switching to B.E. / B.Tech if the existing
 * value is not one of the standard B.E. / B.Tech branches.
 */
export function shouldClearSpecializationOnDegreeChange(
  nextDegree: string,
  currentSpecialization: string,
): boolean {
  const trimmedSpec = currentSpecialization.trim()
  if (!trimmedSpec) return false

  const nextOffering = findDegreeOffering(nextDegree)
  if (!nextOffering?.specializations) return false

  return !nextOffering.specializations.some((entry) => {
    const spec = toSpecializationOption(entry)
    return spec.value.toLowerCase() === trimmedSpec.toLowerCase()
  })
}
