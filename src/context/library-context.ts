import { createContext, type Dispatch, type SetStateAction } from 'react'
import type { MeloData } from '../types'

export type LibraryContextValue = {
  data: MeloData
  setData: Dispatch<SetStateAction<MeloData>>
  canSave: boolean
  warning?: string
  allowSaving: () => void
}

export const LibraryContext = createContext<LibraryContextValue | null>(null)
