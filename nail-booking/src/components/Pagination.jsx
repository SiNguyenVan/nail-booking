import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'pozycji',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems === 0) return null

  const startIndex = (currentPage - 1) * pageSize + 1
  const endIndex = Math.min(currentPage * pageSize, totalItems)

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#EAE0D7] pt-6 sm:flex-row">
      <p className="text-xs text-[#7A685F]">
        Wyświetlono{' '}
        <span className="font-semibold text-[#2A221E]">
          {startIndex}–{endIndex}
        </span>{' '}
        z <span className="font-semibold text-[#2A221E]">{totalItems}</span>{' '}
        {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav
          aria-label="Paginacja"
          className="inline-flex items-center gap-1.5"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E2D4C9] bg-white px-3.5 py-2 text-xs font-medium text-[#2A221E] transition-colors hover:bg-[#F3ECE5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Poprzednia</span>
          </button>

          {pages.map((page) => {
            const active = page === currentPage
            return (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full px-3 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#2A221E] text-[#FAF7F4] shadow-xs'
                    : 'border border-[#E6DAD0] bg-white text-[#5F5049] hover:border-[#A66E5D] hover:text-[#2A221E]'
                }`}
              >
                {page}
              </button>
            )
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E2D4C9] bg-white px-3.5 py-2 text-xs font-medium text-[#2A221E] transition-colors hover:bg-[#F3ECE5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="hidden sm:inline">Następna</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
    </div>
  )
}
