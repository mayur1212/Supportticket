export const ticketStatuses = ['Open', 'In progress', 'Resolved'] as const

export type TicketStatus = (typeof ticketStatuses)[number]

export type Ticket = {
  id: number
  title: string
  status: TicketStatus
}

const savedTickets: Ticket[] = [
  { id: 101, title: 'Invoice PDF fails to download', status: 'Open' },
  { id: 102, title: 'Update billing contact', status: 'In progress' },
  { id: 103, title: 'Duplicate confirmation email', status: 'Resolved' },
]

let failNextSave = true

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds))
}

export async function loadTickets(): Promise<Ticket[]> {
  await wait(700)
  return savedTickets.map((ticket) => ({ ...ticket }))
}

export async function saveTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  // Reserve the simulated failure before waiting so concurrent saves stay predictable.
  const shouldFail = failNextSave
  failNextSave = false
  await wait(550)

  if (shouldFail) {
    throw new Error('The mock API rejected the first save.')
  }

  const ticket = savedTickets.find((item) => item.id === id)

  if (!ticket) {
    throw new Error(`Ticket #${id} was not found.`)
  }

  ticket.status = status
  return { ...ticket }
}
