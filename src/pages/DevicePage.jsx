import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useData } from '../context/useData'
import { useNow } from '../hooks/useNow'
import { BATTERY_MODEL, formatBatteryDuration } from '../utils/batteryEstimate'
import { lastInferenceMs } from '../utils/status'
import { compassLabel, formatTime, timeAgo, urgencyStyle } from '../utils/format'

const show = (value, unit = '') => (value == null ? '-' : `${value}${unit}`)
const yesNo = (value, yes, no) => (value == null ? '-' : value ? yes : no)

function groups(device, events, deviceId) {
  return [
    {
      title: 'Perangkat',
      rows: [
        ['ID perangkat', deviceId],
        ['Status', device.stale ? 'Offline (Data kedaluwarsa)' : device.status === 'ONLINE' ? 'Online' : 'Offline'],
        [
          'Baterai',
          device.battery_pct == null
            ? 'N/A (Tanpa Sensor ADC)'
            : device.battery_estimated
              ? `~${device.battery_pct}% (Estimasi tanpa ADC · sisa ~${formatBatteryDuration(device.battery_remaining_min)})`
              : show(device.battery_pct, '%'),
        ],
        ...(device.battery_estimated
          ? [
              [
                'Model estimasi daya',
                `LiPo ${BATTERY_MODEL.nominalLabel} (${device.battery_mah ?? BATTERY_MODEL.usableMah}/${BATTERY_MODEL.usableMah} mAh · ${device.battery_current_ma || 0} mA)`,
              ],
            ]
          : []),
        ['Terakhir terlihat', timeAgo(device.last_seen_ms)],
        ['Waktu data terakhir', formatTime(device.last_seen_ms)],
      ],
    },
    {
      title: 'Kondisi pengguna',
      rows: [
        ['Detak jantung', show(device.bpm, ' BPM')],
        ['Pembacaan BPM', yesNo(device.bpm_valid, 'Valid', 'Tidak valid (Gangguan sensor)')],
        [
          'Pembacaan IMU',
          device.imu_valid === false ? 'Tidak valid (Gangguan sensor)' : device.imu_valid === true ? 'Valid' : '-',
        ],
        ['SOS', yesNo(device.sos_active, 'Aktif', 'Tidak aktif')],
        ['Urgensi', device.urgency ? urgencyStyle(device.urgency).label : '-'],
      ],
    },
    {
      title: 'Model TinyML',
      rows: [
        ['Versi model', show(device.model_version)],
        ['Waktu inferensi (gestur terakhir)', show(lastInferenceMs(events), ' ms')],
      ],
    },
    {
      title: 'Orientasi',
      rows: [
        ['Arah', compassLabel(device.compass_dir)],
        ['Heading', show(device.heading_deg, '°')],
        ['Roll', show(device.roll_deg, '°')],
        ['Pitch', show(device.pitch_deg, '°')],
      ],
    },
  ]
}

// Semua field dari devices/<deviceId>.
export default function DevicePage({ device, events, deviceId }) {
  const { resetBatteryEstimate } = useData()
  useNow()
  if (!device) return null

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {groups(device, events, deviceId).map(({ title, rows }) => (
        <section key={title} className="rounded-xl border bg-card p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-medium">{title}</h2>
            {title === 'Perangkat' && device.battery_estimated && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => resetBatteryEstimate(deviceId, 100)}
                className="h-7 text-xs"
              >
                <RotateCcw className="mr-1.5 size-3.5" aria-hidden="true" />
                Reset baterai 100%
              </Button>
            )}
          </div>
          <dl className="text-sm">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-t py-2.5 first:border-0"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
