import Button from './components/ui/Button'
import { Wordmark } from './components/ui/Logo'

export default function App() {
  return (
    <main className="bg-grid flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <Wordmark />
      <div className="flex gap-3">
        <Button>Start booking</Button>
        <Button variant="outline">Create account</Button>
      </div>
    </main>
  )
}
