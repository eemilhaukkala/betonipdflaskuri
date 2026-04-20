import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Save, Send, GripVertical } from 'lucide-react'
import { api } from '../api/client'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/Toast'

const TYPES = { tyo: 'Työ', materiaali: 'Materiaali', aliurakka: 'Aliurakka' }
const fmt = (n) => Number(n || 0).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function KpiCard({ label, value, color }) {
  return (
    <div className="kpi-card" style={{ flex: 1, minWidth: 140 }}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={color ? { color } : {}}>{value}</div>
    </div>
  )
}

function KateColor(pct) {
  const p = Number(pct || 0)
  if (p >= 15) return 'var(--color-success)'
  if (p >= 5) return 'var(--color-warning)'
  return 'var(--color-danger)'
}

function InlineInput({ value, onCommit, type = 'text', align = 'left', style = {} }) {
  const [editing, setEditing] = useState(false)
  const [local, setLocal] = useState(value)
  const ref = useRef()

  useEffect(() => { setLocal(value) }, [value])

  const commit = () => {
    setEditing(false)
    if (String(local) !== String(value)) onCommit(local)
  }

  if (!editing) {
    return (
      <span
        onClick={() => { setEditing(true); setTimeout(() => ref.current?.select(), 0) }}
        style={{
          display: 'block', cursor: 'text', minWidth: 40, padding: '2px 4px',
          borderRadius: 3, textAlign: align, ...style,
        }}
      >
        {value !== '' && value !== null && value !== undefined ? value : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
      </span>
    )
  }

  return (
    <input
      ref={ref}
      className="inline-edit"
      type={type}
      value={local}
      onChange={e => setLocal(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } if (e.key === 'Escape') { setEditing(false); setLocal(value) } }}
      style={{ textAlign: align, width: '100%', ...style }}
      autoFocus
    />
  )
}

function InlineSelect({ value, options, onCommit }) {
  const [editing, setEditing] = useState(false)
  const ref = useRef()

  if (!editing) {
    return (
      <span
        onClick={() => { setEditing(true); setTimeout(() => ref.current?.focus(), 0) }}
        style={{ display: 'block', cursor: 'pointer', padding: '2px 4px', borderRadius: 3 }}
      >
        {options[value] || value}
      </span>
    )
  }

  return (
    <select
      ref={ref}
      className="inline-edit"
      value={value}
      onChange={e => { onCommit(e.target.value); setEditing(false) }}
      onBlur={() => setEditing(false)}
      autoFocus
    >
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  )
}

function MaterialSelect({ value, materials, onSelect }) {
  const [editing, setEditing] = useState(false)
  const ref = useRef()

  const selected = materials.find(m => m.id === value)

  if (!editing) {
    return (
      <span
        onClick={() => { setEditing(true); setTimeout(() => ref.current?.focus(), 0) }}
        style={{ display: 'block', cursor: 'pointer', padding: '2px 4px', borderRadius: 3, fontSize: 12, color: selected ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
      >
        {selected ? selected.nimi : '—'}
      </span>
    )
  }

  return (
    <select
      ref={ref}
      className="inline-edit"
      value={value || ''}
      onChange={e => { onSelect(e.target.value || null); setEditing(false) }}
      onBlur={() => setEditing(false)}
      autoFocus
    >
      <option value="">Ei materiaalia</option>
      {materials.map(m => <option key={m.id} value={m.id}>{m.nimi} ({fmt(m.a_hinta)} €/{m.yksikko || 'kpl'})</option>)}
    </select>
  )
}

export default function QuoteForm() {
  const { quoteId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [quote, setQuote] = useState(null)
  const [items, setItems] = useState([])
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [kateInput, setKateInput] = useState('')
  const [kateEditing, setKateEditing] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [q, its, mats] = await Promise.all([
        api.getQuoteSummary(quoteId),
        api.getQuoteItems(quoteId),
        api.getMaterials(),
      ])
      setQuote(q)
      setItems(its)
      setMaterials(mats)
      setKateInput(Number(q.kate_prosentti || 0).toFixed(1))
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [quoteId])

  useEffect(() => { loadAll() }, [loadAll])

  const refreshQuote = async () => {
    try {
      const q = await api.getQuote(quoteId)
      setQuote(q)
      setKateInput(Number(q.kate_prosentti || 0).toFixed(1))
    } catch {}
  }

  const addItem = async () => {
    try {
      const item = await api.createQuoteItem(quoteId, {
        nimike: 'Uusi rivi',
        tyyppi: 'tyo',
        maara: 1,
        yksikko: 'kpl',
        a_hinta: 0,
        jarjestys: items.length,
      })
      setItems(prev => [...prev, item])
      await refreshQuote()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const updateItem = async (id, patch) => {
    try {
      const updated = await api.updateQuoteItem(id, patch)
      setItems(prev => prev.map(i => i.id === id ? updated : i))
      await refreshQuote()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const deleteItem = async (id) => {
    try {
      await api.deleteQuoteItem(id)
      setItems(prev => prev.filter(i => i.id !== id))
      await refreshQuote()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const saveKate = async () => {
    const p = parseFloat(kateInput)
    if (isNaN(p)) return
    try {
      const q = await api.updateQuote(quoteId, { kate_prosentti: p, status: quote.status })
      setQuote(q)
      setKateInput(Number(q.kate_prosentti).toFixed(1))
      setKateEditing(false)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const updateStatus = async (status) => {
    try {
      const q = await api.updateQuote(quoteId, { status, kate_prosentti: quote.kate_prosentti })
      setQuote(q)
      toast('Status päivitetty', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleSend = async () => {
    if (!confirm('Merkitä tarjous lähetetyksi?')) return
    await updateStatus('lahetetty')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="skeleton" style={{ height: 20, width: 200 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 90, borderRadius: 8 }} />)}
        </div>
        <div className="skeleton" style={{ height: 300, borderRadius: 8 }} />
      </div>
    )
  }

  if (!quote) return <div>Tarjousta ei löydy</div>

  const katePct = Number(quote.kate_prosentti || 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-ghost" onClick={() => navigate(`/projects/${quote.project_id}`)} style={{ padding: '0 8px' }}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1>Tarjous v{quote.versio}</h1>
            <StatusBadge status={quote.status} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
            Luotu {new Date(quote.created_at).toLocaleDateString('fi-FI')}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={quote.status}
            onChange={e => updateStatus(e.target.value)}
            style={{ width: 'auto', height: 36, fontSize: 13 }}
          >
            {['luonnos','lahetetty','hyvaksytty','hylatty'].map(s => (
              <option key={s} value={s}>{{ luonnos:'Luonnos', lahetetty:'Lähetetty', hyvaksytty:'Hyväksytty', hylatty:'Hylätty' }[s]}</option>
            ))}
          </select>
          <button className="btn btn-secondary" onClick={handleSend} disabled={quote.status === 'lahetetty'}>
            <Send size={15} /> Lähetä tarjous
          </button>
        </div>
      </div>

      {/* KPI summary */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <KpiCard label="Kustannusarvio" value={`${fmt(quote.kustannusarvio)} €`} />
        <KpiCard label="Urakkahinta" value={`${fmt(quote.urakkahinta)} €`} />
        <KpiCard label="Kate €" value={`${fmt(quote.kate_eur)} €`} />
        <div className="kpi-card" style={{ flex: 1, minWidth: 140 }}>
          <div className="kpi-label">Kate %</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {kateEditing ? (
              <input
                value={kateInput}
                onChange={e => setKateInput(e.target.value)}
                onBlur={saveKate}
                onKeyDown={e => { if (e.key === 'Enter') saveKate() }}
                style={{ width: 80, height: 36, fontSize: 20, fontWeight: 600, padding: '0 8px' }}
                autoFocus
              />
            ) : (
              <div
                className="kpi-value"
                style={{ color: KateColor(katePct), cursor: 'pointer' }}
                onClick={() => setKateEditing(true)}
                title="Klikkaa muokataksesi"
              >
                {katePct.toFixed(1)} %
              </div>
            )}
            <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>klikkaa</span>
          </div>
        </div>
      </div>

      {/* Items table */}
      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-card)' }}>
        <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)' }}>
          <h3>Laskentarivit</h3>
          <button className="btn btn-primary btn-sm" onClick={addItem}>
            <Plus size={14} /> Lisää rivi
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ minWidth: 800 }}>
            <thead>
              <tr>
                <th style={{ width: 28 }}></th>
                <th style={{ minWidth: 180 }}>Nimike</th>
                <th style={{ width: 110 }}>Tyyppi</th>
                <th style={{ width: 140 }}>Materiaali</th>
                <th className="text-right" style={{ width: 80 }}>Määrä</th>
                <th style={{ width: 60 }}>Yksikkö</th>
                <th className="text-right" style={{ width: 100 }}>Á-hinta</th>
                <th className="text-right" style={{ width: 110 }}>Yhteensä</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--color-text-muted)', cursor: 'grab' }}>
                    <GripVertical size={14} />
                  </td>
                  <td>
                    <InlineInput
                      value={item.nimike}
                      onCommit={v => updateItem(item.id, { nimike: v })}
                    />
                  </td>
                  <td>
                    <InlineSelect
                      value={item.tyyppi}
                      options={TYPES}
                      onCommit={v => updateItem(item.id, { tyyppi: v })}
                    />
                  </td>
                  <td>
                    <MaterialSelect
                      value={item.material_id}
                      materials={materials}
                      onSelect={mid => updateItem(item.id, { material_id: mid })}
                    />
                  </td>
                  <td>
                    <InlineInput
                      value={item.maara}
                      type="number"
                      align="right"
                      onCommit={v => updateItem(item.id, { maara: parseFloat(v) || 0 })}
                    />
                  </td>
                  <td>
                    <InlineInput
                      value={item.yksikko || ''}
                      onCommit={v => updateItem(item.id, { yksikko: v })}
                    />
                  </td>
                  <td>
                    <InlineInput
                      value={item.a_hinta}
                      type="number"
                      align="right"
                      onCommit={v => updateItem(item.id, { a_hinta: parseFloat(v) || 0 })}
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    />
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {fmt(item.yhteensa)} €
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => deleteItem(item.id)}
                      style={{ color: 'var(--color-danger)', padding: '0 6px' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                    Ei rivejä. Lisää ensimmäinen rivi yllä.
                  </td>
                </tr>
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr style={{ background: 'var(--color-accent-light)', borderTop: '2px solid var(--color-accent)' }}>
                  <td colSpan={7} style={{ padding: '10px 12px', fontWeight: 600, fontSize: 13, color: 'var(--color-text-primary)' }}>
                    Kustannusarvio yhteensä
                  </td>
                  <td className="num" style={{ padding: '10px 12px', fontWeight: 700, fontSize: 14, color: 'var(--color-primary)' }}>
                    {fmt(quote.kustannusarvio)} €
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Bottom action bar */}
      <div style={{
        display: 'flex', gap: 12, justifyContent: 'flex-end',
        padding: '16px 20px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-card)',
      }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            <strong style={{ color: 'var(--color-text-primary)' }}>{items.length}</strong> riviä ·{' '}
            Kustannusarvio <strong style={{ color: 'var(--color-text-primary)' }}>{fmt(quote.kustannusarvio)} €</strong> ·{' '}
            Urakkahinta <strong style={{ color: 'var(--color-primary)', fontSize: 15 }}>{fmt(quote.urakkahinta)} €</strong>
          </div>
        </div>
        <button
          className="btn btn-secondary"
          onClick={handleSend}
          disabled={quote.status === 'lahetetty' || quote.status === 'hyvaksytty'}
        >
          <Send size={15} /> Lähetä tarjous
        </button>
      </div>
    </div>
  )
}
