import { useState, useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Phone,
  Plus,
  Pencil,
  X,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Eye,
  CalendarClock,
} from 'lucide-react'
import { Pagination } from '../Pagination'
import { AdminStaffDetailModal } from './AdminStaffDetailModal'
import { AdminStaffAssignmentsModal } from './AdminStaffAssignmentsModal'
import {
  fetchStaffList,
  createStaffApi,
  updateStaffApi,
} from '../../api/staff.api'
import { staffSchema } from '../../schemas'

const STAFF_PAGE_SIZE = 6

const SAMPLE_STAFF_IMAGES = [
  { label: 'French', url: '/images/nail-art-french.jpg' },
  { label: 'Chrome', url: '/images/nail-art-chrome.jpg' },
  { label: 'Salon', url: '/images/hero-lounge.jpg' },
]

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function StaffFormModal({ isOpen, editingStaff, onClose, onSaved }) {
  const isEditing = Boolean(editingStaff)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: '',
      phone: '+48',
      bio: '',
      image: '',
      is_active: 1,
      is_deleted: 0,
    },
  })

  const watchedImage = useWatch({ control, name: 'image' })

  useEffect(() => {
    if (!isOpen) return
    if (editingStaff) {
      reset({
        name: editingStaff.name || '',
        phone: editingStaff.phone || '+48',
        bio: editingStaff.bio || '',
        image: editingStaff.image || '',
        is_active: editingStaff.isActive ? 1 : 0,
        is_deleted: 0,
      })
    } else {
      reset({
        name: '',
        phone: '+48',
        bio: '',
        image: '',
        is_active: 1,
        is_deleted: 0,
      })
    }
  }, [isOpen, editingStaff, reset])

  const onSubmit = async (values) => {
    setServerError('')
    try {
      const payload = {
        name: values.name,
        phone: values.phone,
        bio: values.bio || null,
        image: values.image || null,
        is_active: Number(values.is_active),
        is_deleted: Number(values.is_deleted),
      }

      if (isEditing) {
        await updateStaffApi(editingStaff.id, payload)
      } else {
        await createStaffApi(payload)
      }
      onSaved()
    } catch (err) {
      setServerError(err.message || 'Nie udało się zapisać danych pracownika.')
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EAE0D7] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
                  Zespół Salonu
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                  {isEditing ? 'Edytuj pracownika' : 'Dodaj nowego pracownika'}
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

            {serverError && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Imię i nazwisko *
                </label>
                <input
                  {...register('name')}
                  placeholder="np. Anna Kowalska"
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Telefon *
                </label>
                <input
                  {...register('phone')}
                  placeholder="+48501234567"
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.phone.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Opis / Specjalizacja
                </label>
                <textarea
                  rows={3}
                  {...register('bio')}
                  placeholder="np. Specjalistka manicure hybrydowego i zdobień..."
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.bio && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.bio.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Zdjęcie
                </label>
                <input
                  {...register('image')}
                  placeholder="/images/nail-art-french.jpg"
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#8A776D]">Przykładowe:</span>
                  {SAMPLE_STAFF_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setValue('image', img.url, { shouldValidate: true })}
                      className="cursor-pointer rounded-full border border-[#E2D4C9] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5F5049] hover:border-[#A66E5D]"
                    >
                      {img.label}
                    </button>
                  ))}
                  {watchedImage && (
                    <button
                      type="button"
                      onClick={() => setValue('image', '', { shouldValidate: true })}
                      className="cursor-pointer text-[11px] font-medium text-[#A23B35] underline"
                    >
                      Usuń
                    </button>
                  )}
                </div>
                {watchedImage && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-[#EAE0D7] bg-white p-1.5">
                    <img
                      src={watchedImage}
                      alt="Podgląd zdjęcia"
                      className="h-28 w-full rounded-lg object-cover"
                    />
                  </div>
                )}
                {errors.image && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.image.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Status
                </label>
                <select
                  {...register('is_active', { valueAsNumber: true })}
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2.5 text-sm text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
                >
                  <option value={1}>Aktywna</option>
                  <option value={0}>Nieaktywna</option>
                </select>
                {errors.is_active && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.is_active.message}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#EAE0D7] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-4 py-2 text-xs font-semibold text-[#2A221E] hover:bg-[#F3ECE5]"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isEditing ? 'Zapisz zmiany' : 'Dodaj pracownika'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function AdminStylistsView() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)
  const [togglingId, setTogglingId] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState(null)
  const [detailStaffId, setDetailStaffId] = useState(null)
  const [assigningStaff, setAssigningStaff] = useState(null)

  const [staffResult, setStaffResult] = useState({
    key: '',
    data: [],
    pagination: {
      page: 1,
      limit: STAFF_PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
    error: '',
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const requestKey = `${debouncedSearch}|${currentPage}|${reloadTick}`

  useEffect(() => {
    const controller = new AbortController()

    fetchStaffList(
      {
        q: debouncedSearch,
        page: currentPage,
        limit: STAFF_PAGE_SIZE,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        setStaffResult({
          key: requestKey,
          data: res.data,
          pagination: res.pagination,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setStaffResult((prev) => ({
            ...prev,
            key: requestKey,
            error: err.message || 'Nie udało się pobrać listy pracowników.',
          }))
        }
      })

    return () => controller.abort()
  }, [debouncedSearch, currentPage, requestKey])

  const isLoading = staffResult.key !== requestKey
  const errorMessage = staffResult.key === requestKey ? staffResult.error : ''
  const staffList = staffResult.data
  const pagination = staffResult.pagination

  const handleOpenCreate = () => {
    setEditingStaff(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (staff) => {
    setEditingStaff(staff)
    setModalOpen(true)
  }

  const handleToggleActive = async (staff) => {
    setTogglingId(staff.id)
    try {
      const updated = await updateStaffApi(staff.id, {
        is_active: staff.isActive ? 0 : 1,
      })
      setStaffResult((prev) => ({
        ...prev,
        data: prev.data.map((item) => (item.id === staff.id ? updated : item)),
      }))
    } catch (err) {
      console.error('Failed to update staff status:', err)
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Szukaj pracownika, telefonu..."
            className="w-full rounded-full border border-[#E4D7CD] bg-[#FAF7F4] py-2 pl-9 pr-4 text-xs text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#A66E5D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8E5B4B]"
        >
          <Plus className="h-4 w-4" />
          <span>Dodaj pracownika</span>
        </button>
      </div>

      {/* Error State */}
      {errorMessage && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-5 sm:flex-row">
          <div className="flex items-center gap-2.5 text-xs font-medium text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="cursor-pointer rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
          >
            Spróbuj ponownie
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#7A685F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
          <span>Ładowanie zespołu...</span>
        </div>
      )}

      {/* Staff Grid */}
      {!isLoading && !errorMessage && (
        <>
          {staffList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#DFCFC4] bg-white p-12 text-center">
              <p className="text-sm font-medium text-[#2A221E]">
                Brak pracowników spełniających kryteria wyszukiwania.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {staffList.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {st.image ? (
                          <img
                            src={st.image}
                            alt={st.name}
                            className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-[#EAE0D7]"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F3E1D8] to-[#E7C6B9] font-display text-lg font-bold text-[#2A221E]">
                            {getInitials(st.name)}
                          </div>
                        )}
                        <div>
                          <h4 className="font-display text-xl font-semibold text-[#2A221E]">
                            {st.name}
                          </h4>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#6D5E57]">
                            <Phone className="h-3 w-3 text-[#C88F7D]" />
                            {st.phone}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={togglingId === st.id}
                        onClick={() => handleToggleActive(st)}
                        className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                          st.isActive
                            ? 'bg-[#E9F3EC] text-[#2F6B43]'
                            : 'bg-[#FBECEB] text-[#A23B35]'
                        }`}
                      >
                        {st.isActive ? 'Aktywna' : 'Nieaktywna'}
                      </button>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-[#62534C]">
                      {st.bio || 'Brak opisu specjalizacji.'}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F0E7DF] pt-4">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#9A877D]">
                      <ImageIcon className="h-3 w-3" />
                      {st.image ? 'Zdjęcie dodane' : 'Brak zdjęcia'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAssigningStaff(st)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E4D7CD] bg-[#FAF7F4] px-3 py-1.5 text-xs font-semibold text-[#5F5049] transition-colors hover:border-[#A66E5D] hover:text-[#2A221E]"
                      >
                        <CalendarClock className="h-3.5 w-3.5 text-[#A66E5D]" />
                        <span>Grafik i usługi</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetailStaffId(st.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8C7BA] bg-white px-3 py-1.5 text-xs font-semibold text-[#2A221E] transition-colors hover:border-[#A66E5D] hover:bg-[#FAF7F4]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#A66E5D]" />
                        <span>Szczegóły</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(st)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#3E322C]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edytuj</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Pagination
            currentPage={pagination.page}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={setCurrentPage}
            itemLabel="pracowników"
          />
        </>
      )}

      <AdminStaffAssignmentsModal
        staff={assigningStaff}
        onClose={() => setAssigningStaff(null)}
        onSaved={() => setReloadTick((t) => t + 1)}
      />

      <AdminStaffDetailModal
        staffId={detailStaffId}
        onClose={() => setDetailStaffId(null)}
        onEdit={(staff) => handleOpenEdit(staff)}
      />

      <StaffFormModal
        isOpen={modalOpen}
        editingStaff={editingStaff}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false)
          setReloadTick((t) => t + 1)
        }}
      />
    </div>
  )
}
