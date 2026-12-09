import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-center" toastOptions={{
          style: { background: '#2b465b', color: '#eef4f8', border: '1px solid #aec8d9' },
          success: { iconTheme: { primary: '#aec8d9', secondary: '#2b465b' } },
        }} />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
