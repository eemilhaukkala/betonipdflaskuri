import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import ProjectView from './pages/ProjectView'
import QuoteForm from './pages/QuoteForm'
import Materials from './pages/Materials'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="customers" element={<Customers />} />
            <Route path="projects/:projectId" element={<ProjectView />} />
            <Route path="quotes/:quoteId" element={<QuoteForm />} />
            <Route path="materials" element={<Materials />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
)
