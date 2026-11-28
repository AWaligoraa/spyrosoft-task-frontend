import { parseISO } from 'date-fns'
import { useEffect, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { getGenerationMix } from './api'
import { daySummary, fuelLabel, useI18n } from './i18n'
import type { DayMix, FuelSource } from './types'

const fuelColor: Record<string, string> = {
  biomass: '#65a30d',
  nuclear: '#0284c7',
  hydro: '#0891b2',
  wind: '#16a34a',
  solar: '#ca8a04',
  gas: '#ea580c',
  coal: '#57534e',
  imports: '#7c3aed',
  other: '#a8a29e',
}

const fuelOrder = ['nuclear', 'wind', 'solar', 'hydro', 'biomass', 'gas', 'coal', 'imports', 'other']

function percent(value: number): string {
  return `${value.toFixed(1)}%`
}

function slices(sources: FuelSource[]): FuelSource[] {
  return sources.filter((source) => source.perc > 0)
}

function legendFuels(days: DayMix[]): string[] {
  const present = new Set(days.flatMap((day) => slices(day.sources).map((source) => source.fuel)))
  const known = fuelOrder.filter((fuel) => present.has(fuel))
  const rest = [...present].filter((fuel) => !fuelOrder.includes(fuel))
  return [...known, ...rest]
}

export function GenerationMix() {
  const { language, localize, formatDate } = useI18n()
  const [days, setDays] = useState<DayMix[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    getGenerationMix()
      .then((data) => {
        if (!ignore) {
          setDays(data)
        }
      })
      .catch((caught: Error) => {
        if (!ignore) {
          setError(caught.message)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  if (error) {
    return <p className="status">{localize(error)}</p>
  }
  if (!days) {
    return <p className="status">{language === 'pl' ? 'Wczytywanie miksu…' : 'Loading the mix…'}</p>
  }

  return (
    <>
      <section className="days">
        {days.map((day) => (
          <article className="day" key={day.date}>
            <h2>{formatDate(parseISO(day.date), 'd MMMM yyyy')}</h2>
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices(day.sources)}
                    dataKey="perc"
                    nameKey="fuel"
                    innerRadius="62%"
                    outerRadius="88%"
                    paddingAngle={1}
                    stroke="none"
                  >
                    {slices(day.sources).map((source) => (
                      <Cell key={source.fuel} fill={fuelColor[source.fuel] ?? '#737373'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [percent(Number(value)), fuelLabel(language, String(name))]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <p className="chart-center">
                <span>{percent(day.cleanShare)}</span>
                <span>{language === 'pl' ? 'czysta' : 'clean'}</span>
              </p>
            </div>
            <p className="status">{daySummary(language, day.complete, day.slotCount)}</p>
          </article>
        ))}
      </section>
      <ul className="legend">
        {legendFuels(days).map((fuel) => (
          <li key={fuel}>
            <span className="swatch" style={{ background: fuelColor[fuel] ?? '#737373' }} />
            {fuelLabel(language, fuel)}
          </li>
        ))}
      </ul>
    </>
  )
}
