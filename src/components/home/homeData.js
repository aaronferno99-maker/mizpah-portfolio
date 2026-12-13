// Numbers and labels shared by the home page sections, worked out from the editable portfolio data.

export function getHighlights(data) {
  const icssrCount = (data?.icssrAndCreative || []).filter(
    (item) => !item.tags?.includes('Creative Publication')
  ).length;
  const journals = data?.journalArticles?.length || 0;
  const chapters = data?.proceedingsChapters?.length || 0;
  const pubTotal = journals + chapters + icssrCount;
  const papersTotal = data?.papersPresented?.length || 0;
  const fdpTotal = data?.fdps?.length || 0;
  const certTotal = data?.certifications?.length || 0;
  const workshopTotal = data?.workshops?.length || 0;

  return [
    {
      value: pubTotal,
      suffix: '',
      label: 'Publications',
      detail: `${journals} journal articles • ${chapters} chapters • ${icssrCount} ICSSR`,
    },
    {
      value: papersTotal,
      suffix: '',
      label: 'Papers presented',
      detail: 'At international and national forums',
    },
    {
      value: 4,
      suffix: '×',
      label: 'UGC-NET (incl. JRF)',
      detail: 'Up to 99.35 percentile • 3× GATE',
    },
    {
      value: fdpTotal,
      suffix: '',
      label: 'FDPs attended',
      detail: `Plus ${certTotal} certifications & ${workshopTotal} workshops`,
    },
  ];
}

// "UGC Senior Research Fellow • PhD Scholar in English" → ["UGC Senior Research Fellow", "PhD Scholar in English"]
export function splitRole(role = '') {
  return role
    .split(/\s*[•|·]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function firstSentence(text = '') {
  const match = String(text).match(/^.*?[.!?](\s|$)/);
  return (match ? match[0] : String(text)).trim();
}

export function shortProfileLabel(label = '') {
  const lower = label.toLowerCase();
  if (lower.includes('scholar')) return 'Scholar';
  if (lower.includes('orcid')) return 'ORCID';
  if (lower.includes('vidwan')) return 'Vidwan';
  if (lower.includes('researchgate')) return 'ResearchGate';
  if (lower.includes('linkedin')) return 'LinkedIn';
  if (lower.includes('youtube')) return 'YouTube';
  if (lower.includes('insta')) return 'Instagram';
  return label;
}
