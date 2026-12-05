import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabase'

const STATUS = { active: ['Available', 'ok'], repair: ['Repair', 'bad'], lost: ['Lost', 'grey'] }

export default function Devices() {
  const [devices, setDevices] = useState([])
  const [out, setOut] = useState({})      // device_id -> open assignment
  const [marshals, setMarshals] = useState([])
  const [pick, setPick] = useState(null)  // device being issued
  const [marshalId, setMarshalId] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')

  const load = useCallback(async () => {
    const [d, a, m] = await Promise.all([
      supabase.from('devices').select('id, tag, status').order('tag'),
      supabase.from('device_assignments').select('id, device_id, issued_at, marshal:marshals(full_name)').is('returned_at', null).is('voided_at', null),
      supabase.from('marshals').select('id, full_name').eq('is_active', true).order('full_name'),
    ])
    if (d.error || a.error || m.error) { setError('Could not load devices. Refresh the page.'); return }
    setDevices(d.data); setMarshals(m.data)
    setOut(Object.fromEntries(a.data.map((x) => [x.device_id, x])))
  }, [])
  useEffect(() => { load() }, [load])

  async function run(fn, done) {
    setBusy(true); setError('')
    const { error } = await fn()
    if (error) setError(error.message)
    else { done?.(); await load() }
    setBusy(false)
  }
  const issue = () => run(
    () => supabase.rpc('issue_device', { p_device_id: pick.id, p_marshal_id: marshalId, p_note: note || null }),
    () => { setPick(null); setMarshalId(''); setNote('') })
  const addMarshal = () => run(() => supabase.from('marshals').insert({ full_name: newName.trim() }), () => setNewName(''))
  const giveBack = (assignment) => run(() => supabase.rpc('return_device', { p_assignment_id: assignment.id, p_ok: true, p_note: null }))

  return (
    <>
      <div><h1>Devices</h1><p className="sub">Issue a handheld to a marshal and book it back in.</p></div>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="split">
        <div className="card flush">
          <table>
            <thead><tr><th>Device</th><th>Status</th><th>With marshal</th><th>Issued</th><th>Action</th></tr></thead>
            <tbody>
              {devices.map((d) => {
                const a = out[d.id]
                const [txt, cls] = a ? ['Out', 'warn'] : STATUS[d.status] || ['Unknown', 'grey']
                return (
                  <tr key={d.id}>
                    <td>{d.tag}</td>
                    <td><span className={'pill ' + cls}>{txt}</span></td>
                    <td>{a?.marshal?.full_name || '—'}</td>
                    <td>{a ? new Date(a.issued_at).toLocaleDateString() : '—'}</td>
                    <td>
                      {a && <button className="btn out" disabled={busy} onClick={() => giveBack(a)}>Return</button>}
                      {!a && d.status === 'active' && <button className="btn" onClick={() => setPick(d)}>Issue</button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="card stack">
          <div style={{ fontWeight: 600, fontSize: 18 }}>Issue device{pick ? ': ' + pick.tag : ''}</div>
          <label className="field">Marshal
            <select value={marshalId} onChange={(e) => setMarshalId(e.target.value)} disabled={!pick}>
              <option value="">Choose an active marshal</option>
              {marshals.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
          </label>
          {!marshals.length && (
            <div className="note stack">
              No marshals yet. Add one to start issuing devices.
              <label className="field">Marshal name<input value={newName} onChange={(e) => setNewName(e.target.value)} /></label>
              <button className="btn out" disabled={!newName.trim() || busy} onClick={addMarshal}>Add marshal</button>
            </div>
          )}
          <label className="field">Note (optional)<textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} disabled={!pick} /></label>
          <button className="btn" disabled={!pick || !marshalId || busy} onClick={issue}>Issue device</button>
          {!pick && <div className="note">Choose Issue on an available device first.</div>}
        </div>
      </div>
    </>
  )
}
