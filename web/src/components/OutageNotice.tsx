export default function OutageNotice({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm leading-6 text-ink ${className}`}
    >
      <p>
        Unfortunately the website is experiencing an issue with the Buy Now
        button and is not live therefore you cannot purchase any medals via the
        website. If you wish to purchase or wish to be notified when the website
        will be operational again please email me at
        netanyahuwanted@gmail.com.
      </p>
      <a
        href="mailto:netanyahuwanted@gmail.com"
        className="mt-3 inline-flex items-center justify-center rounded-md bg-navy px-5 py-3 font-semibold text-white underline decoration-2 underline-offset-2"
      >
        netanyahuwanted@gmail.com
      </a>
    </div>
  )
}
