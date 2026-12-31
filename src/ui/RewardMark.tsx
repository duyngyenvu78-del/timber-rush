import { AdIcon, BoltIcon } from './Icons.tsx'

/** Says up front what the button costs: an ad, or nothing at all with No Ads. */
export const RewardMark = ({ noAds }: { noAds: boolean }) => (noAds ? <BoltIcon size="1.1em" /> : <AdIcon size="1.15em" />)
