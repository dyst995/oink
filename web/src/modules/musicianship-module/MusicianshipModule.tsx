import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../ui/Button.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { loadMusicianshipStore, saveMusicianshipStore } from './storage.ts'
import { MUSICIANSHIP_CHALLENGES } from './theory.ts'
import '../shared/platform.css'

export function MusicianshipModule() {
  const [done, setDone] = useState<string[]>(() => loadMusicianshipStore().done)

  useEffect(() => {
    saveMusicianshipStore({ done })
  }, [done])

  return (
    <section className="platform-page" aria-label="Musicianship">
      <p>Each challenge uses a tool you already have. Finish the task, then mark it done.</p>
      <Panel label="Challenges">
        <ul className="platform-list">
          {MUSICIANSHIP_CHALLENGES.map((challenge) => (
            <li key={challenge.id}>
              <div>
                <strong>{challenge.title}</strong>
                <p className="platform-note">{challenge.skill}</p>
              </div>
              <Link className="ui-btn" to={challenge.to}>Open</Link>
              <Button
                variant={done.includes(challenge.id) ? 'success' : 'default'}
                onClick={() => setDone((current) => (current.includes(challenge.id) ? current : [...current, challenge.id]))}
              >
                {done.includes(challenge.id) ? 'Done' : 'Mark done'}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  )
}
