import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import heroArt from './assets/ticket-illustration.svg'
import { Icon } from './Icon'
import { loadTickets, saveTicketStatus, ticketStatuses } from './tickets'
import type { Ticket, TicketStatus } from './tickets'
import './App.css'

const allTickets = 'All tickets'

const statusAppearance = {
  Open: { tone: 'open', icon: 'open' },
  'In progress': { tone: 'progress', icon: 'clock' },
  Resolved: { tone: 'resolved', icon: 'resolved' },
} as const

const filters = [
  { label: allTickets, tone: 'all', icon: 'layers' },
  ...ticketStatuses.map((status) => ({ label: status, ...statusAppearance[status] })),
] as const

type Filter = TicketStatus | typeof allTickets

type TicketEdit = {
  status: TicketStatus
  phase: 'draft' | 'saving' | 'failed'
}

function App() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null)
  const [filter, setFilter] = useState<Filter>(allTickets)
  const [edits, setEdits] = useState<Partial<Record<number, TicketEdit>>>({})
  const [saveNotice, setSaveNotice] = useState('')
  const filterGroup = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true

    void loadTickets().then((loadedTickets) => {
      if (active) setTickets(loadedTickets)
    })

    return () => { active = false }
  }, [])

  const visibleTickets = tickets?.filter((ticket) => filter === allTickets || ticket.status === filter)
  const failedTickets = tickets?.filter((ticket) => edits[ticket.id]?.phase === 'failed') ?? []
  const totals = { [allTickets]: tickets?.length ?? 0, Open: 0, 'In progress': 0, Resolved: 0 }

  for (const ticket of tickets ?? []) {
    totals[ticket.status] += 1
  }

  function changeDraft(ticketId: number, value: string) {
    const status = ticketStatuses.find((option) => option === value)
    setEdits((current) => ({ ...current, [ticketId]: status ? { status, phase: 'draft' } : undefined }))
    setSaveNotice('')
  }

  async function submitStatus(event: FormEvent<HTMLFormElement>, ticket: Ticket) {
    event.preventDefault()

    const edit = edits[ticket.id]
    if (!edit || edit.phase === 'saving') return

    const form = event.currentTarget
    setEdits((current) => ({ ...current, [ticket.id]: { status: edit.status, phase: 'saving' } }))
    setSaveNotice('')

    let savedTicket: Ticket
    try {
      savedTicket = await saveTicketStatus(ticket.id, edit.status)
    } catch {
      setEdits((current) => ({ ...current, [ticket.id]: { status: edit.status, phase: 'failed' } }))
      return
    }

    const activeFilter = filterGroup.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')

    // Keep keyboard focus in the dashboard when the saved row leaves its filter.
    if (activeFilter?.value === ticket.status && form.contains(document.activeElement)) {
      activeFilter.focus()
    }

    setTickets((current) => current?.map((item) => item.id === savedTicket.id ? savedTicket : item) ?? null)
    setEdits((current) => ({ ...current, [ticket.id]: undefined }))
    setSaveNotice(`Ticket #${savedTicket.id} moved to ${savedTicket.status}.`)
  }

  function focusFilter(nextFilter: Filter) {
    setFilter(nextFilter)
    filterGroup.current?.querySelector<HTMLButtonElement>(`button[value="${nextFilter}"]`)?.focus()
  }

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <span className="brand-mark"><Icon name="ticket" /></span>
            <span>Relay Desk</span>
          </div>
          <span className="workspace-label"><Icon name="flask" /> Demo workspace</span>
        </div>
      </header>

      <main className="shell dashboard">
        <section className="hero" aria-labelledby="dashboard-title">
          <img className="hero-art" src={heroArt} alt="" />
          <div className="hero-copy">
            <h1 id="dashboard-title">Support tickets</h1>
            <p>Track requests from open to resolved.</p>
          </div>
        </section>

        <div className="filter-grid" ref={filterGroup} role="group" aria-label="Filter tickets by status">
          {filters.map(({ label, tone, icon }) => (
            <button
              className={`filter-card tone-${tone}`}
              key={label}
              type="button"
              value={label}
              aria-pressed={filter === label}
              aria-controls="ticket-queue"
              onClick={() => setFilter(label)}
            >
              <span className="filter-icon"><Icon name={icon} /></span>
              <span className="filter-copy">
                <span className="filter-label">{label}</span>
                <span className="filter-count">{tickets ? totals[label] : '—'}</span>
              </span>
              {filter === label && <span className="filter-selected"><Icon name="check" /></span>}
            </button>
          ))}
        </div>

        <section className="queue" id="ticket-queue" aria-labelledby="queue-heading">
          <div className="queue-header">
            <h2 id="queue-heading">Ticket queue</h2>
            <p className="queue-count" role="status">
              {tickets && `Showing ${visibleTickets?.length ?? 0} of ${tickets.length} tickets`}
            </p>
          </div>

          <div role="status">
            {saveNotice && (
              <p className="save-notice"><Icon name="resolved" /> {saveNotice}</p>
            )}
          </div>

          {failedTickets.map((ticket) => {
            const ticketIsVisible = filter === allTickets || filter === ticket.status

            return (
              <div className="save-error" key={ticket.id}>
                <Icon name="alert" />
                <div id={`ticket-error-${ticket.id}`} role="alert">
                  <p><strong>Couldn’t save ticket #{ticket.id}</strong></p>
                  <p>
                    The saved status is still {ticket.status}.
                    {ticketIsVisible && ' Select Retry to save your change.'}
                  </p>
                </div>
                {!ticketIsVisible && (
                  <button className="queue-button" type="button" onClick={() => focusFilter(ticket.status)}>
                    Show ticket
                  </button>
                )}
              </div>
            )
          })}

          {!visibleTickets ? (
            <div className="queue-state" role="status">
              <span className="state-icon"><Icon name="spinner" className="spinner" /></span>
              <p>Loading tickets…</p>
            </div>
          ) : visibleTickets.length === 0 ? (
            <div className="queue-state">
              <span className="state-icon"><Icon name="tray" /></span>
              <h3>{filter === allTickets ? 'No tickets yet' : 'No tickets match this filter'}</h3>
              {filter !== allTickets && (
                <button className="queue-button" type="button" onClick={() => focusFilter(allTickets)}>
                  Show all tickets
                </button>
              )}
            </div>
          ) : (
            <table className="ticket-table" aria-labelledby="queue-heading" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col">Ticket ID</th>
                  <th scope="col">Title</th>
                  <th scope="col">Saved status</th>
                  <th scope="col">Update status</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleTickets.map((ticket) => {
                  const edit = edits[ticket.id]
                  const isSaving = edit?.phase === 'saving'
                  const failed = edit?.phase === 'failed'
                  const errorId = `ticket-error-${ticket.id}`
                  const actionLabel = isSaving ? 'Saving…' : failed ? 'Retry' : 'Save'

                  return (
                    <tr className="ticket-row" key={ticket.id} role="row">
                      <th scope="row" role="rowheader" className="ticket-id">
                        <span>#{ticket.id}</span>
                      </th>
                      <td role="cell" className="ticket-title">{ticket.title}</td>
                      <td role="cell" className="ticket-status">
                        <span className={`status-badge tone-${statusAppearance[ticket.status].tone}`}>
                          <span className="status-dot" />
                          {ticket.status}
                        </span>
                      </td>
                      <td role="cell" className="ticket-actions">
                        <form className="status-form" onSubmit={(event) => void submitStatus(event, ticket)}>
                          <div className="status-select">
                            <select
                              aria-label={`New status for ticket #${ticket.id}`}
                              disabled={isSaving}
                              value={edit?.status ?? ''}
                              onChange={(event) => changeDraft(ticket.id, event.currentTarget.value)}
                            >
                              <option value="">Change status</option>
                              {ticketStatuses.filter((status) => status !== ticket.status).map((status) => (
                                <option key={status} value={status}>{status}</option>
                              ))}
                            </select>
                            <Icon name="chevron" />
                          </div>
                          <button
                            className="save-button"
                            type="submit"
                            aria-label={`${actionLabel} ticket #${ticket.id}`}
                            aria-disabled={!edit || isSaving}
                            aria-describedby={failed ? errorId : undefined}
                            data-saving={isSaving || undefined}
                          >
                            {actionLabel}
                          </button>
                        </form>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>

        <p className="demo-note"><Icon name="info" /> Demo data resets on refresh.</p>
      </main>
    </>
  )
}

export default App
