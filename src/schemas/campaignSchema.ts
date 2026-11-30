import { z } from 'zod'
import { campaignInformationSchema } from '../data/campaignDraft'
import { campaignBenefitsSchema } from '../data/campaignBenefits'
import { campaignRulesSchema } from '../data/campaignRules'
import { campaignScopeSchema } from '../data/campaignScope'
import { campaignRedemptionSchema, newCampaignRedemption } from '../data/campaignRedemption'

export { campaignInformationSchema, campaignBenefitsSchema, campaignRulesSchema, campaignScopeSchema, campaignRedemptionSchema }

export const campaignSchema = z.object({
  information: campaignInformationSchema,
  benefits: campaignBenefitsSchema,
  rules: campaignRulesSchema,
  scope: campaignScopeSchema,
  // Campanhas gravadas antes da US-034 não têm a etapa de uso: listas vazias.
  redemption: campaignRedemptionSchema.default(newCampaignRedemption),
})
