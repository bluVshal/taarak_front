import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { money, parseRupees, points, when } from '../format.js'
import Scanner from './Scanner.jsx'

// These mirror the API's rules, only to preview a sale. The API decides.
const REDEEM_BLOCK = 100
const CENTS_PER_POINT = 50
const CENTS_PER_EARNED_POINT = 100_00

export default function Till({ session, onSignOut, onExpired }) {
  const { token, branch } = session
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [member, setMember] = useState(null) // { code, name, points, tier, ... }
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sales, setSales] = useState([])
  const codeInput = useRef(null)

  const handle = useCallback((e) => {
    if (e.status === 401) onExpired()
    else setError(e)
  }, [onExpired])

  const loadSales = useCallback(() => {
    api('/till/sales', { token }).then(setSales).catch((e) => { if (e.status === 401) onExpired() })
  }, [token, onExpired])
  useEffect(() => { loadSales() }, [loadSales])

  // USB scanners type the code and press Enter, so the field keeps the focus between customers.
  useEffect(() => { if (!member && !receipt && !scanning) codeInput.current?.focus() }, [member, receipt, scanning])

  const lookup = useCallback(async (value) => {
    const trimmed = value.trim()
    if (!trimmed) return
    setBusy(true)
    setError(null)
    try {
      const found = await api('/till/lookup', { method: 'POST', token, body: { code: trimmed } })
      // The QR code expires within a minute, so the sale uses the card number, plus the
      // pass the API gave for a fresh QR code, which is what allows points to be used.
      setMember({ ...found, code: found.cardNumber })
    } catch (e) {
      handle(e)
    } finally {
      setBusy(false)
    }
  }, [token, handle])

  const trySample = async () => {
    setBusy(true)
    setError(null)
    try {
      // A throwaway demo member stands in for a customer with the app.
      const sample = await api('/auth/demo', { method: 'POST', body: { role: 'member' } })
      const card = await api('/me/card', { token: sample.token })
      setCode(card.display)
      await lookup(card.qr.value)
    } catch (e) {
      handle(e)
    } finally {
      setBusy(false)
    }
  }

  const next = () => {
    setMember(null)
    setReceipt(null)
    setCode('')
    setError(null)
  }

  return (
    <div className="till">
      <header className="till__bar">
        <strong className="brand">Taarak Ramdas</strong>
        <span>Till · {branch.name}</span>
        <button type="button" className="link-button" onClick={onSignOut}>Close till</button>
      </header>

      <div className="till__body">
        <main>
          {!member && !receipt && (
            <section className="panel">
              <h1>Scan a member card</h1>
              <form onSubmit={(e) => { e.preventDefault(); lookup(code) }}>
                <label className="field">
                  <span>Card number or scanner input</span>
                  <input ref={codeInput} value={code} onChange={(e) => setCode(e.target.value)}
                    autoComplete="off" spellCheck="false" placeholder="27xx xxxx xxxx x" inputMode="text" />
                </label>
                <div className="actions">
                  <button type="submit" className="button" disabled={busy || !code.trim()}>Find member</button>
                  <button type="button" className="button button--quiet" onClick={() => { setError(null); setScanning(true) }}>Scan with the camera</button>
                  <button type="button" className="link-button" onClick={trySample} disabled={busy}>Try a sample customer</button>
                </div>
              </form>
              <p className="muted small">A USB barcode scanner works too: it types the number here and presses Enter.</p>
              {error && <div className="note note--error" role="alert"><p>{error.message}</p></div>}
            </section>
          )}

          {member && !receipt && (
            <SaleForm
              key={member.code}
              member={member}
              token={token}
              onDone={(r) => { setReceipt(r); loadSales() }}
              onCancel={next}
              onExpired={onExpired}
            />
          )}

          {receipt && <Receipt receipt={receipt} member={member} branch={branch} onNext={next} />}
        </main>

        <aside className="panel" aria-labelledby="recent">
          <h2 id="recent">Recent sales here</h2>
          {sales.length === 0 ? <p className="muted">None yet.</p> : (
            <ul className="recent">
              {sales.map((s) => (
                <li key={s.id}>
                  <span><strong>{s.member}</strong> <span className="muted">···{s.card_ending}</span></span>
                  <span>{money(s.amount_cents - s.discount_cents)}</span>
                  <span className="muted small">{when(s.created_at)}</span>
                  <span className="small">
                    +{points(s.earned_points)}{s.redeemed_points > 0 && <> · −{points(s.redeemed_points)} used</>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {scanning && (
        <Scanner
          onClose={() => setScanning(false)}
          onCode={(value) => { setScanning(false); setCode(value.startsWith('TRL1:') ? 'QR code' : value); lookup(value) }}
        />
      )}
    </div>
  )
}

function SaleForm({ member, token, onDone, onCancel, onExpired }) {
  const [amountText, setAmountText] = useState('')
  const [redeem, setRedeem] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  // One id per sale, made when the customer is scanned. If the connection drops
  // after "Confirm", trying again sends the same id, so the API records it once.
  const [saleId] = useState(() => crypto.randomUUID())
  // Once an attempt may have reached the API, the sale's details are locked:
  // changing them would reuse the id for a different sale, which is refused.
  const [attempted, setAttempted] = useState(false)

  const amount = parseRupees(amountText)
  const maxRedeem = amount && member.redeemPass
    ? Math.min(Math.floor(member.points / REDEEM_BLOCK), Math.floor(amount / (CENTS_PER_POINT * REDEEM_BLOCK))) * REDEEM_BLOCK
    : 0
  const redeemPoints = Math.min(redeem, maxRedeem)
  const discount = redeemPoints * CENTS_PER_POINT
  const payable = (amount ?? 0) - discount
  const earns = Math.floor((payable / CENTS_PER_EARNED_POINT) * member.tier.multiplier)

  // After an attempt with no clear answer, leaving throws the sale id away, and
  // ringing the sale up again would count it twice. Make the cashier check first.
  const leave = () => {
    if (attempted && !window.confirm('This sale may already be recorded. Check the customer’s balance before ringing it up again. Leave this sale?')) return
    onCancel()
  }

  const confirm = async (event) => {
    event.preventDefault()
    if (!amount || busy) return
    setBusy(true)
    setError(null)
    setAttempted(true)
    try {
      onDone(await api('/till/sales', {
        method: 'POST', token,
        body: { code: member.code, amountCents: amount, redeemPoints, redeemPass: member.redeemPass, idempotencyKey: saleId },
      }))
    } catch (e) {
      if (e.status === 401) return onExpired()
      setError(e)
      setBusy(false)
      // A clear refusal (a 4xx) recorded nothing, so the details can change again.
      if (!e.unreachable && e.status < 500) setAttempted(false)
    }
  }

  return (
    <form className="panel sale" onSubmit={confirm}>
      <div className="member">
        <div>
          <h1>{member.name}</h1>
          <p className="muted">Card ending {member.cardEnding} · scanned by {member.via === 'qr' ? 'QR code' : 'card number'}</p>
        </div>
        <span className={`tier tier--${member.tier.id}`}>{member.tier.name}</span>
        <span className="balance"><strong>{points(member.points)}</strong> points</span>
      </div>

      <fieldset disabled={attempted}>
        <label className="field">
          <span>Sale amount (Rs)</span>
          <input autoFocus inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)}
            placeholder="0.00" aria-invalid={Boolean(amountText) && !amount} />
        </label>
        {amountText && !amount && <p className="small error">Enter an amount like 1250 or 1250.50.</p>}

        <div className="field">
          <span id="redeem-label">Use points <span className="muted">(100 points = Rs 50 off)</span></span>
          {!member.redeemPass ? (
            <p className="muted small">The barcode earns points. To use points, go back and scan the customer’s QR code.</p>
          ) : maxRedeem === 0 ? (
            <p className="muted small">{amount ? 'Not enough points to redeem on this sale.' : 'Enter the amount first.'}</p>
          ) : (
            <div className="redeem" role="group" aria-labelledby="redeem-label">
              <button type="button" onClick={() => setRedeem(0)} aria-pressed={redeemPoints === 0}>None</button>
              {[100, 200, 500, 1000].filter((n) => n < maxRedeem).map((n) => (
                <button key={n} type="button" onClick={() => setRedeem(n)} aria-pressed={redeemPoints === n}>{points(n)}</button>
              ))}
              <button type="button" onClick={() => setRedeem(maxRedeem)} aria-pressed={redeemPoints === maxRedeem}>All {points(maxRedeem)}</button>
            </div>
          )}
        </div>
      </fieldset>

      <dl className="totals">
        <div><dt>Sale</dt><dd>{money(amount ?? 0)}</dd></div>
        {discount > 0 && <div><dt>{points(redeemPoints)} points</dt><dd>−{money(discount)}</dd></div>}
        <div className="totals__pay"><dt>To pay</dt><dd>{money(payable)}</dd></div>
        <div className="muted"><dt>Will earn</dt><dd>{amount ? `${points(earns)} points` : '–'}</dd></div>
      </dl>

      {error && (
        <div className="note note--error" role="alert">
          <p>{error.message}</p>
          {attempted && <p>The sale may already have gone through. Trying again is safe: it can’t be recorded twice.</p>}
        </div>
      )}
      <div className="actions">
        <button type="submit" className="button" disabled={!amount || busy}>
          {busy ? 'Recording…' : attempted && error ? 'Try again' : 'Confirm sale'}
        </button>
        <button type="button" className="button button--quiet" onClick={leave} disabled={busy}>{attempted ? 'Leave this sale' : 'Cancel'}</button>
      </div>
    </form>
  )
}

function Receipt({ receipt, member, branch, onNext }) {
  return (
    <section className="panel receipt" aria-live="polite">
      <p className="eyebrow">{receipt.replay ? 'Already recorded: nothing was added twice' : 'Sale recorded'}</p>
      <h1>{member.name} earned {points(receipt.earnedPoints)} points</h1>
      {receipt.tierChanged && <p className="tier-up">Moved up to {receipt.member.tier.name}!</p>}
      <dl className="totals">
        <div><dt>Shop</dt><dd>{branch.name}</dd></div>
        <div><dt>Sale</dt><dd>{money(receipt.amountCents)}</dd></div>
        {receipt.redeemedPoints > 0 && <div><dt>{points(receipt.redeemedPoints)} points used</dt><dd>−{money(receipt.discountCents)}</dd></div>}
        <div className="totals__pay"><dt>Paid</dt><dd>{money(receipt.payableCents)}</dd></div>
        <div><dt>New balance</dt><dd>{points(receipt.member.points)} points</dd></div>
      </dl>
      <p className="muted">The customer’s app gets a notification and shows the new balance.</p>
      <button type="button" className="button" onClick={onNext} autoFocus>Next customer</button>
    </section>
  )
}
