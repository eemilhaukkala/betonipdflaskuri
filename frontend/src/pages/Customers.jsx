import { useState, useEffect } from 'react'
import { Plus, Search, Trash2, Pencil } from 'lucide-react'
import { api } from '../api/client'
import { SkeletonTable } from '../components/SkeletonLoader'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

function CustomerForm({ initial = {}, onSave, onClose }) {
  const toast = useToast()
  const [form, setForm] = useState({
    nimi: initial.nimi || '',
    yhteyshenkilo: initial.yhteyshenkilo || '',
    email: initial.email || '',
    puhelin: initial.puhelin || '',
    y_tunnus: initial.y_tunnus || '',
    osoite: initial.osoite || '',
  })
  const [saving, setSaving] = useState(false)

  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.nimi) return toast('Nimi on pakollinen', 'error')
    setSaving(true)
    try {
      await onSave(form)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <label className="label">Yrityksen nimi *</label>
        <input value={form.nimi} onChange={F('nimi')} placeholder="Yritys Oy" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label className="label">Yhteyshenkilö</label>
          <input value={form.yhteyshenkilo} onChange={F('yhteyshenkilo')} placeholder="Etu Sukunimi" />
        </div>
        <div>
          <label className="label">Y-tunnus</label>
          <input value={form.y_tunnus} onChange={F('y_tunnus')} placeholder="1234567-8" />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label className="label">Sähköposti</label>
          <input type="email" value={form.email} onChange={F('email')} placeholder="etunimi@yritys.fi" />
        </div>
        <div>
          <label className="label">Puhelin</label>
          <input value={form.puhelin} onChange={F('puhelin')} placeholder="+358 40 123 4567" />
        </div>
      </div>
      <div>
        <label className="label">Osoite</label>
        <input value={form.osoite} onChange={F('osoite')} placeholder="Katu 1, 00100 Helsinki" />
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

export default function Customers() {
  const toast = useToast()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // null | 'new' | customer-object

  useEffect(() => {
    api.getCustomers()
      .then(setCustomers)
      .catch(err => toast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = customers.filter(c => {
    const q = search.toLowerCase()
    return !q || c.nimi.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q)
  })

  const handleCreate = async (form) => {
    const c = await api.createCustomer(form)
    setCustomers(prev => [c, ...prev])
    toast('Asiakas lisätty', 'success')
    setModal(null)
  }

  const handleUpdate = async (form) => {
    const c = await api.updateCustomer(modal.id, form)
    setCustomers(prev => prev.map(x => x.id === c.id ? c : x))
    toast('Tallennettu', 'success')
    setModal(null)
  }

  const handleDelete = async (id) => {
    if (!confirm('Poista asiakas?')) return
    try {
      await api.deleteCustomer(id)
      setCustomers(prev => prev.filter(c => c.id !== id))
      toast('Asiakas poistettu', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <h1>Asiakkaat</h1>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320, marginLeft: 'auto' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Hae asiakasta..." style={{ paddingLeft: 32 }} />
        </div>
        <button className="btn btn-primary" onClick={() => setModal('new')}>
          <Plus size={16} /> Lisää asiakas
        </button>
      </div>

      {loading ? <SkeletonTable rows={6} cols={5} /> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nimi</th>
                <th>Yhteyshenkilö</th>
                <th>Sähköposti</th>
                <th>Puhelin</th>
                <th>Y-tunnus</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.nimi}</td>
                  <td>{c.yhteyshenkilo || '—'}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.puhelin || '—'}</td>
                  <td>{c.y_tunnus || '—'}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setModal(c)} title="Muokkaa">
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(c.id)} title="Poista" style={{ color: 'var(--color-danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--color-text-muted)' }}>Ei asiakkaita</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modal === 'new' && (
        <Modal title="Uusi asiakas" onClose={() => setModal(null)}>
          <CustomerForm onSave={handleCreate} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal && modal !== 'new' && (
        <Modal title="Muokkaa asiakasta" onClose={() => setModal(null)}>
          <CustomerForm initial={modal} onSave={handleUpdate} onClose={() => setModal(null)} />
        </Modal>
      )}
    </div>
  )
}
