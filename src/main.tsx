import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// L'adreça antiga redirigeix a la nova (també des de la PWA ja instal·lada).
const OLD_HOSTS = ['mudanca-guayakill.web.app', 'mudanca-guayakill.firebaseapp.com']
if (OLD_HOSTS.includes(location.hostname)) {
  location.replace(`https://guayakill.web.app${location.pathname}${location.search}${location.hash}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
