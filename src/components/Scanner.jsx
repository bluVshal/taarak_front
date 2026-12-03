import { useEffect, useRef, useState } from 'react'

const PROBLEMS = {
  NotAllowedError: 'Camera access was refused. Allow the camera for this site, or type the card number instead.',
  NotFoundError: 'This device has no camera. Open the till on a device with a camera, or type the card number to earn points.',
  NotReadableError: 'Another app is using the camera. Close it and try again.',
}

// Ignore any other code the camera happens to see.
const isCard = (text) => text.startsWith('TRL1:') || /^27\d{11}$/.test(text)

// Each frame is tried a different way. A smaller copy helps with blur, and a
// turned copy helps when the phone is held at an angle.
const TRIES = [
  { scale: 1, turn: 0 }, { scale: 0.5, turn: 0 }, { scale: 1, turn: 22 }, { scale: 1, turn: -22 }, { scale: 0.35, turn: 0 },
]

// The reader is downloaded only when the camera opens, from this site.
async function loadReader() {
  const [reader, { default: wasmUrl }] = await Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  reader.prepareZXingModule({ overrides: { locateFile: () => wasmUrl } })
  return (image) => reader.readBarcodes(image, { formats: ['QRCode', 'Code128'], tryHarder: true, maxNumberOfSymbols: 4 })
}

/** Scans a member's QR code or barcode with the camera. */
export default function Scanner({ onCode, onClose }) {
  const videoRef = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [slow, setSlow] = useState(false)
  const onCodeRef = useRef(onCode)
  useEffect(() => { onCodeRef.current = onCode })

  useEffect(() => {
    let closed = false
    let stream = null
    let timer = null
    const stop = () => {
      closed = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }

    async function start() {
      try {
        if (!navigator.mediaDevices) throw new DOMException('No camera', 'NotFoundError')
        const [read, media] = await Promise.all([
          loadReader(),
          // Thin bars need a sharp picture, so ask for a large one.
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          }).then((m) => { stream = m; if (closed) m.getTracks().forEach((t) => t.stop()); return m }),
        ])
        if (closed) return
        const video = videoRef.current
        video.srcObject = media
        await video.play()
        if (closed) return
        setReady(true)

        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { willReadFrequently: true })
        const began = Date.now()
        let frame = 0
        const look = async () => {
          if (closed) return
          if (video.videoWidth) {
            const { scale, turn } = TRIES[frame++ % TRIES.length]
            const w = Math.round(video.videoWidth * scale)
            const h = Math.round(video.videoHeight * scale)
            canvas.width = w
            canvas.height = h
            context.translate(w / 2, h / 2)
            context.rotate((turn * Math.PI) / 180)
            context.drawImage(video, -w / 2, -h / 2, w, h)
            const found = await read(context.getImageData(0, 0, canvas.width, canvas.height))
            if (closed) return
            const card = found.find((c) => isCard(c.text))
            if (card) {
              stop()
              onCodeRef.current(card.text)
              return
            }
          }
          if (Date.now() - began > 6000) setSlow(true)
          timer = setTimeout(() => look().catch(fail), 40)
        }
        await look()
      } catch (e) {
        fail(e)
      }
    }
    function fail(e) {
      if (closed) return
      stop()
      console.warn('Camera:', e)
      setError(PROBLEMS[e?.name] ?? 'The camera could not be started. Type the card number instead.')
    }
    start()
    return stop
  }, [])

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Scan a member card">
      <div className="scanner__box">
        {error ? <p className="note note--error" role="alert">{error}</p> : (
          <>
            <video ref={videoRef} muted playsInline aria-label="Camera view" />
            <p className="muted" role="status">
              {!ready ? 'Starting the camera…'
                : slow ? 'Not read yet. Turn up the phone’s brightness, avoid reflections, and move the phone slowly closer or further away until the code looks sharp.'
                  : 'Point the camera at the code on the customer’s phone.'}
            </p>
          </>
        )}
        <button type="button" className="button button--quiet" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
