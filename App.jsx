import { useState, useEffect } from 'react'
import './App.css'
import '@n8n/chat/style.css'
import { createChat } from '@n8n/chat'

// n8n webhook addresses
const SAVE_URL = 'http://localhost:5678/webhook/bug-report-ai'
const LOAD_URL = 'http://localhost:5678/webhook/bugs'
const STATUS_URL = 'http://localhost:5678/webhook/update-status'
const CHAT_URL = 'http://localhost:5678/webhook/8ae99853-6250-40b7-9f8f-4740879051dd/chat'

// Name saved in the history log when a status is changed
const CURRENT_USER = 'Sahana'

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low']
const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']

const STATUS_COLORS = {
  'Open': '#d64545',
  'In Progress': '#d9861a',
  'Resolved': '#1f9d62',
  'Closed': '#6b7a90'
}

const SEVERITY_COLORS = {
  Critical: '#c62f2f',
  High: '#e0701b',
  Medium: '#d9a21a',
  Low: '#2f9e6a'
}

const PRIORITY_COLORS = {
  Urgent: '#c62f2f',
  High: '#e0701b',
  Normal: '#6b7a90',
  Low: '#2f9e6a'
}

const PAGE_SIZE = 10

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  bugs: 'All Bugs',
  developers: 'Developer Analytics',
  report: 'Report a Bug'
}

// Clean developer names so "Arun", "arun " and "ARUN" count as one person
function cleanName(name) {
  const text = String(name || '').replace(/\s+/g, ' ').trim()
  if (!text) return 'Unassigned'
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}

// A bug that still needs work
function isActive(bug) {
  return bug.status === 'Open' || bug.status === 'In Progress'
}

function Badge({ value }) {
  const key = String(value || '').toLowerCase().replace(' ', '-')
  return <span className={`badge b-${key}`}>{value}</span>
}

// Horizontal bars (no chart library needed)
function BarGroup({ title, subtitle, items }) {
  const maxCount = Math.max(1, ...items.map(item => item.count))

  return (
    <div className="panel">
      <h3>{title}</h3>
      <p className="panel-sub">{subtitle}</p>
      <div className="bars">
        {items.map(item => (
          <div key={item.label}>
            <div className="bar-top">
              <span>{item.label}</span>
              <strong>{item.count}</strong>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{ width: `${(item.count / maxCount) * 100}%`, background: item.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Donut chart made with a CSS conic-gradient
function StatusDonut({ items, total }) {
  let start = 0
  const stops = items
    .filter(item => item.count > 0)
    .map(item => {
      const end = start + (item.count / total) * 100
      const part = `${item.color} ${start}% ${end}%`
      start = end
      return part
    })
  const background = total > 0 ? `conic-gradient(${stops.join(', ')})` : '#e3e8f0'

  return (
    <div className="panel">
      <h3>Bugs by Status</h3>
      <p className="panel-sub">Share of all {total} bugs</p>
      <div className="donut-wrap">
        <div className="donut" style={{ background }}>
          <div className="donut-hole">
            <strong>{total}</strong>
            <small>bugs</small>
          </div>
        </div>
        <ul className="legend">
          {items.map(item => (
            <li key={item.label}>
              <i style={{ background: item.color }} />
              {item.label}
              <em>{item.count}</em>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// Statistics for each developer
function getDeveloperStats(bugs) {
  const names = [...new Set(bugs.map(bug => bug.developer))]

  return names
    .map(name => {
      const mine = bugs.filter(bug => bug.developer === name)
      const done = mine.filter(bug => bug.status === 'Resolved' || bug.status === 'Closed').length

      return {
        name,
        total: mine.length,
        active: mine.filter(isActive).length,
        criticalActive: mine.filter(bug => bug.severity === 'Critical' && isActive(bug)).length,
        completion: mine.length ? Math.round((done / mine.length) * 100) : 0,
        byStatus: STATUSES.map(status => ({
          status,
          count: mine.filter(bug => bug.status === status).length
        })),
        bySeverity: SEVERITIES.map(severity => ({
          severity,
          count: mine.filter(bug => bug.severity === severity).length
        }))
      }
    })
    .sort((a, b) => b.total - a.total)
}

// Developer analytics page: cards, stacked column chart and severity heatmap
function DeveloperPage({ bugs, onOpenDeveloper }) {
  const stats = getDeveloperStats(bugs)
  const maxTotal = Math.max(1, ...stats.map(row => row.total))
  const maxCell = Math.max(1, ...stats.flatMap(row => row.bySeverity.map(item => item.count)))

  if (stats.length === 0) {
    return <p className="note">No developer data yet.</p>
  }

  return (
    <>
      <section className="dev-cards">
        {stats.map(row => (
          <button key={row.name} className="dev-card" onClick={() => onOpenDeveloper(row.name)}>
            <div
              className="ring"
              style={{ background: `conic-gradient(#1f9d62 ${row.completion}%, #e3e8f0 0)` }}
            >
              <div className="ring-hole">{row.completion}%</div>
            </div>
            <div className="dev-card-info">
              <strong>{row.name}</strong>
              <span>{row.total} bugs · {row.active} active</span>
              {row.criticalActive > 0 && (
                <span className="badge b-critical">{row.criticalActive} critical active</span>
              )}
            </div>
          </button>
        ))}
      </section>

      <section className="analytics">
        <div className="panel">
          <h3>Workload by Developer</h3>
          <p className="panel-sub">Bugs assigned to each developer, split by status</p>

          <div className="columns">
            {stats.map(row => (
              <div key={row.name} className="column">
                <b>{row.total}</b>
                <div className="column-bar" style={{ height: `${(row.total / maxTotal) * 100}%` }}>
                  {row.byStatus
                    .filter(item => item.count > 0)
                    .map(item => (
                      <span
                        key={item.status}
                        title={`${item.status}: ${item.count}`}
                        style={{ flex: item.count, background: STATUS_COLORS[item.status] }}
                      />
                    ))}
                </div>
                <small>{row.name}</small>
              </div>
            ))}
          </div>

          <div className="stack-legend">
            {STATUSES.map(status => (
              <span key={status}><i style={{ background: STATUS_COLORS[status] }} />{status}</span>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>Severity Heatmap</h3>
          <p className="panel-sub">Darker cells mean more bugs of that severity</p>

          <table className="heatmap">
            <thead>
              <tr>
                <th>Developer</th>
                {SEVERITIES.map(severity => <th key={severity}>{severity}</th>)}
              </tr>
            </thead>
            <tbody>
              {stats.map(row => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  {row.bySeverity.map(item => (
                    <td
                      key={item.severity}
                      className="heat-cell"
                      style={{
                        background: item.count
                          ? `color-mix(in srgb, ${SEVERITY_COLORS[item.severity]} ${Math.round((item.count / maxCell) * 70) + 10}%, transparent)`
                          : 'transparent'
                      }}
                    >
                      {item.count || '–'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function App() {
  const [bugs, setBugs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  // Pages: dashboard | bugs | developers | report
  const [view, setView] = useState('dashboard')

  // All Bugs page: search, filters and pagination
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [developerFilter, setDeveloperFilter] = useState('')
  const [page, setPage] = useState(1)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    severity: 'Medium',
    priority: 'Normal',
    reportedBy: ''
  })

  // Load bugs from n8n
  async function loadBugs() {
    try {
      const response = await fetch(LOAD_URL)

      if (!response.ok) {
        throw new Error('Server error ' + response.status)
      }

      const data = await response.json()
      const rows = Array.isArray(data) ? data : [data]

      const loadedBugs = rows
        .filter(row => row && row.BugID)
        .map(row => ({
          id: row.id,
          bugId: row.BugID,
          title: (row.Title || '').trim(),
          description: (row.Description || '').trim(),
          severity: row.Severity,
          priority: row.Priority,
          status: row.Status || 'Open',
          developer: cleanName(row.Developer),
          reportedBy: row.ReportedBy
        }))
        .sort((a, b) => b.id - a.id) // newest first

      setBugs(loadedBugs)
      setLoadError('')
    } catch (error) {
      console.error('Could not load bugs:', error)
      setLoadError('Could not load bugs. Is n8n running and the workflow published?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBugs()
  }, [])

  // Start the BugTrack assistant chat (only once)
  useEffect(() => {
    if (document.getElementById('n8n-chat-root')) return

    const holder = document.createElement('div')
    holder.id = 'n8n-chat-root'
    document.body.appendChild(holder)

    createChat({
      webhookUrl: CHAT_URL,
      target: '#n8n-chat-root',
      mode: 'window',
      initialMessages: [
        'Hi! I am the BugTrack assistant.',
        'Ask me about bug counts, developers or critical bugs.'
      ],
      i18n: {
        en: {
          title: 'BugTrack Assistant',
          subtitle: 'Ask about your bugs',
          footer: '',
          getStarted: 'New conversation',
          inputPlaceholder: 'Type your question...',
          closeButtonTooltip: 'Close'
        }
      }
    })
  }, [])

  // Open the All Bugs page with optional filters (used by cards and charts)
  function openBugs(filters = {}) {
    setSeverityFilter(filters.severity || '')
    setStatusFilter(filters.status || '')
    setDeveloperFilter(filters.developer || '')
    setSearch('')
    setPage(1)
    setView('bugs')
  }

  function clearFilters() {
    setSeverityFilter('')
    setStatusFilter('')
    setDeveloperFilter('')
    setSearch('')
    setPage(1)
  }

  const countStatus = status => bugs.filter(bug => bug.status === status).length

  const statusItems = STATUSES.map(status => ({
    label: status,
    count: countStatus(status),
    color: STATUS_COLORS[status]
  }))

  const severityItems = SEVERITIES.map(severity => ({
    label: severity,
    count: bugs.filter(bug => bug.severity === severity).length,
    color: SEVERITY_COLORS[severity]
  }))

  const priorityItems = PRIORITIES.map(priority => ({
    label: priority,
    count: bugs.filter(bug => bug.priority === priority).length,
    color: PRIORITY_COLORS[priority]
  }))

  // Dashboard insights
  const doneBugs = countStatus('Resolved') + countStatus('Closed')
  const resolutionRate = bugs.length ? Math.round((doneBugs / bugs.length) * 100) : 0
  const criticalActive = bugs.filter(bug => bug.severity === 'Critical' && isActive(bug))
  const needAttention = bugs
    .filter(bug => isActive(bug) && (bug.severity === 'Critical' || bug.severity === 'High'))
    .sort((a, b) => (a.severity === 'Critical' ? 0 : 1) - (b.severity === 'Critical' ? 0 : 1))
    .slice(0, 5)
  const developerStats = getDeveloperStats(bugs)
  const busiest = [...developerStats].sort((a, b) => b.active - a.active)[0]

  // All Bugs page: apply search, filters and pagination
  const query = search.trim().toLowerCase()
  const filteredBugs = bugs.filter(bug => {
    if (severityFilter && bug.severity !== severityFilter) return false
    if (statusFilter && bug.status !== statusFilter) return false
    if (developerFilter && bug.developer !== developerFilter) return false
    if (!query) return true
    return [bug.bugId, bug.title, bug.developer, bug.severity, bug.priority, bug.status]
      .join(' ')
      .toLowerCase()
      .includes(query)
  })

  const hasFilters = Boolean(query || severityFilter || statusFilter || developerFilter)
  const totalPages = Math.max(1, Math.ceil(filteredBugs.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageBugs = filteredBugs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Download the filtered bugs as a CSV file
  function exportCsv() {
    const header = ['Bug ID', 'Title', 'Severity', 'Priority', 'Developer', 'Status']
    const lines = filteredBugs.map(bug =>
      [bug.bugId, bug.title, bug.severity, bug.priority, bug.developer, bug.status]
        .map(value => `"${String(value ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'bugtrack-bugs.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setFormData(previousData => ({ ...previousData, [name]: value }))
  }

  // Change the status of a bug
  async function handleStatusChange(bug, newStatus) {
    if (newStatus === bug.status) {
      return
    }

    setUpdatingId(bug.id)

    try {
      const response = await fetch(STATUS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bugId: bug.bugId,
          oldStatus: bug.status,
          newStatus: newStatus,
          changedBy: CURRENT_USER
        })
      })

      if (!response.ok) {
        throw new Error('Server error ' + response.status)
      }

      await new Promise(resolve => setTimeout(resolve, 800))
      await loadBugs()
    } catch (error) {
      console.error('Could not update the status:', error)
      alert('Could not update the status. Is n8n running and the workflow published?')
    } finally {
      setUpdatingId(null)
    }
  }

  // Submit a new bug
  async function handleSubmit(event) {
    event.preventDefault()

    try {
      const response = await fetch(SAVE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          severity: formData.severity,
          priority: formData.priority,
          reportedBy: formData.reportedBy
        })
      })

      if (!response.ok) {
        throw new Error('Server error ' + response.status)
      }
    } catch (error) {
      console.error('Could not save the bug:', error)
      alert('Could not save the bug. Is n8n running and the workflow published?')
      return
    }

    setFormData({
      title: '',
      description: '',
      severity: 'Medium',
      priority: 'Normal',
      reportedBy: ''
    })

    openBugs()

    await new Promise(resolve => setTimeout(resolve, 800))
    await loadBugs()

    alert('Bug reported successfully!')
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">B</span>
          BugTrack
        </div>

        <nav>
          <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>
            ▦ Dashboard
          </button>
          <button className={view === 'bugs' ? 'active' : ''} onClick={() => openBugs()}>
            ☷ All Bugs
          </button>
          <button className={view === 'developers' ? 'active' : ''} onClick={() => setView('developers')}>
            ◔ Developer Analytics
          </button>
          <button className={view === 'report' ? 'active' : ''} onClick={() => setView('report')}>
            ＋ Report a Bug
          </button>
          <button disabled>⚙ Settings</button>
        </nav>

        <div className="sidebar-footer">
          <strong>BugTrack Management</strong>
          <small>Version 1.0</small>
        </div>
      </aside>

      <div className="content">

        {/* Top bar */}
        <header className="topbar">
          <span className="crumb">
            Workspace / <b>{PAGE_TITLES[view]}</b>
          </span>

          <input
            className="search"
            type="search"
            placeholder="Search by title, ID or developer"
            aria-label="Search bugs"
            value={search}
            onChange={event => {
              setSearch(event.target.value)
              setPage(1)
              if (view !== 'bugs') setView('bugs')
            }}
          />

          <button className="primary" onClick={() => setView('report')}>
            Report bug
          </button>
          <span className="avatar">{CURRENT_USER[0]}</span>
        </header>

        <main className="main-content">

          {loadError && <p className="note error">{loadError}</p>}

          {/* ---------- Report a bug ---------- */}
          {view === 'report' && (
            <section className="panel form-panel">
              <h2>Report a New Bug</h2>
              <p className="panel-sub">Enter the details of the software issue</p>

              <form onSubmit={handleSubmit} className="bug-form">

                <div className="form-group">
                  <label htmlFor="title">Bug Title *</label>
                  <input
                    id="title"
                    type="text"
                    name="title"
                    placeholder="Example: Login button not working"
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description *</label>
                  <textarea
                    id="description"
                    name="description"
                    placeholder="Explain what happened and how to reproduce the bug..."
                    value={formData.description}
                    onChange={handleChange}
                    rows="4"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="severity">Severity *</label>
                    <select
                      id="severity"
                      name="severity"
                      value={formData.severity}
                      onChange={handleChange}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="priority">Priority *</label>
                    <select
                      id="priority"
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                    >
                      <option value="Low">Low</option>
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reportedBy">Reported By *</label>
                  <input
                    id="reportedBy"
                    type="text"
                    name="reportedBy"
                    placeholder="Enter your name"
                    value={formData.reportedBy}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-buttons">
                  <button type="submit" className="primary">Submit bug</button>
                  <button type="button" className="secondary" onClick={() => setView('dashboard')}>
                    Cancel
                  </button>
                </div>

              </form>
            </section>
          )}

          {/* ---------- Dashboard (statistics only) ---------- */}
          {view === 'dashboard' && (
            <>
              <h1>Bug Tracking Dashboard</h1>
              <p className="page-sub">Live overview of reported, active and completed bugs. Click a card to see those bugs.</p>

              {loading && <p className="note">Loading bugs...</p>}

              <section className="kpis">
                <button className="kpi" style={{ '--c': '#2457d6' }} onClick={() => openBugs()}>
                  <span>Total bugs</span>
                  <strong>{bugs.length}</strong>
                  <small>All reported</small>
                </button>
                {STATUSES.map(status => (
                  <button
                    key={status}
                    className="kpi"
                    style={{ '--c': STATUS_COLORS[status] }}
                    onClick={() => openBugs({ status })}
                  >
                    <span>{status}</span>
                    <strong>{countStatus(status)}</strong>
                    <small>
                      {{
                        'Open': 'Waiting for action',
                        'In Progress': 'Being worked on',
                        'Resolved': 'Fixed',
                        'Closed': 'Completed'
                      }[status]}
                    </small>
                  </button>
                ))}
              </section>

              <section className="insights">
                <div className="insight">
                  <span>Resolution rate</span>
                  <strong>{resolutionRate}%</strong>
                  <div className="track">
                    <div className="fill" style={{ width: `${resolutionRate}%`, background: '#1f9d62' }} />
                  </div>
                  <small>{doneBugs} of {bugs.length} bugs resolved or closed</small>
                </div>

                <button className="insight clickable" onClick={() => openBugs({ severity: 'Critical' })}>
                  <span>Critical bugs still active</span>
                  <strong className={criticalActive.length > 0 ? 'danger' : ''}>{criticalActive.length}</strong>
                  <small>Open or in progress, click to review</small>
                </button>

                <button
                  className="insight clickable"
                  onClick={() => busiest && openBugs({ developer: busiest.name })}
                >
                  <span>Busiest developer</span>
                  <strong>{busiest ? busiest.name : '-'}</strong>
                  <small>{busiest ? `${busiest.active} active bugs` : 'No data yet'}</small>
                </button>
              </section>

              <section className="analytics three">
                <StatusDonut items={statusItems} total={bugs.length} />
                <BarGroup
                  title="Bugs by Severity"
                  subtitle="Critical and high need attention first"
                  items={severityItems}
                />
                <BarGroup
                  title="Bugs by Priority"
                  subtitle="How urgent the team rated them"
                  items={priorityItems}
                />
              </section>

              <section className="panel attention">
                <div className="attention-head">
                  <div>
                    <h3>Needs attention</h3>
                    <p className="panel-sub">Critical and high severity bugs that are still active</p>
                  </div>
                  <button className="link" onClick={() => openBugs({ severity: 'Critical' })}>
                    View critical bugs
                  </button>
                </div>

                {needAttention.length === 0 && <p className="note flush">No critical or high bugs are waiting. Nice work!</p>}

                <ul className="attention-list">
                  {needAttention.map(bug => (
                    <li key={bug.id}>
                      <Badge value={bug.severity} />
                      <span className="attention-title">{bug.title}</span>
                      <span className="muted">{bug.developer}</span>
                      <Badge value={bug.status} />
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {/* ---------- Developer analytics ---------- */}
          {view === 'developers' && (
            <>
              <h1>Developer Analytics</h1>
              <p className="page-sub">Workload, progress and severity mix for each developer. Click a developer to see their bugs.</p>
              <DeveloperPage
                bugs={bugs}
                onOpenDeveloper={name => openBugs({ developer: name })}
              />
            </>
          )}

          {/* ---------- All bugs (table with search, filters, pages) ---------- */}
          {view === 'bugs' && (
            <>
              <h1>All Bugs</h1>
              <p className="page-sub">Search, filter and update every reported bug.</p>

              <section className="panel table-panel">

                <div className="table-head">
                  <div className="grow">
                    <h2>Bug list</h2>
                    <p>
                      {hasFilters
                        ? `${filteredBugs.length} of ${bugs.length} bugs match`
                        : `${bugs.length} bugs`}
                    </p>
                  </div>

                  <select
                    aria-label="Filter by severity"
                    value={severityFilter}
                    onChange={event => { setSeverityFilter(event.target.value); setPage(1) }}
                  >
                    <option value="">All severities</option>
                    {SEVERITIES.map(severity => (
                      <option key={severity} value={severity}>{severity}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={event => { setStatusFilter(event.target.value); setPage(1) }}
                  >
                    <option value="">All statuses</option>
                    {STATUSES.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by developer"
                    value={developerFilter}
                    onChange={event => { setDeveloperFilter(event.target.value); setPage(1) }}
                  >
                    <option value="">All developers</option>
                    {developerStats.map(row => (
                      <option key={row.name} value={row.name}>{row.name}</option>
                    ))}
                  </select>

                  {hasFilters && (
                    <button className="secondary" onClick={clearFilters}>Clear</button>
                  )}

                  <button className="secondary" onClick={exportCsv} disabled={filteredBugs.length === 0}>
                    Export CSV
                  </button>
                </div>

                {loading && <p className="note">Loading bugs...</p>}

                {!loading && !loadError && bugs.length === 0 && (
                  <p className="note">No bugs reported yet. Click "Report bug" to add one.</p>
                )}

                {!loading && bugs.length > 0 && filteredBugs.length === 0 && (
                  <p className="note">No bugs match these filters.</p>
                )}

                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Bug ID</th>
                        <th>Bug Title</th>
                        <th>Severity</th>
                        <th>Priority</th>
                        <th>Developer</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {pageBugs.map(bug => (
                        <tr key={bug.id}>
                          <td className="bug-id">{bug.bugId}</td>
                          <td className="bug-title">{bug.title}</td>
                          <td><Badge value={bug.severity} /></td>
                          <td><Badge value={bug.priority} /></td>
                          <td>
                            <span className="dev">
                              <i>{String(bug.developer)[0]}</i>
                              {bug.developer}
                            </span>
                          </td>
                          <td>
                            <select
                              className={`status-badge ${bug.status.toLowerCase().replace(' ', '-')}`}
                              value={bug.status}
                              disabled={updatingId === bug.id}
                              onChange={event => handleStatusChange(bug, event.target.value)}
                            >
                              {STATUSES.map(status => (
                                <option key={status} value={status}>{status}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredBugs.length > PAGE_SIZE && (
                  <div className="pager">
                    <span>
                      Showing {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, filteredBugs.length)} of {filteredBugs.length}
                    </span>
                    <div>
                      <button
                        className="secondary"
                        disabled={currentPage === 1}
                        onClick={() => setPage(currentPage - 1)}
                      >
                        Previous
                      </button>
                      <span className="page-number">Page {currentPage} of {totalPages}</span>
                      <button
                        className="secondary"
                        disabled={currentPage === totalPages}
                        onClick={() => setPage(currentPage + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}

              </section>
            </>
          )}

          <footer className="footer">
            BugTrack © 2026 | Bug Tracking and Management System
          </footer>

        </main>
      </div>
    </div>
  )
}

export default App