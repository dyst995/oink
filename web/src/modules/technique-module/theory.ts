export const TECHNIQUE_DRILLS = [
  { id: 'alternate', label: 'Alternate picking', task: 'Play four notes on one string, down-up, and keep the unused strings quiet.' },
  { id: 'legato', label: 'Legato', task: 'Hammer and pull 5-7-8 on one string without picking the second and third notes.' },
  { id: 'skipping', label: 'String skipping', task: 'Alternate between strings 6 and 4 on the same frets.' },
  { id: 'muting', label: 'Muting', task: 'Play a muted sixteenth groove and let only the accented notes ring.' },
  { id: 'bends', label: 'Bends', task: 'Bend the 7th fret on the G string up a whole step and match the 9th fret pitch.' },
] as const

export type TechniqueDrillId = (typeof TECHNIQUE_DRILLS)[number]['id']
