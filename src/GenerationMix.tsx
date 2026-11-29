import { parseISO } from 'date-fns'
import { useEffect, useState } from 'react'
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getGenerationHistory, getGenerationMix } from './api'
import { daySummary, fuelLabel, useI18n } from './i18n'
import type { CleanPoint, DayMix, FuelSource } from './types'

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

function dayTicks(points: CleanPoint[]): string[] {
  const ticks: string[] = []
  let previous = ''
  for (const point of points) {
    if (point.date !== previous) {
      ticks.push(point.from)
      previous = point.date
    }
  }
  return ticks
}

export function GenerationMix() {
  const { language, localize, formatDate } = useI18n()
  const [days, setDays] = useState<DayMix[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<CleanPoint[] | null>(null)
  const [historyError, setHistoryError] = useState<string | null>(null)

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

  useEffect(() => {
    let ignore = false
    getGenerationHistory()
      .then((data) => {
        if (!ignore) {
          setHistory(data)
        }
      })
      .catch((caught: Error) => {
        if (!ignore) {
          setHistoryError(caught.message)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  const historyTitle = language === 'pl' ? 'Czysta energia z ostatnich 7 dni' : 'Clean energy over the last 7 days'
  const historyNote =
    language === 'pl'
      ? 'Każdy punkt to 30 minut, z siedmiu dób Londynu przed dniem dzisiejszym.'
      : 'Each point is 30 minutes, for the seven London days before today.'

  return (
    <>
      {error ? <p className="status">{localize(error)}</p> : null}
      {!days && !error ? <p className="status">{language === 'pl' ? 'Wczytywanie miksu…' : 'Loading the mix…'}</p> : null}
      {days ? (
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
      ) : null}
      <section className="history">
        <h2>{historyTitle}</h2>
        <p className="status">{historyNote}</p>
        {historyError ? <p className="status">{localize(historyError)}</p> : null}
        {!history && !historyError ? (
          <p className="status">{language === 'pl' ? 'Wczytywanie historii…' : 'Loading the history…'}</p>
        ) : null}
        {history && history.length === 0 ? (
          <p className="status">{localize('No half-hour history for those days.')}</p>
        ) : null}
        {history && history.length > 0 ? (
          <div className="history-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis
                  dataKey="from"
                  ticks={dayTicks(history)}
                  tickFormatter={(value) => {
                    const point = history.find((item) => item.from === value)
                    return point ? formatDate(parseISO(point.date), 'd MMM') : ''
                  }}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--line)' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  labelFormatter={(value) => formatDate(parseISO(String(value)), 'd MMM yyyy, HH:mm')}
                  formatter={(value) => [percent(Number(value)), language === 'pl' ? 'Czysta energia' : 'Clean energy']}
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    color: 'var(--text)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cleanShare"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </section>
    </>
  )
}
