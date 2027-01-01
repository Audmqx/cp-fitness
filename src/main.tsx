import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { removeExpiredMessages } from '@/db/messages'
import { watchInstallPrompt } from '@/lib/install'
import { removeExpiredData } from '@/db/local'

removeExpiredData().catch(() => undefined)
void removeExpiredMessages().catch(() => undefined)

watchInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
