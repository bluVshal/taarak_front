import { useEffect, useRef, useState } from 'react'

/** Scans a member's QR code or barcode with the camera. The scanner library loads only when opened. */
export default function Scanner({ onCode, onClose }) {
  const videoRef = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const onCodeRef = useRef(onCode)
  useEffect(() => { onCodeRef.current = onCode })

  useEffect(() => {
    let controls = null
    let closed = false

    async function start() {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'), import('@zxing/library'),
        ])
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128]]])
        const reader = new BrowserMultiFormatReader(hints)
        if (closed) return
        controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
          if (!result || closed) return
          closed = true
          controls?.stop()
          onCodeRef.current(result.getText())
        })
        if (closed) controls.stop()
        else setReady(true)
      } catch (e) {
        if (closed) return
        setError(e?.name === 'NotAllowedError'
          ? 'Camera access was refused. Allow the camera for this site, or type the card number instead.'
          : 'No camera could be started. Type the card number instead.')
      }
    }
    start()

    return () => {
      closed = true
      controls?.stop()
    }
  }, [])

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Scan a member card">
      <div className="scanner__box">
        {error ? <p className="note note--error" role="alert">{error}</p> : (
          <>
            <video ref={videoRef} muted playsInline aria-label="Camera view" />
            <div className="scanner__frame" aria-hidden="true" />
            <p className="muted" role="status">{ready ? 'Point the camera at the code on the customer’s phone.' : 'Starting the camera…'}</p>
          </>
        )}
        <button type="button" className="button button--quiet" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
