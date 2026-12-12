// Polices auto-hébergées, sous-ensembles utiles seulement (latin + latin-ext pour TR, SQ, RO, DE ; arabe)
import '@fontsource/fira-sans/latin-400.css'
import '@fontsource/fira-sans/latin-ext-400.css'
import '@fontsource/fira-sans/latin-600.css'
import '@fontsource/fira-sans/latin-ext-600.css'
import '@fontsource/fira-sans/latin-700.css'
import '@fontsource/fira-sans/latin-ext-700.css'
import '@fontsource/noto-sans-arabic/arabic-400.css'
import '@fontsource/noto-sans-arabic/arabic-700.css'
import './ui/theme.css'
import './lib/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { activerMisesAJour } from './lib/pwa'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

activerMisesAJour()
