import { playMidiNotes, playPitchClasses } from '../audio/play.ts'
import { Button } from './Button.tsx'

type HearButtonProps = {
  pitchClasses?: readonly number[]
  midis?: readonly number[]
  rootMidi?: number
  together?: boolean
  contour?: 'as-is' | 'up-down'
  label?: string
}

export function HearButton({
  pitchClasses,
  midis,
  rootMidi,
  together = false,
  contour = 'as-is',
  label = 'Hear',
}: HearButtonProps) {
  return (
    <Button
      variant="primary"
      onClick={() => {
        if (midis && midis.length > 0) {
          playMidiNotes(midis, { together })
          return
        }
        if (pitchClasses && pitchClasses.length > 0) {
          playPitchClasses(pitchClasses, { rootMidi, together, contour })
        }
      }}
    >
      {label}
    </Button>
  )
}
