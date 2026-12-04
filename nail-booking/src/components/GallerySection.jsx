import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Clock, ArrowUpRight } from 'lucide-react'
import { galleryCategories, galleryData } from '../seed'

export function GallerySection({ onBookLook }) {
  const [activeCat, setActiveCat] = useState('all')

  const items =
    activeCat === 'all'
      ? galleryData
      : galleryData.filter((item) => item.category === activeCat)

  return (
    <section id="galeria" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
              <Sparkles className="h-3.5 w-3.5" />
              Lookbook & Inspiracje
            </span>
            <h2 className="font-display mt-3 text-3xl font-semibold text-[#2A221E] sm:text-4xl lg:text-5xl">
              Nasze najchętniej wybierane stylizacje
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {galleryCategories.map((cat) => {
              const active = activeCat === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCat(cat.id)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#2A221E] text-[#FAF7F4]'
                      : 'border border-[#E4D6CB] bg-white text-[#6D5E57] hover:border-[#A66E5D]'
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <motion.div
              layout
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#EAE0D7] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative aspect-[4/4.4] overflow-hidden bg-[#F2E9E1]">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#2A221E] shadow-xs backdrop-blur-xs">
                  {item.priceEstimate}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#F7F0EA] px-2.5 py-0.5 text-[11px] font-medium text-[#7B655B]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-display mt-3 text-2xl font-semibold text-[#2A221E]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6D5E57]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#F1E8E0] pt-3.5">
                  <span className="inline-flex items-center gap-1 text-xs text-[#7D6C63]">
                    <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                    {item.duration}
                  </span>
                  <button
                    type="button"
                    onClick={() => onBookLook(item.serviceId)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#A66E5D] transition-colors hover:text-[#2A221E]"
                  >
                    <span>Zarezerwuj styl</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
