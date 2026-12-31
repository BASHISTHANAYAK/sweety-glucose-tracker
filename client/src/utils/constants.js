export const TIME_SLOTS = [
  { value: 'morning_fasting', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export const TIME_SLOT_LABELS = TIME_SLOTS.reduce((acc, slot) => {
  acc[slot.value] = slot.label;
  return acc;
}, {});

export const MIN_GLUCOSE = 40;
export const MAX_GLUCOSE = 600;
export const PAGE_LIMIT = 20;
