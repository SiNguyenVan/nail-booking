import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Clock,
  Check,
  Plus,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { fetchServiceById } from '../api/catalog.api'

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function ServiceDetailModal({
  serviceId,
  isSelected = false,
  onClose,
  onToggleService,
  onQuickBookService,
}) {
  const [reloadTick, setReloadTick] = useState(0)
  const [result, setResult] = useState({
    key: '',
    service: null,
    error: '',
  })

  const requestKey = serviceId ? `${serviceId}|${reloadTick}` : ''

  useEffect(() => {
    if (!serviceId) return

    const controller = new AbortController()
    fetchServiceById(serviceId, { signal: controller.signal })
      .then((service) => {
        setResult({
          key: requestKey,
          service,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult({
            key: requestKey,
            service: null,
            error: err.message || 'Nie udało się pobrać szczegółów usługi.',
          })
        }
      })

    return () => controller.abort()
  }, [serviceId, requestKey])

  const isLoading = Boolean(serviceId) && result.key !== requestKey
  const error = result.key === requestKey ? result.error : ''
  const service = result.key === requestKey ? result.service : null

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
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE0D7] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  Szczegóły Usługi
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
                  {service ? service.name : `Usługa #${serviceId}`}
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
                  <span className="mt-2">Ładowanie szczegółów usługi...</span>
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
              ) : service ? (
                <div className="space-y-5">
                  {service.image && (
                    <div className="overflow-hidden rounded-2xl border border-[#EAE0D7] bg-white">
                      <img
                        src={service.image}
                        alt={service.name}
                        className="h-56 w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE0D7] bg-white p-4">
                    <div className="space-y-1">
                      {service.categoryName && (
                        <span className="inline-block rounded-full bg-[#F5E7DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#945C4B]">
                          {service.categoryName}
                        </span>
                      )}
                      <p className="inline-flex items-center gap-1.5 pl-1 text-xs font-medium text-[#7A685F]">
                        <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                        <span>Czas trwania: {service.duration} min</span>
                      </p>
                    </div>
                    <span className="font-display text-3xl font-bold text-[#2A221E]">
                      {service.price} zł
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                      Opis zabiegu
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#5F5049]">
                      {service.description || 'Brak dodatkowego opisu dla tej usługi.'}
                    </p>
                  </div>

                  {service.staff?.length > 0 && (
                    <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                      <div className="flex items-center gap-1.5 border-b border-[#F0E7DF] pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Stylistki wykonujące zabieg ({service.staff.length})</span>
                      </div>
                      <ul className="divide-y divide-[#F3ECE5]">
                        {service.staff.map((st) => (
                          <li
                            key={st.id}
                            className="flex items-center justify-between gap-3 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              {st.image ? (
                                <img
                                  src={st.image}
                                  alt={st.name}
                                  className="h-9 w-9 rounded-xl object-cover"
                                />
                              ) : (
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3E1D8] text-xs font-bold text-[#2A221E]">
                                  {getInitials(st.name)}
                                </div>
                              )}
                              <span className="text-xs font-semibold text-[#2A221E]">
                                {st.name}
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-[#5F5049]">
                              {st.effectivePrice} zł
                              {st.customPrice !== null && (
                                <span className="ml-1 text-[10px] text-[#A66E5D]">
                                  (indyw.)
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D7] pt-4">
                    <div className="flex flex-wrap gap-2">
                      {onToggleService && (
                        <button
                          type="button"
                          onClick={() => onToggleService(service.id)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                            isSelected
                              ? 'bg-[#A66E5D] text-white'
                              : 'border border-[#D9C7BA] bg-white text-[#2A221E] hover:bg-[#F3ECE5]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Dodano
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              Wybierz
                            </>
                          )}
                        </button>
                      )}
                      {onQuickBookService && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onQuickBookService(service)
                          }}
                          className="cursor-pointer rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-[#FAF7F4] hover:bg-[#3E322C]"
                        >
                          Rezerwuj
                        </button>
                      )}
                    </div>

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
