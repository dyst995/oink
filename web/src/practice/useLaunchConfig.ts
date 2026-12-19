import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useLaunchConfig(): Record<string, string> {
  const [params] = useSearchParams()
  return useMemo(() => {
    const config: Record<string, string> = {}
    params.forEach((value, key) => {
      if (value) config[key] = value
    })
    return config
  }, [params])
}
