import { AdminOverview } from '../../components/admin/AdminOverview'

export function AdminOverviewPage({ onNavigate }) {
  const handleNavigateTab = (tabId) => {
    const map = {
      overview: '/admin',
      bookings: '/admin/rezerwacje',
      services: '/admin/uslugi',
      stylists: '/admin/stylistki',
    }
    onNavigate(map[tabId] || '/admin')
  }

  return <AdminOverview onNavigateTab={handleNavigateTab} />
}
