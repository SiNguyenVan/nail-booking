import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Users,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { fetchServiceById, updateServiceStaffApi } from '../../api/catalog.api'
import { fetchStaffList } from '../../api/staff.api'

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function AdminServiceStaffModal({ service, onClose, onSaved }) {
  const serviceId = service?.id || null

  const [loadState, setLoadState] = useState({ key: '', error: '' })
  const [allStaff, setAllStaff] = useState([])
  const [selectedStaff, setSelectedStaff] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  const requestKey = serviceId ? String(serviceId) : ''

  useEffect(() => {
    if (!serviceId) return

    const controller = new AbortController()

    Promise.all([
      fetchServiceById(serviceId, { signal: controller.signal }),
      fetchStaffList({ page: 1, limit: 100 }, { signal: controller.signal }),
    ])
      .then(([svcDetail, staffRes]) => {
        setAllStaff(staffRes?.data || [])
        const assignedMap = {}
        for (const st of svcDetail?.staff || []) {
          assignedMap[st.id] = {
            selected: true,
            customPricePln:
              st.customPrice !== null && st.customPrice !== undefined
                ? String(st.customPrice)
                : '',
          }
        }
        setSelectedStaff(assignedMap)
        setSaveError('')
        setSaveSuccess('')
        setLoadState({ key: requestKey, error: '' })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setLoadState({
            key: requestKey,
            error: err.message || 'Nie udało się załadować listy stylistek.',
          })
        }
      })

    return () => controller.abort()
  }, [serviceId, requestKey])

  const isLoading = Boolean(serviceId) && loadState.key !== requestKey
  const loadError = loadState.key === requestKey ? loadState.error : ''

  const assignedCount = useMemo(
    () => Object.values(selectedStaff).filter((v) => v?.selected).length,
    [selectedStaff]
  )

  const handleToggleStaff = (staffId) => {
    setSaveError('')
    setSaveSuccess('')
    setSelectedStaff((prev) => {
      const current = prev[staffId]
      if (current?.selected) {
        return { ...prev, [staffId]: { ...current, selected: false } }
      }
      return {
        ...prev,
        [staffId]: {
          selected: true,
          customPricePln: current?.customPricePln || '',
        },
      }
    })
  }

  const handleCustomPriceChange = (staffId, value) => {
    setSaveError('')
    setSaveSuccess('')
    setSelectedStaff((prev) => ({
      ...prev,
      [staffId]: {
        selected: true,
        customPricePln: value,
      },
    }))
  }

  const handleSave = async () => {
    setSaveError('')
    setSaveSuccess('')

    const payload = []
    for (const [idStr, entry] of Object.entries(selectedStaff)) {
      if (!entry?.selected) continue
      const staffId = Number(idStr)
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
        staff_id: staffId,
        custom_price: customPrice,
      })
    }

    setIsSaving(true)
    try {
      await updateServiceStaffApi(serviceId, payload)
      setSaveSuccess('Zapisano przypisane stylistki.')
      onSaved?.()
    } catch (err) {
      setSaveError(err.message || 'Nie udało się zapisać przypisań.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {serviceId && (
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
            className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE0D7] px-6 py-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  <Users className="h-3.5 w-3.5" />
                  Przypisz Stylistki ({assignedCount})
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
                  {service?.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#7A685F]">
                  Cena domyślna: <strong>{service?.price} zł</strong> · {service?.duration} min
                </p>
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

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-[#7A685F]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#A66E5D]" />
                  <span className="mt-2">Ładowanie stylistek...</span>
                </div>
              ) : loadError ? (
                <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loadError}</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {saveError && (
                    <div className="flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                  )}

                  {saveSuccess && (
                    <div className="flex items-center gap-2 rounded-2xl border border-[#C6E2CE] bg-[#E9F3EC] px-3.5 py-2.5 text-xs font-medium text-[#2F6B43]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{saveSuccess}</span>
                    </div>
                  )}

                  {allStaff.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#8A776D]">
                      Brak dostępnych pracowników.
                    </p>
                  ) : (
                    allStaff.map((st) => {
                      const entry = selectedStaff[st.id]
                      const isChecked = Boolean(entry?.selected)
                      return (
                        <div
                          key={st.id}
                          className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center ${
                            isChecked
                              ? 'border-[#A66E5D] bg-white shadow-2xs'
                              : 'border-[#EAE0D7] bg-white/70'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleStaff(st.id)}
                            className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                isChecked
                                  ? 'border-[#A66E5D] bg-[#A66E5D] text-white'
                                  : 'border-[#D5C3B6] bg-white'
                              }`}
                            >
                              {isChecked && <Check className="h-3.5 w-3.5" />}
                            </span>

                            {st.image ? (
                              <img
                                src={st.image}
                                alt={st.name}
                                className="h-10 w-10 shrink-0 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E1D8] text-xs font-bold text-[#2A221E]">
                                {getInitials(st.name)}
                              </div>
                            )}

                            <div>
                              <p className="text-sm font-semibold text-[#2A221E]">
                                {st.name}
                              </p>
                              <p className="text-[11px] text-[#8A776D]">
                                {st.phone}
                                {!st.isActive && ' · Nieaktywna'}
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
                                  handleCustomPriceChange(st.id, e.target.value)
                                }
                                placeholder={String(service?.price || '')}
                                className="w-24 rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-2.5 py-1.5 text-xs font-semibold text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>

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
                onClick={handleSave}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Zapisz przypisania</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
