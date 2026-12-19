import { Markdown } from './Markdown.tsx'

type LessonProps = {
  source: string
  omitTitle?: boolean
}

function withoutDuplicateMeta(source: string): string {
  const lines = source.split('\n')
  const first = lines.findIndex((line) => line.startsWith('**Prerequisites:**'))
  if (first < 0) return source
  const second = lines.findIndex((line, index) => index > first && line.startsWith('**Prerequisites:**'))
  if (second < 0) return source
  let end = second
  while (end < lines.length && (lines[end].startsWith('**Prerequisites:**') || lines[end].startsWith('**Next:**') || lines[end].trim() === '')) {
    end += 1
  }
  return [...lines.slice(0, second), ...lines.slice(end)].join('\n')
}

export function Lesson({ source, omitTitle = false }: LessonProps) {
  return <Markdown source={withoutDuplicateMeta(source)} omitTitle={omitTitle} />
}
