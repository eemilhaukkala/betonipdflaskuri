const BASE = '/api'

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) opts.body = JSON.stringify(body)
  const res = await fetch(`${BASE}${path}`, opts)
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try { const d = await res.json(); msg = d.detail || JSON.stringify(d) } catch {}
    throw new Error(msg)
  }
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  // Customers
  getCustomers: () => request('GET', '/customers'),
  createCustomer: (d) => request('POST', '/customers', d),
  getCustomer: (id) => request('GET', `/customers/${id}`),
  updateCustomer: (id, d) => request('PUT', `/customers/${id}`, d),
  deleteCustomer: (id) => request('DELETE', `/customers/${id}`),

  // Projects
  getProjects: () => request('GET', '/projects'),
  createProject: (d) => request('POST', '/projects', d),
  getProject: (id) => request('GET', `/projects/${id}`),
  updateProject: (id, d) => request('PUT', `/projects/${id}`, d),
  deleteProject: (id) => request('DELETE', `/projects/${id}`),

  // Quotes
  getProjectQuotes: (pid) => request('GET', `/projects/${pid}/quotes`),
  createQuote: (pid, d) => request('POST', `/projects/${pid}/quotes`, d),
  getQuote: (id) => request('GET', `/quotes/${id}`),
  updateQuote: (id, d) => request('PUT', `/quotes/${id}`, d),
  deleteQuote: (id) => request('DELETE', `/quotes/${id}`),
  getQuoteSummary: (id) => request('GET', `/quotes/${id}/summary`),

  // Quote Items
  getQuoteItems: (qid) => request('GET', `/quotes/${qid}/items`),
  createQuoteItem: (qid, d) => request('POST', `/quotes/${qid}/items`, d),
  updateQuoteItem: (id, d) => request('PUT', `/quote-items/${id}`, d),
  deleteQuoteItem: (id) => request('DELETE', `/quote-items/${id}`),

  // Materials
  getMaterials: () => request('GET', '/materials'),
  createMaterial: (d) => request('POST', '/materials', d),
  getMaterial: (id) => request('GET', `/materials/${id}`),
  updateMaterial: (id, d) => request('PUT', `/materials/${id}`, d),
  deleteMaterial: (id) => request('DELETE', `/materials/${id}`),
}
