import { useState, useEffect } from 'react'
import { supabase } from '../supabase'

const DEFAULT_GROUPS = ['Front desk', 'Maintenance', 'Security', 'Cleaning', 'Management']
const PRIORITY = { urgent: ['Urgent', 'bad'], high: ['High', 'warn'], normal: ['Normal', 'ok'] }
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }

export default function Dispatch() {
  const [groups, setGroups] = useState(() => read('dispatch.groups', DEFAULT_GROUPS))
  const [context, setContext] = useState(() => read('dispatch.context', ''))
  const [newGroup, setNewGroup] = useState('')
  const [issue, setIssue] = useState('')
  const [cards, setCards] = useState([])
  const [missing, setMissing] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(null)

  useEffect(() => { localStorage.setItem('dispatch.groups', JSON.stringify(groups)) }, [groups])
  useEffect(() => { localStorage.setItem('dispatch.context', JSON.stringify(context)) }, [context])

  async function tailor() {
    setBusy(true); setError(''); setCards([]); setMissing([])
    const { data, error } = await supabase.functions.invoke('tailor-instructions', { body: { issue, groups, context } })
    if (error || !data?.instructions) {
      setError('Could not write the instructions. Check the issue text and try again. If it keeps failing, ask an admin to check the tailor-instructions function.')
    } else {
      setCards(data.instructions.map((c) => ({ ...c, sent: false })))
      setMissing(data.missing || [])
    }
    setBusy(false)
  }
  const edit = (i, patch) => setCards((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)))
  async function copy(i) {
    await navigator.clipboard.writeText(cards[i].message)
    setCopied(i); setTimeout(() => setCopied(null), 1500)
  }
  const addGroup = () => {
    const g = newGroup.trim()
    if (g && !groups.includes(g)) setGroups([...groups, g])
    setNewGroup('')
  }

  return (
    <>
      <div><h1>Ops Dispatch</h1><p className="sub">Paste an issue. Get a must-do instruction for each group that needs to act, ready to copy into its group chat.</p></div>
      <div className="card stack">
        <div style={{ fontWeight: 600, fontSize: 17 }}>Groups &amp; business context</div>
        <div className="row">
          {groups.map((g) => (
            <span className="chip" key={g}>{g}<button aria-label={'Remove ' + g} onClick={() => setGroups(groups.filter((x) => x !== g))}>×</button></span>
          ))}
          <input aria-label="New group name" placeholder="New group" value={newGroup} onChange={(e) => setNewGroup(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addGroup()} style={{ minHeight: 44, border: '1px solid #C9CED6', borderRadius: 8, padding: '0 12px' }} />
          <button className="btn out" onClick={addGroup}>Add group</button>
        </div>
        <label className="field">Business context (optional)
          <textarea rows="2" value={context} onChange={(e) => setContext(e.target.value)} placeholder="For example: who the supervisor is, or that staff read on WhatsApp" />
        </label>
        <div style={{ fontSize: 13, color: '#4B5563' }}>Saved in this browser.</div>
      </div>
      <div className="split dispatch">
        <div className="card stack">
          <label className="field" style={{ fontWeight: 600, fontSize: 17 }}>The raised issue
            <textarea rows="12" style={{ fontWeight: 400 }} value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Paste messages, reports or voice-note text" />
          </label>
          <button className="btn" disabled={busy || !issue.trim() || !groups.length} onClick={tailor}>{busy ? 'Writing instructions…' : 'Tailor instructions'}</button>
          <div style={{ fontSize: 13, color: '#4B5563' }}>Instructions come back in the language of the issue.</div>
        </div>
        <div className="stack">
          {error && <div className="err" role="alert">{error}</div>}
          {missing.length > 0 && (
            <div className="miss"><b>Missing info</b>
              <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>{missing.map((m, i) => <li key={i}>{m}</li>)}</ul>
              <div style={{ color: '#4B5563', marginTop: 4 }}>Check before sending: names, times and places are never invented.</div>
            </div>
          )}
          {cards.map((c, i) => {
            const [pt, pc] = PRIORITY[c.priority] || PRIORITY.normal
            return (
              <div className={'card stack' + (c.sent ? ' sent' : '')} key={c.group + i}>
                <div className="row"><b style={{ fontSize: 17, marginRight: 'auto' }}>{c.group}</b>{c.sent && <span className="pill grey">Sent</span>}<span className={'pill ' + pc}>{pt}</span></div>
                <label className="field" style={{ color: '#4B5563', fontSize: 13 }}>Message (editable)
                  <textarea rows="9" style={{ color: '#14181F', fontSize: 15 }} value={c.message} onChange={(e) => edit(i, { message: e.target.value })} />
                </label>
                <div className="row">
                  <button className="btn" onClick={() => copy(i)}>{copied === i ? 'Copied' : 'Copy'}</button>
                  <button className="btn out" onClick={() => edit(i, { sent: !c.sent })}>{c.sent ? 'Marked sent' : 'Mark sent'}</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
