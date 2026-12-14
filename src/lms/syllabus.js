// UGC NET syllabus used to sort every quiz, material, video and flashcard.
// Paper 1 is the general paper; Paper 2 is English (code 30) with its 10 units.

export const PAPERS = [
  {
    id: 'Paper 1',
    label: 'Paper 1',
    title: 'General Paper on Teaching & Research Aptitude',
    units: [
      {
        id: 'p1-u1',
        numeral: 'I',
        name: 'Teaching Aptitude',
        subtopics: ['Teaching: Concepts & Levels', 'Learner Characteristics', 'Factors Affecting Teaching', 'Methods of Teaching', 'Teaching Support Systems', 'Evaluation Systems'],
      },
      {
        id: 'p1-u2',
        numeral: 'II',
        name: 'Research Aptitude',
        subtopics: ['Meaning & Types of Research', 'Methods of Research', 'Steps of Research', 'Thesis & Article Writing', 'ICT in Research', 'Research Ethics'],
      },
      {
        id: 'p1-u3',
        numeral: 'III',
        name: 'Comprehension',
        subtopics: ['Reading Passages'],
      },
      {
        id: 'p1-u4',
        numeral: 'IV',
        name: 'Communication',
        subtopics: ['Meaning & Types of Communication', 'Effective Communication', 'Barriers to Communication', 'Mass Media & Society'],
      },
      {
        id: 'p1-u5',
        numeral: 'V',
        name: 'Mathematical Reasoning & Aptitude',
        subtopics: ['Number Series & Codes', 'Relationships', 'Fractions, Percentages & Averages', 'Ratio, Time & Distance'],
      },
      {
        id: 'p1-u6',
        numeral: 'VI',
        name: 'Logical Reasoning',
        subtopics: ['Arguments & Structure', 'Deductive & Inductive Reasoning', 'Analogies', 'Venn Diagrams', 'Indian Logic (Pramanas)'],
      },
      {
        id: 'p1-u7',
        numeral: 'VII',
        name: 'Data Interpretation',
        subtopics: ['Sources & Types of Data', 'Graphical Representation', 'Data & Governance'],
      },
      {
        id: 'p1-u8',
        numeral: 'VIII',
        name: 'Information & Communication Technology (ICT)',
        subtopics: ['ICT Terminology', 'Internet, Intranet & E-mail', 'Digital Initiatives in Higher Education', 'ICT & Governance'],
      },
      {
        id: 'p1-u9',
        numeral: 'IX',
        name: 'People, Development & Environment',
        subtopics: ['Development & Environment', 'Human–Environment Interaction', 'Pollution & Health', 'Natural & Energy Resources', 'Natural Hazards & Disasters', 'Environmental Protection Acts'],
      },
      {
        id: 'p1-u10',
        numeral: 'X',
        name: 'Higher Education System',
        subtopics: ['Ancient Indian Learning', 'Higher Education after Independence', 'Value Education', 'Policies, Governance & Administration'],
      },
    ],
  },
  {
    id: 'Paper 2',
    label: 'Paper 2',
    title: 'English Literature (Code 30)',
    units: [
      {
        id: 'p2-u1',
        numeral: 'I',
        name: 'Drama',
        subtopics: ['Elizabethan & Jacobean Drama', 'Shakespeare', 'Restoration & 18th-Century Drama', 'Modern British Drama', 'American Drama', 'Indian Drama', 'European & World Drama', 'Drama Comprehension'],
      },
      {
        id: 'p2-u2',
        numeral: 'II',
        name: 'Poetry',
        subtopics: ['Chaucer to the Renaissance', 'Metaphysical & Neoclassical Poetry', 'Romantic Poetry', 'Victorian Poetry', 'Modern & Contemporary Poetry', 'American Poetry', 'Indian English Poetry', 'Poetry Comprehension'],
      },
      {
        id: 'p2-u3',
        numeral: 'III',
        name: 'Fiction, Short Story',
        subtopics: ['Rise of the Novel', 'Victorian Novel', 'Modern British Fiction', 'American Fiction', 'Indian Writing in English', 'African Literature', 'Postcolonial & World Fiction', 'Short Story'],
      },
      {
        id: 'p2-u4',
        numeral: 'IV',
        name: 'Non-Fictional Prose',
        subtopics: ['Renaissance & 18th-Century Essays', 'Romantic & Victorian Prose', 'Modern Prose', 'Life Writing', 'Indian Non-Fiction', 'Prose Comprehension'],
      },
      {
        id: 'p2-u5',
        numeral: 'V',
        name: 'Language: Concepts, Theories & Pedagogy',
        subtopics: ['Basic Concepts of Linguistics', 'Phonetics & Phonology', 'Morphology & Syntax', 'Semantics & Pragmatics', 'Sociolinguistics', 'ELT Methods & Pedagogy', 'English in Use'],
      },
      {
        id: 'p2-u6',
        numeral: 'VI',
        name: 'English in India: History, Evolution & Future',
        subtopics: ['English under Colonial Rule', 'Indian English & Its Varieties', 'English and Indian Languages', 'English in Contemporary India'],
      },
      {
        id: 'p2-u7',
        numeral: 'VII',
        name: 'Cultural Studies',
        subtopics: ['Foundations of Cultural Studies', 'Popular Culture & Media', 'Gender & Sexuality', 'Race, Caste & Ethnicity', 'Film Studies', 'Digital Culture'],
      },
      {
        id: 'p2-u8',
        numeral: 'VIII',
        name: 'Literary Criticism',
        subtopics: ['Classical Criticism', 'Renaissance & Neoclassical Criticism', 'Romantic & Victorian Criticism', 'New Criticism & Formalism', 'Indian Poetics'],
      },
      {
        id: 'p2-u9',
        numeral: 'IX',
        name: 'Literary Theory Post World War II',
        subtopics: ['Structuralism', 'Post-structuralism & Deconstruction', 'Postcolonialism', 'Feminism', 'Marxism', 'Psychoanalysis', 'New Historicism & Cultural Materialism', 'Reader-Response', 'Ecocriticism', 'Postmodernism'],
      },
      {
        id: 'p2-u10',
        numeral: 'X',
        name: 'Research Methods & Materials in English',
        subtopics: ['Research Methodology', 'Research Ethics & Plagiarism', 'MLA Documentation', 'Thesis & Dissertation Writing', 'Archival & Digital Resources'],
      },
    ],
  },
];

export const OTHER_UNIT = { numeral: '', name: 'Other topics', subtopics: [] };

export function getPaper(paperId) {
  return PAPERS.find((p) => p.id === paperId) || PAPERS[1];
}

export function getUnit(unitId) {
  for (const paper of PAPERS) {
    const unit = paper.units.find((u) => u.id === unitId);
    if (unit) return unit;
  }
  return null;
}

// Older items only had a free-text "subject"; these rules place them in the syllabus.
const SUBJECT_RULES = [
  [/strategic essential|third space|subaltern|postcolonial theory|literary theory/i, 'p2-u9', 'Postcolonialism'],
  [/african|nigeria|kenya|zimbabwe|botswana|egypt|francophone|ghana|pan-?african/i, 'p2-u3', 'African Literature'],
  [/regional|indian writing|tamil/i, 'p2-u3', 'Indian Writing in English'],
  [/elt|pronunciation|pedagogy/i, 'p2-u5', 'ELT Methods & Pedagogy'],
  [/phonetic|phonolog/i, 'p2-u5', 'Phonetics & Phonology'],
  [/cultural|media/i, 'p2-u7', 'Popular Culture & Media'],
  [/\bai\b|digital humanities|artificial/i, 'p2-u10', 'Archival & Digital Resources'],
  [/feminis/i, 'p2-u9', 'Feminism'],
  [/marxis/i, 'p2-u9', 'Marxism'],
  [/deconstruct|derrida/i, 'p2-u9', 'Post-structuralism & Deconstruction'],
  [/postcolonial/i, 'p2-u9', 'Postcolonialism'],
  [/drama|shakespeare/i, 'p2-u1', 'Shakespeare'],
  [/poetry|poet/i, 'p2-u2', 'Modern & Contemporary Poetry'],
  [/criticism/i, 'p2-u8', 'Classical Criticism'],
  [/ict|digital|communication/i, 'p1-u8', 'ICT Terminology'],
  [/research/i, 'p1-u2', 'Methods of Research'],
  [/teaching/i, 'p1-u1', 'Methods of Teaching'],
];

/** Where an item sits in the syllabus: { paper, unitId, subtopic }. unitId 'other' means unsorted. */
export function placeItem(item = {}) {
  const paper = item.paper === 'Paper 1' ? 'Paper 1' : 'Paper 2';
  if (item.unit && getUnit(item.unit)) {
    return { paper: item.unit.startsWith('p1') ? 'Paper 1' : 'Paper 2', unitId: item.unit, subtopic: item.subtopic || '' };
  }
  const text = [item.subject, item.module, item.title].filter(Boolean).join(' ');
  const prefix = paper === 'Paper 1' ? 'p1' : 'p2';
  for (const [pattern, unitId, subtopic] of SUBJECT_RULES) {
    if (unitId.startsWith(prefix) && pattern.test(text)) return { paper, unitId, subtopic };
  }
  return { paper, unitId: 'other', subtopic: '' };
}

/** The fields to store on an item placed at a spot in the syllabus. */
export function placementFields({ paper, unitId, subtopic }) {
  const unit = getUnit(unitId);
  return {
    paper,
    unit: unit ? unitId : undefined,
    subtopic: unit ? subtopic || '' : '',
    subject: subtopic || unit?.name || 'General',
    module: [paper, unit?.name, subtopic].filter(Boolean).join(' • '),
  };
}

export function matchesPlacement(item, { paper, unitId, subtopic }) {
  const place = placeItem(item);
  if (paper && place.paper !== paper) return false;
  if (unitId && unitId !== '*' && place.unitId !== unitId) return false;
  if (subtopic && place.subtopic !== subtopic) return false;
  return true;
}

export function isPublished(card) {
  return card.published !== false;
}
