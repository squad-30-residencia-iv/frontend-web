import illustrationUrl from '../../assets/campaign-illustration.svg'
import './CampaignIllustration.css'

export function CampaignIllustration() {
  return <img
    src={illustrationUrl}
    alt=""
    aria-hidden="true"
    width={500}
    height={510}
    decoding="async"
    className="campaign-illustration"
  />
}
