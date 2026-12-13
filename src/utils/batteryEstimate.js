// Model estimasi kapasitas baterai berbasis konsumsi arus (tanpa sensor ADC fisik).
// Spesifikasi sistem: LiPo 3,7V 400–450 mAh (kapasitas efektif ~350 mAh sebelum LDO 3,3V drop-out),
// ESP32-S3 80 MHz + Wi-Fi Modem Sleep (TX 8,5 dBm) + GY-87 + MAX30102 + TTP223.
export const BATTERY_MODEL = {
  nominalLabel: '400–450 mAh',
  usableMah: 350,
  standbyMa: 80, // ~65–90 mA (rata-rata ±4,4 jam)
  alarmMa: 190, // ~160–220 mA saat motor getar + buzzer + polling SOS aktif (±1,8 jam)
  maxStepMs: 120_000, // Batasi integrasi per langkah maks 2 menit agar tidak loncat saat tab lama ditutup
}

export function currentDrawMa(device) {
  if (!device || device.status !== 'ONLINE' || device.stale) return 0
  return device.sos_active ? BATTERY_MODEL.alarmMa : BATTERY_MODEL.standbyMa
}

export function stepBatteryEstimate(prev, device, nowMs) {
  const mah = typeof prev?.mah === 'number' ? prev.mah : BATTERY_MODEL.usableMah
  const prevMs = typeof prev?.updatedAtMs === 'number' ? prev.updatedAtMs : nowMs
  const drawMa = currentDrawMa(device)
  if (drawMa <= 0) {
    return { mah, updatedAtMs: nowMs }
  }
  const dtMs = Math.min(Math.max(0, nowMs - prevMs), BATTERY_MODEL.maxStepMs)
  const usedMah = (drawMa * dtMs) / 3_600_000
  return {
    mah: Math.max(0, mah - usedMah),
    updatedAtMs: nowMs,
  }
}

export function batteryPctFromMah(mah) {
  if (typeof mah !== 'number') return null
  return Math.max(0, Math.min(100, Math.round((mah / BATTERY_MODEL.usableMah) * 100)))
}

export function remainingMinutesFromMah(mah, drawMa) {
  const rate = drawMa > 0 ? drawMa : BATTERY_MODEL.standbyMa
  if (typeof mah !== 'number' || mah <= 0) return 0
  return Math.max(0, Math.round((mah / rate) * 60))
}

export function formatBatteryDuration(minutes) {
  if (minutes == null) return ''
  if (minutes <= 0) return '< 1 mnt'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} mnt`
  return m === 0 ? `${h} jam` : `${h}j ${m}m`
}
