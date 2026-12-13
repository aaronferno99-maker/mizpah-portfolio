const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const BLOG_READING_STYLES = [
  { id: 'newspaper', label: 'Newspaper Style' },
  { id: 'comic', label: 'Comic Style (Bubbles & Panels)' },
  { id: 'research', label: 'Research Article Style' },
  { id: 'poetry', label: 'Poetry Style' },
  { id: 'movie', label: 'Movie Theater Screen' },
];

export const BLOG_CATEGORY_BUTTONS = [
  'Research',
  'Movie',
  'Lifestyle',
  'Academia',
  'Languages',
  'Travel',
  'Readings',
];

export function getDayNameFromIsoDate(isoDate = '') {
  if (!isoDate) return 'Saturday';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Saturday';
  return WEEKDAYS[parsed.getDay()];
}

export function formatReadableBlogDate(isoOrText = '') {
  if (!isoOrText) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrText)) {
    const parsed = new Date(`${isoOrText}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  return isoOrText;
}

export const INITIAL_BLOG_DATA = {
  promoBanner:
    'OPEN-ACCESS LITERARY JOURNAL • Research Articles, Cinema, Academia, Languages & Travel Reflections',
  badgeText: 'LITERARY ESSAYS, RESEARCH ARTICLES & FIELD NOTES',
  heroTitle: 'Make space for deeper literary inquiry',
  heroSubtitle:
    'Read peer-reviewed research articles alongside personal reflections across Movies, Lifestyle, Academia, Languages, Travel, and Readings.',
  heroImage: './blog-hero.jpg',
  moodPrompt: 'Explore by journal category:',
  moodQuote:
    '"Every regional text, journey, and film holds a lived geography. Critical reading begins where curiosity meets memory."',
  heroPillars: [
    {
      title: 'Research Articles',
      subtitle: '19 Scopus, UGC-CARE & ICSSR publications',
    },
    {
      title: 'Cinema, Travel & Lifestyle',
      subtitle: 'Visual culture, journeys & mindful study rhythm',
    },
    {
      title: 'Academia, Languages & Readings',
      subtitle: 'ELT craft, Tamil–English echoes & bookshelves',
    },
  ],
  showcaseBadge: 'ABOUT THE JOURNAL • CLOCKWORK READING DIAL',
  showcaseTitle: 'Helping scholars find clarity, voice, and rigor',
  showcaseSubtitle:
    'Rotate the clockwork journal dial, touch any moving card to open the essay with its date and day, or press Research Article to read every published paper.',
  showcaseCtaLabel: 'Write or Edit Journal',
  showcaseStats: [
    { value: '18+', label: 'Published Works' },
    { value: '22+', label: 'Forum Papers' },
    { value: '99.35%', label: 'NET JRF Peak' },
    { value: '1:1', label: 'Research Mentoring' },
  ],
  socialChannels: [
    {
      id: 'soc-yt',
      platform: 'YouTube',
      label: 'YouTube Channel',
      handle: '@mizpahrobin',
      url: 'https://www.youtube.com/@mizpahrobin',
    },
    {
      id: 'soc-ig',
      platform: 'Instagram',
      label: 'Instagram',
      handle: '@mizpahrobin',
      url: 'https://www.instagram.com/',
    },
    {
      id: 'soc-web',
      platform: 'Website',
      label: 'Academic Portfolio & Archive',
      handle: 'vidwan.inflibnet.ac.in',
      url: 'https://vidwan.inflibnet.ac.in/profile/304443',
    },
    {
      id: 'soc-scholar',
      platform: 'Google Scholar',
      label: 'Google Scholar',
      handle: 'mnB7o0AAAAAJ',
      url: 'https://scholar.google.com/citations?user=mnB7o0AAAAAJ',
    },
  ],
  articleCustomBodies: {},
  posts: [
    {
      id: 'post-chatgpt-metaphor',
      title: 'Can Large Language Models Co-Read Ecological Metaphor Without Flattening Culture?',
      category: 'Research',
      date: '2026-12-12',
      day: 'Saturday',
      readTime: '5 min read',
      featured: true,
      coverImage: './hero-character.jpg',
      excerpt:
        'Reflections from our Routledge & IIT Madras inquiries into ChatGPT-4o metaphor parsing across postcolonial verse and culturally embedded symbolism.',
      body: `When neural language models encounter regional idioms, ecological motifs, or devotional irony, structural fluency can mask cultural thinning. In our empirical close-reading experiments, AI systems excelled at surface taxonomy while occasionally smoothing over contested subaltern registers.\n\nRather than framing AI as replacement or threat, literary pedagogy benefits from treating prompt-interrogation as a critical seminar exercise—testing where machine paraphrase falters against lived historical texture.`,
      youtubeUrl: 'https://www.youtube.com/@mizpahrobin',
      youtubeLabel: 'AI & Literary Studies Discussion',
      instagramUrl: 'https://www.instagram.com/',
      instagramLabel: 'Visual Breakdown on Instagram',
      websiteUrl: 'https://orcid.org/0009-0005-8753-7090',
      websiteLabel: 'ORCID Research Record',
    },
    {
      id: 'post-cinema-subtitling',
      title: 'Vaazhai, Alita & Vithaigal: Subtitling Reality and Posthuman Bodies in Film',
      category: 'Movie',
      readingStyle: 'movie',
      date: '2026-12-08',
      day: 'Tuesday',
      readTime: '6 min read',
      featured: true,
      coverImage: './blog-hero.jpg',
      excerpt:
        'Reflections on Mari Selvaraj’s poignant banana-grove cinema, cyborg agency in Alita: Battle Angel, and subtitling the civic film Vithaigal.',
      body: `Cinema thinks through sensory cadence—the rustle of banana leaves under heavy loads in Vaazhai, the mechanical grace of Motorball in Alita: Battle Angel, and the quiet civic urgency of student voices in Vithaigal.\n\nSubtitling regional Tamil scenes into natural English requires carrying rhythmic weight rather than literal dictionary equivalence.`,
      youtubeUrl: 'https://www.youtube.com/watch?v=FWpoERNO9_s',
      youtubeLabel: 'Watch Vithaigal Documentary on YouTube',
      instagramUrl: 'https://www.instagram.com/',
      instagramLabel: 'Film Essay Carousel',
      websiteUrl: 'https://vidwan.inflibnet.ac.in/profile/304443',
      websiteLabel: 'Vidwan Research Index',
    },
    {
      id: 'post-lifestyle-ritual',
      title: 'Chai, Morning Light & Designing a Calm Writing Life Without PhD Burnout',
      category: 'Lifestyle',
      date: '2026-12-04',
      day: 'Friday',
      readTime: '4 min read',
      featured: true,
      coverImage: './blog-arc-1.jpg',
      excerpt:
        'Slow mornings in Nagercoil: guarding quiet reading hours beside a ceramic mug of chai before emails, revisions, and lecture slides begin.',
      body: `Sustaining multi-year doctoral research while teaching and presenting nationally requires protecting daily stillness. A single quiet hour with paper books before opening a browser preserves curiosity far better than twelve fragmented hours at night.\n\nPair short focused pomodoros with evening coastal walks so scholarship stays joyful and grounded.`,
      youtubeUrl: 'https://www.youtube.com/@mizpahrobin',
      youtubeLabel: 'Daily Scholar Routine Notes',
      instagramUrl: 'https://www.instagram.com/',
      instagramLabel: 'Desk & Chai Snapshots',
      websiteUrl: '',
      websiteLabel: '',
    },
    {
      id: 'post-academia-net',
      title: 'Navigating 4× UGC-NET JRF, Teaching M.A. Seminars & Peer-Review Revisions',
      category: 'Academia',
      date: '2026-11-28',
      day: 'Saturday',
      readTime: '7 min read',
      featured: true,
      coverImage: './lms-avatar.jpg',
      excerpt:
        'Practical lessons from scoring up to 99.35 percentile in UGC-NET, preparing interactive lessons, and responding thoughtfully to journal referees.',
      body: `Academic growth happens in two complementary rooms: the quiet revision desk where you organize literary history into mental constellations, and the lively seminar room where postgraduate students challenge every comfortable assumption.\n\nInside the attached Claymorphic LMS Studio, NET aspirants can practice Assertion-Reason, Match, and Chronological formats tailored around this rhythm.`,
      youtubeUrl: 'https://www.youtube.com/@mizpahrobin',
      youtubeLabel: 'NET Crash-Course Strategy',
      instagramUrl: 'https://www.instagram.com/',
      instagramLabel: 'Academia & Study Tips (@mizpahrobin)',
      websiteUrl: '#lms',
      websiteLabel: 'Open Interactive LMS Revision Portal',
    },
    {
      id: 'post-languages-belt',
      title: 'Thinking Between Tamil & English: Pronunciation Intelligibility & Idiom Shifts',
      category: 'Languages',
      date: '2026-11-18',
      day: 'Wednesday',
      readTime: '5 min read',
      featured: true,
      coverImage: './blog-arc-2.jpg',
      excerpt:
        'From ELTAI Pune conference debates on multilingual intelligibility to capturing Karisal Seemai agrarian speech inside academic English.',
      body: `Every translation negotiates an ethical space between two soundscapes. In Indian ELT classrooms, valuing clear rhythmic intelligibility over rigid colonial accent mimicry empowers first-generation learners to speak with intellectual confidence.`,
      youtubeUrl: 'https://www.youtube.com/@mizpahrobin',
      youtubeLabel: 'ELT & Pronunciation Notes',
      instagramUrl: '',
      instagramLabel: '',
      websiteUrl: '',
      websiteLabel: '',
    },
    {
      id: 'post-travel-coast',
      title: 'Field Notes from Tirunelveli Archives, Thoothukudi Shores & IIT Madras Forums',
      category: 'Travel',
      date: '2026-11-05',
      day: 'Thursday',
      readTime: '6 min read',
      featured: false,
      coverImage: './blog-arc-2.jpg',
      excerpt:
        'Tracing literary geography on the move: from Valliyoor heritage walks and Palayamkottai libraries to coastal winds along the Deep South.',
      body: `Research on South Tamil Nadu fiction is inseparable from riding morning buses across dry black-soil plains or listening near Pearl Fishery Coast harbors at sunset.\n\nWalking the terrains novels inhabit sharpens every spatial footnote when returning to the manuscript.`,
      youtubeUrl: '',
      youtubeLabel: '',
      instagramUrl: 'https://www.instagram.com/',
      instagramLabel: 'Heritage Walk Photos',
      websiteUrl: '',
      websiteLabel: '',
    },
    {
      id: 'post-readings-shelf',
      title: 'Five Books on My Nightstand: Ponneelan, Joe D’Cruz, Perumal Murugan, Madhaviah & Tagore',
      category: 'Readings',
      date: '2026-10-22',
      day: 'Thursday',
      readTime: '6 min read',
      featured: false,
      coverImage: './blog-arc-1.jpg',
      excerpt:
        'Marginalia and dog-eared pages across Black Soil, Ocean Rimmed World, Estuary, Clarinda, and Gitanjali—why these five keep returning.',
      body: `Some books read cleanly once; others accumulate penciled dates down every margin over years of teaching. Together, these five works trace reform, coastal courage, ecological grit, gender scrutiny, and lyric surrender across Indian writing in English and Tamil translation.`,
      youtubeUrl: '',
      youtubeLabel: '',
      instagramUrl: '',
      instagramLabel: '',
      websiteUrl: 'https://scholar.google.com/citations?user=mnB7o0AAAAAJ',
      websiteLabel: 'See Related Citations on Scholar',
    },
  ],
};
