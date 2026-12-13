import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import api from "../api/axios";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"];

function IncidentDetails() {
  const { id } = useParams();
  const { user, logout } = useAuth();

  const [incident, setIncident] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [selectedEngineer, setSelectedEngineer] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isAdmin = user?.role === "ADMIN";

  useEffect(() => {
    let cancelled = false;

    async function loadIncident() {
      try {
        const response = await api.get(`/incidents/${id}`);

        if (cancelled) return;

        const data = response.data.data.incident;
        setIncident(data);
        setSelectedStatus(data.status);
        setSelectedEngineer(data.assignedTo?._id || "");
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Unable to load incident.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadIncident();

    return () => {
      cancelled = true;
    };
  }, [id]);
  useEffect(() => {
    if (!isAdmin) return;

    async function fetchEngineers() {
      try {
        const response = await api.get("/users/engineers");
        setEngineers(response.data.data.engineers);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load engineers.");
      }
    }

    fetchEngineers();
  }, [isAdmin]);

  async function refreshIncident() {
  const response = await api.get(`/incidents/${id}`)
  const data = response.data.data.incident

  setIncident(data)
  setSelectedStatus(data.status)
  setSelectedEngineer(data.assignedTo?._id || '')
}

  async function handleAssignment(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!selectedEngineer) {
      setError("Please select an engineer.");
      return;
    }

    setSaving(true);

    try {
      await api.patch(`/incidents/${id}/assign`, {
        assignedTo: selectedEngineer,
      });

      await refreshIncident();
      setMessage("Incident assigned successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Assignment failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusUpdate(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    setSaving(true);

    try {
      await api.patch(`/incidents/${id}/status`, {
        status: selectedStatus,
      });

      await refreshIncident();
      setMessage("Incident status updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Status update failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="state-message">Loading incident...</p>;
  }

  if (!incident) {
    return (
      <main className="dashboard-content">
        <p className="state-error">{error || "Incident not found."}</p>
        <Link to="/incidents">Back to incidents</Link>
      </main>
    );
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
          <Link className="nav-link" to="/dashboard">
            Overview
          </Link>
          <Link className="nav-link active" to="/incidents">
            Incidents
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </div>
          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <span>Operations / Incidents / Details</span>
          <span className="role-label">{user?.role}</span>
        </header>

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">INCIDENT DETAILS</p>
              <h1>{incident.title}</h1>
              <p>Incident #{incident._id.slice(-6).toUpperCase()}</p>
            </div>

            <Link to="/incidents" className="secondary-button">
              Back to incidents
            </Link>
          </div>

          {error && (
            <p className="state-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="incident-success" role="status">
              {message}
            </p>
          )}

          <div className="incident-detail-grid">
            <section className="incident-form-panel">
              <h2>Incident information</h2>

              <div className="detail-field">
                <span>Description</span>
                <p>{incident.description}</p>
              </div>

              <div className="detail-field">
                <span>Severity</span>
                <strong>{incident.severity}</strong>
              </div>

              <div className="detail-field">
                <span>Current status</span>
                <strong>{incident.status.replace("_", " ")}</strong>
              </div>

              <div className="detail-field">
                <span>Created by</span>
                <strong>{incident.createdBy?.name || "Unknown"}</strong>
              </div>

              <div className="detail-field">
                <span>Assigned engineer</span>
                <strong>{incident.assignedTo?.name || "Unassigned"}</strong>
              </div>

              <div className="detail-field">
                <span>Created on</span>
                <strong>{new Date(incident.createdAt).toLocaleString()}</strong>
              </div>
            </section>

            <div className="incident-actions">
              {isAdmin && (
                <section className="incident-form-panel">
                  <h2>Assign engineer</h2>

                  <form onSubmit={handleAssignment}>
                    <label htmlFor="engineer">Select engineer</label>

                    <select
                      id="engineer"
                      value={selectedEngineer}
                      onChange={(event) =>
                        setSelectedEngineer(event.target.value)
                      }
                      required
                    >
                      <option value="">Choose an engineer</option>
                      {engineers.map((engineer) => (
                        <option key={engineer._id} value={engineer._id}>
                          {engineer.name} ({engineer.email})
                        </option>
                      ))}
                    </select>

                    <button
                      className="primary-button"
                      type="submit"
                      disabled={saving || engineers.length === 0}
                    >
                      Assign incident
                    </button>
                  </form>
                </section>
              )}

              <section className="incident-form-panel">
                <h2>Update status</h2>

                <form onSubmit={handleStatusUpdate}>
                  <label htmlFor="incident-status">New status</label>

                  <select
                    id="incident-status"
                    value={selectedStatus}
                    onChange={(event) => setSelectedStatus(event.target.value)}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={saving || selectedStatus === incident.status}
                  >
                    Update status
                  </button>
                </form>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default IncidentDetails;
