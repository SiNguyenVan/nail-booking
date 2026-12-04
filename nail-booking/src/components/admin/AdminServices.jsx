import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Clock,
  X,
  Search,
  Users,
  Eye,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import {
  fetchCategories,
  fetchServices,
  createServiceApi,
} from '../../api/catalog.api'
import { serviceSchema } from '../../schemas'
import { Pagination } from '../Pagination'
import { ServiceDetailModal } from '../ServiceDetailModal'
import { AdminServiceStaffModal } from './AdminServiceStaffModal'

const SERVICES_PAGE_SIZE = 6

function CreateServiceModal({ isOpen, categories, onClose, onCreated }) {
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: '',
      category_id: null,
      description: '',
      image: '/images/nail-art-french.jpg',
      price: 12000,
      duration: 60,
      is_active: 1,
      is_deleted: 0,
    },
  })

  useEffect(() => {
    if (!isOpen) return
    reset({
      name: '',
      category_id: categories[0]?.id ?? null,
      description: '',
      image: '/images/nail-art-french.jpg',
      price: 12000,
      duration: 60,
      is_active: 1,
      is_deleted: 0,
    })
  }, [isOpen, categories, reset])

  const onSubmit = async (values) => {
    setServerError('')
    try {
      await createServiceApi({
        category_id: values.category_id || null,
        name: values.name,
        description: values.description || null,
        image: values.image || null,
        price: values.price,
        duration: values.duration,
        is_active: values.is_active,
        is_deleted: values.is_deleted,
      })
      onCreated()
    } catch (err) {
      setServerError(err.message || 'Nie udało się dodać usługi.')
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
              <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                Dodaj nową usługę
              </h3>
              <button
                type="button"
                onClick={onClose}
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
                  Nazwa usługi *
                </label>
                <input
                  {...register('name')}
                  placeholder="np. Manicure Hybrydowy Premium"
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#A23B35]">{errors.name.message}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Kategoria
                  </label>
                  <select
                    {...register('category_id', {
                      setValueAs: (v) => (v === '' ? null : Number(v)),
                    })}
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                  >
                    <option value="">Brak kategorii</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Zdjęcie
                  </label>
                  <input
                    {...register('image')}
                    placeholder="/images/nail-art-french.jpg"
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Cena *
                  </label>
                  <input
                    type="number"
                    {...register('price', { valueAsNumber: true })}
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                  />
                  {errors.price && (
                    <p className="mt-1 text-xs text-[#A23B35]">{errors.price.message}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Czas trwania *
                  </label>
                  <input
                    type="number"
                    {...register('duration', { valueAsNumber: true })}
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                  />
                  {errors.duration && (
                    <p className="mt-1 text-xs text-[#A23B35]">{errors.duration.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5F5049]">
                  Opis zabiegu
                </label>
                <textarea
                  rows={3}
                  {...register('description')}
                  placeholder="Krótki opis usługi..."
                  className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3.5 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#A23B35]">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#EAE0D7] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-[#DFD1C6] bg-white px-4 py-2 text-xs font-semibold text-[#2A221E]"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Dodaj usługę</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function AdminServices() {
  const [categories, setCategories] = useState([])
  const [catFilter, setCatFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [detailServiceId, setDetailServiceId] = useState(null)
  const [assigningService, setAssigningService] = useState(null)

  const [servicesResult, setServicesResult] = useState({
    key: '',
    data: [],
    pagination: {
      page: 1,
      limit: SERVICES_PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
    error: '',
  })

  useEffect(() => {
    const controller = new AbortController()
    fetchCategories({ signal: controller.signal })
      .then((cats) => setCategories(cats))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load categories:', err)
        }
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const requestKey = `${debouncedSearch}|${catFilter}|${currentPage}|${reloadTick}`

  useEffect(() => {
    const controller = new AbortController()
    fetchServices(
      {
        q: debouncedSearch,
        categoryId: catFilter === 'all' ? null : catFilter,
        page: currentPage,
        limit: SERVICES_PAGE_SIZE,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        setServicesResult({
          key: requestKey,
          data: res.data,
          pagination: res.pagination,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setServicesResult((prev) => ({
            ...prev,
            key: requestKey,
            error: err.message || 'Nie udało się pobrać listy usług.',
          }))
        }
      })

    return () => controller.abort()
  }, [debouncedSearch, catFilter, currentPage, requestKey])

  const isLoading = servicesResult.key !== requestKey
  const errorMessage = servicesResult.key === requestKey ? servicesResult.error : ''
  const services = servicesResult.data
  const pagination = servicesResult.pagination

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCatFilter('all')
                setCurrentPage(1)
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                catFilter === 'all'
                  ? 'bg-[#2A221E] text-white'
                  : 'bg-[#FAF7F4] text-[#6D5E57] hover:bg-[#F3ECE5]'
              }`}
            >
              Wszystkie
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCatFilter(c.id)
                  setCurrentPage(1)
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  catFilter === c.id
                    ? 'bg-[#2A221E] text-white'
                    : 'bg-[#FAF7F4] text-[#6D5E57] hover:bg-[#F3ECE5]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#A66E5D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8E5B4B]"
          >
            <Plus className="h-4 w-4" />
            <span>Nowa usługa</span>
          </button>
        </div>

        <div className="relative max-w-xs border-t border-[#F0E7DF] pt-3">
          <Search className="pointer-events-none absolute left-3 top-[calc(50%+6px)] h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Szukaj usługi..."
            className="w-full rounded-full border border-[#E4D7CD] bg-[#FAF7F4] py-2 pl-9 pr-4 text-xs text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
          />
        </div>
      </div>

      {/* Error */}
      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-5 text-xs text-red-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="cursor-pointer rounded-full bg-red-700 px-3.5 py-1.5 font-semibold text-white"
          >
            Spróbuj ponownie
          </button>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#7A685F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
          <span>Ładowanie usług...</span>
        </div>
      )}

      {/* Table */}
      {!isLoading && !errorMessage && (
        <>
          <div className="overflow-hidden rounded-3xl border border-[#EAE0D7] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#EFE6DD] bg-[#FAF7F4] text-xs uppercase tracking-wider text-[#8C766A]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Usługa</th>
                    <th className="px-4 py-3.5 font-semibold">Kategoria</th>
                    <th className="px-4 py-3.5 font-semibold">Czas</th>
                    <th className="px-4 py-3.5 font-semibold">Cena</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Akcje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE5]">
                  {services.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-xs text-[#8A776D]"
                      >
                        Brak usług spełniających kryteria.
                      </td>
                    </tr>
                  ) : (
                    services.map((service) => (
                      <tr key={service.id} className="hover:bg-[#FAF7F4]/60">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {service.image && (
                              <img
                                src={service.image}
                                alt={service.name}
                                className="h-10 w-10 shrink-0 rounded-xl object-cover"
                              />
                            )}
                            <div>
                              <p className="font-semibold text-[#2A221E]">
                                {service.name}
                              </p>
                              {service.shortDesc && (
                                <p className="line-clamp-1 text-xs text-[#7A685F]">
                                  {service.shortDesc}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="rounded-full bg-[#F5E7DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#945C4B]">
                            {service.categoryName || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-[#5F5049]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                            {service.duration} min
                          </span>
                        </td>
                        <td className="px-4 py-4 font-display text-lg font-semibold text-[#2A221E]">
                          {service.price} zł
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setAssigningService(service)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E4D7CD] bg-[#FAF7F4] px-3 py-1.5 text-xs font-semibold text-[#5F5049] transition-colors hover:border-[#A66E5D] hover:text-[#2A221E]"
                            >
                              <Users className="h-3.5 w-3.5 text-[#A66E5D]" />
                              <span>Stylistki</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDetailServiceId(service.id)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8C7BA] bg-white px-3 py-1.5 text-xs font-semibold text-[#2A221E] transition-colors hover:border-[#A66E5D]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#A66E5D]" />
                              <span>Szczegóły</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={setCurrentPage}
            itemLabel="usług"
          />
        </>
      )}

      <AdminServiceStaffModal
        service={assigningService}
        onClose={() => setAssigningService(null)}
        onSaved={() => setReloadTick((t) => t + 1)}
      />

      <ServiceDetailModal
        serviceId={detailServiceId}
        onClose={() => setDetailServiceId(null)}
      />

      <CreateServiceModal
        isOpen={createModalOpen}
        categories={categories}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => {
          setCreateModalOpen(false)
          setReloadTick((t) => t + 1)
        }}
      />
    </div>
  )
}
