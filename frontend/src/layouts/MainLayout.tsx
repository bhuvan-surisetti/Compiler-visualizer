import { type ReactNode } from 'react'
import Navbar from './Navbar'

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#0d1117' }}>
      <Navbar />
      <main className="flex-1 overflow-y-auto min-h-0 flex flex-col" style={{ paddingTop: '56px' }}>
        {children}
      </main>
    </div>
  )
}
