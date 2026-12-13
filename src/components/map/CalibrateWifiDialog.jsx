import { useState } from 'react'
import { Crosshair, LoaderCircle, Wifi } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'

// Kalibrasi 1x untuk Self-Hosted Wi-Fi Positioning:
// menyimpan BSSID Wi-Fi yang sedang terdeteksi gelang ke `wifi_anchors/` di Firebase.
export default function CalibrateWifiDialog({ deviceId }) {
  const { user } = useAuth()
  const { mode, devices, calibrateWifiLocation } = useData()
  const [open, setOpen] = useState(false)
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [label, setLabel] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  if (mode === 'demo') return null

  const device = devices[deviceId]
  const rawBssids = device?.last_wifi_bssids
  const bssidCount = Array.isArray(rawBssids) ? rawBssids.length : Object.values(rawBssids || {}).length

  function fillFromGps() {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung GPS. Tempel koordinat dari Google Maps di bawah.')
      return
    }
    setGpsLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6))
        setLng(pos.coords.longitude.toFixed(6))
        setGpsLoading(false)
      },
      () => {
        setError('Gagal mengambil GPS perangkat. Tempel koordinat (contoh: -6.8612, 107.5912) dari Google Maps.')
        setGpsLoading(false)
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  function onLatChange(val) {
    // Mendukung tempel langsung "lat, lng" dari Google Maps ke kotak Latitude
    if (val.includes(',')) {
      const [a, b] = val.split(',').map((s) => s.trim())
      setLat(a || '')
      if (b) setLng(b)
      setError(null)
      return
    }
    setLat(val)
    setError(null)
  }

  async function onSubmit(e) {
    e.preventDefault()
    const numLat = Number(lat)
    const numLng = Number(lng)
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng) || Math.abs(numLat) > 90 || Math.abs(numLng) > 180 || (numLat === 0 && numLng === 0)) {
      setError('Koordinat Latitude/Longitude tidak valid.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const count = await calibrateWifiLocation(deviceId, {
        lat: numLat,
        lng: numLng,
        label,
        userId: user?.id,
      })
      toast.success(`${count} Wi-Fi anchor tersimpan. Gelang sedang memindai ulang lokasi…`)
      setOpen(false)
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan anchor Wi-Fi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full cursor-pointer">
          <Wifi />
          Kalibrasi Wi-Fi di sini
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Kalibrasi Anchor Wi-Fi (Open-Source)</DialogTitle>
            <DialogDescription>
              Tandai koordinat lokasi ini sekali saja agar ESP32-S3 bisa melacak lokasi secara mandiri tanpa GPS/Google API.
            </DialogDescription>
          </DialogHeader>

          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            {bssidCount > 0
              ? `Gelang mendeteksi ${bssidCount} access point Wi-Fi di sekitar dan siap didaftarkan.`
              : 'Gelang belum mengirim daftar Wi-Fi. Pastikan gelang ONLINE lalu klik "Cari gelang" dulu.'}
          </p>

          <Button type="button" variant="secondary" onClick={fillFromGps} disabled={gpsLoading} className="w-full cursor-pointer">
            {gpsLoading ? <LoaderCircle className="motion-safe:animate-spin" /> : <Crosshair />}
            {gpsLoading ? 'Mengambil GPS…' : 'Ambil koordinat dari GPS perangkat ini'}
          </Button>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cal-lat">Latitude</Label>
              <Input
                id="cal-lat"
                placeholder="-6.861234"
                value={lat}
                onChange={(e) => onLatChange(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cal-lng">Longitude</Label>
              <Input
                id="cal-lng"
                placeholder="107.591234"
                value={lng}
                onChange={(e) => {
                  setLng(e.target.value)
                  setError(null)
                }}
                required
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="cal-label">Nama lokasi (opsional)</Label>
            <Input
              id="cal-label"
              placeholder="Contoh: Kost / Ruang Demo Kampus"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={60}
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving || bssidCount === 0}>
              {saving ? 'Menyimpan…' : 'Simpan & Cari Gelang'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
