import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'
import { Privacy } from './components/Privacy'
import { PRIVACY_PATH } from './lib/legal'

// Única página aparte de la portada: no merece un router.
const Page = window.location.pathname.replace(/\/$/, '') === PRIVACY_PATH ? Privacy : App

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)
