import { BatteryMedium, RotateCcw } from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { useData } from '../../context/useData'
import { formatBatteryDuration } from '../../utils/batteryEstimate'
import Tile, { TileValue } from '../Tile'

function level(pct, offline, estimated, remainingMin, sosActive) {
  if (pct == null) return ['Belum ada data', undefined, '']
  const dur = formatBatteryDuration(remainingMin)
  if (estimated) {
    if (offline) return [`Estimasi terakhir${dur ? ` (~${dur})` : ''}`, undefined, 'bg-offline']
    if (pct < 20) return [`Estimasi rendah${dur ? ` (~${dur})` : ''}`, 'text-high', 'bg-high']
    if (sosActive) return [`Estimasi ~${dur} (SOS)`, 'text-high', 'bg-high']
    return [`Estimasi ~${dur}`, 'text-ok', 'bg-chart-1']
  }
  if (pct < 20) return ['Perlu diisi', 'text-high', 'bg-high']
  if (offline) return ['Data terakhir', undefined, 'bg-offline']
  return ['Daya cukup', 'text-ok', 'bg-chart-1']
}

export default function BatteryTile({ deviceId, device, className }) {
  const { resetBatteryEstimate } = useData()
  const pct = device?.battery_pct
  const hasValue = pct != null
  const estimated = Boolean(device?.battery_estimated)
  const [status, tone, fill] = level(
    pct,
    device?.status !== 'ONLINE',
    estimated,
    device?.battery_remaining_min,
    Boolean(device?.sos_active),
  )

  const resetAction =
    estimated && deviceId ? (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => resetBatteryEstimate(deviceId, 100)}
        title="Reset estimasi baterai ke 100% setelah cas penuh"
        className="relative z-10 h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <RotateCcw className="mr-1 size-3" aria-hidden="true" />
        100%
      </Button>
    ) : null

  return (
    <Tile
      to="/perangkat"
      icon={BatteryMedium}
      label={estimated ? 'Baterai (Est.)' : 'Baterai'}
      name="Baterai"
      action={resetAction}
      status={status}
      statusTone={tone}
      visual
      className={className}
    >
      <div className="flex h-full items-center gap-4">
        <TileValue unit={hasValue ? '%' : undefined} className="text-4xl">
          {hasValue ? pct : 'N/A'}
        </TileValue>
        <div className="flex h-full max-h-14 min-w-0 flex-1 items-center" aria-hidden="true">
          <div
            className={cn(
              'flex h-full flex-1 items-center justify-center rounded-lg border-2 p-1',
              hasValue ? 'border-muted-foreground/40' : 'border-dashed border-muted-foreground/35 bg-muted/40',
            )}
          >
            {hasValue ? (
              <div className={cn('mr-auto h-full rounded transition-[width]', fill)} style={{ width: `${pct}%` }} />
            ) : (
              <span className="text-[11px] font-medium text-muted-foreground">Tanpa ADC</span>
            )}
          </div>
          <div className="ml-0.5 h-1/3 w-1.5 rounded-r bg-muted-foreground/40" />
        </div>
      </div>
    </Tile>
  )
}
