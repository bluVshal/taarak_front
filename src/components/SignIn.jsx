import { useEffect, useState } from 'react'
import { api } from '../api.js'

/** Choose a branch to open the demo till at. No accounts: each sign-in is a throwaway cashier. */
export default function SignIn({ onSignIn }) {
  const [branches, setBranches] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = () => {
    setError(null)
    api('/branches').then(setBranches).catch(setError)
  }
  useEffect(load, [])

  const open = async (slug) => {
    setBusy(slug)
    setError(null)
    try {
      const { token, branch } = await api('/auth/demo', { method: 'POST', body: { role: 'cashier', branch: slug } })
      onSignIn({ token, branch })
    } catch (e) {
      setError(e)
      setBusy(null)
    }
  }

  return (
    <main className="signin">
      <h1>Open a till</h1>
      <p className="lead">
        This is the cashier’s side of the Taarak Rewards demo. Choose a branch, then scan a member’s card
        from the mobile app, or try it with a sample customer.
      </p>
      {error && (
        <div className="note note--error" role="alert">
          <p>{error.message}</p>
          {!branches && <button type="button" className="button button--quiet" onClick={load}>Try again</button>}
        </div>
      )}
      {!branches && !error && <p role="status">Loading the shops…</p>}
      <div className="branches">
        {branches?.map((b) => (
          <button key={b.slug} type="button" className="branch" onClick={() => open(b.slug)} disabled={Boolean(busy)}>
            <img src={new URL(b.photoUrl).pathname} alt="" width="800" height="500" />
            <span className="branch__name">{b.name}</span>
            <span className="muted">{b.address}</span>
            <span className={b.open ? 'open' : 'closed'}>
              {b.open ? `Open until ${b.closesAt}` : 'Closed now (the demo till works anyway)'}
            </span>
            {busy === b.slug && <span role="status">Opening…</span>}
          </button>
        ))}
      </div>
    </main>
  )
}
