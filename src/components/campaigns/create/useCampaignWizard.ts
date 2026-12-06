import { useEditableCampaign } from './useEditableCampaign'
import { useWizardState, type WizardStep } from './useWizardState'
import type { SetStateAction } from 'react'
import { batchIsReady, type CampaignBatch, type CampaignCustomerGroup } from '../../../data/campaignBatch'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { useFeedback } from '../../ui/useFeedback'
import {
  campaignDraftStorageKey,
  clearSavedCampaignId,
  readSavedCampaignId,
  validateCampaignInformation,
  validateCampaignDraft,
  type DraftCatalog,
} from '../../../data/campaignDraft'
import { navigate } from '../../../navigation/navigate'
import type { CampaignDraft } from '../../../types/campaign'
import { validateCampaignBenefits } from '../../../data/campaignBenefits'
import { validateCampaignRules } from '../../../data/campaignRules'
import { campaignStores } from '../../../data/campaignScope'
import { categoryOptions, productOptions } from '../../../data/campaignBenefits'
import { createCampaign } from '../../../data/campaignRepository'
import { useAuth } from '../../../contexts/AuthContext'
import { loadPortalCatalog, type PortalCatalog } from '../../../services/catalog'
import { campaignPersistBlocker, saveCampaignDraft, type EditableCampaign } from '../../../services/campaigns'
import { fetchCustomerGroups } from '../../../services/customerGroups'
import { ApiProblemError } from '../../../services/problemDetails'

export type { WizardStep } from './useWizardState'

export function useCampaignWizard(campaignId?: string) {
  const feedback = useFeedback()
  const { user } = useAuth()
  const networkId = user?.networkId ?? null
  const editing = campaignId !== undefined
  const { state, setField } = useWizardState(editing)
  const {
    draft,
    errors,
    step,
    visitedBenefits,
    benefitsErrors,
    visitedRules,
    rulesErrors,
    visitedScope,
    scopeErrors,
    visitedRedemption,
    redemptionErrors,
  } = state
  const setDraft = (value: SetStateAction<typeof state.draft>) => setField('draft', value)
  const setErrors = (value: SetStateAction<typeof state.errors>) => setField('errors', value)
  const setStep = (value: SetStateAction<typeof state.step>) => setField('step', value)
  const setVisitedBenefits = (value: SetStateAction<typeof state.visitedBenefits>) => setField('visitedBenefits', value)
  const setBenefitsErrors = (value: SetStateAction<typeof state.benefitsErrors>) => setField('benefitsErrors', value)
  const setVisitedRules = (value: SetStateAction<typeof state.visitedRules>) => setField('visitedRules', value)
  const setRulesErrors = (value: SetStateAction<typeof state.rulesErrors>) => setField('rulesErrors', value)
  const setVisitedScope = (value: SetStateAction<typeof state.visitedScope>) => setField('visitedScope', value)
  const setScopeErrors = (value: SetStateAction<typeof state.scopeErrors>) => setField('scopeErrors', value)
  const setVisitedRedemption = (value: SetStateAction<typeof state.visitedRedemption>) => setField('visitedRedemption', value)
  const setRedemptionErrors = (value: SetStateAction<typeof state.redemptionErrors>) => setField('redemptionErrors', value)
  const informationOptions = useMemo(() => ({ requireFutureStart: !editing }), [editing])
  const signedIn = user !== null
  const [batchSelection, setBatchSelection] = useState<CampaignBatch | null>(null)
  const [customerCatalog, setCustomerCatalog] = useState<CampaignCustomerGroup[] | null>(null)
  const batchCustomerCount = batchIsReady(batchSelection) ? batchSelection.customerCount : 0
  const [savedDraft, setSavedDraft] = useState(() => JSON.stringify(draft))
  const [catalog, setCatalog] = useState<PortalCatalog | null>(null)
  const [saving, setSaving] = useState(false)
  const pendingFocusRef = useRef<string | null>(null)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [leavePath, setLeavePath] = useState('/campanhas')
  const formRef = useRef<HTMLFormElement>(null)
  const returnPath = campaignId ? `/campanhas/${campaignId}` : '/campanhas'
  const information = draft.information
  const serializedDraft = useMemo(() => JSON.stringify(draft), [draft])
  const dirty = serializedDraft !== savedDraft || batchSelection !== null
  const basicInformationComplete = useMemo(() => Object.keys(validateCampaignInformation({ information }, {
    requireFutureStart: informationOptions.requireFutureStart && step === 1,
  })).length === 0, [information, informationOptions, step])

  useEffect(() => {
    const heading = formRef.current?.querySelector<HTMLElement>('h2')
    if (pendingFocusRef.current) {
      focusInvalidField(pendingFocusRef.current)
      pendingFocusRef.current = null
    } else {
      heading?.focus()
    }
    heading?.scrollIntoView?.({ block: 'nearest' })
  }, [step])

  useEffect(() => {
    if (!dirty) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  const onEditLoaded = useCallback((target: EditableCampaign) => {
    setField('draft', target.draft)
    setSavedDraft(JSON.stringify(target.draft))
    if (target.customerGroups.length) {
      setBatchSelection({
        groups: target.customerGroups.map(group => ({ id: group.groupId, name: group.name, customerIds: [] })),
        customerCount: target.uniqueCustomerCount,
      })
    }
    setField('visitedBenefits', true)
    setField('visitedRules', true)
    setField('visitedScope', true)
    setField('visitedRedemption', true)
  }, [setField])
  const { editPhase, editTarget, setEditAttempt } = useEditableCampaign({
    campaignId, signedIn, networkId, onLoaded: onEditLoaded,
  })

  useEffect(() => {
    if (!networkId) return
    let cancelled = false
    loadPortalCatalog(networkId)
      .then(next => { if (!cancelled) setCatalog(next) })
      .catch(() => {
        if (cancelled) return
        setCatalog({ categories: [], products: [], stores: [] })
        feedback.error({
          title: 'Não foi possível carregar categorias, produtos e lojas.',
          description: 'Você ainda pode gravar uma campanha para toda a compra. Tente de novo mais tarde para escolher alvos e lojas.',
        })
      })
    return () => { cancelled = true }
  }, [networkId, feedback])

  useEffect(() => {
    if (!networkId) {
      setCustomerCatalog(null)
      return
    }
    let cancelled = false
    fetchCustomerGroups(networkId, true)
      .then(list => {
        if (cancelled) return
        setCustomerCatalog(list.map(group => ({
          id: group.id,
          name: group.name,
          customerIds: [],
          memberCount: group.memberCount,
        })))
      })
      .catch(() => { if (!cancelled) setCustomerCatalog([]) })
    return () => { cancelled = true }
  }, [networkId])

  const draftCatalog: DraftCatalog | undefined = useMemo(() => networkId
    ? { categories: catalog?.categories ?? [], products: catalog?.products ?? [], stores: catalog?.stores ?? [] }
    : undefined, [networkId, catalog])
  const benefitChoices = useMemo(() => draftCatalog
    ? { categories: draftCatalog.categories ?? [], products: draftCatalog.products ?? [] }
    : { categories: categoryOptions, products: productOptions }, [draftCatalog])
  const storeChoices = draftCatalog?.stores ?? campaignStores
  const benefitValidation = useMemo(() => validateCampaignBenefits(draft.benefits, networkId ? benefitChoices : undefined, batchCustomerCount), [draft.benefits, networkId, benefitChoices, batchCustomerCount])
  const reviewComplete = useMemo(() => step === 6 && validateCampaignDraft(draft, draftCatalog, batchCustomerCount, informationOptions).firstInvalid === null, [step, draft, draftCatalog, batchCustomerCount, informationOptions])
  const persistBlocker = useMemo(() => networkId && step === 6 ? campaignPersistBlocker(draft, {
    groupIds: draft.benefits.generationMode === 'batch' ? batchSelection?.groups.map(group => group.id) ?? [] : [],
    uniqueCustomers: batchSelection?.customerCount ?? 0,
  }) : null, [networkId, step, draft, batchSelection])

  function updateField<Key extends keyof CampaignDraft['information']>(key: Key, value: CampaignDraft['information'][Key]) {
    setDraft(current => ({ ...current, information: { ...current.information, [key]: value } }))
    setErrors(current => ({ ...current, [key]: undefined, ...(key === 'start' ? { end: undefined } : {}) }))
  }

  function handleBenefitsChange(benefits: CampaignDraft['benefits']) {
    if (benefits.generationMode === 'automatic') setBatchSelection(null)
    setDraft(current => ({ ...current, benefits }))
    setBenefitsErrors({})
  }

  function handleRulesChange(rules: CampaignDraft['rules']) {
    setDraft(current => ({ ...current, rules }))
    setRulesErrors({})
  }

  function handleScopeChange(scope: CampaignDraft['scope']) {
    setDraft(current => ({ ...current, scope }))
    setScopeErrors({})
  }

  function handleRedemptionChange(redemption: CampaignDraft['redemption']) {
    setDraft(current => ({ ...current, redemption }))
    setRedemptionErrors({})
  }

  function handleBack() {
    if (step > 1) setStep((step - 1) as WizardStep)
  }

  function handleNavigate(path: string) {
    if (dirty) {
      setLeavePath(path)
      setDiscardOpen(true)
    } else {
      navigate(path)
    }
  }

  function handleReturn() {
    handleNavigate(returnPath)
  }

  function handleReturnLink(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    handleReturn()
  }

  function handleSaveDraft() {
    try {
      localStorage.setItem(campaignDraftStorageKey, JSON.stringify(draft))
      setSavedDraft(JSON.stringify(draft))
      feedback.success({ title: 'Rascunho salvo neste navegador.', description: draft.benefits.generationMode === 'batch' ? 'A seleção de grupos não foi salva. Selecione novamente ao reabrir o rascunho.' : 'Você pode voltar e continuar preenchendo depois.' })
    } catch {
      feedback.error({ title: 'Não foi possível salvar o rascunho.', description: 'Seus dados continuam nesta tela. Verifique o armazenamento do navegador e tente novamente.' })
    }
  }

  function focusInvalidField(name: string) {
    const field = formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`)
    const focusTarget = field?.closest('.select')?.querySelector<HTMLElement>('button') ?? field
    focusTarget?.focus()
  }

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === 1) {
      const validationErrors = validateCampaignInformation(draft, informationOptions)
      setErrors(validationErrors)
      const firstInvalidField = Object.keys(validationErrors)[0]
      if (firstInvalidField) {
        focusInvalidField(firstInvalidField)
        return
      }
      setVisitedBenefits(true)
      setStep(2)
      return
    }
    if (step === 2) {
      const validationErrors = validateCampaignBenefits(draft.benefits, networkId ? benefitChoices : undefined, batchCustomerCount)
      setBenefitsErrors(validationErrors)
      const firstInvalidField = Object.keys(validationErrors)[0]
      if (firstInvalidField) {
        focusInvalidField(firstInvalidField)
        return
      }
      setVisitedRules(true)
      setStep(3)
      return
    }
    if (step === 3) {
      const validationErrors = validateCampaignRules(draft.rules)
      setRulesErrors(validationErrors)
      const firstInvalidField = Object.keys(validationErrors)[0]
      if (firstInvalidField) {
        focusInvalidField(firstInvalidField)
        return
      }
      setVisitedScope(true)
      setStep(4)
      return
    }

    const validation = validateCampaignDraft(draft, draftCatalog, batchCustomerCount, informationOptions)
    setErrors(validation.information)
    setBenefitsErrors(validation.benefits)
    setRulesErrors(validation.rules)
    setScopeErrors(validation.scope)
    setRedemptionErrors(validation.redemption)

    if (validation.firstInvalid) {
      const { step: invalidStep, field } = validation.firstInvalid
      if (invalidStep === step) {
        focusInvalidField(field)
      } else {
        pendingFocusRef.current = field
        setStep(invalidStep)
      }
      return
    }

    if (step === 4) {
      if (networkId && !catalog) {
        feedback.error({
          title: 'Aguarde o carregamento das lojas.',
          description: 'As lojas da rede ainda estão chegando.',
        })
        return
      }
      setVisitedRedemption(true)
      setStep(5)
      return
    }

    if (step === 5) {
      setStep(6)
      return
    }

    if (saving) return

    if (user && !networkId) {
      feedback.error({
        title: 'Esta conta não cria campanha.',
        description: 'O administrador da plataforma não tem uma rede.',
      })
      return
    }

    if (networkId) {
      const persist = {
        groupIds: draft.benefits.generationMode === 'batch' ? batchSelection?.groups.map(group => group.id) ?? [] : [],
        uniqueCustomers: batchSelection?.customerCount ?? 0,
      }
      const blocker = campaignPersistBlocker(draft, persist)
      if (blocker) {
        feedback.error({ title: 'Esta campanha não pode ser gravada assim.', description: blocker })
        return
      }
      setSaving(true)
      saveCampaignDraft(networkId, draft, campaignId ?? readSavedCampaignId(), {
        stores: catalog?.stores,
        products: catalog?.products,
        description: editTarget?.description ?? null,
        customerGroupIds: persist.groupIds,
        uniqueCustomers: persist.uniqueCustomers,
      })
        .then(({ notices }) => {
          if (campaignId) {
            setSavedDraft(JSON.stringify(draft))
            feedback.success({ title: 'Rascunho atualizado.', description: notices.join(' ') })
            navigate(returnPath)
            return
          }
          localStorage.removeItem(campaignDraftStorageKey)
          clearSavedCampaignId()
          setSavedDraft(JSON.stringify(draft))
          feedback.success({ title: 'Campanha salva como rascunho.', description: notices.join(' ') })
          navigate('/campanhas')
        })
        .catch((error: unknown) => {
          if (error instanceof ApiProblemError && error.codes.length) {
            setBenefitsErrors(current => ({
              ...current,
              productCodes: `Códigos recusados: ${error.codes.join(', ')}.`,
            }))
            pendingFocusRef.current = 'productCodes'
            setStep(2)
          }
          feedback.error({
            title: 'Não foi possível concluir o salvamento.',
            description: error instanceof Error ? error.message : 'Não foi possível registrar a campanha. Seus dados continuam nesta tela; tente novamente.',
          })
        })
        .finally(() => setSaving(false))
      return
    }

    // Sem sessão, os testes continuam gravando só neste navegador.
    try {
      createCampaign(draft)
    } catch {
      feedback.error({
        title: 'Não foi possível concluir o salvamento.',
        description: 'Não foi possível registrar a campanha neste navegador. Seus dados continuam nesta tela; tente novamente.',
      })
      return
    }

    feedback.success({ title: 'Campanha salva como rascunho.' })
    navigate('/campanhas')
  }
  const benefitsComplete =
    visitedBenefits
    && !benefitValidation.percentage
    && !benefitValidation.maximumDiscount
    && !benefitValidation.fixedAmount
    && !benefitValidation.addedBenefits
    && !benefitValidation.targetIds
    && !benefitValidation.productCodes
  const quantityComplete =
    visitedBenefits
    && !benefitValidation.maxVouchers
    && !benefitValidation.quantityPerGrant
    && !benefitValidation.limitPerCustomer
    && !benefitValidation.customerBase
    && !benefitValidation.quantityPerCustomer

  const requirements: { label: string; complete: boolean; step: WizardStep }[] = [
    { label: 'Informações básicas', complete: basicInformationComplete, step: 1 },
    { label: 'Alvos, benefícios e quantidade', complete: benefitsComplete && quantityComplete, step: 2 },
    { label: 'Público elegível', complete: visitedRules && draft.rules.audience === 'all', step: 3 },
    { label: 'Onde a campanha vale', complete: visitedScope, step: 4 },
    { label: 'Uso do voucher', complete: visitedRedemption, step: 5 },
    { label: 'Condições de geração', complete: reviewComplete, step: 6 },
  ]

  return {
    networkId,
    editing,
    batchSelection,
    setBatchSelection,
    customerCatalog,
    draft,
    editPhase,
    editTarget,
    setEditAttempt,
    errors,
    step,
    setStep,
    benefitsErrors,
    setBenefitsErrors,
    rulesErrors,
    scopeErrors,
    redemptionErrors,
    saving,
    discardOpen,
    setDiscardOpen,
    leavePath,
    formRef,
    returnPath,
    information,
    draftCatalog,
    benefitChoices,
    storeChoices,
    persistBlocker,
    updateField,
    handleBenefitsChange,
    handleRulesChange,
    handleScopeChange,
    handleRedemptionChange,
    handleBack,
    handleNavigate,
    handleReturnLink,
    handleSaveDraft,
    handleContinue,
    requirements,
  }
}
