import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, Package, FileText, Building2 } from 'lucide-react'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Projektit' },
  { to: '/customers', icon: Users, label: 'Asiakkaat' },
  { to: '/materials', icon: Package, label: 'Materiaalipankki' },
]

function SidebarLink({ to, icon: Icon, label }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 16px',
        color: isActive ? 'white' : 'rgba(255,255,255,0.75)',
        textDecoration: 'none',
        fontSize: 14,
        borderLeft: isActive ? '3px solid var(--color-accent)' : '3px solid transparent',
        background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
        transition: 'background 0.15s',
        borderRadius: '0 4px 4px 0',
      })}
      onMouseEnter={(e) => {
        if (!e.currentTarget.style.background.includes('0.1'))
          e.currentTarget.style.background = 'rgba(255,255,255,0.07)'
      }}
      onMouseLeave={(e) => {
        if (!e.currentTarget.style.background.includes('0.1'))
          e.currentTarget.style.background = 'transparent'
      }}
    >
      <Icon size={16} />
      {label}
    </NavLink>
  )
}

export function Layout() {
  const location = useLocation()

  const getBreadcrumb = () => {
    const p = location.pathname
    if (p === '/') return 'Projektit'
    if (p === '/customers') return 'Asiakkaat'
    if (p === '/materials') return 'Materiaalipankki'
    if (p.startsWith('/projects/') && p.endsWith('/quotes/')) return 'Tarjoukset'
    if (p.startsWith('/projects/')) return 'Projekti'
    if (p.startsWith('/quotes/')) return 'Tarjouslaskelma'
    return 'TOJ Lite'
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: 240,
        background: 'var(--color-primary)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '20px 16px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Building2 size={20} color="var(--color-accent)" />
            <div>
              <div style={{ color: 'white', fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>TOJ Lite</div>
              <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11 }}>Tarjouslaskenta</div>
            </div>
          </div>
        </div>
        <nav style={{ flex: 1, paddingTop: 8 }}>
          {NAV.map(n => <SidebarLink key={n.to} {...n} />)}
        </nav>
        <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>v1.0.0</div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <header style={{
          height: 64,
          background: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          flexShrink: 0,
        }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {getBreadcrumb()}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 32, height: 32,
              background: 'var(--color-primary)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: 13, fontWeight: 600,
            }}>
              K
            </div>
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Käyttäjä</span>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
