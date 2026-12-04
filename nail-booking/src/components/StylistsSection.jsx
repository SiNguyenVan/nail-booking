import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  Calendar,
  Phone,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { fetchStaffList } from '../api/staff.api'
import { Pagination } from './Pagination'

const STYLISTS_PAGE_SIZE = 4

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function StylistsSection({ onSelectStylist }) {
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)
  const [result, setResult] = useState({
    key: '',
    data: [],
    pagination: {
      page: 1,
      limit: STYLISTS_PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
    error: '',
  })

  const requestKey = `${currentPage}|${reloadTick}`

  useEffect(() => {
    const controller = new AbortController()

    fetchStaffList(
      {
        page: currentPage,
        limit: STYLISTS_PAGE_SIZE,
        activeOnly: true,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        setResult({
          key: requestKey,
          data: res.data,
          pagination: res.pagination,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult((prev) => ({
            ...prev,
            key: requestKey,
            error: err.message || 'Nie udało się pobrać listy stylistek.',
          }))
        }
      })

    return () => controller.abort()
  }, [currentPage, requestKey])

  const isLoading = result.key !== requestKey
  const errorMessage = result.key === requestKey ? result.error : ''
  const stylists = result.data
  const pagination = result.pagination

  return (
    <section
      id="stylistki"
      className="border-y border-[#EAE0D7] bg-white/75 py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
            <Sparkles className="h-3.5 w-3.5" />
            Zespół Ekspertek
          </span>
          <h2 className="font-display mt-3 text-3xl font-semibold text-[#2A221E] sm:text-4xl lg:text-5xl">
            Poznaj nasze stylistki paznokci
          </h2>
          <p className="mt-3 text-base text-[#6D5E57]">
            Certyfikowane artystki z wieloletnim doświadczeniem, regularnie szkolące się
            z najnowszych technik manicure kombinowanego i stylizacji żelowych.
          </p>
        </div>

        {errorMessage && (
          <div className="mx-auto mt-10 flex max-w-xl flex-col items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-5 sm:flex-row">
            <div className="flex items-center gap-2 text-xs font-medium text-red-800">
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

        {isLoading && (
          <div className="mt-12 flex items-center justify-center gap-2 py-10 text-sm text-[#7A685F]">
            <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
            <span>Ładowanie zespołu stylistek...</span>
          </div>
        )}

        {!isLoading && !errorMessage && (
          <>
            {stylists.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-dashed border-[#DFCFC4] bg-[#FAF7F4] p-10 text-center">
                <p className="text-sm font-medium text-[#2A221E]">
                  Aktualnie brak dostępnych stylistek.
                </p>
              </div>
            ) : (
              <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {stylists.map((stylist, idx) => (
                  <motion.div
                    key={stylist.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                    className="flex flex-col justify-between rounded-3xl border border-[#EAE0D7] bg-[#FAF7F4] p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lg"
                  >
                    <div>
                      {stylist.image ? (
                        <div className="overflow-hidden rounded-2xl border border-[#EAE0D7] bg-white">
                          <img
                            src={stylist.image}
                            alt={stylist.name}
                            loading="lazy"
                            className="h-44 w-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F3E1D8] to-[#E7C6B9] font-display text-xl font-bold text-[#2A221E] shadow-xs">
                          {getInitials(stylist.name)}
                        </div>
                      )}

                      <h3 className="font-display mt-4 text-2xl font-semibold text-[#2A221E]">
                        {stylist.name}
                      </h3>

                      {stylist.phone && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#7A685F]">
                          <Phone className="h-3.5 w-3.5 text-[#C88F7D]" />
                          <span>{stylist.phone}</span>
                        </p>
                      )}

                      <p className="mt-3 text-xs leading-relaxed text-[#62534C]">
                        {stylist.bio || 'Specjalistka stylizacji paznokci w Ordeno Nail.'}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#EAE0D7] pt-4">
                      <div className="flex items-center justify-between text-[11px] text-[#7A685F]">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5 text-[#A66E5D]" />
                          Salon Mokotowska
                        </span>
                        <span className="rounded-full bg-[#E9F3EC] px-2 py-0.5 text-[10px] font-semibold text-[#2F6B43]">
                          Dostępna
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectStylist(stylist.id)}
                        className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2A221E] px-4 py-2.5 text-xs font-semibold text-[#FAF7F4] transition-colors hover:bg-[#3F322B]"
                      >
                        <Calendar className="h-3.5 w-3.5 text-[#E7C6B9]" />
                        <span>Wybierz stylistkę</span>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            <Pagination
              currentPage={pagination.page}
              totalItems={pagination.total}
              pageSize={pagination.limit}
              onPageChange={(page) => {
                setCurrentPage(page)
                document
                  .querySelector('#stylistki')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }}
              itemLabel="stylistek"
            />
          </>
        )}
      </div>
    </section>
  )
}
