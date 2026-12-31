import { useRef } from 'react'
import { watchAd, type PlacementId } from '../monetization/hooks.ts'

/** Runs `grant` once the placement's ad has been watched (at once with No Ads). Double taps are ignored. */
export function useReward(noAds: boolean) {
  const busy = useRef(false)
  return async (placement: PlacementId, grant: () => void) => {
    if (busy.current) return
    busy.current = true
    try {
      if (await watchAd(placement, noAds)) grant()
    } finally {
      busy.current = false
    }
  }
}
