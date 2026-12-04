import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Clock,
  Calendar,
  Phone,
  Mail,
  Sparkles,
  FileText,
  AlertCircle,
  Loader2,
  Check,
  CheckCircle2,
} from 'lucide-react'
import {
  fetchAppointmentById,
  fetchAppointmentServices,
} from '../../api/appointment.api'

const STATUS_BADGE = {
  pending: { label: 'Oczekująca', cls: 'bg-[#FDF3E3] text-[#9A6318]' },
  confirmed: { label: 'Potwierdzona', cls: 'bg-[#E9F3EC] text-[#2F6B43]' },
  in_progress: { label: 'W trakcie', cls: 'bg-[#E8F0FE] text-[#2B59A2]' },
  completed: { label: 'Zakończona', cls: 'bg-[#EFECE9] text-[#574B44]' },
  cancelled: { label: 'Anulowana', cls: 'bg-[#FBECEB] text-[#A23B35]' },
  no_show: { label: 'Nieobecność', cls: 'bg-[#F6E8EE] text-[#8E3B59]' },
}

export function AdminAppointmentDetailModal({
  appointmentId,
  onClose,
  onUpdateStatus,
  onCompleteBooking,
}) {
  const [reloadTick, setReloadTick] = useState(0)
  const [result, setResult] = useState({
    key: '',
    appointment: null,
    services: [],
    error: '',
  })

  const requestKey = appointmentId ? `${appointmentId}|${reloadTick}` : ''

  useEffect(() => {
    if (!appointmentId) return

    const controller = new AbortController()

    Promise.all([
      fetchAppointmentById(appointmentId, { signal: controller.signal }),
      fetchAppointmentServices(appointmentId, { signal: controller.signal }),
    ])
      .then(([appointment, services]) => {
        setResult({
          key: requestKey,
          appointment,
          services,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult({
            key: requestKey,
            appointment: null,
            services: [],
            error: err.message || 'Nie udało się pobrać szczegółów rezerwacji.',
          })
        }
      })

    return () => controller.abort()
  }, [appointmentId, requestKey])

  const isLoading = Boolean(appointmentId) && result.key !== requestKey
  const error = result.key === requestKey ? result.error : ''
  const appointment = result.key === requestKey ? result.appointment : null
  const services = result.key === requestKey ? result.services : []

  const totalDuration =
    services.reduce((sum, s) => sum + (s.durationAtBooking || 0), 0) ||
    appointment?.duration ||
    0

  const handleStatusChange = (nextStatus) => {
    if (!appointment) return
    if (nextStatus === 'completed') {
      onCompleteBooking(appointment.id)
    } else {
      onUpdateStatus(appointment.id, nextStatus)
    }
    setResult((prev) => ({
      ...prev,
      appointment: prev.appointment
        ? {
            ...prev.appointment,
            status: nextStatus,
            paymentStatus:
              nextStatus === 'completed' ? 'paid' : prev.appointment.paymentStatus,
          }
        : null,
    }))
  }

  return (
    <AnimatePresence>
      {appointmentId && (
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
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE0D7] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  Szczegóły Rezerwacji
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
                  APT-{appointmentId}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zamknij"
                className="cursor-pointer rounded-full p-1.5 text-[#6D5E57] transition-colors hover:bg-[#EFE6DD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="mt-5">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-14 text-sm text-[#7A685F]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#A66E5D]" />
                  <span className="mt-2">Ładowanie szczegółów rezerwacji...</span>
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
              ) : appointment ? (
                <div className="space-y-5">
                  {/* Status + Created At */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        (STATUS_BADGE[appointment.status] || STATUS_BADGE.pending).cls
                      }`}
                    >
                      {(STATUS_BADGE[appointment.status] || STATUS_BADGE.pending).label}
                    </span>
                    <span className="text-xs text-[#8A776D]">
                      Utworzono: {appointment.createdAt || '—'}
                    </span>
                  </div>

                  {/* Customer & Schedule Cards */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                        Dane Klientki
                      </p>
                      <p className="font-display mt-1.5 text-xl font-semibold text-[#2A221E]">
                        {appointment.clientName}
                      </p>
                      <div className="mt-2 space-y-1 text-xs text-[#6D5E57]">
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#C88F7D]" />
                          <span>{appointment.clientPhone}</span>
                        </p>
                        {appointment.clientEmail && (
                          <p className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-[#C88F7D]" />
                            <span>{appointment.clientEmail}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                        Termin i Stylistka
                      </p>
                      <div className="mt-2 space-y-1.5 text-xs text-[#5F5049]">
                        <p className="flex items-center gap-1.5 font-semibold text-[#2A221E]">
                          <Calendar className="h-3.5 w-3.5 text-[#C88F7D]" />
                          <span>{appointment.date}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                          <span>
                            {appointment.time}–{appointment.endTime} ({totalDuration} min)
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#C88F7D]" />
                          <span>
                            Stylistka:{' '}
                            <strong className="text-[#2A221E]">
                              {appointment.stylistName}
                            </strong>
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Services Detail List */}
                  <div className="rounded-2xl border border-[#EAE0D7] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#F0E7DF] pb-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                        Wybrane Usługi ({services.length})
                      </p>
                      <span className="text-xs text-[#8A776D]">
                        Łączny czas: {totalDuration} min
                      </span>
                    </div>

                    {services.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#8A776D]">
                        Brak przypisanych usług.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#F3ECE5]">
                        {services.map((svc) => (
                          <li
                            key={svc.id}
                            className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex items-center gap-3">
                              {svc.serviceImage && (
                                <img
                                  src={svc.serviceImage}
                                  alt={svc.serviceName}
                                  className="h-11 w-11 rounded-xl object-cover"
                                />
                              )}
                              <div>
                                <p className="text-sm font-semibold text-[#2A221E]">
                                  {svc.serviceName}
                                </p>
                                <p className="text-xs text-[#8A776D]">
                                  Czas trwania: {svc.durationAtBooking} min
                                </p>
                              </div>
                            </div>
                            <span className="font-display shrink-0 text-lg font-semibold text-[#2A221E]">
                              {svc.priceAtBooking} zł
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-2 flex items-center justify-between border-t border-[#EAE0D7] pt-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#6D5E57]">
                        Razem ({appointment.paymentStatus === 'paid' ? 'Opłacona' : 'Płatność w salonie'})
                      </span>
                      <span className="font-display text-2xl font-bold text-[#2A221E]">
                        {appointment.totalPrice} zł
                      </span>
                    </div>
                  </div>

                  {/* Notes & Cancel Reason */}
                  {(appointment.notes || appointment.cancelReason) && (
                    <div className="space-y-2">
                      {appointment.notes && (
                        <div className="flex items-start gap-2 rounded-2xl border border-[#EAE0D7] bg-white px-4 py-3 text-xs text-[#5F5049]">
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#C88F7D]" />
                          <div>
                            <span className="font-semibold text-[#2A221E]">Notatka: </span>
                            {appointment.notes}
                          </div>
                        </div>
                      )}
                      {appointment.cancelReason && (
                        <div className="flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-4 py-3 text-xs text-[#A23B35]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <div>
                            <span className="font-semibold">Powód anulowania / nieobecności: </span>
                            {appointment.cancelReason}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D7] pt-4">
                    <div className="flex flex-wrap gap-2">
                      {appointment.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange('confirmed')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2A221E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3E322C]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Potwierdź
                        </button>
                      )}
                      {(appointment.status === 'pending' ||
                        appointment.status === 'confirmed') && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange('completed')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2F6B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#255535]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Zakończ
                        </button>
                      )}
                      {appointment.status !== 'cancelled' &&
                        appointment.status !== 'completed' &&
                        appointment.status !== 'no_show' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange('cancelled')}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E9D4D2] bg-white px-3.5 py-2 text-xs font-medium text-[#A23B35] hover:bg-[#FBECEB]"
                          >
                            <X className="h-3.5 w-3.5" />
                            Anuluj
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
