import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { salonInfo } from '../../seed'
import { loginApi, logoutApi } from '../../api/auth.api'

export function AdminLogin({ onLoginSuccess, onBackToSite }) {
  const [email, setEmail] = useState('admin@nailbooking.pl')
  const [password, setPassword] = useState('Admin@123')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const { user } = await loginApi({
        email: email.trim(),
        password,
      })

      if (user.role !== 'ADMIN') {
        logoutApi()
        setError('Brak uprawnień administratora dla tego konta.')
        return
      }

      onLoginSuccess(user)
    } catch (err) {
      if (err.statusCode === 401) {
        setError('Nieprawidłowy adres e-mail lub hasło administratora.')
      } else {
        setError(err.message || 'Nie udało się zalogować. Spróbuj ponownie.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#221B18] px-4 py-12 text-[#FAF7F4]">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#A66E5D]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#E7C6B9]/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Brand Header */}
        <div className="mb-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E7C6B9]/40 bg-[#E7C6B9] font-display text-lg font-bold text-[#2A221E] shadow-lg">
            ON
          </div>
          <h1 className="font-display mt-4 text-3xl font-semibold tracking-wide text-white">
            {salonInfo.brandName}
          </h1>
          <p className="mt-1 text-xs uppercase tracking-[0.22em] text-[#C8B7AE]">
            Strefa Administracyjna · Tylko dla personelu
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-[2rem] border border-white/10 bg-[#FAF7F4] p-7 text-[#2A221E] shadow-2xl sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A66E5D]">
            <ShieldCheck className="h-4 w-4" />
            <span>Logowanie Administratora</span>
          </div>
          <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#2A221E]">
            Zaloguj się do panelu
          </h2>
          <p className="mt-1 text-xs text-[#7A685F]">
            Wprowadź dane służbowe, aby zarządzać rezerwacjami, cennikiem i grafikiem.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#5F5049]">
                Służbowy adres e-mail
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
                <input
                  required
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="admin@nailbooking.pl"
                  className="w-full rounded-xl border border-[#E2D4C9] bg-white py-2.5 pl-10 pr-4 text-sm text-[#2A221E] placeholder:text-[#A8968C] focus:border-[#A66E5D] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5F5049]">
                Hasło dostępu
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-[#E2D4C9] bg-white py-2.5 pl-10 pr-11 text-sm text-[#2A221E] placeholder:text-[#A8968C] focus:border-[#A66E5D] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#8A776D] hover:text-[#2A221E]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2A221E] py-3 text-sm font-semibold text-[#FAF7F4] shadow-md transition-colors hover:bg-[#3E322C] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? 'Logowanie...' : 'Zaloguj się'}</span>
            </button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#C8B7AE] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Wróć na stronę główną salonu</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
