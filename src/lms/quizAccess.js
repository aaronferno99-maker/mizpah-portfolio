// Who may open the 100 / 150-mark quizzes, as { [student id]: 'auto' | 'allowed' | 'blocked' }.
// Earlier versions used the student's email as the key.

const emailKey = (student) => (student?.email || '').toLowerCase();

export function quizAccessMode(map = {}, student) {
  return map[student?.id] || map[emailKey(student)];
}

// The same choices with ids in place of emails, or null when there is no email left to replace.
export function quizAccessByStudentId(map = {}, students) {
  const entries = Object.entries(map);
  if (!entries.some(([key]) => key.includes('@'))) return null;
  const converted = Object.fromEntries(entries.filter(([key]) => !key.includes('@')));
  for (const student of students) {
    const mode = map[emailKey(student)];
    if (mode && !converted[student.id]) converted[student.id] = mode;
  }
  return converted;
}
