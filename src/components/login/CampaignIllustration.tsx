import illustrationUrl from '../../assets/campaign-illustration.svg'

export function CampaignIllustration() {
  return <img
    src={illustrationUrl}
    alt=""
    aria-hidden="true"
    width={500}
    height={510}
    decoding="async"
    className="pointer-events-none mt-6 mb-[2vh] hidden h-auto w-full max-h-[57vh] object-contain md:block"
  />
}
