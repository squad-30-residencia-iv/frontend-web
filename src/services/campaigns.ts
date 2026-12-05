// Fachada pública: os consumidores mantêm os imports existentes.
export { isCampaignGuid } from './campaignId'
export {
  type ApiCampaignItem,
  type ApiCampaignScope,
  type ApiCustomerGroupLink,
  type ApiCampaign,
  limitShare,
  readApiCampaign,
} from './campaigns/model'
export { scopeSummary, formatBenefit, toListCampaign, toHomeOverview } from './campaigns/listPresentation'
export {
  fetchNetworkCampaigns,
  type CampaignListQuery,
  type CampaignPage,
  fetchCampaignPage,
  loadHomeFromSession,
  saveCampaignDraft,
  decideCampaign,
  fetchCampaignDetails,
  fetchEditableCampaign,
  type DuplicateCampaignInput,
  duplicateCampaign,
} from './campaigns/api'
export {
  partialSaveNote,
  type CampaignPersistInput,
  campaignPersistBlocker,
  campaignPersistNotices,
  type ProductTargetOption,
  campaignItemBody,
  scopeBody,
  redemptionTargetsBody,
  redemptionWindowsBody,
  type SaveCampaignContext,
} from './campaigns/persistRules'
export { type ApiRedemptionTarget, type ApiRedemptionWindow } from './campaigns/detailParser'
export { apiScopeLines, type RedemptionTargetNames, toCampaignDetails } from './campaigns/detailPresentation'
export { type EditableCampaign, campaignToDraft } from './campaigns/toDraft'
