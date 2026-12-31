'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap pt-14">
      <h1 className="big text-6xl">The demo could not load</h1>
      <p className="mt-4 text-lg">Nothing was lost. Wait a few seconds and try again.</p>
      <button type="button" className="btn btn-main mt-6" onClick={reset}>Try again</button>
    </main>
  )
}
