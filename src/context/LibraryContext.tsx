import { useState, type ReactNode } from 'react'
import { loadLibrary } from '../services/storage'
import { LibraryContext } from './library-context'

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadLibrary)
  const [data, setData] = useState(initial.data)
  const [canSave, setCanSave] = useState(initial.canSave)
  const [warning, setWarning] = useState(initial.warning)
  const allowSaving = () => {
    setCanSave(true)
    setWarning(undefined)
  }
  return <LibraryContext.Provider value={{ data, setData, canSave, warning, allowSaving }}>{children}</LibraryContext.Provider>
}
