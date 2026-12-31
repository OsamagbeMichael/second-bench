'use client'

import { useState, useTransition } from 'react'
import { openFolder } from '@/app/actions'

export function OpenButton() {
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  return (
    <>
      <button type="button" disabled={busy} className="btn btn-main min-h-13 px-6 text-lg" onClick={() => start(async () => { setError((await openFolder()).error ?? ''); window.scrollTo({ top: 0 }) })}>{busy ? 'Opening the folder' : 'Open the messy folder'}</button>
      {error && <p role="alert" className="mt-3 rounded-md bg-ink p-3 font-semibold text-white">{error}</p>}
    </>
  )
}
