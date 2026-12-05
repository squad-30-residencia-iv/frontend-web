import { useEffect, useState } from 'react'
import { fetchEditableCampaign, type EditableCampaign } from '../../../services/campaigns'

type EditPhase = 'ready' | 'loading' | 'locked' | 'missing' | 'forbidden' | 'error'

interface EditableOptions {
  campaignId?: string
  signedIn: boolean
  networkId: string | null
  onLoaded: (target: EditableCampaign) => void
}

/** Carregamento e recuperação da edição, com descarte das respostas após desmontar. */
export function useEditableCampaign({ campaignId, signedIn, networkId, onLoaded }: EditableOptions) {
  const [editPhase, setEditPhase] = useState<EditPhase>(campaignId ? 'loading' : 'ready')
  const [editTarget, setEditTarget] = useState<EditableCampaign | null>(null)
  const [editAttempt, setEditAttempt] = useState(0)

  useEffect(() => {
    if (campaignId === undefined) return
    if (signedIn && !networkId) {
      setEditPhase('forbidden')
      return
    }
    let cancelled = false
    setEditPhase('loading')
    fetchEditableCampaign(campaignId)
      .then(target => {
        if (cancelled) return
        if (!target) {
          setEditPhase('missing')
          return
        }
        setEditTarget(target)
        if (target.status !== 'draft') {
          setEditPhase('locked')
          return
        }
        onLoaded(target)
        setEditPhase('ready')
      })
      .catch(() => { if (!cancelled) setEditPhase('error') })
    return () => { cancelled = true }
  }, [campaignId, editAttempt, signedIn, networkId, onLoaded])

  return { editPhase, editTarget, setEditAttempt }
}
