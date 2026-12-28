// Quiz titles come from file names such as "Quiz07 Metaphysical Poetry".
const NUMBERED = /^quiz[\s_#-]*0*(\d{1,3})(?!\d)[\s_:.)–—-]+(?!marks?\b)(\S.*)$/i;

/** "Quiz07 Metaphysical Poetry" -> { number: 'Quiz 7', topic: 'Metaphysical Poetry' }. Other titles have no number. */
export function splitQuizTitle(title = '') {
  const m = title.trim().match(NUMBERED);
  return m ? { number: `Quiz ${m[1]}`, topic: m[2] } : { number: '', topic: title };
}

/** The same title on one line: "Quiz 7: Metaphysical Poetry". */
export function quizTitleText(title) {
  const { number, topic } = splitQuizTitle(title);
  return number ? `${number}: ${topic}` : topic;
}
