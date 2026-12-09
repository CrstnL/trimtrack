import { useNavigate } from 'react-router-dom'
import Button from '../ui/Button'

/** back / next buttons under each booking step. */
export default function StepNav({ back, next, nextDisabled, nextLabel = 'Next', onNext, loading }) {
  const navigate = useNavigate()
  return (
    <div className="mt-6 flex justify-end gap-3">
      {back && <Button variant="outline" onClick={() => navigate(back)}>Back</Button>}
      <Button disabled={nextDisabled} loading={loading} onClick={onNext ?? (() => navigate(next))}>{nextLabel}</Button>
    </div>
  )
}
