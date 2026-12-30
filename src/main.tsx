import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { SESSION_EXPIRED } from '@/api/http'
import { removeExpiredData } from '@/db/local'

// Connexion tout juste expirée : laisser au client une chance de se reconnecter et d'envoyer ses séances en attente.
if (window.location.search !== SESSION_EXPIRED) removeExpiredData().catch(() => undefined)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
