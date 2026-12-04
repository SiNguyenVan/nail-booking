import { MapPin, Phone, Mail, Clock, Camera } from 'lucide-react'
import { salonInfo } from '../seed'
import { BrandLogo } from './BrandLogo'

export function Footer({ onOpenBooking, onNavigate }) {
  return (
    <footer className="border-t border-[#3E322C] bg-[#221B18] text-[#DFD3CC]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <BrandLogo dark subtitle={salonInfo.subBrand} />
            <p className="mt-4 text-sm leading-relaxed text-[#B8A59B]">
              {salonInfo.tagline}. Najwyższy standard higieny, formuły HEMA-Free oraz 7
              dni gwarancji na każdą wizytę.
            </p>
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="mt-5 cursor-pointer rounded-full bg-[#E7C6B9] px-5 py-2.5 text-xs font-semibold text-[#2A221E] transition-colors hover:bg-[#F3D8CD]"
            >
              Zarezerwuj termin online
            </button>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E7C6B9]">
              Kontakt & Lokalizacja
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E7C6B9]" />
                <span>{salonInfo.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#E7C6B9]" />
                <a
                  href={`tel:${salonInfo.phone.replace(/\s+/g, '')}`}
                  className="hover:text-white"
                >
                  {salonInfo.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#E7C6B9]" />
                <a href={`mailto:${salonInfo.email}`} className="hover:text-white">
                  {salonInfo.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Camera className="h-4 w-4 shrink-0 text-[#E7C6B9]" />
                <span>{salonInfo.instagram}</span>
              </li>
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E7C6B9]">
              Godziny Otwarcia
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {salonInfo.openingHours.map((h) => (
                <li key={h.days} className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E7C6B9]" />
                  <div>
                    <p className="text-white">{h.days}</p>
                    <p className="text-xs text-[#B8A59B]">{h.hours}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E7C6B9]">
              Nawigacja
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-[#C8B7AE]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="cursor-pointer hover:text-white"
                >
                  Strona główna
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/uslugi')}
                  className="cursor-pointer hover:text-white"
                >
                  Usługi i Cennik
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/rezerwacja')}
                  className="cursor-pointer hover:text-white"
                >
                  Rezerwacja Online
                </button>
              </li>
              <li>
                <a href="#galeria" className="hover:text-white">
                  Galeria &amp; Lookbook
                </a>
              </li>
              <li>
                <a href="#opinie" className="hover:text-white">
                  Opinie i FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#9C8B81] sm:flex-row">
          <p>
            © {new Date().getFullYear()} {salonInfo.brandName} Warszawa. Wszelkie prawa
            zastrzeżone.
          </p>
          <p>Polityka prywatności · Regulamin gwarancji 7 dni</p>
        </div>
      </div>
    </footer>
  )
}
