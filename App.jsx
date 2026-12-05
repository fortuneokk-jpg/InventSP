import { useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'
import Dashboard from './pages/Dashboard.jsx'
import Devices from './pages/Devices.jsx'
import Dispatch from './pages/Dispatch.jsx'

const ROLES = ['admin', 'manager', 'operator']
const label = (r) => r.charAt(0).toUpperCase() + r.slice(1)

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Email or password is not right. Check both and try again.')
    setBusy(false)
  }
  return (
    <form className="login card" onSubmit={submit}>
      <h1>Sign in</h1>
      <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></label>
      <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
      {error && <div className="err" role="alert">{error}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [effective, setEffective] = useState(null)
  const [page, setPage] = useState(location.hash.replace('#', '') || 'dashboard')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    const on = () => setPage(location.hash.replace('#', '') || 'dashboard')
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const loadRole = useCallback(async () => {
    const { data: p } = await supabase.from('profiles').select('role, full_name, is_active').single()
    const { data: eff } = await supabase.rpc('current_role_view')
    setProfile(p); setEffective(eff ?? p?.role ?? null)
  }, [])
  useEffect(() => { if (session) loadRole(); else { setProfile(null); setEffective(null) } }, [session, loadRole])

  async function switchRole(r) {
    await supabase.rpc('switch_role', { p_role: r === 'admin' ? null : r })
    await loadRole()
  }

  if (session === undefined) return null
  if (!session) return <Login />
  if (!profile || !effective) return <main>Loading…</main>
  if (!profile.is_active) return <main><div className="err">This account is switched off. Ask an admin to turn it back on.</div></main>

  const canDispatch = effective === 'admin' || effective === 'operator'
  const nav = [['dashboard', 'Dashboard'], ['devices', 'Devices'], ...(canDispatch ? [['dispatch', 'Dispatch']] : [])]
  const current = nav.find(([k]) => k === page) ? page : 'dashboard'
  const previewing = profile.role === 'admin' && effective !== 'admin'

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><b>InventSP</b><span>Operations manager</span></div>
        {nav.map(([k, t]) => <a key={k} href={'#' + k} className={'nav' + (current === k ? ' on' : '')}>{t}</a>)}
        <div className="sidefoot">
          <div>{profile.full_name || 'Signed in'} · {label(effective)}</div>
          {profile.role === 'admin' && (
            <label className="field" style={{ color: 'inherit' }}>View as (admin only)
              <select value={effective} onChange={(e) => switchRole(e.target.value)}>
                {ROLES.map((r) => <option key={r} value={r}>{label(r)}</option>)}
              </select>
            </label>
          )}
          <button className="btn out" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <main>
        {previewing && (
          <div className="banner" role="status">
            <div><b>Viewing as {label(effective)}.</b> Your real role is Admin.</div>
            <button className="btn out" onClick={() => switchRole('admin')}>Switch back</button>
          </div>
        )}
        {current === 'dashboard' && <Dashboard />}
        {current === 'devices' && <Devices />}
        {current === 'dispatch' && <Dispatch />}
      </main>
    </div>
  )
}
