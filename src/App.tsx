import { useState } from 'react'
import { ChargingWindow } from './ChargingWindow'
import { GenerationMix } from './GenerationMix'
import { LanguageProvider, useI18n } from './i18n'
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
  const { language } = useI18n()

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    localStorage.setItem('theme', next)
  }

  const next = theme === 'dark' ? 'light' : 'dark'
  const label = language === 'pl' ? (next === 'dark' ? 'Ciemny' : 'Jasny') : next === 'dark' ? 'Dark' : 'Light'
  return (
    <button type="button" className="quiet theme" onClick={toggle}>
      {label}
    </button>
  )
}

function LanguageToggle() {
  const { language, toggleLanguage } = useI18n()
  return (
    <button type="button" className="quiet theme" onClick={toggleLanguage}>
      {language === 'pl' ? 'English' : 'Polski'}
    </button>
  )
}

function Page() {
  const { language } = useI18n()
  return (
    <main>
      <header className="page-header">
        <div>
          <h1>{language === 'pl' ? 'Miks energii' : 'Energy mix'}</h1>
          <p>
            {language === 'pl'
              ? 'Generacja w Wielkiej Brytanii na najbliższe trzy dni i najczystszy czas ładowania.'
              : 'UK generation for the next three days, and the cleanest time to charge.'}
          </p>
        </div>
        <div className="header-actions">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      <GenerationMix />
      <ChargingWindow />
      <Reservations />
    </main>
  )
}

function App() {
  return (
    <LanguageProvider>
      <Page />
    </LanguageProvider>
  )
}

export default App
