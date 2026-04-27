import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, FolderOpen, TrendingUp, FileText } from 'lucide-react'
import { api } from '../api/client'
import { StatusBadge } from '../components/StatusBadge'
import { SkeletonCard } from '../components/SkeletonLoader'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

const STATUS_ORDER = ['tarjous', 'tilattu', 'kaynnissa', 'valmis']
const STATUS_LABELS = { tarjous: 'Tarjous', tilattu: 'Tilattu', kaynnissa: 'Käynnissä', valmis: 'Valmis' }

const fmt = (n) => Number(n || 0).toLocaleString('fi-FI', { minimumFractionDigits: 0, maximumFractionDigits: 0 })

function ProjectCard({ project, onClick }) {
  return (
    <div
      className="card"
      onClick={onClick}
      style={{ cursor: 'pointer', transition: 'box-shadow 0.15s' }}
      onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)'}
      onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'var(--shadow-card)'}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <h3 style={{ fontSize: 14 }}>{project.nimi}</h3>
        <StatusBadge status={project.status} />
      </div>
      <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 6 }}>
        {project.customer?.nimi || '—'}
      </div>
      {project.osoite && (
        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{project.osoite}</div>
      )}
      {(project.alkupvm || project.loppupvm) && (
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 8 }}>
          {project.alkupvm} {project.loppupvm ? `→ ${project.loppupvm}` : ''}
        </div>
      )}
    </div>
  )
}

function NewProjectModal({ customers, onClose, onCreated }) {
  const toast = useToast()
  const [form, setForm] = useState({ nimi: '', customer_id: '', osoite: '', status: 'tarjous', alkupvm: '', loppupvm: '' })
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!form.nimi || !form.customer_id) return toast('Täytä pakolliset kentät', 'error')
    setSaving(true)
    try {
      const body = { ...form }
      if (!body.alkupvm) delete body.alkupvm
      if (!body.loppupvm) delete body.loppupvm
      const p = await api.createProject(body)
      toast('Projekti luotu', 'success')
      onCreated(p)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Uusi projekti" onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="label">Projektin nimi *</label>
          <input value={form.nimi} onChange={e => setForm(f => ({ ...f, nimi: e.target.value }))} placeholder="Projektin nimi" />
        </div>
        <div>
          <label className="label">Asiakas *</label>
          <select value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}>
            <option value="">Valitse asiakas</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.nimi}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Osoite</label>
          <input value={form.osoite} onChange={e => setForm(f => ({ ...f, osoite: e.target.value }))} placeholder="Työmaan osoite" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label className="label">Alkupvm</label>
            <input type="date" value={form.alkupvm} onChange={e => setForm(f => ({ ...f, alkupvm: e.target.value }))} />
          </div>
          <div>
            <label className="label">Loppupvm</label>
            <input type="date" value={form.loppupvm} onChange={e => setForm(f => ({ ...f, loppupvm: e.target.value }))} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Peruuta</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Luodaan...' : 'Luo projekti'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const toast = useToast()
  const [projects, setProjects] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showNew, setShowNew] = useState(false)

  useEffect(() => {
    Promise.all([api.getProjects(), api.getCustomers()])
      .then(([p, c]) => { setProjects(p); setCustomers(c) })
      .catch(err => toast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = projects.filter(p => {
    const q = search.toLowerCase()
    const matchSearch = !q || p.nimi.toLowerCase().includes(q) || p.customer?.nimi?.toLowerCase().includes(q)
    const matchStatus = !filterStatus || p.status === filterStatus
    return matchSearch && matchStatus
  })

  const kpiActive = projects.filter(p => p.status === 'kaynnissa').length
  const kpiOpen = projects.filter(p => ['tarjous', 'tilattu'].includes(p.status)).length

  const grouped = STATUS_ORDER.reduce((acc, s) => {
    acc[s] = filtered.filter(p => p.status === s)
    return acc
  }, {})

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <div className="kpi-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} color="var(--color-accent)" />
            <span className="kpi-label">Aktiiviset projektit</span>
          </div>
          <div className="kpi-value">{kpiActive}</div>
        </div>
        <div className="kpi-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} color="var(--color-warning)" />
            <span className="kpi-label">Avoimet tarjoukset</span>
          </div>
          <div className="kpi-value">{kpiOpen}</div>
        </div>
        <div className="kpi-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderOpen size={16} color="var(--color-primary-light)" />
            <span className="kpi-label">Projekteja yhteensä</span>
          </div>
          <div className="kpi-value">{projects.length}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Hae projektia tai asiakasta..."
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{ width: 'auto', flex: '0 0 auto' }}
        >
          <option value="">Kaikki statukset</option>
          {STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn btn-primary" onClick={() => setShowNew(true)} style={{ marginLeft: 'auto' }}>
          <Plus size={16} /> Uusi projekti
        </button>
      </div>

      {/* Project grid grouped by status */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : (
        STATUS_ORDER.map(s => {
          const items = grouped[s]
          if (!items.length && filterStatus && filterStatus !== s) return null
          if (!items.length && !filterStatus) return null
          return (
            <div key={s}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <h2 style={{ fontSize: 15 }}>{STATUS_LABELS[s]}</h2>
                <span style={{ fontSize: 12, color: 'var(--color-text-muted)', background: 'var(--color-border)', borderRadius: 10, padding: '1px 8px' }}>
                  {items.length}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                {items.map(p => (
                  <ProjectCard key={p.id} project={p} onClick={() => navigate(`/projects/${p.id}`)} />
                ))}
              </div>
            </div>
          )
        })
      )}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
          <FolderOpen size={40} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
          <div>Ei projekteja</div>
        </div>
      )}

      {showNew && (
        <NewProjectModal
          customers={customers}
          onClose={() => setShowNew(false)}
          onCreated={(p) => { setProjects(prev => [p, ...prev]); setShowNew(false) }}
        />
      )}
    </div>
  )
}
