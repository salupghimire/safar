import { useEffect, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'

export default function Install() {
  const [installEvent, setInstallEvent] = useState(null)
  const [help, setHelp] = useState(false)
  const [done, setDone] = useState(false)

  const ua = navigator.userAgent
  const ios =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  const installed =
    done ||
    window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault()
      setInstallEvent(event)
    }

    const onInstalled = () => {
      setDone(true)
      setHelp(false)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!installEvent) {
      setHelp(value => !value)
      return
    }

    const prompt = installEvent
    setInstallEvent(null)

    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      if (choice?.outcome === 'accepted') setDone(true)
    } catch {
      setHelp(true)
    }
  }

  return (
    <section
      id="install"
      aria-labelledby="install-h"
      className="mx-auto max-w-3xl px-6 pb-16 text-center"
    >
      <h2 id="install-h" className="font-display text-3xl">
        Download SAFAR
      </h2>

      <p className="mx-auto mt-2 max-w-md text-cream/70">
        Install SAFAR on your phone or computer and open it like an app.
      </p>

      {installed ? (
        <p className="mt-6 text-amber" role="status">
          SAFAR is installed on this device.
        </p>
      ) : (
        <button
          onClick={handleInstall}
          aria-expanded={help}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber px-8 py-3.5 font-medium text-night transition hover:bg-cream"
        >
          <Download size={18} />
          Download SAFAR
        </button>
      )}

      {help && !installed && (
        <div
          role="status"
          className="mx-auto mt-5 max-w-md rounded-xl bg-char p-5 text-left text-sm text-cream/80"
        >
          <p className="mb-2 flex items-center gap-2 font-medium text-amber">
            <Smartphone size={16} />
            {ios ? 'iPhone / iPad' : 'Install from your browser'}
          </p>

          {ios ? (
            <ol className="list-decimal space-y-1 pl-5">
              <li>Open SAFAR in Safari.</li>
              <li>Tap the Share button.</li>
              <li>Choose Add to Home Screen, then tap Add.</li>
            </ol>
          ) : (
            <ul className="list-disc space-y-1 pl-5">
              <li>Android (Chrome): open the browser menu and choose Install app or Add to Home screen.</li>
              <li>Windows (Edge/Chrome): use the install icon in the address bar or the browser menu.</li>
            </ul>
          )}
        </div>
      )}

      {!installed && !installEvent && ios && !help && (
        <p className="mt-3 text-xs text-cream/50">
          On iPhone, tap the button for Add to Home Screen instructions.
        </p>
      )}
    </section>
  )
}