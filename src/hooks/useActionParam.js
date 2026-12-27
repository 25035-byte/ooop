import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

/** Exécute `run` une fois quand l'URL contient ?action=<name>, puis retire le paramètre. */
export function useActionParam(name, run) {
  const [params, setParams] = useSearchParams()
  const active = params.get('action') === name
  const done = useRef(false)
  useEffect(() => {
    if (!active) { done.current = false; return }
    if (done.current) return
    done.current = true
    const next = new URLSearchParams(params)
    next.delete('action')
    setParams(next, { replace: true })
    run()
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
}
