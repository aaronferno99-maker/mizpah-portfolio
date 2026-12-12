export const SUBJECT_FOCUS_GUIDES = {
  'Teaching & Research Aptitude': {
    paper: 'Paper 1',
    tip: 'Practice 15 minutes daily on Bloom’s Taxonomy levels, experimental vs. ex-post facto research designs, and probability sampling formulas.',
    actionLabel: 'Revise Paper 1 Flashcards',
  },
  'Communication & ICT': {
    paper: 'Paper 1',
    tip: 'Focus on classroom communication barriers, synchronous vs. asynchronous LMS tools, and digital initiatives (SWAYAM, NPTEL, INFLIBNET).',
    actionLabel: 'Open Paper 1 Materials',
  },
  'Literary Theory & Postcolonialism': {
    paper: 'Paper 2',
    tip: 'Map each theorist (Spivak, Bhabha, Said, Derrida) to 2 core terms, exact publication years, and apply them to sample passages.',
    actionLabel: 'Review Theory Flipbook',
  },
  'Regional & Indian Writing in English': {
    paper: 'Paper 2',
    tip: 'Create timeline pairs linking Tamil/Indian authors (Ponneelan, Perumal Murugan, Madhaviah, Joe D’Cruz) with themes and historical settings.',
    actionLabel: 'Revise Regional Lit Deck',
  },
  'ELT & Pronunciation Pedagogy': {
    paper: 'Paper 2',
    tip: 'Concentrate on LSRW assessment rubrics, World Englishes intelligibility frameworks, and IPA phonetic contrasts.',
    actionLabel: 'Practice ELT Quiz',
  },
};

export function diagnoseStudentSubjects(subjectScores = {}) {
  const entries = Object.entries(subjectScores);
  if (!entries.length) {
    return {
      weakestSubject: 'Teaching & Research Aptitude',
      weakestScore: 60,
      guide: SUBJECT_FOCUS_GUIDES['Teaching & Research Aptitude'],
      allSubjects: [],
    };
  }
  const sorted = [...entries].sort((a, b) => a[1] - b[1]);
  const [weakestSubject, weakestScore] = sorted[0];
  return {
    weakestSubject,
    weakestScore,
    guide:
      SUBJECT_FOCUS_GUIDES[weakestSubject] ||
      SUBJECT_FOCUS_GUIDES['Literary Theory & Postcolonialism'],
    allSubjects: entries.map(([name, score]) => ({
      name,
      score,
      paper: SUBJECT_FOCUS_GUIDES[name]?.paper || 'Paper 2',
      needsFocus: score < 72,
    })),
  };
}

export const INITIAL_LMS_DATA = {
  users: {
    instructor: {
      id: 'inst-1',
      role: 'instructor',
      name: 'Mizpah R',
      firstName: 'Mizpah',
      email: 'mizpahrobin@gmail.com',
      title: 'Professor / UGC Senior Research Fellow • Course Lead',
      avatar: './lms-avatar.jpg',
    },
    pendingStudents: [
      {
        id: 'pend-1',
        name: 'Sneha L',
        firstName: 'Sneha',
        email: 'sneha.eng@msuniv.ac.in',
        targetPaper: 'Paper 1 & Paper 2',
        requestedAt: '15 mins ago',
      },
      {
        id: 'pend-2',
        name: 'Vikram R',
        firstName: 'Vikram',
        email: 'vikram.net@msuniv.ac.in',
        targetPaper: 'Paper 2 (English)',
        requestedAt: '1 hr ago',
      },
    ],
    students: [
      {
        id: 'stu-1',
        role: 'student',
        name: 'Ananya S',
        firstName: 'Ananya',
        email: 'ananya.student@msuniv.ac.in',
        level: 'Proficient',
        levelNumber: 4,
        progress: 82,
        avgScore: 86,
        hoursStudied: 34.6,
        streakDays: 7,
        completedIds: ['mat-1', 'vid-1', 'ppt-1'],
        subjectScores: {
          'Teaching & Research Aptitude': 64,
          'Communication & ICT': 78,
          'Literary Theory & Postcolonialism': 88,
          'Regional & Indian Writing in English': 91,
          'ELT & Pronunciation Pedagogy': 84,
        },
        quizResults: {
          'quiz-1': { score: 88, date: '2 days ago', answers: [1, 0, 1] },
        },
      },
      {
        id: 'stu-2',
        role: 'student',
        name: 'Karthik V',
        firstName: 'Karthik',
        email: 'karthik.student@msuniv.ac.in',
        level: 'Scholar',
        levelNumber: 5,
        progress: 94,
        avgScore: 93,
        hoursStudied: 42.1,
        streakDays: 12,
        completedIds: ['mat-1', 'mat-2', 'vid-1', 'ppt-1', 'quiz-1'],
        subjectScores: {
          'Teaching & Research Aptitude': 90,
          'Communication & ICT': 92,
          'Literary Theory & Postcolonialism': 96,
          'Regional & Indian Writing in English': 95,
          'ELT & Pronunciation Pedagogy': 82,
        },
        quizResults: {},
      },
      {
        id: 'stu-3',
        role: 'student',
        name: 'Divya M',
        firstName: 'Divya',
        email: 'divya.student@msuniv.ac.in',
        level: 'Intermediate',
        levelNumber: 3,
        progress: 64,
        avgScore: 74,
        hoursStudied: 22.8,
        streakDays: 5,
        completedIds: ['mat-1', 'vid-2'],
        subjectScores: {
          'Teaching & Research Aptitude': 70,
          'Communication & ICT': 76,
          'Literary Theory & Postcolonialism': 58,
          'Regional & Indian Writing in English': 79,
          'ELT & Pronunciation Pedagogy': 72,
        },
        quizResults: {},
      },
      {
        id: 'stu-4',
        role: 'student',
        name: 'Rohan K',
        firstName: 'Rohan',
        email: 'rohan.student@msuniv.ac.in',
        level: 'Beginner',
        levelNumber: 2,
        progress: 48,
        avgScore: 61,
        hoursStudied: 12.4,
        streakDays: 3,
        completedIds: ['vid-1'],
        subjectScores: {
          'Teaching & Research Aptitude': 56,
          'Communication & ICT': 62,
          'Literary Theory & Postcolonialism': 52,
          'Regional & Indian Writing in English': 68,
          'ELT & Pronunciation Pedagogy': 59,
        },
        quizResults: {},
      },
      {
        id: 'stu-5',
        role: 'student',
        name: 'Meera P',
        firstName: 'Meera',
        email: 'meera.student@msuniv.ac.in',
        level: 'Proficient',
        levelNumber: 4,
        progress: 78,
        avgScore: 84,
        hoursStudied: 29.5,
        streakDays: 6,
        completedIds: ['mat-2', 'ppt-2'],
        subjectScores: {
          'Teaching & Research Aptitude': 80,
          'Communication & ICT': 85,
          'Literary Theory & Postcolonialism': 83,
          'Regional & Indian Writing in English': 87,
          'ELT & Pronunciation Pedagogy': 66,
        },
        quizResults: {},
      },
      {
        id: 'stu-6',
        role: 'student',
        name: 'Arjun T',
        firstName: 'Arjun',
        email: 'arjun.student@msuniv.ac.in',
        level: 'Scholar',
        levelNumber: 5,
        progress: 91,
        avgScore: 90,
        hoursStudied: 39.0,
        streakDays: 9,
        completedIds: ['mat-1', 'quiz-1', 'quiz-2'],
        subjectScores: {
          'Teaching & Research Aptitude': 88,
          'Communication & ICT': 84,
          'Literary Theory & Postcolonialism': 92,
          'Regional & Indian Writing in English': 94,
          'ELT & Pronunciation Pedagogy': 89,
        },
        quizResults: {},
      },
    ],
  },

  weeklyActivity: [
    { day: 'Mon', hours: 3.4, completions: 14, color: '#a78bfa' },
    { day: 'Tue', hours: 4.8, completions: 21, color: '#f472b6' },
    { day: 'Wed', hours: 3.9, completions: 17, color: '#fb923c' },
    { day: 'Thu', hours: 5.5, completions: 26, color: '#facc15' },
    { day: 'Fri', hours: 3.6, completions: 16, color: '#86efac' },
    { day: 'Sat', hours: 4.4, completions: 19, color: '#60a5fa' },
    { day: 'Sun', hours: 4.1, completions: 18, color: '#c084fc' },
  ],

  flashcards: [
    {
      id: 'fc-1',
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      keyword: 'Strategic Essentialism',
      cue: 'Postcolonial Agency & Subaltern Politics',
      definition:
        'A temporary solidarity tactic where marginalized groups mobilize around a shared identity for political resistance without endorsing permanent essentialist categories.',
      author: 'Gayatri Chakravorty Spivak',
      work: 'Can the Subaltern Speak? / In Other Worlds',
      year: '1988',
      examTip:
        'Contrast with Homi Bhabha’s "Hybridity" and remember Spivak warns that essentialism is strictly strategic, not ontological.',
    },
    {
      id: 'fc-2',
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      keyword: 'Third Space of Enunciation',
      cue: 'Cultural Hybridity & Negotiation',
      definition:
        'An ambivalent liminal cultural zone where colonial authority and indigenous signification collide, producing new hybrid identities.',
      author: 'Homi K. Bhabha',
      work: 'The Location of Culture',
      year: '1994',
      examTip:
        'Often paired with "Mimicry" ("almost the same, but not quite") in Paper 2 match-the-following questions.',
    },
    {
      id: 'fc-3',
      paper: 'Paper 2',
      subject: 'Regional & Indian Writing in English',
      keyword: 'Karisal Seemai & Oyilattam',
      cue: 'South Tamil Nadu Agrarian Memory',
      definition:
        'Black-soil cotton belt narrative ecology where folk dance (Oyilattam) embodies community resilience, class struggle, and oral history.',
      author: 'Ponneelan',
      work: 'Black Soil (Karisal)',
      year: '1976',
      examTip:
        'Connect agrarian ecology in Ponneelan with coastal Pearl Fishery Coast ecology in Joe D’Cruz’s Ocean Rimmed World.',
    },
    {
      id: 'fc-4',
      paper: 'Paper 1',
      subject: 'Teaching & Research Aptitude',
      keyword: 'Ex-Post Facto Research',
      cue: 'Non-Manipulative Cause-Effect Inquiry',
      definition:
        'Empirical research conducted after an event has occurred where the independent variable cannot be manipulated by the researcher.',
      author: 'Fred N. Kerlinger',
      work: 'Foundations of Behavioral Research',
      year: '1964',
      examTip:
        'Paper 1 keyword clue: "already happened" or "retrospective causal-comparative" = Ex-post facto (never true experimental).',
    },
    {
      id: 'fc-5',
      paper: 'Paper 1',
      subject: 'Teaching & Research Aptitude',
      keyword: 'Bloom’s Revised Taxonomy',
      cue: 'Cognitive Domain Hierarchy',
      definition:
        'Six progressive cognitive levels: Remembering → Understanding → Applying → Analyzing → Evaluating → Creating.',
      author: 'Lorin Anderson & David Krathwohl',
      work: 'A Taxonomy for Learning, Teaching, and Assessing',
      year: '2001',
      examTip:
        'Remember the top two levels flipped in 2001: "Evaluating" is 5th and "Creating" (verb form) is 6th!',
    },
    {
      id: 'fc-6',
      paper: 'Paper 2',
      subject: 'ELT & Pronunciation Pedagogy',
      keyword: 'Mutual Intelligibility Principle',
      cue: 'Multilingual Pronunciation Pedagogy',
      definition:
        'Prioritizing clear, comprehensible speech across global varieties of English rather than forcing native-speaker accent assimilation.',
      author: 'Jennifer Jenkins',
      work: 'The Phonology of English as an International Language',
      year: '2000',
      examTip:
        'Key exam anchor: Lingua Franca Core (LFC) focuses on consonant clusters and nuclear stress for intelligibility.',
    },
  ],

  contents: [
    {
      id: 'quiz-1',
      type: 'quiz',
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      title: 'UGC-NET Paper 2: All 6 Question Formats Mock Test',
      module: 'Paper 2 • Critical Theory & Regional Fiction',
      description:
        'Covers Direct, Assertion & Reason, Match the Following, Chronological, Ascending/Descending & Statement Type questions with end-of-quiz explanations.',
      duration: '12 mins',
      timerMinutes: 12,
      releaseAt: null,
      isLocked: false,
      uploadedBy: 'Mizpah R',
      createdAt: 'Today',
      questions: [
        {
          id: 'q1',
          questionType: 'Direct',
          prompt: 'Which scholar introduced the concept of "Strategic Essentialism" in postcolonial theory?',
          options: [
            'Homi K. Bhabha',
            'Gayatri Chakravorty Spivak',
            'Edward Said',
            'Frantz Fanon',
          ],
          correctIndex: 1,
          explanation:
            'Gayatri Chakravorty Spivak introduced "Strategic Essentialism" to describe how marginalized collectives temporarily deploy a shared identity for political agency while critiquing fixed essences.',
          keywords: ['Direct', 'Strategic Essentialism', 'Spivak'],
        },
        {
          id: 'q2',
          questionType: 'Assertion & Reason',
          prompt: 'Given below are two statements, one labelled as Assertion (A) and the other as Reason (R):',
          assertion:
            'In Homi Bhabha’s postcolonial theory, the "Third Space of Enunciation" unsettles pure colonial authority.',
          reason:
            'Cultural meanings and signs are continuously translated and hybridized in the ambivalent encounter between colonizer and colonized.',
          options: [
            'Both (A) and (R) are true and (R) is the correct explanation of (A).',
            'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
            '(A) is true, but (R) is false.',
            '(A) is false, but (R) is true.',
          ],
          correctIndex: 0,
          explanation:
            'In The Location of Culture (1994), Bhabha demonstrates that cultural symbols are never fixed; hybridity in the Third Space directly explains why colonial authority becomes ambivalent.',
          keywords: ['Assertion & Reason', 'Third Space', 'Homi Bhabha', '1994'],
        },
        {
          id: 'q3',
          questionType: 'Match the Following',
          prompt: 'Match List I (Author) with List II (Literary Work):',
          listI: [
            '(a) Ponneelan',
            '(b) Joe D’Cruz',
            '(c) David Davidar',
            '(d) A. Madhaviah',
          ],
          listII: [
            '(i) Clarinda',
            '(ii) Black Soil',
            '(iii) The House of Blue Mangoes',
            '(iv) Ocean Rimmed World',
          ],
          options: [
            '(a)-(ii), (b)-(iv), (c)-(iii), (d)-(i)',
            '(a)-(iv), (b)-(ii), (c)-(i), (d)-(iii)',
            '(a)-(i), (b)-(iii), (c)-(ii), (d)-(iv)',
            '(a)-(iii), (b)-(i), (c)-(iv), (d)-(ii)',
          ],
          correctIndex: 0,
          explanation:
            'Ponneelan authored Black Soil (Karisal Seemai), Joe D’Cruz wrote Ocean Rimmed World, David Davidar wrote The House of Blue Mangoes, and A. Madhaviah authored Clarinda (1915).',
          keywords: ['Match the Following', 'Ponneelan', 'Joe D’Cruz', 'Madhaviah'],
        },
        {
          id: 'q4',
          questionType: 'Chronological Order',
          prompt: 'Arrange the following theoretical milestones in chronological order (earliest to latest):',
          sequenceItems: [
            '(i) Roland Barthes — "The Death of the Author"',
            '(ii) Donna Haraway — "A Cyborg Manifesto"',
            '(iii) Gayatri Spivak — "Can the Subaltern Speak?"',
            '(iv) Homi Bhabha — The Location of Culture',
          ],
          orderDirection: 'Chronological (Earliest to Latest)',
          options: [
            '(i), (ii), (iii), (iv)',
            '(ii), (i), (iii), (iv)',
            '(i), (iii), (ii), (iv)',
            '(iv), (iii), (ii), (i)',
          ],
          correctIndex: 0,
          explanation:
            'Barthes published "The Death of the Author" in 1967, Haraway published "A Cyborg Manifesto" in 1985, Spivak published "Can the Subaltern Speak?" in 1988, and Bhabha published The Location of Culture in 1994.',
          keywords: ['Chronological Order', '1967', '1985', '1988', '1994'],
        },
        {
          id: 'q5',
          questionType: 'Ascending / Descending Order',
          prompt:
            'Arrange these South Tamil Nadu novels in DESCENDING order of publication year (most recent first):',
          sequenceItems: [
            '(i) Estuary (Perumal Murugan, English trans.)',
            '(ii) Ocean Rimmed World (Joe D’Cruz, English trans.)',
            '(iii) The House of Blue Mangoes (David Davidar)',
            '(iv) Clarinda (A. Madhaviah)',
          ],
          orderDirection: 'Descending Order (Newest to Oldest)',
          options: [
            '(i), (ii), (iii), (iv)',
            '(iv), (iii), (ii), (i)',
            '(ii), (i), (iii), (iv)',
            '(i), (iii), (ii), (iv)',
          ],
          correctIndex: 0,
          explanation:
            'Descending chronological order runs from recent to earliest: Estuary (2020) → Ocean Rimmed World (2013) → The House of Blue Mangoes (2002) → Clarinda (1915).',
          keywords: ['Descending Order', 'Regional Fiction', 'Publication Timeline'],
        },
        {
          id: 'q6',
          questionType: 'Statement Type',
          prompt: 'Read Statement I and Statement II carefully and select the correct option:',
          statement1:
            'Structural Family Therapy (Salvador Minuchin) examines rigid vs. diffuse family boundaries in literary character analysis.',
          statement2:
            'Ecocriticism restricts itself solely to romantic nature poetry and ignores urban or industrial landscapes.',
          options: [
            'Both Statement I and Statement II are true.',
            'Both Statement I and Statement II are false.',
            'Statement I is true, but Statement II is false.',
            'Statement I is false, but Statement II is true.',
          ],
          correctIndex: 2,
          explanation:
            'Statement I is true (used in analyzing Perumal Murugan’s One Part Woman). Statement II is false because modern ecocriticism explicitly engages urban, coastal, and Anthropocene energy humanities.',
          keywords: ['Statement Type', 'Structural Family Therapy', 'Ecocriticism'],
        },
      ],
    },
    {
      id: 'quiz-p1',
      type: 'quiz',
      paper: 'Paper 1',
      subject: 'Teaching & Research Aptitude',
      title: 'Paper 1: Teaching & Research Aptitude (UGC-NET Formats)',
      module: 'Paper 1 • General Aptitude',
      description: 'Includes Statement Type, Ascending Order, Assertion & Reason, and Direct MCQs with full explanations.',
      duration: '8 mins',
      timerMinutes: 8,
      releaseAt: null,
      isLocked: false,
      uploadedBy: 'Mizpah R',
      createdAt: 'Today',
      questions: [
        {
          id: 'p1-q1',
          questionType: 'Ascending / Descending Order',
          prompt: 'Arrange the cognitive levels of Revised Bloom’s Taxonomy in ASCENDING order:',
          sequenceItems: [
            '(i) Remembering',
            '(ii) Applying',
            '(iii) Evaluating',
            '(iv) Creating',
          ],
          orderDirection: 'Ascending Order (Lowest to Highest)',
          options: [
            '(i), (ii), (iii), (iv)',
            '(iv), (iii), (ii), (i)',
            '(i), (iii), (ii), (iv)',
            '(ii), (i), (iii), (iv)',
          ],
          correctIndex: 0,
          explanation:
            'Anderson & Krathwohl’s 2001 revision arranges cognitive skills in ascending order: Remembering → Understanding → Applying → Analyzing → Evaluating → Creating.',
          keywords: ['Ascending Order', 'Bloom’s Taxonomy', '2001'],
        },
        {
          id: 'p1-q2',
          questionType: 'Statement Type',
          prompt: 'Read Statement I and Statement II on research methodology:',
          statement1:
            'In Ex-Post Facto research, the independent variable has already occurred and is not manipulated by the researcher.',
          statement2:
            'Snowball sampling is a probability sampling technique where every unit has a known non-zero chance of selection.',
          options: [
            'Both Statement I and Statement II are true.',
            'Both Statement I and Statement II are false.',
            'Statement I is true, but Statement II is false.',
            'Statement I is false, but Statement II is true.',
          ],
          correctIndex: 2,
          explanation:
            'Statement I is true for Ex-Post Facto ("after the fact") inquiry. Statement II is false because Snowball sampling is a non-probability referral sampling method.',
          keywords: ['Statement Type', 'Ex-Post Facto', 'Sampling'],
        },
      ],
    },
    {
      id: 'ppt-1',
      type: 'ppt',
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      title: 'Posthumanism & Cyborg Theory in Alita: Battle Angel',
      module: 'Paper 2 • Cultural & Media Studies',
      description: 'Interactive motion & sound slide deck on technological embodiment and cyborg agency.',
      duration: '4 slides',
      fileName: 'Posthumanism_Cyborg_Lecture.pptx',
      fileSize: '4.2 MB',
      uploadedBy: 'Mizpah R',
      createdAt: '2 days ago',
      slides: [
        {
          title: 'The Posthuman Body & Cybernetic Identity',
          badge: 'Slide 01 • Core Concept',
          summary:
            'Donna Haraway’s "A Cyborg Manifesto" (1985) dissolves rigid boundaries between human, animal, and machine.',
          bullets: [
            'Cyborg identity challenges biological essentialism in literary & film narratives.',
            'Enhancement shifts the body from organic vulnerability to engineered resilience.',
            'Exam link: Connect Haraway (1985) with Katherine Hayles’ How We Became Posthuman (1999).',
          ],
          speakerNote:
            'The posthuman body challenges biological essentialism by blending organic consciousness with cybernetic prosthesis.',
        },
        {
          title: 'Enhancement, Sporting & Spectacle in Motorball',
          badge: 'Slide 02 • Cultural Critique',
          summary:
            'Alita: Battle Angel (2019) stages cyborg bodies inside Motorball as commodified spectacle.',
          bullets: [
            'Bodies are upgraded not for liberation, but for competitive entertainment.',
            'Illustrates biopolitical control over working-class citizens in Iron City.',
            'Useful comparative angle alongside Suzanne Collins’ Hunger Games arena.',
          ],
          speakerNote:
            'Motorball turns technological enhancement into an arena of corporate biopolitical spectacle.',
        },
        {
          title: 'Weaponisation vs. Ethical Agency',
          badge: 'Slide 03 • Analytical Lens',
          summary:
            'Memory recovery allows Alita to reclaim Panzer Kunst beyond military programming.',
          bullets: [
            'Memory acts as resistance against technological erasure.',
            'Contrast militarized Berserker shell with empathetic moral choices.',
          ],
          speakerNote:
            'Recovered memory transforms Alita from a weaponised shell into an ethical agent.',
        },
        {
          title: 'Exam Application Checklist',
          badge: 'Slide 04 • UGC-NET Strategy',
          summary: 'Key terms and theorists to cite in Paper 2 Cultural Studies questions.',
          bullets: [
            'Donna Haraway — A Cyborg Manifesto (1985).',
            'N. Katherine Hayles — How We Became Posthuman (1999).',
            'Rosi Braidotti — The Posthuman (2013).',
          ],
          speakerNote:
            'Cite Haraway 1985, Hayles 1999, and Braidotti 2013 when framing posthuman film analysis.',
        },
      ],
    },
    {
      id: 'mat-1',
      type: 'material',
      paper: 'Paper 2',
      subject: 'Regional & Indian Writing in English',
      title: 'South Tamil Nadu Ecocriticism & Postcolonial Flipbook',
      module: 'Paper 2 • Interactive PDF Flipbook',
      description: 'Click highlighted terms in the flipbook for Definition, Year, Author, Book & Literary Analysis.',
      duration: '3 pages',
      fileName: 'South_TN_Ecocriticism_Flipbook.pdf',
      fileSize: '2.1 MB',
      uploadedBy: 'Mizpah R',
      createdAt: '4 days ago',
      flipbookPages: [
        {
          pageNumber: 1,
          heading: 'Coastal vs. Agrarian Ecologies in Tamil Fiction',
          paragraphs: [
            'Contemporary novels from South Tamil Nadu foreground how maritime livelihoods and agrarian belts negotiate colonial modernity. In Joe D’Cruz’s maritime epic, the Paravar community navigates geopolitical shifts through {{Ocean Rimmed World}}, revealing deep ecological knowledge.',
            'Similarly, {{Critical Regionalism}} in David Davidar’s fiction demonstrates how local architecture, climate resilience, and caste tensions resist flattened national narratives.',
          ],
        },
        {
          pageNumber: 2,
          heading: 'Postcolonial Conflict & Reformist Memory',
          paragraphs: [
            'Early Indian English reform novels interrogate social orthodoxy and women’s agency. A. Madhaviah’s {{Clarinda}} traces nineteenth-century social reformation and resistance against sati in Tirunelveli.',
            'Meanwhile, in postcolonial theory, {{Subaltern Agency}} asks whose voices survive archival erasure when reading marginalized histories.',
          ],
        },
        {
          pageNumber: 3,
          heading: 'AI Metaphor Analysis & Modern Pedagogies',
          paragraphs: [
            'Digital humanities extends close reading without replacing literary judgment. Applying {{Structural Family Therapy}} to Perumal Murugan’s fiction uncovers hidden kinship boundaries, while {{Ecocriticism}} links poetic imagery to Anthropocene climate anxiety.',
          ],
        },
      ],
      terms: [
        {
          term: 'Ocean Rimmed World',
          definition:
            'A monumental maritime novel chronicling three generations of the Paravar fishing community along Tamil Nadu’s Pearl Fishery Coast.',
          year: '2009 (Tamil: Korkai) / 2013 (English)',
          author: 'Joe D’Cruz',
          book: 'Ocean Rimmed World (Korkai)',
          analysisApplication:
            'Apply Blue Humanities & Coastal Ecocriticism to contrast mechanized trawling capitalism against indigenous sustainable fishing wisdom.',
        },
        {
          term: 'Critical Regionalism',
          definition:
            'An analytical framework valuing local geography, climate, and vernacular memory against homogenizing globalization.',
          year: '1983 (coined by Kenneth Frampton; literary adaptation 2002+)',
          author: 'David Davidar (novel) / Kenneth Frampton (concept)',
          book: 'The House of Blue Mangoes (2002)',
          analysisApplication:
            'Use to analyze how Chevathar’s monsoon rhythms and mangrove landscapes shape colonial conflict and communal identity.',
        },
        {
          term: 'Clarinda',
          definition:
            'One of the earliest Indian English historical novels depicting women’s emancipation and social reform in colonial Tinnevelly.',
          year: '1915',
          author: 'A. Madhaviah',
          book: 'Clarinda: A Historical Novel',
          analysisApplication:
            'Analyze through Feminist Historiography to show how Clarinda subverts patriarchal ritual coercion and builds educational spaces.',
        },
        {
          term: 'Subaltern Agency',
          definition:
            'The capacity of marginalized, non-elite subjects to speak, act, and contest dominant colonial or nationalist historiography.',
          year: '1988',
          author: 'Gayatri Chakravorty Spivak',
          book: 'Can the Subaltern Speak?',
          analysisApplication:
            'Examine archival silences in regional novels—ask who narrates, who is silenced, and how folk performance preserves counter-memory.',
        },
        {
          term: 'Structural Family Therapy',
          definition:
            'A therapeutic framework examining family subsystems, rigid vs. diffuse boundaries, and power hierarchies.',
          year: '1974',
          author: 'Salvador Minuchin',
          book: 'Families and Family Therapy (applied to One Part Woman)',
          analysisApplication:
            'Map how Kali and Ponna’s marital subsystem fractures under intrusive extended-family expectations in Perumal Murugan’s One Part Woman.',
        },
        {
          term: 'Ecocriticism',
          definition:
            'The study of the relationship between literature and the physical environment, centering ecological crisis and non-human agency.',
          year: '1978 (Rueckert) / 1996 (Glotfelty)',
          author: 'Cheryll Glotfelty & Harold Fromm',
          book: 'The Ecocriticism Reader (1996)',
          analysisApplication:
            'Evaluate soil, water scarcity, and carbon-transition motifs as active narrative forces rather than passive scenic backdrops.',
        },
      ],
    },
    {
      id: 'vid-1',
      type: 'video',
      paper: 'Paper 2',
      subject: 'Literary Theory & Postcolonialism',
      title: 'AI & Metaphor Analysis: Wordsworth via ChatGPT-4o',
      module: 'Paper 2 • AI in Literary Studies',
      description: 'YouTube lecture examining computational metaphor recognition and close-reading prompts.',
      duration: '24:15',
      videoUrl: 'https://www.youtube.com/watch?v=FWpoERNO9_s',
      uploadedBy: 'Mizpah R',
      createdAt: '3 days ago',
    },
    {
      id: 'mat-p1',
      type: 'material',
      paper: 'Paper 1',
      subject: 'Teaching & Research Aptitude',
      title: 'Paper 1 Research Design & ICT Flipbook Notes',
      module: 'Paper 1 • Interactive PDF Flipbook',
      description: 'Interactive flipbook with clickable UGC-NET Paper 1 definitions, authors & exam uses.',
      duration: '2 pages',
      fileName: 'Paper1_Research_ICT_Flipbook.pdf',
      fileSize: '1.6 MB',
      uploadedBy: 'Mizpah R',
      createdAt: '5 days ago',
      flipbookPages: [
        {
          pageNumber: 1,
          heading: 'Teaching Levels & Cognitive Objectives',
          paragraphs: [
            'Effective higher-education instruction progresses from Memory Level to Reflective Level. Instructors align assessments with {{Bloom’s Taxonomy}} and foster {{Experiential Learning}} through collaborative classroom inquiry.',
          ],
        },
        {
          pageNumber: 2,
          heading: 'Research Validity & Ethical Sampling',
          paragraphs: [
            'Sound educational studies avoid bias via {{Triangulation}} across qualitative and quantitative tools, while observing {{COPE Guidelines}} for publication ethics.',
          ],
        },
      ],
      terms: [
        {
          term: 'Bloom’s Taxonomy',
          definition:
            'Hierarchical classification of cognitive learning objectives from Remembering up to Creating.',
          year: '1956 (Revised 2001)',
          author: 'Benjamin Bloom / Anderson & Krathwohl',
          book: 'Taxonomy of Educational Objectives',
          analysisApplication:
            'Use in Paper 1 pedagogy questions to classify exam verbs ("critique" = Evaluating; "design" = Creating).',
        },
        {
          term: 'Experiential Learning',
          definition:
            'A four-stage cyclical learning model: Concrete Experience → Reflective Observation → Abstract Conceptualization → Active Experimentation.',
          year: '1984',
          author: 'David A. Kolb',
          book: 'Experiential Learning: Experience as the Source of Learning and Development',
          analysisApplication:
            'Match case studies of fieldwork or classroom workshops directly to Kolb’s reflective cycle.',
        },
        {
          term: 'Triangulation',
          definition:
            'Using multiple data sources, methods, or researchers to cross-verify validity in qualitative and mixed-methods research.',
          year: '1978',
          author: 'Norman K. Denzin',
          book: 'The Research Act',
          analysisApplication:
            'Cite when answering Paper 1 questions on improving credibility and reducing single-method bias.',
        },
        {
          term: 'COPE Guidelines',
          definition:
            'International ethical standards governing authorship, plagiarism, peer review, and conflict of interest in scholarly publishing.',
          year: '1997 (Committee founded)',
          author: 'Committee on Publication Ethics (COPE)',
          book: 'Core Practices & Publication Ethics Flowcharts',
          analysisApplication:
            'Key reference for UGC-CARE and Paper 1 Research Ethics questions on fabrication, falsification, and plagiarism.',
        },
      ],
    },
    {
      id: 'vid-p1',
      type: 'video',
      paper: 'Paper 1',
      subject: 'Communication & ICT',
      title: 'Paper 1 ICT, Digital Humanities & LMS Tools Crash Session',
      module: 'Paper 1 • ICT & Higher Education',
      description: 'YouTube crash-course video covering SWAYAM, NPTEL, and classroom communication.',
      duration: '18:30',
      videoUrl: 'https://www.youtube.com/watch?v=OvNkC8m7B54',
      uploadedBy: 'Mizpah R',
      createdAt: '1 week ago',
    },
  ],

  notifications: [
    {
      id: 'notif-1',
      title: 'Pending Student Approvals',
      message: '2 new students (Sneha L, Vikram R) requested login access in the Professor Portal.',
      time: '15m ago',
      kind: 'approval',
      unread: true,
    },
    {
      id: 'notif-2',
      title: 'Paper 1 & Paper 2 Quizzes Live',
      message: 'Timed UGC-NET Paper 1 & Paper 2 quizzes are open with full answer explanations.',
      time: '1h ago',
      kind: 'quiz',
      unread: true,
    },
    {
      id: 'notif-3',
      title: 'Interactive Flipbook Ready',
      message: 'Click highlighted literary terms inside South TN Ecocriticism PDF for analysis tips.',
      time: '3h ago',
      kind: 'material',
      unread: true,
    },
  ],
};

export function computeLevelFromScore(progress) {
  if (progress >= 88) return { level: 'Scholar', levelNumber: 5 };
  if (progress >= 72) return { level: 'Proficient', levelNumber: 4 };
  if (progress >= 55) return { level: 'Intermediate', levelNumber: 3 };
  return { level: 'Beginner', levelNumber: 2 };
}

export function extractYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
