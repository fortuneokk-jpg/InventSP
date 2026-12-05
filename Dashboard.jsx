import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const count = (table) => supabase.from(table).select('*', { count: 'exact', head: true })

export default function Dashboard() {
  const [k, setK] = useState(null)
  const [moves, setMoves] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    (async () => {
      try {
        const [d, i, m, ma, mv] = await Promise.all([
          count('devices'), count('items'), count('stock_movements'), count('marshals'),
          supabase.from('stock_movements')
            .select('id, created_at, delta, created_by_name, item:items(name), site:sites(name)')
            .order('created_at', { ascending: false }).limit(5),
        ])
        const bad = [d, i, m, ma, mv].find((x) => x.error)
        if (bad) throw bad.error
        setK({ devices: d.count, items: i.count, movements: m.count, marshals: ma.count })
        setMoves(mv.data)
      } catch (e) { setError('Could not load the overview. Refresh the page, or sign in again.') }
    })()
  }, [])
  return (
    <>
      <div><h1>Operations overview</h1><p className="sub">Stock, devices and marshals at a glance.</p></div>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="kpis">
        {[['Devices registered', k?.devices], ['Items', k?.items], ['Stock movements logged', k?.movements], ['Marshals', k?.marshals]].map(([t, v]) => (
          <div className="card kpi" key={t}><small>{t}</small><b>{v ?? '…'}</b></div>
        ))}
      </div>
      <div className="card flush">
        <div style={{ padding: '20px 20px 8px', fontWeight: 600 }}>Recent stock movements</div>
        <table>
          <thead><tr><th>Time</th><th>Item</th><th>Site</th><th>Quantity</th><th>Recorded by</th></tr></thead>
          <tbody>
            {moves.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.created_at).toLocaleString()}</td><td>{m.item?.name}</td><td>{m.site?.name}</td>
                <td>{m.delta > 0 ? '+' : ''}{m.delta}</td><td>{m.created_by_name}</td>
              </tr>
            ))}
            {!moves.length && <tr><td colSpan="5" style={{ color: '#4B5563' }}>No stock movements yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
