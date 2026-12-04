import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Phone,
  Clock,
  Scissors,
  Pencil,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { fetchStaffById } from '../../api/staff.api'

const DAY_LABELS = {
  1: 'Poniedziałek',
  2: 'Wtorek',
  3: 'Środa',
  4: 'Czwartek',
  5: 'Piątek',
  6: 'Sobota',
  7: 'Niedziela',
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function AdminStaffDetailModal({ staffId, onClose, onEdit }) {
  const [reloadTick, setReloadTick] = useState(0)
  const [result, setResult] = useState({
    key: '',
    staff: null,
    error: '',
  })

  const requestKey = staffId ? `${staffId}|${reloadTick}` : ''

  useEffect(() => {
    if (!staffId) return

    const controller = new AbortController()
    fetchStaffById(staffId, { signal: controller.signal })
      .then((staff) => {
        setResult({
          key: requestKey,
          staff,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult({
            key: requestKey,
            staff: null,
            error: err.message || 'Nie udało się pobrać szczegółów pracownika.',
          })
        }
      })

    return () => controller.abort()
  }, [staffId, requestKey])

  const isLoading = Boolean(staffId) && result.key !== requestKey
  const error = result.key === requestKey ? result.error : ''
  const staff = result.key === requestKey ? result.staff : null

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
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE0D7] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  Profil Pracownika
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
                  {staff ? staff.name : `Pracownik #${staffId}`}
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

            <div className="mt-5">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-14 text-sm text-[#7A685F]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#A66E5D]" />
                  <span className="mt-2">Ładowanie szczegółów pracownika...</span>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/80 p-8 text-center">
                  <AlertCircle className="h-6 w-6 text-red-600" />
                  <p className="mt-2 text-sm font-medium text-red-800">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadTick((t) => t + 1)}
                    className="mt-4 cursor-pointer rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    Spróbuj ponownie
                  </button>
                </div>
              ) : staff ? (
                <div className="space-y-5">
                  {/* Profile Card */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-[#EAE0D7] bg-white p-5 sm:flex-row sm:items-center">
                    {staff.image ? (
                      <img
                        src={staff.image}
                        alt={staff.name}
                        className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-[#EAE0D7]"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F3E1D8] to-[#E7C6B9] font-display text-2xl font-bold text-[#2A221E]">
                        {getInitials(staff.name)}
                      </div>
                    )}

                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-2xl font-semibold text-[#2A221E]">
                          {staff.name}
                        </h4>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            staff.isActive
                              ? 'bg-[#E9F3EC] text-[#2F6B43]'
                              : 'bg-[#FBECEB] text-[#A23B35]'
                          }`}
                        >
                          {staff.isActive ? 'Aktywna' : 'Nieaktywna'}
                        </span>
                      </div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D5E57]">
                        <Phone className="h-3.5 w-3.5 text-[#C88F7D]" />
                        <span>{staff.phone}</span>
                      </p>
                      <p className="text-xs leading-relaxed text-[#62534C]">
                        {staff.bio || 'Brak opisu specjalizacji.'}
                      </p>
                    </div>
                  </div>

                  {/* Working Hours */}
                  <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                    <div className="flex items-center gap-1.5 border-b border-[#F0E7DF] pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Godziny Pracy</span>
                    </div>
                    {staff.workingHours.length === 0 ? (
                      <p className="py-3 text-xs text-[#8A776D]">
                        Brak przypisanego grafiku pracy.
                      </p>
                    ) : (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {staff.workingHours.map((wh) => (
                          <div
                            key={wh.id}
                            className="flex items-center justify-between rounded-xl bg-[#FAF7F4] px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-[#5F5049]">
                              {DAY_LABELS[wh.dayOfWeek] || `Dzień ${wh.dayOfWeek}`}
                            </span>
                            <span className="font-semibold text-[#2A221E]">
                              {wh.startTime} – {wh.endTime}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Assigned Services */}
                  <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                    <div className="flex items-center gap-1.5 border-b border-[#F0E7DF] pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                      <Scissors className="h-3.5 w-3.5" />
                      <span>Wykonywane Usługi ({staff.services.length})</span>
                    </div>
                    {staff.services.length === 0 ? (
                      <p className="py-3 text-xs text-[#8A776D]">
                        Brak przypisanych usług.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#F3ECE5]">
                        {staff.services.map((svc) => (
                          <li
                            key={svc.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#2A221E]">{svc.name}</p>
                              <p className="text-[#8A776D]">{svc.durationMinutes} min</p>
                            </div>
                            <div className="text-right">
                              <span className="font-display text-base font-semibold text-[#2A221E]">
                                {svc.effectivePrice} zł
                              </span>
                              {svc.customPrice !== null && (
                                <p className="text-[10px] text-[#A66E5D]">
                                  Cena indywidualna
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex justify-end gap-2 border-t border-[#EAE0D7] pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onEdit(staff)
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3E322C]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edytuj</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-5 py-2 text-xs font-semibold text-[#2A221E] hover:bg-[#F3ECE5]"
                    >
                      Zamknij
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
