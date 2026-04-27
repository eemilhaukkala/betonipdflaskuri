import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, FileText, Pencil, Trash2, ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import { StatusBadge } from '../components/StatusBadge'
import { SkeletonTable } from '../components/SkeletonLoader'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

const fmt = (n) => Number(n || 0).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATUS_LABELS = { tarjous: 'Tarjous', tilattu: 'Tilattu', kaynnissa: 'Käynnissä', valmis: 'Valmis' }
const QUOTE_STATUSES = ['luonnos', 'lahetetty', 'hyvaksytty', 'hylatty']
const QUOTE_STATUS_LABELS = { luonnos: 'Luonnos', lahetetty: 'Lähetetty', hyvaksytty: 'Hyväksytty', hylatty: 'Hylätty' }

function EditProjectModal({ project, customers, onSave, onClose }) {
  const toast = useToast()
  const [form, setForm] = useState({
    nimi: project.nimi || '',
    osoite: project.osoite || '',
    status: project.status || 'tarjous',
    alkupvm: project.alkupvm || '',
    loppupvm: project.loppupvm || '',
    customer_id: project.customer_id || '',
  })
  const [saving, setSaving] = useState(false)
  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form }
      if (!body.alkupvm) delete body.alkupvm
      if (!body.loppupvm) delete body.loppupvm
      await onSave(body)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Muokkaa projektia" onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Projektin nimi *</label>
          <input value={form.nimi} onChange={F('nimi')} />
        </div>
        <div>
          <label className="label">Asiakas</label>
          <select value={form.customer_id} onChange={F('customer_id')}>
            {customers.map(c => <option key={c.id} value={c.id}>{c.nimi}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Osoite</label>
          <input value={form.osoite} onChange={F('osoite')} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={F('status')}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label className="label">Alkupvm</label>
            <input type="date" value={form.alkupvm} onChange={F('alkupvm')} />
          </div>
          <div>
            <label className="label">Loppupvm</label>
            <input type="date" value={form.loppupvm} onChange={F('loppupvm')} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Peruuta</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>Tallenna</button>
        </div>
      </form>
    </Modal>
  )
}

export default function ProjectView() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [project, setProject] = useState(null)
  const [quotes, setQuotes] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showEdit, setShowEdit] = useState(false)

  const load = async () => {
    try {
      const [p, q, c] = await Promise.all([
        api.getProject(projectId),
        api.getProjectQuotes(projectId),
        api.getCustomers(),
      ])
      setProject(p)
      setQuotes(q)
      setCustomers(c)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [projectId])

  const createQuote = async () => {
    try {
      const q = await api.createQuote(projectId, { kate_prosentti: 15, status: 'luonnos' })
      navigate(`/quotes/${q.id}`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const deleteQuote = async (id) => {
    if (!confirm('Poista tarjous?')) return
    try {
      await api.deleteQuote(id)
      setQuotes(prev => prev.filter(q => q.id !== id))
      toast('Tarjous poistettu', 'success')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const handleSaveProject = async (body) => {
    const p = await api.updateProject(projectId, body)
    setProject(p)
    toast('Projekti tallennettu', 'success')
    setShowEdit(false)
  }

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="skeleton" style={{ height: 20, width: 200 }} />
      <SkeletonTable rows={4} cols={5} />
    </div>
  )

  if (!project) return <div>Projektia ei löydy</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-ghost" onClick={() => navigate('/')} style={{ padding: '0 8px' }}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1>{project.nimi}</h1>
            <StatusBadge status={project.status} />
          </div>
          <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 2 }}>
            {project.customer?.nimi} {project.osoite ? `· ${project.osoite}` : ''}
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>
          <Pencil size={13} /> Muokkaa
        </button>
      </div>

      {/* Project details card */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
        <div>
          <div className="label">Asiakas</div>
          <div style={{ fontSize: 14, color: 'var(--color-text-primary)', fontWeight: 500 }}>{project.customer?.nimi || '—'}</div>
        </div>
        <div>
          <div className="label">Yhteyshenkilö</div>
          <div style={{ fontSize: 14, color: 'var(--color-text-primary)' }}>{project.customer?.yhteyshenkilo || '—'}</div>
        </div>
        <div>
          <div className="label">Osoite</div>
          <div style={{ fontSize: 14, color: 'var(--color-text-primary)' }}>{project.osoite || '—'}</div>
        </div>
        <div>
          <div className="label">Aikataulu</div>
          <div style={{ fontSize: 14, color: 'var(--color-text-primary)' }}>
            {project.alkupvm || '?'} → {project.loppupvm || '?'}
          </div>
        </div>
        <div>
          <div className="label">Status</div>
          <StatusBadge status={project.status} />
        </div>
        <div>
          <div className="label">Luotu</div>
          <div style={{ fontSize: 14, color: 'var(--color-text-primary)' }}>
            {new Date(project.created_at).toLocaleDateString('fi-FI')}
          </div>
        </div>
      </div>

      {/* Quotes */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2>Tarjousversiot</h2>
          <button className="btn btn-primary" onClick={createQuote}>
            <Plus size={16} /> Uusi tarjous
          </button>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Versio</th>
                <th>Status</th>
                <th className="text-right">Kustannusarvio</th>
                <th className="text-right">Urakkahinta</th>
                <th className="text-right">Kate %</th>
                <th className="text-right">Kate €</th>
                <th>Luotu</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/quotes/${q.id}`)}>
                  <td style={{ fontWeight: 600 }}>v{q.versio}</td>
                  <td onClick={e => e.stopPropagation()}><StatusBadge status={q.status} /></td>
                  <td className="num">{fmt(q.kustannusarvio)} €</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmt(q.urakkahinta)} €</td>
                  <td className="num">{Number(q.kate_prosentti || 0).toFixed(1)} %</td>
                  <td className="num">{fmt(q.kate_eur)} €</td>
                  <td style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                    {new Date(q.created_at).toLocaleDateString('fi-FI')}
                  </td>
                  <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/quotes/${q.id}`)}>
                      <ChevronRight size={14} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => deleteQuote(q.id)} style={{ color: 'var(--color-danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {quotes.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>
                    <FileText size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.3 }} />
                    Ei tarjouksia. Luo ensimmäinen tarjous ylhäältä.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showEdit && (
        <EditProjectModal
          project={project}
          customers={customers}
          onSave={handleSaveProject}
          onClose={() => setShowEdit(false)}
        />
      )}
    </div>
  )
}
