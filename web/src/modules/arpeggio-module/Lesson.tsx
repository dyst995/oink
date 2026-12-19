import { lessonFor } from './descriptions.ts'

export function Lesson({ lesson }: { lesson: ReturnType<typeof lessonFor> }) {
  return (
    <div className="arp-lesson">
      <article>
        <h2>Character</h2>
        <p>{lesson.character}</p>
      </article>
      <article>
        <h2>Harmony</h2>
        <p>{lesson.harmonic}</p>
      </article>
      <article>
        <h2>Melody</h2>
        <p>{lesson.melodic}</p>
      </article>
      <article>
        <h2>{lesson.exampleTitle}</h2>
        <p>Notes: {lesson.exampleNotes}</p>
        <p>{lesson.targets}</p>
        <p>{lesson.resolution}</p>
        <p>Progression: {lesson.exampleProgression}</p>
      </article>
    </div>
  )
}
