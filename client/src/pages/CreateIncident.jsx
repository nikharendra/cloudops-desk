
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import api from '../api/axios'

function CreateIncident() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState('MEDIUM')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await api.post('/incidents', {
        title: title.trim(),
        description: description.trim(),
        severity,
      })

      navigate('/incidents', { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to create incident.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">C</span>
          <span>CloudOps Desk</span>
        </div>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          <Link className="nav-link" to="/dashboard">Overview</Link>
          <Link className="nav-link active" to="/incidents">Incidents</Link>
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
          <span>Operations / Incidents / Create</span>
          <span className="role-label">{user?.role}</span>
        </header>

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">INCIDENT MANAGEMENT</p>
              <h1>Create incident</h1>
              <p>Report a new issue for your engineering team.</p>
            </div>
          </div>

          <section className="incident-form-panel">
            <form onSubmit={handleSubmit}>
              <label htmlFor="incident-title">Incident title</label>
              <input
                id="incident-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Production API unavailable"
                maxLength={150}
                required
              />

              <label htmlFor="incident-description">Description</label>
              <textarea
                id="incident-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the issue, its impact and relevant details..."
                rows={6}
                maxLength={5000}
                required
              />

              <label htmlFor="incident-severity">Severity</label>
              <select
                id="incident-severity"
                value={severity}
                onChange={(event) => setSeverity(event.target.value)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              {error && (
                <p className="state-error" role="alert">{error}</p>
              )}

              <div className="incident-form-actions">
                <Link to="/incidents" className="secondary-button">
                  Cancel
                </Link>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create incident'}
                </button>
              </div>
            </form>
          </section>
        </section>
      </main>
    </div>
  )
}

export default CreateIncident
