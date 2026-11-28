import { useState } from 'react'
import { ChargingWindow } from './ChargingWindow'
import { GenerationMix } from './GenerationMix'
import { Reservations } from './Reservations'

type Theme = 'light' | 'dark'

function currentTheme(): Theme {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') {
    return saved
  }
  if (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches) {
    return 'dark'
  }
  return 'light'
}

function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    localStorage.setItem('theme', next)
  }

  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className="quiet theme" onClick={toggle}>
      {next === 'dark' ? 'Dark' : 'Light'}
    </button>
  )
}

function App() {
  return (
    <main>
      <header className="page-header">
        <div>
          <h1>Energy mix</h1>
          <p>UK generation for the next three days, and the cleanest time to charge.</p>
        </div>
        <ThemeToggle />
      </header>
      <GenerationMix />
      <ChargingWindow />
      <Reservations />
    </main>
  )
}

export default App
