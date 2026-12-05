import { useCallback, useReducer, type SetStateAction } from 'react'
import { loadCampaignDraft, newCampaignDraft, type CampaignInformationErrors } from '../../../data/campaignDraft'
import type { CampaignBenefitsErrors } from '../../../data/campaignBenefits'
import type { CampaignRulesErrors } from '../../../data/campaignRules'
import type { CampaignScopeErrors } from '../../../data/campaignScope'
import type { CampaignRedemptionErrors } from '../../../data/campaignRedemption'
import type { CampaignDraft } from '../../../types/campaign'

export type WizardStep = 1 | 2 | 3 | 4 | 5 | 6

interface WizardState {
  draft: CampaignDraft
  step: WizardStep
  errors: CampaignInformationErrors
  benefitsErrors: CampaignBenefitsErrors
  rulesErrors: CampaignRulesErrors
  scopeErrors: CampaignScopeErrors
  redemptionErrors: CampaignRedemptionErrors
  visitedBenefits: boolean
  visitedRules: boolean
  visitedScope: boolean
  visitedRedemption: boolean
}

type WizardUpdate = (state: WizardState) => WizardState

function wizardReducer(state: WizardState, update: WizardUpdate): WizardState {
  return update(state)
}

function initialState(editing: boolean): WizardState {
  return {
    draft: editing ? newCampaignDraft() : loadCampaignDraft(), step: 1,
    errors: {}, benefitsErrors: {}, rulesErrors: {}, scopeErrors: {}, redemptionErrors: {},
    visitedBenefits: false, visitedRules: false, visitedScope: false, visitedRedemption: false,
  }
}

/** Um estado para rascunho, navegação, erros e etapas visitadas; setters preservam updates funcionais. */
export function useWizardState(editing: boolean) {
  const [state, dispatch] = useReducer(wizardReducer, editing, initialState)
  const setField = useCallback(<Key extends keyof WizardState>(field: Key, value: SetStateAction<WizardState[Key]>) => {
    dispatch(current => ({
      ...current,
      [field]: typeof value === 'function'
        ? (value as (previous: WizardState[Key]) => WizardState[Key])(current[field])
        : value,
    }))
  }, [])
  return { state, setField }
}
