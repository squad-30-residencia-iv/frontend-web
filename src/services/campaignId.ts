const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Validação leve para a rota, sem importar os serviços e schemas do wizard no login. */
export function isCampaignGuid(value: string) {
  return guidPattern.test(value)
}
