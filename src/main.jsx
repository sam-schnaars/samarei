import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { installScatter } from './components/scatter'

installScatter()

// A refresh always starts at the top instead of jumping back to where you were.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Pages prerendered at build time (scripts/prerender.mjs) arrive with their HTML
// already in #root, so they are hydrated; everything else renders from scratch.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
