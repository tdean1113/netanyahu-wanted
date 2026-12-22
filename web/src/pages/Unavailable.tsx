import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import OutageNotice from '../components/OutageNotice'
import { applySeo } from '../lib/seo'

export default function Unavailable() {
  useEffect(() => {
    applySeo({
      title: 'Checkout unavailable — Medal Art Mint',
      description:
        'Buy Now checkout is temporarily unavailable. Email netanyahuwanted@gmail.com to purchase or to be notified when the shop is back.',
      path: '/unavailable',
      noIndex: true,
    })
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6 py-16">
      <div className="max-w-lg text-center">
        <h1 className="mb-4 text-3xl font-semibold text-ink">
          Checkout is not live
        </h1>
        <OutageNotice className="text-left" />
        <p className="mt-8">
          <Link to="/shop" className="text-link underline underline-offset-2">
            Back to the medal
          </Link>
        </p>
      </div>
    </main>
  )
}
