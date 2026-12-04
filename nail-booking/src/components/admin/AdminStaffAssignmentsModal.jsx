import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Clock,
  Scissors,
  Check,
  Search,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import {
  fetchStaffById,
  updateStaffWorkingHoursApi,
  updateStaffServicesApi,
} from '../../api/staff.api'
import { fetchServices } from '../../api/catalog.api'

const WEEKDAYS = [
  { dayOfWeek: 1, label: 'Poniedziałek' },
  { dayOfWeek: 2, label: 'Wtorek' },
  { dayOfWeek: 3, label: 'Środa' },
  { dayOfWeek: 4, label: 'Czwartek' },
  { dayOfWeek: 5, label: 'Piątek' },
  { dayOfWeek: 6, label: 'Sobota' },
  { dayOfWeek: 7, label: 'Niedziela' },
]

function buildInitialSchedule(workingHours = []) {
  const byDay = new Map()
  for (const wh of workingHours) {
    if (!byDay.has(wh.dayOfWeek)) {
      byDay.set(wh.dayOfWeek, wh)
    }
  }
  return WEEKDAYS.map(({ dayOfWeek, label }) => {
    const existing = byDay.get(dayOfWeek)
    return {
      dayOfWeek,
      label,
      enabled: Boolean(existing),
      startTime: existing?.startTime || '09:00',
      endTime: existing?.endTime || '18:00',
    }
  })
}

export function AdminStaffAssignmentsModal({ staff, onClose, onSaved }) {
  const staffId = staff?.id || null
  const [activeTab, setActiveTab] = useState('hours')
  const [serviceSearch, setServiceSearch] = useState('')

  const [loadState, setLoadState] = useState({
    key: '',
    error: '',
  })
  const [schedule, setSchedule] = useState(() => buildInitialSchedule([]))
  const [allServices, setAllServices] = useState([])
  const [selectedServices, setSelectedServices] = useState({})

  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  const requestKey = staffId ? String(staffId) : ''

  useEffect(() => {
    if (!staffId) return

    const controller = new AbortController()

    Promise.all([
      fetchStaffById(staffId, { signal: controller.signal }),
      fetchServices({ page: 1, limit: 100 }, { signal: controller.signal }),
    ])
      .then(([staffDetail, servicesRes]) => {
        setSchedule(buildInitialSchedule(staffDetail?.workingHours || []))
        setAllServices(servicesRes?.data || [])

        const assignedMap = {}
        for (const svc of staffDetail?.services || []) {
          assignedMap[svc.id] = {
            selected: true,
            customPricePln:
              svc.customPrice !== null && svc.customPrice !== undefined
                ? String(svc.customPrice)
                : '',
          }
        }
        setSelectedServices(assignedMap)
        setSaveError('')
        setSaveSuccess('')
        setLoadState({ key: requestKey, error: '' })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setLoadState({
            key: requestKey,
            error: err.message || 'Nie udało się załadować danych przypisania.',
          })
        }
      })

    return () => controller.abort()
  }, [staffId, requestKey])

  const isLoading = Boolean(staffId) && loadState.key !== requestKey
  const loadError = loadState.key === requestKey ? loadState.error : ''

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase()
    if (!q) return allServices
    return allServices.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.categoryName || '').toLowerCase().includes(q)
    )
  }, [allServices, serviceSearch])

  const assignedCount = useMemo(
    () => Object.values(selectedServices).filter((v) => v?.selected).length,
    [selectedServices]
  )

  const handleToggleDay = (dayOfWeek) => {
    setSaveError('')
    setSaveSuccess('')
    setSchedule((prev) =>
      prev.map((d) =>
        d.dayOfWeek === dayOfWeek ? { ...d, enabled: !d.enabled } : d
      )
    )
  }

  const handleTimeChange = (dayOfWeek, field, value) => {
    setSaveError('')
    setSaveSuccess('')
    setSchedule((prev) =>
      prev.map((d) =>
        d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d
      )
    )
  }

  const applyWeekdayPreset = () => {
    setSaveError('')
    setSaveSuccess('')
    setSchedule((prev) =>
      prev.map((d) => ({
        ...d,
        enabled: d.dayOfWeek >= 1 && d.dayOfWeek <= 5,
        startTime: '09:00',
        endTime: '18:00',
      }))
    )
  }

  const handleToggleService = (serviceId) => {
    setSaveError('')
    setSaveSuccess('')
    setSelectedServices((prev) => {
      const current = prev[serviceId]
      if (current?.selected) {
        return {
          ...prev,
          [serviceId]: { ...current, selected: false },
        }
      }
      return {
        ...prev,
        [serviceId]: {
          selected: true,
          customPricePln: current?.customPricePln || '',
        },
      }
    })
  }

  const handleCustomPriceChange = (serviceId, value) => {
    setSaveError('')
    setSaveSuccess('')
    setSelectedServices((prev) => ({
      ...prev,
      [serviceId]: {
        selected: true,
        customPricePln: value,
      },
    }))
  }

  const handleSaveWorkingHours = async () => {
    setSaveError('')
    setSaveSuccess('')

    const activeDays = schedule.filter((d) => d.enabled)
    for (const day of activeDays) {
      if (!day.startTime || !day.endTime || day.endTime <= day.startTime) {
        setSaveError(
          `Nieprawidłowe godziny w dniu ${day.label}: godzina zakończenia musi być późniejsza niż rozpoczęcia.`
        )
        return
      }
    }

    setIsSaving(true)
    try {
      await updateStaffWorkingHoursApi(
        staffId,
        activeDays.map((d) => ({
          day_of_week: d.dayOfWeek,
          start_time: d.startTime,
          end_time: d.endTime,
        }))
      )
      setSaveSuccess('Zapisano godziny pracy.')
      onSaved?.()
    } catch (err) {
      setSaveError(err.message || 'Nie udało się zapisać godzin pracy.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveServices = async () => {
    setSaveError('')
    setSaveSuccess('')

    const payload = []
    for (const [idStr, entry] of Object.entries(selectedServices)) {
      if (!entry?.selected) continue
      const serviceId = Number(idStr)
      const trimmed = String(entry.customPricePln || '').trim()
      let customPrice = null
      if (trimmed !== '') {
        const pln = Number(trimmed)
        if (!Number.isFinite(pln) || pln <= 0 || pln > 10000) {
          setSaveError('Cena indywidualna musi być liczbą z zakresu 0.01 – 10000 zł.')
          return
        }
        customPrice = Math.round(pln * 100)
      }
      payload.push({
        service_id: serviceId,
        custom_price: customPrice,
      })
    }

    setIsSaving(true)
    try {
      await updateStaffServicesApi(staffId, payload)
      setSaveSuccess('Zapisano przypisane usługi.')
      onSaved?.()
    } catch (err) {
      setSaveError(err.message || 'Nie udało się zapisać przypisanych usług.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {staffId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2A221E]/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE0D7] px-6 py-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  Grafik i Zakres Usług
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
                  {staff?.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zamknij"
                className="cursor-pointer rounded-full p-1.5 text-[#6D5E57] hover:bg-[#EFE6DD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-[#EAE0D7] bg-white/70 px-6 py-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('hours')
                  setSaveError('')
                  setSaveSuccess('')
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  activeTab === 'hours'
                    ? 'bg-[#2A221E] text-white'
                    : 'bg-[#FAF7F4] text-[#6D5E57] hover:bg-[#EFE6DD]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Godziny pracy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('services')
                  setSaveError('')
                  setSaveSuccess('')
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  activeTab === 'services'
                    ? 'bg-[#2A221E] text-white'
                    : 'bg-[#FAF7F4] text-[#6D5E57] hover:bg-[#EFE6DD]'
                }`}
              >
                <Scissors className="h-3.5 w-3.5" />
                <span>Przypisane usługi ({assignedCount})</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-14 text-sm text-[#7A685F]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#A66E5D]" />
                  <span className="mt-2">Ładowanie danych...</span>
                </div>
              ) : loadError ? (
                <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loadError}</span>
                </div>
              ) : (
                <>
                  {saveError && (
                    <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                  )}

                  {saveSuccess && (
                    <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#C6E2CE] bg-[#E9F3EC] px-3.5 py-2.5 text-xs font-medium text-[#2F6B43]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{saveSuccess}</span>
                    </div>
                  )}

                  {activeTab === 'hours' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-[#6D5E57]">
                          Zaznacz dni pracy i ustaw godziny dla każdego dnia tygodnia.
                        </p>
                        <button
                          type="button"
                          onClick={applyWeekdayPreset}
                          className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-3 py-1 text-[11px] font-semibold text-[#5F5049] hover:border-[#A66E5D]"
                        >
                          Pn–Pt 09:00–18:00
                        </button>
                      </div>

                      <div className="space-y-2">
                        {schedule.map((day) => (
                          <div
                            key={day.dayOfWeek}
                            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                              day.enabled
                                ? 'border-[#EAE0D7] bg-white'
                                : 'border-[#EFE6DD] bg-[#FAF7F4]/60 opacity-70'
                            }`}
                          >
                            <label className="flex min-w-[140px] cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={day.enabled}
                                onChange={() => handleToggleDay(day.dayOfWeek)}
                                className="h-4 w-4 accent-[#A66E5D]"
                              />
                              <span className="text-sm font-semibold text-[#2A221E]">
                                {day.label}
                              </span>
                            </label>

                            {day.enabled ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="time"
                                  value={day.startTime}
                                  onChange={(e) =>
                                    handleTimeChange(
                                      day.dayOfWeek,
                                      'startTime',
                                      e.target.value
                                    )
                                  }
                                  className="rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-2.5 py-1.5 text-xs font-semibold text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                                />
                                <span className="text-xs text-[#8A776D]">–</span>
                                <input
                                  type="time"
                                  value={day.endTime}
                                  onChange={(e) =>
                                    handleTimeChange(
                                      day.dayOfWeek,
                                      'endTime',
                                      e.target.value
                                    )
                                  }
                                  className="rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-2.5 py-1.5 text-xs font-semibold text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                                />
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-[#9A877D]">
                                Dzień wolny
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
                        <input
                          type="text"
                          value={serviceSearch}
                          onChange={(e) => setServiceSearch(e.target.value)}
                          placeholder="Szukaj usługi lub kategorii..."
                          className="w-full rounded-full border border-[#E2D4C9] bg-white py-2 pl-9 pr-4 text-xs text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        {filteredServices.map((svc) => {
                          const entry = selectedServices[svc.id]
                          const isChecked = Boolean(entry?.selected)
                          return (
                            <div
                              key={svc.id}
                              className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center ${
                                isChecked
                                  ? 'border-[#A66E5D] bg-white shadow-2xs'
                                  : 'border-[#EAE0D7] bg-white/70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleService(svc.id)}
                                className="flex flex-1 cursor-pointer items-start gap-3 text-left"
                              >
                                <span
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                    isChecked
                                      ? 'border-[#A66E5D] bg-[#A66E5D] text-white'
                                      : 'border-[#D5C3B6] bg-white'
                                  }`}
                                >
                                  {isChecked && <Check className="h-3.5 w-3.5" />}
                                </span>
                                <div>
                                  <p className="text-sm font-semibold text-[#2A221E]">
                                    {svc.name}
                                  </p>
                                  <p className="text-[11px] text-[#8A776D]">
                                    {svc.categoryName ? `${svc.categoryName} · ` : ''}
                                    Domyślnie: {svc.price} zł · {svc.duration} min
                                  </p>
                                </div>
                              </button>

                              {isChecked && (
                                <div className="flex items-center gap-1.5 pl-8 sm:pl-0">
                                  <label className="text-[11px] text-[#7A685F]">
                                    Cena indyw. (zł):
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={entry?.customPricePln || ''}
                                    onChange={(e) =>
                                      handleCustomPriceChange(svc.id, e.target.value)
                                    }
                                    placeholder={String(svc.price)}
                                    className="w-24 rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-2.5 py-1.5 text-xs font-semibold text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                                  />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 border-t border-[#EAE0D7] bg-white/70 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-5 py-2 text-xs font-semibold text-[#2A221E] hover:bg-[#F3ECE5]"
              >
                Zamknij
              </button>
              <button
                type="button"
                disabled={isLoading || isSaving}
                onClick={
                  activeTab === 'hours' ? handleSaveWorkingHours : handleSaveServices
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {activeTab === 'hours'
                    ? 'Zapisz godziny pracy'
                    : 'Zapisz przypisane usługi'}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
