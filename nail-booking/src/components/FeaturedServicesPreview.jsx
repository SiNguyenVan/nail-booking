import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Clock, Sparkles, Loader2 } from 'lucide-react'
import { fetchServices } from '../api/catalog.api'

export function FeaturedServicesPreview({
  onQuickBookService,
  onViewAllServices,
}) {
  const [state, setState] = useState({
    loaded: false,
    items: [],
    total: 0,
  })

  useEffect(() => {
    const controller = new AbortController()
    fetchServices({ page: 1, limit: 3 }, { signal: controller.signal })
      .then((res) => {
        setState({
          loaded: true,
          items: res.data,
          total: res.pagination.total,
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setState({ loaded: true, items: [], total: 0 })
        }
      })
    return () => controller.abort()
  }, [])

  const featured = state.items

  return (
    <section id="uslugi" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
              <Sparkles className="h-3.5 w-3.5" />
              Wybrane Usługi
            </span>
            <h2 className="font-display mt-3 text-3xl font-semibold text-[#2A221E] sm:text-4xl lg:text-5xl">
              Najchętniej rezerwowane zabiegi
            </h2>
            <p className="mt-3 text-base text-[#6D5E57]">
              Odkryj nasze flagowe stylizacje lub przejdź do pełnego cennika z podziałem
              na kategorie i wyszukiwarką.
            </p>
          </div>

          <button
            type="button"
            onClick={onViewAllServices}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#D8C7BA] bg-white px-6 py-3 text-sm font-semibold text-[#2A221E] transition-colors hover:border-[#A66E5D] hover:bg-[#F3ECE5]"
          >
            <span>
              Pełny cennik{state.total > 0 ? ` (${state.total} usług)` : ''}
            </span>
            <ArrowRight className="h-4 w-4 text-[#A66E5D]" />
          </button>
        </div>

        {!state.loaded ? (
          <div className="mt-10 flex items-center justify-center gap-2 py-12 text-sm text-[#7A685F]">
            <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
            <span>Ładowanie usług...</span>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {featured.map((service, idx) => (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div>
                  {service.image && (
                    <div className="mb-4 overflow-hidden rounded-2xl bg-[#F6EFE8]">
                      <img
                        src={service.image}
                        alt={service.name}
                        loading="lazy"
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    {service.badge ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5E7DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#945C4B]">
                        {service.badge}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span
                      translate="no"
                      className="font-display text-2xl font-semibold text-[#2A221E]"
                    >
                      {service.price} zł
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-2xl font-semibold text-[#2A221E]">
                    {service.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6B5B53]">
                    {service.shortDesc}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#F0E7DF] pt-4">
                  <span className="inline-flex items-center gap-1 text-xs text-[#7A685F]">
                    <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                    <span translate="no">{service.duration} min</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onQuickBookService(service)}
                    className="cursor-pointer rounded-full bg-[#2A221E] px-4 py-2 text-xs font-semibold text-[#FAF7F4] transition-colors hover:bg-[#3E322C]"
                  >
                    Zarezerwuj
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
