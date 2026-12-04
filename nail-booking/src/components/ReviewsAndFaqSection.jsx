import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Star, ChevronDown, Quote, Sparkles } from 'lucide-react'
import { reviewsData, faqData } from '../seed'

export function ReviewsAndFaqSection() {
  const [openFaqId, setOpenFaqId] = useState(faqData[0].id)

  return (
    <section id="opinie" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Reviews */}
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
            <Sparkles className="h-3.5 w-3.5" />
            Opinie Klientek
          </span>
          <h2 className="font-display mt-3 text-3xl font-semibold text-[#2A221E] sm:text-4xl lg:text-5xl">
            Zaufało nam ponad 1 200 kobiet w Warszawie
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {reviewsData.map((rev, idx) => (
            <motion.article
              key={rev.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.07 }}
              className="flex flex-col justify-between rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-3.5 w-3.5 fill-[#C6A26B] text-[#C6A26B]"
                      />
                    ))}
                  </div>
                  <Quote className="h-4 w-4 text-[#DFCFC4]" />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#4F423B]">
                  „{rev.comment}”
                </p>
              </div>

              <div className="mt-5 border-t border-[#F2E9E1] pt-4">
                <p className="text-sm font-semibold text-[#2A221E]">{rev.author}</p>
                <p className="text-xs text-[#8A776D]">
                  {rev.location} · {rev.date}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="truncate rounded-full bg-[#F6EDE6] px-2.5 py-0.5 text-[11px] font-medium text-[#945C4B]">
                    {rev.service}
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* FAQ */}
        <div className="mt-20 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
              Najczęstsze Pytania
            </span>
            <h3 className="font-display mt-3 text-3xl font-semibold text-[#2A221E] sm:text-4xl">
              Wszystko, co warto wiedzieć przed wizytą
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#6D5E57]">
              Masz inne pytanie dotyczące stylizacji ślubnej, alergii na składniki HEMA
              lub wizyt grupowych? Zadzwoń lub napisz do nas na Instagramie.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-8">
            {faqData.map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div
                  key={faq.id}
                  className="overflow-hidden rounded-2xl border border-[#EAE0D7] bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4.5 text-left"
                  >
                    <span className="text-sm font-semibold text-[#2A221E] sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#A66E5D] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[#F3EAE2] px-6 pb-5 pt-3.5 text-sm leading-relaxed text-[#62534C]">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
