import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'

export default function NotFound({ title = 'PAGE NOT FOUND', message = 'The page you are looking for does not exist.' }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="font-display text-6xl text-orange">{title}</h1>
      <p className="text-muted">{message}</p>
      <Link to="/"><Button>Back to home</Button></Link>
    </div>
  )
}

export function Unauthorized() {
  return <NotFound title="NOT AUTHORIZED" message="Your account does not have access to this page." />
}
