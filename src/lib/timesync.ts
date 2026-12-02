// Keeps the time zone and day start (time.ts) in step with the saved settings, on this device and others.
import { useStore } from './store'
import { setTimeConfig } from './time'

export function startTimeSync() {
  const apply = () => {
    const s = useStore.getState().appState?.settings
    setTimeConfig(s?.tz, s?.day_start_hour)
  }
  apply()
  useStore.subscribe((state, prev) => {
    const a = state.appState?.settings, b = prev.appState?.settings
    if (a?.tz !== b?.tz || a?.day_start_hour !== b?.day_start_hour) apply()
  })
}
