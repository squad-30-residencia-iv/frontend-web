
import { PageHeader } from '../components/shared/PageHeader'
import { ArrowLeft, ArrowRight, Check, Circle } from 'lucide-react'
import { PortalLayout } from '../components/layout/PortalLayout'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { FeedbackAlert } from '../components/ui/FeedbackAlert'
import { EmptyState } from '../components/ui/EmptyState'
import { Loading } from '../components/ui/Loading'
import { navigate } from '../navigation/navigate'
import { CampaignBenefitsForm } from '../components/campaigns/create/CampaignBenefitsForm'
import { CampaignRulesForm } from '../components/campaigns/create/CampaignRulesForm'
import { CampaignInformationForm } from '../components/campaigns/create/CampaignInformationForm'
import { CampaignScopeForm } from '../components/campaigns/create/CampaignScopeForm'
import { CampaignRedemptionForm } from '../components/campaigns/create/CampaignRedemptionForm'
import { CampaignReview } from '../components/campaigns/create/CampaignReview'
import { campaignPersistNotices } from '../services/campaigns'
import { previewCustomerGroups } from '../services/customerGroups'
import { useCampaignWizard, type WizardStep } from '../components/campaigns/create/useCampaignWizard'
import './CreateCampaignPage.css'

const steps = ['Informações', 'Alvos e benefícios', 'Regras e público', 'Onde vale', 'Uso do voucher', 'Revisão']

export interface CreateCampaignPageProps {
  /** Rascunho da API reaberto em /campanhas/{id}/editar (US-021). Sem id, cria uma campanha. */
  campaignId?: string
}

export function CreateCampaignPage({ campaignId }: CreateCampaignPageProps = {}) {
  const {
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
  } = useCampaignWizard(campaignId)
  const pageTitle = editing ? 'Editar rascunho' : 'Criar nova campanha'
  const breadcrumbs = [
    { label: 'Portal' },
    { label: 'Campanhas', href: '/campanhas', onClick: editing ? undefined : handleReturnLink },
    ...(editing ? [{ label: editTarget?.name ?? 'Campanha', href: returnPath }] : []),
    { label: editing ? 'Editar rascunho' : 'Nova campanha' },
  ]

  if (editPhase !== 'ready') {
    return (
      <PortalLayout activeSection="campaigns">
        <div className="create-campaign-page">
          <PageHeader title={pageTitle} breadcrumbs={breadcrumbs} />
          {editPhase === 'loading' && <Loading message="Carregando rascunho…" />}
          {editPhase === 'locked' && <EmptyState
            title="Esta campanha não pode ser editada"
            description="Fora de rascunho a configuração não muda: a mecânica congela na aprovação. Para mudar alvos, quantidades, regras ou onde a campanha vale, duplique a campanha no detalhe."
            action={<Button variant="secondary" onPress={() => navigate(returnPath)}>Voltar para a campanha</Button>}
          />}
          {editPhase === 'missing' && <EmptyState
            title="Campanha não encontrada"
            description="Verifique o endereço ou volte para a listagem de campanhas."
            action={<Button variant="secondary" onPress={() => navigate('/campanhas')}>Voltar para campanhas</Button>}
          />}
          {editPhase === 'forbidden' && <EmptyState
            title="Esta conta não edita campanha"
            description="O administrador da plataforma não tem uma rede."
            action={<Button variant="secondary" onPress={() => navigate('/campanhas')}>Voltar para campanhas</Button>}
          />}
          {editPhase === 'error' && <EmptyState
            title="Não foi possível carregar o rascunho"
            description="Verifique sua conexão e tente novamente."
            action={<Button variant="secondary" onPress={() => setEditAttempt(current => current + 1)}>Tentar novamente</Button>}
          />}
        </div>
      </PortalLayout>
    )
  }

  return (
    <PortalLayout activeSection="campaigns" onNavigate={handleNavigate}>
      <div className="create-campaign-page">
        <PageHeader title={pageTitle} breadcrumbs={breadcrumbs} />
        {editing && editTarget && editTarget.notices.length > 0 && <FeedbackAlert
          type="warning"
          title="O que esta tela não mostra"
          description={editTarget.notices.join(' ')}
        />}
        <nav aria-label="Etapas da criação" className="create-campaign-steps">
          <ol>
            {steps.map((stepLabel, index) => {
              const stepNumber = (index + 1) as WizardStep
              const complete = stepNumber < step
              return (
                <li
                  key={stepLabel}
                  aria-current={stepNumber === step ? 'step' : undefined}
                  className={complete ? 'create-campaign-step-complete' : undefined}
                >
                  {complete
                    ? <button
                        type="button"
                        className="create-campaign-step-button"
                        aria-label={`${stepLabel}, etapa concluída. Abrir etapa.`}
                        onClick={() => setStep(stepNumber)}
                      >
                        <span aria-hidden="true"><Check size={12} /></span>
                        {stepLabel}
                        <span className="create-campaign-sr-only">concluída</span>
                      </button>
                    : <>
                        <span aria-hidden="true">{index + 1}</span>
                        {stepLabel}
                      </>}
                </li>
              )
            })}
          </ol>
        </nav>
        <form
          ref={formRef}
          noValidate
          onSubmit={handleContinue}
          className={`create-campaign-form ${step > 1 ? 'create-campaign-form-benefits' : ''}`}
          aria-label="Informações da campanha"
        >
          {step === 1 && <CampaignInformationForm
            information={information}
            errors={errors}
            requireFutureStart={!editing}
            onChange={updateField}
          />}
          {step === 2 && <CampaignBenefitsForm
            value={draft.benefits}
            errors={benefitsErrors}
            categories={benefitChoices.categories}
            products={benefitChoices.products}
            batchSelection={batchSelection}
            onBatchChange={value => { setBatchSelection(value); setBenefitsErrors({}) }}
            groups={customerCatalog ?? undefined}
            resolveCount={networkId ? ids => previewCustomerGroups(networkId, [...ids]) : undefined}
            onChange={handleBenefitsChange}

          />}
          {step === 3 && <CampaignRulesForm
            value={draft.rules}
            errors={rulesErrors}
            onChange={handleRulesChange}
          />}
          {step === 4 && <CampaignScopeForm
            value={draft.scope}
            errors={scopeErrors}
            stores={storeChoices}
            onChange={handleScopeChange}
          />}
          {step === 5 && <CampaignRedemptionForm
            value={draft.redemption}
            errors={redemptionErrors}
            categories={benefitChoices.categories}
            products={benefitChoices.products}
            onChange={handleRedemptionChange}
          />}
          {step === 6 && <>
            <CampaignReview
              draft={draft}
              catalog={draftCatalog}
              batchCustomerCount={batchSelection?.customerCount ?? 0}
              batchGroupNames={batchSelection?.groups.map(group => group.name)}
              onEditStep={setStep}
            />
            {persistBlocker && <FeedbackAlert
              type="warning"
              title="Ajuste a configuração antes de enviar"
              description={persistBlocker}
            />}
            {networkId && <FeedbackAlert
              type="warning"
              title="O que fica só neste navegador"
              description={campaignPersistNotices(draft).join(' ')}
            />}
          </>}
          <aside className="create-campaign-summary" aria-labelledby="campaign-summary-title">
            <h2 id="campaign-summary-title">Resumo da configuração</h2>
            <p className="create-campaign-summary-label">Status</p>
            <p className="create-campaign-draft-status">Rascunho</p>
            <p className="create-campaign-summary-label">Itens obrigatórios</p>
            <ul>
              {requirements.map(({ label, complete, step: target }) => {
                const Icon = complete ? Check : Circle
                const open = complete && target !== step
                return <li key={label} className={complete ? 'create-campaign-requirement-complete' : undefined}>
                  {open
                    ? <button
                        type="button"
                        className="create-campaign-requirement-button"
                        aria-label={`${label}, completo. Abrir etapa.`}
                        onClick={() => setStep(target)}
                      >
                        <Icon size={10} aria-hidden="true" />
                        <span>
                          {label}
                          <span className="create-campaign-sr-only">: completo</span>
                        </span>
                      </button>
                    : <>
                        <Icon size={10} aria-hidden="true" />
                        <span>
                          {label}
                          <span className="create-campaign-sr-only">: {' '}
                            {complete ? 'completo' : 'pendente'}
                          </span>
                        </span>
                      </>}
                </li>
              })}
            </ul>
            <div className="create-campaign-rule">
              <FeedbackAlert
                type="warning"
                title="Regra importante"
                description="A campanha só poderá ser ativada quando todos os itens obrigatórios estiverem completos."
              />
            </div>
          </aside>
          <footer className="create-campaign-actions">
            {step > 1 && <Button
              className="create-campaign-back"
              type="button"
              variant="secondary"
              startIcon={ArrowLeft}
              onPress={handleBack}
            >Voltar</Button>}
            {!editing && <Button
              type="button"
              variant="secondary"
              onPress={handleSaveDraft}
            >Salvar rascunho</Button>}
            <Button type="submit" endIcon={ArrowRight}>{saving ? 'Salvando…' : step === 6 ? (editing ? 'Salvar alterações' : 'Salvar campanha') : 'Continuar'}</Button>
          </footer>
        </form>
        <Modal
          isOpen={discardOpen}
          onOpenChange={setDiscardOpen}
          role="alertdialog"
          title="Descartar alterações?"
          secondaryAction={{ label: 'Continuar editando', autoFocus: true, onPress: () => setDiscardOpen(false) }}
          primaryAction={{ label: 'Descartar alterações', variant: 'danger', onPress: () => navigate(leavePath) }}
        >
          {leavePath === '/campanhas'
            ? 'As alterações não salvas serão descartadas. Deseja voltar ao Gerenciamento de Campanhas?'
            : leavePath === returnPath
              ? 'As alterações não salvas serão descartadas. Deseja voltar ao detalhe da campanha?'
              : 'As alterações não salvas serão descartadas. Deseja sair desta tela?'}
        </Modal>
      </div>
    </PortalLayout>
  )
}
