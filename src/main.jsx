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
          style: { background: '#120b07', color: '#f5ece3', border: '1px solid #f58a14' },
          success: { iconTheme: { primary: '#f58a14', secondary: '#120b07' } },
        }} />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
