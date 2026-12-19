import { sessionBars, summarize, type SkillId, type Trial } from '../theory/stats.ts'
import type { LevelId } from '../theory/pitch.ts'

const SKILLS: { id: SkillId; label: string }[] = [
  { id: 'higher-lower', label: 'Higher or lower' },
  { id: 'same-different', label: 'Same or different' },
  { id: 'sharp-flat', label: 'Sharp or flat' },
  { id: 'beats', label: 'Beats' },
  { id: 'match', label: 'Pitch matching' },
  { id: 'memory', label: 'Pitch memory' },
  { id: 'relative', label: 'Relative tuning' },
  { id: 'detect', label: 'Out-of-tune guitar' },
  { id: 'microphone', label: 'Real guitar' },
  { id: 'interval', label: 'Intervals' },
  { id: 'chord', label: 'Chord quality' },
  { id: 'scale', label: 'Scales' },
  { id: 'progression', label: 'Progressions' },
  { id: 'dictation', label: 'Dictation' },
]

export function StatsPanel({ trials, levels, fallback }: { trials: Trial[]; levels: Partial<Record<SkillId, LevelId>>; fallback: LevelId }) {
  const bars = sessionBars(trials)
  return (
    <article className="ear-card">
      <h2>Progress</h2>
      <p>A skill is marked mastered only after 12 completed trials at advanced or precision level, with at least 80 percent correct. One lucky close call does not count.</p>
      {bars.length ? (
        <svg className="ear-chart" viewBox={`0 0 ${bars.length * 36} 100`} role="img" aria-label="Accuracy by practice day">
          {bars.map((bar, index) => (
            <g key={bar.day}>
              <rect x={index * 36 + 8} y={90 - bar.accuracy * 70} width={18} height={Math.max(2, bar.accuracy * 70)} />
              <text x={index * 36 + 17} y={98} textAnchor="middle">{bar.day.slice(5)}</text>
            </g>
          ))}
        </svg>
      ) : <p>No completed trials yet.</p>}
      <div className="ear-stats">
        {SKILLS.map((skill) => {
          const stats = summarize(trials.filter((trial) => trial.skill === skill.id), levels[skill.id] ?? fallback)
          return (
            <section key={skill.id}>
              <h3>{skill.label}</h3>
              <p>{stats.attempts} trials · {Math.round(stats.accuracy * 100)}% correct{stats.mastered ? ' · mastered' : ''}</p>
              {stats.smallestReliable != null ? <p>Smallest reliable difference so far: within {stats.smallestReliable} cents.</p> : null}
              {stats.sharpAccuracy != null ? <p>Sharp answers: {Math.round(stats.sharpAccuracy * 100)}%.</p> : null}
              {stats.flatAccuracy != null ? <p>Flat answers: {Math.round(stats.flatAccuracy * 100)}%.</p> : null}
              {stats.averageError != null ? <p>Average remaining error {stats.averageError.toFixed(1)} cents. Median {stats.medianError?.toFixed(1)} cents.</p> : null}
              {stats.averageInitial != null ? <p>Started {stats.averageInitial.toFixed(1)} cents off and finished {stats.averageFinal?.toFixed(1)} cents off.</p> : null}
              {stats.byCents.length ? <p>{stats.byCents.map((bucket) => `${bucket.label} ${Math.round(bucket.accuracy * 100)}% of ${bucket.attempts}`).join(' · ')}</p> : null}
              {stats.byString.length ? <p>{stats.byString.map((row) => `string ${row.string} ${Math.round(row.accuracy * 100)}%`).join(' · ')}</p> : null}
            </section>
          )
        })}
      </div>
    </article>
  )
}
