import { useCallback, useState } from 'react'
import SignIn from './components/SignIn.jsx'
import Till from './components/Till.jsx'

const KEY = 'taarak.till'

function saved() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY))
    return s?.token && s?.branch ? s : null
  } catch {
    return null
  }
}

export default function App() {
  const [session, setSession] = useState(saved)
  const [expired, setExpired] = useState(false)

  const signIn = (s) => {
    sessionStorage.setItem(KEY, JSON.stringify(s))
    setExpired(false)
    setSession(s)
  }
  const signOut = useCallback(() => {
    sessionStorage.removeItem(KEY)
    setSession(null)
  }, [])
  // The nightly reset closes every till.
  const onExpired = useCallback(() => { signOut(); setExpired(true) }, [signOut])

  return (
    <>
      <div className="demo-banner" role="note">
        <strong>Demo till.</strong> Taarak Ramdas is a fictional shop. Members and sales are made up and reset every night.
      </div>
      {expired && <p className="note" role="status">The till session ended. Open a till again to carry on.</p>}
      {session
        ? <Till key={session.token} session={session} onSignOut={signOut} onExpired={onExpired} />
        : <SignIn onSignIn={signIn} />}
    </>
  )
}
