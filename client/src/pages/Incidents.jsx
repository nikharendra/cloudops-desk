import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchIncidents() {
      setLoading(true);
      setError("");

      try {
        const params = {};
        if (status) params.status = status;
        if (severity) params.severity = severity;

        const response = await api.get("/incidents", { params });
        setIncidents(response.data.data.incidents);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load incidents.");
      } finally {
        setLoading(false);
      }
    }

    fetchIncidents();
  }, [status, severity]);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">C</span>
          <span>CloudOps Desk</span>
        </div>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          <Link className="nav-link" to="/dashboard">
            Overview
          </Link>
          <Link className="nav-link active" to="/incidents">
            Incidents
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">C</div>
          <div className="user-details">
            <strong>CloudOps Desk</strong>
            <span>Operations</span>
          </div>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <span>Operations / Incidents</span>
          <span className="role-label">Incident management</span>
        </header>

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">WORKSPACE</p>
              <h1>Incidents</h1>
              <p>Track, review and manage reported incidents.</p>
            </div>

            <Link className="primary-button" to="/incidents/new">
              + Create incident
            </Link>
          </div>

          <section className="incident-panel">
            <div className="incident-toolbar">
              <h2>All incidents</h2>

              <div className="incident-filters">
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="">All statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>

                <select
                  value={severity}
                  onChange={(event) => setSeverity(event.target.value)}
                  aria-label="Filter by severity"
                >
                  <option value="">All severities</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
            </div>

            {loading && <p className="state-message">Loading incidents...</p>}

            {error && (
              <p className="state-error" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && incidents.length === 0 && (
              <div className="incident-empty">
                <h3>No incidents found</h3>
                <p>There are no incidents matching your current filters.</p>
              </div>
            )}

            {!loading && incidents.length > 0 && (
              <div className="incident-table-wrapper">
                <table className="incident-table">
                  <thead>
                    <tr>
                      <th>Incident</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>Created by</th>
                      <th>Assigned to</th>
                      <th>Created</th>
                    </tr>
                  </thead>

                  <tbody>
                    {incidents.map((incident) => (
                      <tr key={incident._id}>
                        <td>
                          <Link
                            to={`/incidents/${incident._id}`}
                            className="incident-title-link"
                          >
                            {incident.title}
                          </Link>
                          <span className="incident-id">
                            #{incident._id.slice(-6).toUpperCase()}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`severity-badge ${incident.severity.toLowerCase()}`}
                          >
                            {incident.severity}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`status-badge ${incident.status.toLowerCase()}`}
                          >
                            {incident.status.replace("_", " ")}
                          </span>
                        </td>

                        <td>{incident.createdBy?.name || "Unknown"}</td>
                        <td>{incident.assignedTo?.name || "Unassigned"}</td>
                        <td>
                          {new Date(incident.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && !error && incidents.length > 0 && (
              <p className="incident-count">
                Showing {incidents.length} incident(s)
              </p>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}

export default Incidents;
