import { Component, useEffect, useState } from 'react'
import SupnumLogo from './components/common/SupnumLogo'
import { IS_PREVIEW } from './utils/env'
import { detect } from './utils/remote'

const Splash = ({ children }) => <main className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center"><SupnumLogo size={128} className="size-32" />{children}</main>
const Problem = ({ text }) => <Splash><div role="alert"><h1 className="text-xl font-bold">Service momentanément indisponible</h1><p className="mt-1 max-w-sm text-muted">{text}</p></div><button type="button" className="btn-primary" onClick={() => location.reload()}>Réessayer</button></Splash>

class Guard extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() { return this.state.error ? <Problem text={this.state.error.message} /> : this.props.children }
}

/** Avant d'afficher l'application : choisit entre la base MySQL et le stockage du navigateur. */
export default function Boot({ children }) {
  const [ready, setReady] = useState(IS_PREVIEW)
  const [error, setError] = useState('')
  useEffect(() => { if (!IS_PREVIEW) detect().then(() => setReady(true), (e) => setError(e.message)) }, [])
  if (error) return <Problem text={error} />
  return ready ? <Guard>{children}</Guard> : <Splash><p role="status" className="text-muted">Chargement…</p></Splash>
}
