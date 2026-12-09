import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'

/** "Log out" with the Figma confirmation ("Are you sure you want to log out?"). */
export default function LogoutButton({ className = '', size = 'sm' }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" size={size} className={className} onClick={() => setOpen(true)}>Log out</Button>
      <ConfirmDialog
        open={open}
        title="Log out"
        message="Are you sure you want to log out?"
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          await signOut()
          setOpen(false)
          toast.success('Logged out')
          navigate('/')
        }}
      />
    </>
  )
}
