import type { Metadata } from 'next'

import { AdminPanel } from './AdminPanel'

export const metadata: Metadata = {
  title: 'Administration — Plan B',
  robots: { index: false, follow: false },
}

/** Dashboard d'administration — réservé aux comptes `role = "admin"`. */
export default function AdminPage() {
  return <AdminPanel />
}
