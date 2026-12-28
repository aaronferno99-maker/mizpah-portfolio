// Quiz and folder names are often typed like file names: "Quiz07 Metaphysical Poetry", "Flashcards07 Metaphysical Poetry".
const NUMBERED = /^(quiz|flash ?cards?)[\s_#-]*0*(\d{1,3})(?!\d)[\s_:.)–—-]+(?!(?:marks?|cards?)\b)(\S.*)$/i;

/** "Quiz07 Metaphysical Poetry" -> { number: 'Quiz 7', topic: 'Metaphysical Poetry' }. Other titles have no number. */
export function splitTitle(title = '') {
  const m = title.trim().match(NUMBERED);
  if (!m) return { number: '', topic: title };
  return { number: `${/^quiz/i.test(m[1]) ? 'Quiz' : 'Flashcards'} ${m[2]}`, topic: m[3] };
}

/** The same title on one line: "Quiz 7: Metaphysical Poetry". */
export function titleText(title) {
  const { number, topic } = splitTitle(title);
  return number ? `${number}: ${topic}` : topic;
}
