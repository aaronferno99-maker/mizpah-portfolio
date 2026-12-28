export const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'undisclosed', label: 'Prefer not to say' },
];

// What the professor sees beside a student's name; nothing when the student chose not to say
export function genderLabel(value) {
  if (value === 'undisclosed') return '';
  return GENDERS.find((g) => g.value === value)?.label || '';
}
