import { motion } from 'framer-motion'
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Star,
  Clock,
  MapPin,
} from 'lucide-react'
import { salonInfo } from '../seed'

export function HeroSection({ onOpenBooking, onViewServices }) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-b from-[#FAF7F4] via-[#F6EFE8] to-[#FAF7F4] pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-16"
    >
      {/* Decorative soft ambient blobs */}
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#EBD8CE]/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-[#E3C8B8]/40 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E4D5C9] bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#7A6258] shadow-xs backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#C88F7D]" />
            <span>Nail &amp; Salon · ul. Mokotowska 48, Warszawa</span>
          </div>

          <h1 className="font-display mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-[#2A221E] sm:text-5xl lg:text-[3.6rem]">
            Sztuka zadbanych dłoni w sercu{' '}
            <span className="italic text-[#A66E5D]">Warszawy</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#62534C] sm:text-lg">
            {salonInfo.heroDescription}
          </p>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#2A221E] px-7 py-3.5 text-sm font-medium text-[#FAF7F4] shadow-md transition-all hover:bg-[#3E322C] active:scale-[0.98]"
            >
              <span>Zarezerwuj wizytę w salonie</span>
              <ArrowRight className="h-4 w-4 text-[#E7C6B9] transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={onViewServices}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D8C7BA] bg-white/75 px-6 py-3.5 text-sm font-medium text-[#2A221E] transition-colors hover:bg-[#F3ECE5]"
            >
              <span>Przeglądaj cennik</span>
            </button>
          </div>

          {/* Trust Micro-Badges */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[#6D5E57]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#A66E5D]" />
              Autoklaw klasy B &amp; UV
            </span>
            <span className="flex items-center gap-1.5">
              <Star className="h-4 w-4 fill-[#C6A26B] text-[#C6A26B]" />
              4.98 / 5 (1 240+ opinii)
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#A66E5D]" />
              7 dni gwarancji
            </span>
          </div>
        </motion.div>

        {/* Right Editorial Image Showcase */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.1 }}
          className="relative lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-[2rem] border border-[#E7DBD0] bg-[#EFE6DD] shadow-2xl shadow-[#2A221E]/10">
            <div className="aspect-[4/4.3] w-full overflow-hidden">
              <img
                src="/images/hero-lounge.jpg"
                alt="Wnętrze salonu Ordeno Nail przy ul. Mokotowskiej w Warszawie"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#2A221E]/65 via-[#2A221E]/20 to-transparent" />

            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/90 p-4 shadow-lg backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3ECE5] text-[#A66E5D]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8C766A]">
                    Nasz Butikowy Salon
                  </p>
                  <p className="text-sm font-semibold text-[#2A221E]">
                    ul. Mokotowska 48, Śródmieście
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#6D5E57]">Najbliższy wolny termin</p>
                <p className="text-sm font-semibold text-[#A66E5D]">Dziś, 14:30</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
