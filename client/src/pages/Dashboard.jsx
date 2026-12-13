import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import api from '../api/axios'

const statCards = [
  { key: 'total', label: 'Total incidents', color: 'blue' },
  { key: 'open', label: 'Open', color: 'red' },
  { key: 'inProgress', label: 'In progress', color: 'amber' },
  { key: 'resolved', label: 'Resolved', color: 'green' },
]

function Dashboard() {
  const { user, logout } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await api.get('/dashboard/stats')
        setStats(response.data.data)
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load dashboard.')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">C</span>
          <span>CloudOps Desk</span>
        </div>

        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav">
          <a className="nav-link active" href="/dashboard">Overview</a>
          <a className="nav-link" href="/incidents">Incidents</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </div>
          <button className="logout-button" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <span>Operations / Overview</span>
          <span className="role-label">{user?.role}</span>
        </header>

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">WORKSPACE OVERVIEW</p>
              <h1>Good to see you, {user?.name?.split(' ')[0]}.</h1>
              <p>Here's what's happening across your incidents.</p>
            </div>
            <a className="primary-button" href="/incidents/new">
              + Create incident
            </a>
          </div>

          <div className="section-heading">
            <h2>Incident summary</h2>
            <span>Current workload</span>
          </div>

          {loading && <p className="state-message">Loading incident statistics...</p>}

          {error && <p className="state-error" role="alert">{error}</p>}

          {stats && (
            <div className="stats-grid">
              {statCards.map((card) => (
                <article className="stat-card" key={card.key}>
                  <div className="stat-card-top">
                    <span>{card.label}</span>
                    <span className={`stat-indicator ${card.color}`} />
                  </div>
                  <strong>{stats[card.key]}</strong>
                  <p>Incidents recorded</p>
                </article>
              ))}
            </div>
          )}

          <section className="dashboard-note">
            <div>
              <h2>Incident management</h2>
              <p>
                Review reported issues, track their progress and coordinate
                resolution with your engineering team.
              </p>
            </div>
            <a href="/incidents">View all incidents →</a>
          </section>
        </section>
      </main>
    </div>
  )
}

export default Dashboard