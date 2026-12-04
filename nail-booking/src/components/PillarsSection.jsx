import { motion } from 'framer-motion'
import { ShieldCheck, Award, Sparkles, Leaf } from 'lucide-react'
import { salonInfo } from '../seed'

const iconMap = {
  sterilization: ShieldCheck,
  warranty: Award,
  lounge: Sparkles,
  products: Leaf,
}

export function PillarsSection() {
  return (
    <section className="border-y border-[#EAE0D7] bg-white/70 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-6 border-b border-[#EFE6DD] pb-12 md:grid-cols-4">
          {salonInfo.stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="text-center md:text-left"
            >
              <p className="font-display text-3xl font-semibold text-[#2A221E] sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs leading-snug text-[#7A685F] sm:text-sm">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* 4 Pillars */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {salonInfo.pillars.map((pillar, idx) => {
            const Icon = iconMap[pillar.id] || ShieldCheck
            return (
              <motion.div
                key={pillar.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="group rounded-3xl border border-[#ECE2D9] bg-[#FAF7F4]/70 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#D9C2B3] hover:bg-white hover:shadow-lg hover:shadow-[#2A221E]/5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3E7DF] text-[#A66E5D] transition-colors group-hover:bg-[#2A221E] group-hover:text-[#E7C6B9]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#8C766A] ring-1 ring-[#EAE0D7]">
                    {pillar.badge}
                  </span>
                </div>
                <h3 className="font-display mt-5 text-xl font-semibold text-[#2A221E]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6B5B53]">
                  {pillar.description}
                </p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
