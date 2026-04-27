import { useState, useEffect, useRef } from 'react'
import { Plus, Search, Trash2, Pencil } from 'lucide-react'
import { api } from '../api/client'
import { SkeletonTable } from '../components/SkeletonLoader'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

const fmt = (n) => Number(n || 0).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtDate = (d) => new Date(d).toLocaleDateString('fi-FI')

function InlinePriceEdit({ value, onCommit }) {
  const [editing, setEditing] = useState(false)
  const [local, setLocal] = useState(value)
  const ref = useRef()

  useEffect(() => setLocal(value), [value])

  const commit = () => {
    setEditing(false)
    const v = parseFloat(local)
    if (!isNaN(v) && v !== value) onCommit(v)
  }

  if (!editing) {
    return (
      <span
        onClick={() => { setEditing(true); setTimeout(() => ref.current?.select(), 0) }}
        style={{ cursor: 'text', fontVariantNumeric: 'tabular-nums', padding: '2px 6px', borderRadius: 3, display: 'inline-block' }}
        title="Klikkaa muokataksesi"
      >
        {fmt(value)} €
      </span>
    )
  }

  return (
    <input
      ref={ref}
      className="inline-edit"
      type="number"
      value={local}
      onChange={e => setLocal(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setEditing(false); setLocal(value) } }}
      style={{ width: 100, textAlign: 'right' }}
      autoFocus
    />
  )
}

function MaterialForm({ initial = {}, onSave, onClose }) {
  const toast = useToast()
  const [form, setForm] = useState({
    nimi: initial.nimi || '',
    yksikko: initial.yksikko || 'kpl',
    a_hinta: initial.a_hinta || '0',
    toimittaja: initial.toimittaja || '',
  })
  const [saving, setSaving] = useState(false)
  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.nimi) return toast('Nimi on pakollinen', 'error')
    setSaving(true)
    try {
      await onSave({ ...form, a_hinta: parseFloat(form.a_hinta) || 0 })
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label className="label">Materiaalin nimi *</label>
        <input value={form.nimi} onChange={F('nimi')} placeholder="Esim. Betoni C25/30" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label className="label">Yksikkö</label>
          <input value={form.yksikko} onChange={F('yksikko')} placeholder="m³, kpl, m, kg..." />
        </div>
        <div>
          <label className="label">Á-hinta (€)</label>
          <input type="number" step="0.01" min="0" value={form.a_hinta} onChange={F('a_hinta')} />
        </div>
      </div>
      <div>
        <label className="label">Toimittaja</label>
        <input value={form.toimittaja} onChange={F('toimittaja')} placeholder="Esim. Rudus Oy" />
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <button type="button" className="btn btn-secondary" onClick={onClose}>Peruuta</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Tallennetaan...' : 'Tallenna'}
        </button>
      </div>
    </form>
  )
}

export default function Materials() {
  const toast = useToast()
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)

  useEffect(() => {
    api.getMaterials()
      .then(setMaterials)
      .catch(err => toast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = materials.filter(m => {
    const q = search.toLowerCase()
    return !q || m.nimi.toLowerCase().includes(q) || m.toimittaja?.toLowerCase().includes(q)
  })

  const handleCreate = async (form) => {
    const m = await api.createMaterial(form)
    setMaterials(prev => [...prev, m].sort((a, b) => a.nimi.localeCompare(b.nimi, 'fi')))
    toast('Materiaali lisätty', 'success')
    setModal(null)
  }

  const handleUpdate = async (form) => {
    const m = await api.updateMaterial(modal.id, form)
    setMaterials(prev => prev.map(x => x.id === m.id ? m : x))
    toast('Tallennettu', 'success')
    setModal(null)
  }

  const handlePriceUpdate = async (id, a_hinta) => {
    try {
      const m = await api.updateMaterial(id, { a_hinta })
      setMaterials(prev => prev.map(x => x.id === m.id ? m : x))
      toast('Hinta päivitetty', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Poista materiaali?')) return
    try {
      await api.deleteMaterial(id)
      setMaterials(prev => prev.filter(m => m.id !== id))
      toast('Materiaali poistettu', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <h1>Materiaalipankki</h1>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320, marginLeft: 'auto' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Hae nimellä tai toimittajalla..."
            style={{ paddingLeft: 32 }}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setModal('new')}>
          <Plus size={16} /> Lisää materiaali
        </button>
      </div>

      {loading ? <SkeletonTable rows={8} cols={5} /> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nimi</th>
                <th>Yksikkö</th>
                <th className="text-right">Á-hinta</th>
                <th>Toimittaja</th>
                <th>Päivitetty</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>{m.nimi}</td>
                  <td>{m.yksikko || '—'}</td>
                  <td className="num">
                    <InlinePriceEdit
                      value={Number(m.a_hinta)}
                      onCommit={(v) => handlePriceUpdate(m.id, v)}
                    />
                  </td>
                  <td>{m.toimittaja || '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{fmtDate(m.paivitetty_at)}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setModal(m)} title="Muokkaa">
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(m.id)} title="Poista" style={{ color: 'var(--color-danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                    Ei materiaaleja
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modal === 'new' && (
        <Modal title="Uusi materiaali" onClose={() => setModal(null)}>
          <MaterialForm onSave={handleCreate} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal && modal !== 'new' && (
        <Modal title="Muokkaa materiaalia" onClose={() => setModal(null)}>
          <MaterialForm initial={modal} onSave={handleUpdate} onClose={() => setModal(null)} />
        </Modal>
      )}
    </div>
  )
}
