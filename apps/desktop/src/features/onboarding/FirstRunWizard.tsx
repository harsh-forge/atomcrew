import { useState } from 'react'
import { BRAND } from 'shared/brand'

import { cx, ui } from '../../components/ui'
import { restartBackend } from '../../lib/tauri'
import { FolderList } from '../settings/FolderList'
import { GROQ_KEY_PLACEHOLDER } from '../settings/providers'
import { useCompleteFirstRun, useProviderKey, useUpdateSettings } from '../settings/queries'

type Step = 'key' | 'folders' | 'done'
const STEPS: Step[] = ['key', 'folders', 'done']

interface Props {
  restart?: () => Promise<void>
}

/** First run (SPEC-P1.6): one AI key (optional), search folders (optional), done. */
export function FirstRunWizard({ restart = restartBackend }: Props) {
  const [step, setStep] = useState<Step>('key')
  const [key, setKey] = useState('')
  const [keySaved, setKeySaved] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const saveKey = useProviderKey()
  const saveFolders = useUpdateSettings()
  const finish = useCompleteFirstRun()
  const error = saveKey.error ?? saveFolders.error ?? finish.error

  const submitKey = () =>
    saveKey.mutate(
      { provider: 'groq', value: key },
      {
        onSuccess: () => {
          setKeySaved(true)
          setKey('')
          setStep('folders')
        },
      },
    )
  const submitFolders = () =>
    folders.length
      ? saveFolders.mutate({ search_folders: folders }, { onSuccess: () => setStep('done') })
      : setStep('done')
  const complete = () => finish.mutate(undefined, { onSuccess: () => (keySaved ? void restart() : undefined) })

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="flex w-full max-w-lg flex-col gap-5 rounded-xl border border-line bg-surface p-6">
        <p className="font-mono text-xs text-fg-subtle" aria-label="Progress">
          Step {STEPS.indexOf(step) + 1} of {STEPS.length}
        </p>

        {step === 'key' && (
          <>
            <h1 className="font-display text-xl font-semibold">Welcome to {BRAND.name}</h1>
            <p className="text-sm text-fg-muted">
              Paste your own Groq API key to chat. You can create one at console.groq.com/keys. Your key is saved in
              this computer’s keychain. You can skip this and use file search, health and spending reports.
            </p>
            <input
              type="password"
              autoComplete="off"
              aria-label="Groq API key"
              placeholder={GROQ_KEY_PLACEHOLDER}
              className={ui.input}
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                type="button"
                className={cx(ui.button, ui.primary)}
                disabled={!key.trim() || saveKey.isPending}
                onClick={submitKey}
              >
                Save key and continue
              </button>
              <button type="button" className={cx(ui.button, ui.secondary)} onClick={() => setStep('folders')}>
                Skip for now
              </button>
            </div>
          </>
        )}

        {step === 'folders' && (
          <>
            <h1 className="font-display text-xl font-semibold">Folders to search</h1>
            <p className="text-sm text-fg-muted">
              Pick folders whose documents you want to search by meaning. You can change this later in Settings.
            </p>
            <FolderList folders={folders} onChange={setFolders} />
            <div className="flex gap-2">
              <button type="button" className={cx(ui.button, ui.primary)} disabled={saveFolders.isPending} onClick={submitFolders}>
                Continue
              </button>
            </div>
          </>
        )}

        {step === 'done' && (
          <>
            <h1 className="font-display text-xl font-semibold">All set</h1>
            <p className="text-sm text-fg-muted">
              {keySaved
                ? 'The assistant will restart to load your key.'
                : 'Add an AI key any time in Settings to start chatting.'}
            </p>
            <button type="button" className={cx(ui.button, ui.primary, 'self-start')} disabled={finish.isPending} onClick={complete}>
              Start using {BRAND.name}
            </button>
          </>
        )}

        {error && <p className={ui.error}>{error.message}</p>}
      </div>
    </div>
  )
}
