import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout.tsx'
import { ArpeggioModule } from './modules/arpeggio-module/index.ts'
import { BackingModule } from './modules/backing-module/index.ts'
import { ComposeModule } from './modules/compose-module/index.ts'
import { EarModule } from './modules/ear-module/index.ts'
import { FretboardModule } from './modules/fretboard-module/index.ts'
import { FunkModule } from './modules/funk-module/index.ts'
import { HarmonyModule } from './modules/harmony-module/index.ts'
import { ImprovModule } from './modules/improv-module/index.ts'
import { IntervalModule } from './modules/interval-module/index.ts'
import { MusicianshipModule } from './modules/musicianship-module/index.ts'
import { PracticeModule } from './modules/practice-module/index.ts'
import { RhythmLabModule } from './modules/rhythm-lab-module/index.ts'
import { RhythmModule } from './modules/rhythm-module/index.ts'
import { SongModule } from './modules/song-module/index.ts'
import { TabModule } from './modules/tab-module/index.ts'
import { TechniqueModule } from './modules/technique-module/index.ts'
import { TheoryModule } from './modules/theory-module/index.ts'
import { TranscriptionModule } from './modules/transcription-module/index.ts'
import { TriadExplorer } from './modules/triad-explorer-module/index.ts'
import { VoicingModule } from './modules/voicing-module/index.ts'
import { IndexPage } from './pages/IndexPage.tsx'

function Panel({ id, children }: { id: string; children: ReactNode }) {
  return <div id={id}>{children}</div>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<IndexPage />} />
        <Route path="fretboard" element={<Panel id="panel-fretboard"><FretboardModule /></Panel>} />
        <Route path="metronome" element={<Panel id="panel-metronome"><RhythmModule /></Panel>} />
        <Route path="arpeggios" element={<Panel id="panel-arpeggios"><ArpeggioModule /></Panel>} />
        <Route path="triads" element={<Panel id="panel-triads"><TriadExplorer /></Panel>} />
        <Route path="funk" element={<Panel id="panel-funk"><FunkModule /></Panel>} />
        <Route path="ear" element={<Panel id="panel-ear"><EarModule /></Panel>} />
        <Route path="voicings" element={<Panel id="panel-voicings"><VoicingModule /></Panel>} />
        <Route path="practice" element={<Panel id="panel-practice"><PracticeModule /></Panel>} />
        <Route path="intervals" element={<Panel id="panel-intervals"><IntervalModule /></Panel>} />
        <Route path="improv" element={<Panel id="panel-improv"><ImprovModule /></Panel>} />
        <Route path="rhythm-lab" element={<Panel id="panel-rhythm-lab"><RhythmLabModule /></Panel>} />
        <Route path="songs" element={<Panel id="panel-songs"><SongModule /></Panel>} />
        <Route path="technique" element={<Panel id="panel-technique"><TechniqueModule /></Panel>} />
        <Route path="transcription" element={<Panel id="panel-transcription"><TranscriptionModule /></Panel>} />
        <Route path="harmony" element={<Panel id="panel-harmony"><HarmonyModule /></Panel>} />
        <Route path="tab" element={<Panel id="panel-tab"><TabModule /></Panel>} />
        <Route path="backing" element={<Panel id="panel-backing"><BackingModule /></Panel>} />
        <Route path="compose" element={<Panel id="panel-compose"><ComposeModule /></Panel>} />
        <Route path="musicianship" element={<Panel id="panel-musicianship"><MusicianshipModule /></Panel>} />
        <Route path="theory">
          <Route index element={<TheoryModule />} />
          <Route path=":topicId" element={<TheoryModule />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
