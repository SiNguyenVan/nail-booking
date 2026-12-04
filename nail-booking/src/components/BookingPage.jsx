import { useState, useMemo, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  ArrowLeft,
  Check,
  Calendar,
  Clock,
  Sparkles,
  MapPin,
  User,
  X,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { salonInfo } from '../seed'
import { fetchAllServices } from '../api/catalog.api'
import { fetchAllStaff } from '../api/staff.api'
import { createAppointmentApi } from '../api/appointment.api'
import { appointmentSchema } from '../schemas'

const TIME_SLOTS = [
  '08:30',
  '10:00',
  '11:30',
  '13:00',
  '14:30',
  '16:00',
  '17:30',
  '19:00',
  '20:00',
]

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function buildUpcomingDays() {
  const days = []
  const weekdayFormatter = new Intl.DateTimeFormat('pl-PL', { weekday: 'short' })
  const dayMonthFormatter = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
  })
  const base = new Date()
  for (let i = 0; i < 10; i++) {
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    days.push({
      iso: d.toISOString().split('T')[0],
      weekday: i === 0 ? 'Dziś' : i === 1 ? 'Jutro' : weekdayFormatter.format(d),
      label: dayMonthFormatter.format(d),
    })
  }
  return days
}

export function BookingPage({
  selectedServiceIds,
  onToggleService,
  initialStylistId,
  onBookingCreated,
  onResetAfterBooking,
  onNavigate,
}) {
  const upcomingDays = useMemo(() => buildUpcomingDays(), [])

  const [reloadTick, setReloadTick] = useState(0)
  const [catalogState, setCatalogState] = useState({
    key: '',
    services: [],
    stylists: [],
    error: '',
  })

  // Map: { [serviceId]: staffId[] } — supports multiple stylists per service, independent across services
  const [serviceStylistMap, setServiceStylistMap] = useState({})
  const [missingStylistError, setMissingStylistError] = useState('')
  const [selectedDate, setSelectedDate] = useState(upcomingDays[0].iso)
  const [selectedTime, setSelectedTime] = useState('14:30')
  const [submitError, setSubmitError] = useState('')
  const [confirmedBooking, setConfirmedBooking] = useState(null)

  const initialStaffNum = useMemo(() => {
    const num = Number(initialStylistId)
    return Number.isInteger(num) && num >= 1 ? num : null
  }, [initialStylistId])

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      staff_ids: [],
      service_ids: selectedServiceIds.filter((id) => Number.isInteger(Number(id))),
      customer_name: '',
      customer_phone: '+48',
      customer_email: '',
      note: '',
    },
  })

  const requestKey = String(reloadTick)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      fetchAllServices({ signal: controller.signal }),
      fetchAllStaff({ signal: controller.signal }),
    ])
      .then(([allServices, allStaff]) => {
        setCatalogState({
          key: requestKey,
          services: allServices,
          stylists: allStaff,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setCatalogState({
            key: requestKey,
            services: [],
            stylists: [],
            error: err.message || 'Nie udało się załadować usług i stylistek.',
          })
        }
      })

    return () => controller.abort()
  }, [requestKey])

  const isCatalogLoading = catalogState.key !== requestKey
  const catalogError = catalogState.key === requestKey ? catalogState.error : ''
  const services = catalogState.services
  const stylists = catalogState.stylists

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  )

  // Map each selected service to the list of stylists who can perform it
  const stylistsByService = useMemo(() => {
    const map = {}
    for (const svc of selectedServices) {
      map[svc.id] = stylists.filter((st) => st.serviceIds.includes(svc.id))
    }
    return map
  }, [selectedServices, stylists])

  // Effective stylist IDs array per selected service
  const effectiveServiceStylistMap = useMemo(() => {
    const next = {}
    for (const svc of selectedServices) {
      const eligibleIds = new Set((stylistsByService[svc.id] || []).map((st) => st.id))
      const pickedList = serviceStylistMap[svc.id]
      if (Array.isArray(pickedList)) {
        next[svc.id] = pickedList.filter((id) => eligibleIds.has(id))
      } else if (initialStaffNum && eligibleIds.has(initialStaffNum)) {
        next[svc.id] = [initialStaffNum]
      } else {
        next[svc.id] = []
      }
    }
    return next
  }, [selectedServices, stylistsByService, serviceStylistMap, initialStaffNum])

  const stylistById = useMemo(() => {
    const map = new Map()
    for (const st of stylists) {
      map.set(st.id, st)
    }
    return map
  }, [stylists])

  // Unique staff_ids derived from all selected services
  const effectiveStaffIds = useMemo(() => {
    const ids = Object.values(effectiveServiceStylistMap).flat().filter(Boolean)
    return Array.from(new Set(ids))
  }, [effectiveServiceStylistMap])

  const chosenStylists = useMemo(
    () => effectiveStaffIds.map((id) => stylistById.get(id)).filter(Boolean),
    [effectiveStaffIds, stylistById]
  )

  // Keep react-hook-form synced with selected service_ids & staff_ids
  useEffect(() => {
    setValue(
      'service_ids',
      selectedServices.map((s) => s.id),
      { shouldValidate: false }
    )
  }, [selectedServices, setValue])

  useEffect(() => {
    setValue('staff_ids', effectiveStaffIds, { shouldValidate: false })
  }, [effectiveStaffIds, setValue])

  const handleToggleStylistForService = (serviceId, staffId) => {
    setSubmitError('')
    setMissingStylistError('')
    setServiceStylistMap((prev) => {
      const current = Array.isArray(prev[serviceId])
        ? prev[serviceId]
        : effectiveServiceStylistMap[serviceId] || []
      const nextList = current.includes(staffId)
        ? current.filter((id) => id !== staffId)
        : [...current, staffId]
      return {
        ...prev,
        [serviceId]: nextList,
      }
    })
  }

  const { totalPrice, totalDuration } = useMemo(() => {
    const price = selectedServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0)
    const duration = selectedServices.reduce(
      (sum, s) => sum + (Number(s.duration) || 0),
      0
    )
    return {
      totalPrice: Number(price.toFixed(2)),
      totalDuration: duration,
    }
  }, [selectedServices])

  const onSubmit = async (values) => {
    setSubmitError('')
    setMissingStylistError('')

    const unassigned = selectedServices.filter(
      (svc) => (effectiveServiceStylistMap[svc.id] || []).length === 0
    )
    if (unassigned.length > 0) {
      setMissingStylistError(
        `Wybierz stylistkę dla każdej wybranej usługi (brak: ${unassigned
          .map((s) => s.name)
          .join(', ')}).`
      )
      return
    }

    try {
      const created = await createAppointmentApi({
        staff_ids: values.staff_ids,
        service_ids: values.service_ids,
        customer_name: values.customer_name,
        customer_phone: values.customer_phone,
        customer_email: values.customer_email,
        date: selectedDate,
        time: selectedTime,
        note: values.note || null,
      })

      const confirmationData = {
        ...created,
        stylistName:
          chosenStylists.map((s) => s.name).join(', ') || created.stylistName,
      }

      onBookingCreated?.(confirmationData)
      setConfirmedBooking(confirmationData)

      const colors = ['#E7C6B9', '#C88F7D', '#C6A26B', '#FAF7F4', '#2A221E']
      confetti({ particleCount: 85, spread: 70, origin: { y: 0.6 }, colors })
      setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.15, y: 0.65 },
          colors,
        })
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.85, y: 0.65 },
          colors,
        })
      }, 220)
    } catch (err) {
      setSubmitError(
        err.message || 'Nie udało się utworzyć rezerwacji. Spróbuj ponownie.'
      )
    }
  }

  if (confirmedBooking) {
    return (
      <section className="min-h-[80vh] bg-[#FAF7F4] py-16">
        <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-[2rem] border border-[#EAE0D7] bg-white p-8 shadow-xl sm:p-10"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF3EC] text-[#476342]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
              Kod rezerwacji: {confirmedBooking.id}
            </p>
            <h1 className="font-display mt-2 text-3xl font-semibold text-[#2A221E] sm:text-4xl">
              Rezerwacja potwierdzona, {confirmedBooking.clientName}!
            </h1>
            <p className="mt-2 text-sm text-[#6D5E57]">
              Skontaktujemy się telefonicznie pod numerem{' '}
              <strong translate="no" className="text-[#2A221E]">
                {confirmedBooking.clientPhone}
              </strong>
              , aby potwierdzić Twoją rezerwację.
            </p>

            <div className="mt-6 space-y-2.5 rounded-2xl border border-[#EAE0D7] bg-[#FAF7F4] p-5 text-left text-sm">
              <div className="flex items-center gap-2 text-[#2A221E]">
                <Calendar className="h-4 w-4 text-[#A66E5D]" />
                <span>
                  {confirmedBooking.date} · godz. {confirmedBooking.time} (
                  {confirmedBooking.duration} min)
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#2A221E]">
                <MapPin className="h-4 w-4 text-[#A66E5D]" />
                <span>{salonInfo.address}</span>
              </div>
              <div className="flex items-center gap-2 text-[#2A221E]">
                <User className="h-4 w-4 text-[#A66E5D]" />
                <span>{confirmedBooking.stylistName}</span>
              </div>
              <div className="border-t border-[#E8DDD4] pt-2.5 text-xs text-[#6D5E57]">
                {confirmedBooking.serviceNames.join(' + ')}
              </div>
              <div className="flex items-center justify-between border-t border-[#E8DDD4] pt-3 font-semibold text-[#2A221E]">
                <span>Łączna kwota</span>
                <span translate="no" className="font-display text-2xl">
                  {confirmedBooking.totalPrice} zł
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null)
                  setServiceStylistMap({})
                  onResetAfterBooking()
                  onNavigate('/')
                }}
                className="cursor-pointer rounded-full bg-[#2A221E] px-6 py-3 text-sm font-semibold text-[#FAF7F4] hover:bg-[#3E322C]"
              >
                Wróć na stronę główną
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null)
                  setServiceStylistMap({})
                  onResetAfterBooking()
                  onNavigate('/uslugi')
                }}
                className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-6 py-3 text-sm font-semibold text-[#2A221E] hover:bg-[#F3ECE5]"
              >
                Przeglądaj cennik
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-[85vh] bg-gradient-to-b from-[#F6EFE8] via-[#FAF7F4] to-[#FAF7F4] py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#7A685F] transition-colors hover:text-[#2A221E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Powrót na stronę główną</span>
        </button>

        <div className="mt-5 border-b border-[#EAE0D7] pb-7">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
            <Sparkles className="h-3.5 w-3.5" />
            Ordeno Nail · Nail &amp; Salon Warszawa
          </span>
          <h1 className="font-display mt-2.5 text-4xl font-semibold text-[#2A221E] sm:text-5xl">
            Zarezerwuj wizytę w salonie
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6D5E57] sm:text-base">
            Wybierz zabiegi, dopasuj stylistkę osobno do każdej usługi oraz wybierz
            dogodny termin przy ul. Mokotowskiej 48.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-8 grid items-start gap-8 lg:grid-cols-12"
        >
          {/* Left Column: Booking Form */}
          <div className="space-y-6 lg:col-span-8">
            {/* 1. Services Selection + Independent Per-Service Stylist Assignment */}
            <div className="rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#2A221E]">
                  1. Wybierz usługi *
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/uslugi')}
                  className="cursor-pointer text-xs font-semibold text-[#A66E5D] underline underline-offset-4 hover:text-[#2A221E]"
                >
                  Zobacz opisy w pełnym cenniku
                </button>
              </div>

              {isCatalogLoading ? (
                <div className="mt-4 flex items-center justify-center gap-2 py-8 text-xs text-[#7A685F]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#A66E5D]" />
                  <span>Ładowanie listy usług...</span>
                </div>
              ) : catalogError ? (
                <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-800">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {catalogError}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReloadTick((t) => t + 1)}
                    className="cursor-pointer rounded-full bg-red-700 px-3 py-1 font-semibold text-white"
                  >
                    Spróbuj ponownie
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid max-h-72 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {services.map((svc) => {
                    const checked = selectedServiceIds.includes(svc.id)
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => {
                          setMissingStylistError('')
                          onToggleService(svc.id)
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all ${
                          checked
                            ? 'border-[#A66E5D] bg-[#FFF8F5]'
                            : 'border-[#EAE0D7] bg-[#FAF7F4]/60 hover:border-[#D5BFB0]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              checked
                                ? 'border-[#A66E5D] bg-[#A66E5D] text-white'
                                : 'border-[#D5C4B8] bg-white'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#2A221E]">
                              {svc.name}
                            </p>
                            <p translate="no" className="text-[11px] text-[#8A776D]">
                              {svc.duration} min
                            </p>
                          </div>
                        </div>
                        <span
                          translate="no"
                          className="shrink-0 text-sm font-semibold text-[#2A221E]"
                        >
                          {svc.price} zł
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {errors.service_ids && (
                <p className="mt-2.5 text-xs font-medium text-[#A23B35]">
                  {errors.service_ids.message}
                </p>
              )}

              {/* Per-Service Stylist Selector */}
              {selectedServices.length > 0 && (
                <div className="mt-6 border-t border-[#F0E7DF] pt-5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#7A685F]">
                    Przypisz stylistkę do każdej wybranej usługi *
                  </label>

                  <div className="mt-3 space-y-3.5">
                    {selectedServices.map((svc) => {
                      const eligibleStylists = stylistsByService[svc.id] || []
                      const assignedIds = effectiveServiceStylistMap[svc.id] || []
                      const assignedNames = assignedIds
                        .map((id) => stylistById.get(id)?.name)
                        .filter(Boolean)
                      return (
                        <div
                          key={svc.id}
                          className={`rounded-2xl border p-4 transition-colors ${
                            assignedIds.length > 0
                              ? 'border-[#EAE0D7] bg-[#FAF7F4]/70'
                              : 'border-[#E7C6B9] bg-[#FFF8F5]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#2A221E]">
                                {svc.name}
                              </p>
                              <p translate="no" className="text-[11px] text-[#8A776D]">
                                {svc.duration} min · {svc.price} zł
                              </p>
                            </div>
                            {assignedNames.length > 0 ? (
                              <span className="rounded-full bg-[#E9F3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6B43]">
                                Wybrano ({assignedNames.length}): {assignedNames.join(', ')}
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#FDF3E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6318]">
                                Wybierz stylistki
                              </span>
                            )}
                          </div>

                          {eligibleStylists.length === 0 ? (
                            <p className="mt-2.5 text-xs text-[#9A6318]">
                              Brak przypisanej stylistki dla tej usługi.
                            </p>
                          ) : (
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              {eligibleStylists.map((st) => {
                                const active = assignedIds.includes(st.id)
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() =>
                                      handleToggleStylistForService(svc.id, st.id)
                                    }
                                    className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                                      active
                                        ? 'border-[#2A221E] bg-[#2A221E] text-[#FAF7F4]'
                                        : 'border-[#EAE0D7] bg-white text-[#2A221E] hover:border-[#C88F7D]'
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      {st.image ? (
                                        <img
                                          src={st.image}
                                          alt={st.name}
                                          className="h-8 w-8 shrink-0 rounded-lg object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#F3E1D8] to-[#E7C6B9] font-display text-xs font-bold text-[#2A221E]">
                                          {getInitials(st.name)}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold">
                                          {st.name}
                                        </p>
                                        <p
                                          className={`truncate text-[11px] ${
                                            active ? 'text-[#D6C7BF]' : 'text-[#7A685F]'
                                          }`}
                                        >
                                          {st.bio || st.phone}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                                        active
                                          ? 'border-[#E7C6B9] bg-[#E7C6B9] text-[#2A221E]'
                                          : 'border-[#D5C4B8] bg-white'
                                      }`}
                                    >
                                      {active && <Check className="h-3 w-3" />}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {(missingStylistError || errors.staff_ids) && (
                    <p className="mt-2.5 text-xs font-medium text-[#A23B35]">
                      {missingStylistError || errors.staff_ids?.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Date & Time */}
            <div className="space-y-5 rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs">
              <h2 className="font-display text-2xl font-semibold text-[#2A221E]">
                2. Termin wizyty
              </h2>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7A685F]">
                  <Calendar className="h-3.5 w-3.5 text-[#A66E5D]" />
                  Data wizyty
                </label>
                <div className="mt-2.5 grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {upcomingDays.map((day) => {
                    const active = selectedDate === day.iso
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => setSelectedDate(day.iso)}
                        className={`cursor-pointer rounded-xl border px-1.5 py-2.5 text-center transition-all ${
                          active
                            ? 'border-[#A66E5D] bg-[#A66E5D] text-white'
                            : 'border-[#EAE0D7] bg-[#FAF7F4]/60 text-[#2A221E] hover:border-[#C88F7D]'
                        }`}
                      >
                        <span className="block text-[10px] capitalize opacity-80">
                          {day.weekday}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-semibold">
                          {day.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7A685F]">
                  <Clock className="h-3.5 w-3.5 text-[#A66E5D]" />
                  Godzina rozpoczęcia
                </label>
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {TIME_SLOTS.map((slot) => {
                    const active = selectedTime === slot
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedTime(slot)}
                        className={`cursor-pointer rounded-xl border py-2 text-sm font-medium transition-all ${
                          active
                            ? 'border-[#2A221E] bg-[#2A221E] text-[#FAF7F4]'
                            : 'border-[#EAE0D7] bg-[#FAF7F4]/60 text-[#2A221E] hover:border-[#C88F7D]'
                        }`}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* 3. Client Details */}
            <div className="space-y-4 rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs">
              <h2 className="font-display text-2xl font-semibold text-[#2A221E]">
                3. Twoje dane kontaktowe
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Imię i nazwisko *
                  </label>
                  <input
                    type="text"
                    {...register('customer_name')}
                    placeholder="np. Anna Kowalska"
                    className="mt-1.5 w-full rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                  />
                  {errors.customer_name && (
                    <p className="mt-1 text-xs text-[#A23B35]">
                      {errors.customer_name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Telefon *
                  </label>
                  <input
                    type="tel"
                    {...register('customer_phone')}
                    placeholder="+48600123456"
                    className="mt-1.5 w-full rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                  />
                  {errors.customer_phone && (
                    <p className="mt-1 text-xs text-[#A23B35]">
                      {errors.customer_phone.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Adres e-mail *
                </label>
                <input
                  type="email"
                  {...register('customer_email')}
                  placeholder="anna@example.pl"
                  className="mt-1.5 w-full rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.customer_email && (
                  <p className="mt-1 text-xs text-[#A23B35]">
                    {errors.customer_email.message}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Uwagi dla stylistki
                </label>
                <textarea
                  rows={2}
                  {...register('note')}
                  placeholder="Np. poproszę bazę HEMA-Free..."
                  className="mt-1.5 w-full rounded-xl border border-[#E2D4C9] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.note && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.note.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Summary */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="rounded-3xl border border-[#E6D9CE] bg-white p-6 shadow-lg shadow-[#2A221E]/5">
              <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                Podsumowanie wizyty
              </h3>

              <div className="mt-4 space-y-2 border-b border-[#F0E7DF] pb-4 text-xs text-[#62534C]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#A66E5D]" />
                  <span>Salon: ul. Mokotowska 48, Warszawa</span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#A66E5D]" />
                  <span>
                    {selectedDate} · godz. {selectedTime}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-[#A66E5D]" />
                  <span>
                    {chosenStylists.length > 0
                      ? chosenStylists.map((s) => s.name).join(', ')
                      : 'Nie wybrano stylistki'}
                  </span>
                </p>
              </div>

              {/* Selected Services List with Per-Service Stylist */}
              <div className="mt-4 space-y-2.5">
                {selectedServices.length === 0 ? (
                  <p className="rounded-xl bg-[#FAF7F4] p-3 text-xs text-[#A66E5D]">
                    Wybierz przynajmniej jedną usługę po lewej stronie.
                  </p>
                ) : (
                  selectedServices.map((svc) => {
                    const assignedNames = (effectiveServiceStylistMap[svc.id] || [])
                      .map((id) => stylistById.get(id)?.name)
                      .filter(Boolean)
                    return (
                      <div
                        key={svc.id}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#2A221E]">{svc.name}</p>
                          <p className="text-[11px] text-[#8A776D]">
                            <span translate="no">{svc.duration} min</span>
                            {assignedNames.length > 0
                              ? ` · ${assignedNames.join(', ')}`
                              : ' · Brak stylistki'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span translate="no" className="font-semibold text-[#2A221E]">
                            {svc.price} zł
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleService(svc.id)}
                            aria-label={`Usuń ${svc.name}`}
                            className="cursor-pointer rounded-full p-0.5 text-[#9B887D] hover:bg-[#F3ECE5] hover:text-[#A23B35]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Totals */}
              <div
                key={`totals-${totalPrice}-${totalDuration}`}
                className="mt-5 space-y-1.5 border-t border-[#F0E7DF] pt-4 text-xs text-[#6D5E57]"
              >
                <div className="flex justify-between">
                  <span>
                    Usługi (<span translate="no">{totalDuration} min</span>)
                  </span>
                  <span translate="no">{totalPrice} zł</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#EAE0D7] pt-3 text-sm font-semibold text-[#2A221E]">
                  <span>Do zapłaty na miejscu</span>
                  <span translate="no" className="font-display text-3xl">
                    {totalPrice} zł
                  </span>
                </div>
              </div>

              {submitError && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#A66E5D] py-3.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#8E5B4B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {isSubmitting ? 'Rezerwowanie...' : 'Potwierdź rezerwację'}
                </span>
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#8A776D]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#A66E5D]" />
                Bezpłatne odwołanie do 12h przed wizytą
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  )
}
