'use client'

import { useEffect, useState } from 'react'
import { LocationPicker } from '@/components/shipping/location-picker'

type LocationOption = { id: string; name: string }
// Reuse carrier locations while the shopper navigates between checkout/admin forms.
let citiesCache: LocationOption[] | null = null
let citiesRequest: Promise<LocationOption[]> | null = null
const areasCache = new Map<string, LocationOption[]>()
const areasRequests = new Map<string, Promise<LocationOption[]>>()

async function loadCities() {
  if (citiesCache) return citiesCache
  if (!citiesRequest) {
    citiesRequest = fetch('/api/shipping/opost/locations')
      .then(async response => {
        const data = await response.json()
        if (!response.ok || !data.ok || !Array.isArray(data.cities) || !data.cities.length) throw new Error('no city list')
        const loaded = data.cities as LocationOption[]
        citiesCache = loaded
        return loaded
      })
      .catch(error => { citiesRequest = null; throw error })
  }
  return citiesRequest
}

async function loadAreas(cityId: string) {
  const cached = areasCache.get(cityId)
  if (cached) return cached
  let request = areasRequests.get(cityId)
  if (!request) {
    request = fetch(`/api/shipping/opost/locations?cityId=${encodeURIComponent(cityId)}`)
      .then(async response => {
        const data = await response.json()
        if (!response.ok || !data.ok || !Array.isArray(data.areas)) throw new Error('no area list')
        areasCache.set(cityId, data.areas)
        return data.areas
      })
      .catch(error => { areasRequests.delete(cityId); throw error })
    areasRequests.set(cityId, request)
  }
  return request
}

type Props = {
  city: string
  area: string
  onCityChange: (value: string) => void
  onAreaChange: (value: string) => void
  cityId?: string
  onCityIdChange?: (value: string) => void
}

export function OpostLocationFields({ city, area, onCityChange, onAreaChange, cityId, onCityIdChange }: Props) {
  const [cities, setCities] = useState<LocationOption[]>([])
  const [areas, setAreas] = useState<LocationOption[]>([])
  const [loadingCities, setLoadingCities] = useState(true)
  const [loadingAreas, setLoadingAreas] = useState(false)
  const [failed, setFailed] = useState(false)
  const [manualCity, setManualCity] = useState(false)
  const [manualArea, setManualArea] = useState(false)
  const [selectedCityId, setSelectedCityId] = useState(cityId || '')

  useEffect(() => {
    let active = true
    loadCities()
      .then(data => {
        if (!active) return
        setCities(data)
        const existing = data.find((item: LocationOption) => item.name === city)
        if (existing) {
          setSelectedCityId(existing.id)
          onCityIdChange?.(existing.id)
        } else if (city) {
          setManualCity(true)
        }
      })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => { if (active) setLoadingCities(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selectedCityId || manualCity) { setAreas([]); return }
    let active = true
    setLoadingAreas(true)
    loadAreas(selectedCityId)
      .then(data => {
        if (!active) return
        setAreas(data)
        if (area && !data.some((item: LocationOption) => item.name === area)) {
          onAreaChange('')
        }
      })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => { if (active) setLoadingAreas(false) })
    return () => { active = false }
  }, [selectedCityId, manualCity])

  function chooseCity(value: string) {
    if (value === '__manual__') {
      setManualCity(true)
      setSelectedCityId('')
      onCityIdChange?.('')
      onCityChange('')
      onAreaChange('')
      return
    }
    const option = cities.find(item => item.id === value)
    if (!option) return
    setManualCity(false)
    setSelectedCityId(option.id)
    onCityIdChange?.(option.id)
    onCityChange(option.name)
    onAreaChange('')
    setManualArea(false)
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm">
        المدينة
        {manualCity || failed ? (
          <input required maxLength={80} value={city} onChange={e => { onCityChange(e.target.value); onAreaChange('') }} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]" placeholder="اكتبي المدينة"/>
        ) : (
          <LocationPicker
            title="اختيار المدينة"
            placeholder={loadingCities ? 'جارٍ تحميل المدن…' : 'اختاري المدينة'}
            value={cities.find(item => item.id === selectedCityId)?.name ?? ''}
            options={cities}
            onSelect={option => chooseCity(option.id)}
            onManual={() => chooseCity('__manual__')}
            manualLabel="المدينة غير موجودة — إدخال يدوي"
            icon="city"
            disabled={loadingCities}
            required
          />
        )}
      </label>
      <label className="block text-sm">
        المنطقة
        {manualArea || manualCity || failed ? (
          <input required maxLength={100} value={area} onChange={e => onAreaChange(e.target.value)} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]" placeholder="اكتبي المنطقة أو الحي"/>
        ) : (
          <LocationPicker
            title="اختيار المنطقة"
            placeholder={loadingAreas ? 'جارٍ تحميل المناطق…' : selectedCityId ? 'اختاري المنطقة' : 'اختاري المدينة أولاً'}
            value={area}
            options={areas}
            onSelect={option => { setManualArea(false); onAreaChange(option.name) }}
            onManual={() => { setManualArea(true); onAreaChange('') }}
            manualLabel="المنطقة غير موجودة — إدخال يدوي"
            icon="area"
            disabled={!selectedCityId || loadingAreas}
            required
          />
        )}
        {manualArea && !manualCity && !failed ? (
          <button type="button" onClick={() => { setManualArea(false); onAreaChange('') }} className="mt-1 text-xs text-[#e2bc7e] underline">اختيار حي من قائمة شركة التوصيل</button>
        ) : null}
        {!manualArea && !manualCity && !failed && areas.length > 0 ? (
          <span className="mt-1 block text-xs text-[#bca681]">القائمة محدثة من شركة التوصيل؛ اختاري الحي كما يظهر عندهم.</span>
        ) : null}
      </label>
      {failed ? <p className="sm:col-span-2 text-xs text-amber-200">تعذر جلب القائمة من شركة التوصيل؛ يمكنكِ إدخال العنوان يدوياً، وسيُراجع قبل إرسال الشحنة.</p> : null}
    </div>
  )
}
