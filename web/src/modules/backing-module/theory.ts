export const BACKING_FORMS = [
  { id: 'I-IV-V', degrees: [1, 4, 5] },
  { id: 'ii-V-I', degrees: [2, 5, 1] },
  { id: 'blues', degrees: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5] },
] as const

export type BackingFormId = (typeof BACKING_FORMS)[number]['id']

export function backingDegree(formId: BackingFormId, bar: number): number {
  const form = BACKING_FORMS.find((item) => item.id === formId) ?? BACKING_FORMS[0]
  return form.degrees[bar % form.degrees.length] ?? 1
}
