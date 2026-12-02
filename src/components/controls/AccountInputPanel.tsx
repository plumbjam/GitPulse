import { ArrowRight, LoaderCircle, X } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useGitPulseStore } from '@/store/useGitPulseStore'

export function AccountInputPanel() {
  const { draftUsername, dataset, isFetching, fetchError } = useGitPulseStore(
    useShallow((state) => ({
      draftUsername: state.draftUsername,
      dataset: state.dataset,
      isFetching: state.isFetching,
      fetchError: state.fetchError,
    })),
  )
  const { setDraftUsername, fetchAndAddIdentity, removeIdentity, loadDemoDataset } =
    useGitPulseStore.getState()
  const isDemo = dataset.mode === 'demo'
  const identities = isDemo
    ? []
    : dataset.identities.filter((identity) => identity.status === 'success')

  return (
    <section className="lookup-panel" aria-labelledby="github-lookup-title">
      <div>
        <h2 id="github-lookup-title">Hear your GitHub activity</h2>
        <p>Enter a public username. Add more accounts to hear them together.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!isFetching) void fetchAndAddIdentity(draftUsername)
        }}
      >
        <label className="sr-only" htmlFor="username-input">
          GitHub username
        </label>
        <div className="lookup-field">
          <input
            id="username-input"
            placeholder="GitHub username"
            value={draftUsername}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setDraftUsername(event.target.value)}
          />
          <button
            type="submit"
            className="lookup-submit"
            disabled={isFetching || !draftUsername.trim()}
          >
            {isFetching ? 'Looking up' : 'Add account'}
            {isFetching ? (
              <LoaderCircle className="motion-safe:animate-spin" size={16} aria-hidden />
            ) : (
              <ArrowRight size={16} aria-hidden />
            )}
          </button>
        </div>
        {fetchError ? (
          <p className="lookup-error" role="alert">
            {fetchError}
          </p>
        ) : null}
      </form>

      {!isDemo ? (
        <div className="lookup-accounts">
          {identities.length > 0 ? (
            <ul aria-label="Added GitHub accounts">
              {identities.map((identity) => (
                <li key={identity.id}>
                  <span>@{identity.username}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${identity.username}`}
                    onClick={() => removeIdentity(identity.id)}
                  >
                    <X size={15} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <button className="demo-return" type="button" onClick={loadDemoDataset}>
            Return to demo
          </button>
        </div>
      ) : null}
    </section>
  )
}
