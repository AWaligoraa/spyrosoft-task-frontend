import { ChargingWindow } from './ChargingWindow'
import { GenerationMix } from './GenerationMix'
import { Reservations } from './Reservations'

function App() {
  return (
    <main>
      <header className="page-header">
        <h1>Energy mix</h1>
        <p>UK generation for the next three days, and the cleanest time to charge.</p>
      </header>
      <GenerationMix />
      <ChargingWindow />
      <Reservations />
    </main>
  )
}

export default App
