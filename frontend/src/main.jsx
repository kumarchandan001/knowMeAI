import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

const root = document.getElementById('root')

// Some mobile keyboards shrink only the visible part of the page.
const viewport = window.visualViewport
viewport?.addEventListener('resize', () => {
  root.style.height = viewport.scale === 1 ? `${viewport.height}px` : ''
})

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
