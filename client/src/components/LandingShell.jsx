export function LandingShell({ onOpenAuth, blurred = false, children }) {
  return (
    <div className="relative min-h-screen bg-white text-[#18171D]">
      <div
        className={`transition duration-200 ${
          blurred ? 'pointer-events-none select-none opacity-45' : ''
        }`}
      >
        {/* Top Lo-Fi Navigation matching Landing Page — Lo-Fi (Dummy) */}
        <header className="mx-auto flex max-w-[1280px] items-center justify-between border-b border-[#F5F5F7] px-8 py-5">
          <div className="h-5 w-24 rounded-[2px] bg-[#C8C7CD]" />

          <nav className="hidden items-center gap-8 text-[13px] text-[#5F5F69] md:flex">
            <span className="cursor-default">Nav 1</span>
            <span className="cursor-default">Nav 2</span>
            <span className="cursor-default">Nav 3</span>
            <span className="cursor-default">Nav 4</span>
          </nav>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-[13px] font-medium text-[#18171D] transition hover:opacity-75"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-[6px] bg-[#18171D] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#2B2933]"
            >
              Join as a Creator
            </button>
          </div>
        </header>

        {/* Hero Section matching Landing Page — Lo-Fi (Dummy) */}
        <main className="mx-auto flex max-w-[1040px] flex-col items-center px-6 pt-20 pb-24 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8D8C96]">
            PLACEHOLDER EYEBROW TEXT
          </p>
          <h1 className="mt-4 max-w-[660px] text-[44px] font-semibold leading-[1.12] tracking-tight text-[#2B2933] sm:text-[52px]">
            Lo-Fi Dummy Headline Goes Here
          </h1>
          <p className="mt-4 max-w-[490px] text-[14px] leading-relaxed text-[#7A7984]">
            Placeholder supporting copy for the dummy landing page. This text stands in for real
            messaging until content is finalized.
          </p>
          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-[6px] bg-[#4A4952] px-5 py-2.5 text-[12px] font-medium text-white transition hover:bg-[#353241]"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-[6px] border border-[#E2E0E6] bg-white px-5 py-2.5 text-[12px] font-medium text-[#5F5F69] transition hover:bg-[#FAFAF8]"
            >
              Learn More
            </button>
          </div>

          <div className="mt-14 flex h-[430px] w-full items-center justify-center rounded-[4px] bg-[#DCDCE0] text-[12px] font-medium uppercase tracking-wider text-[#8D8C96]">
            IMAGE PLACEHOLDER
          </div>
        </main>
      </div>

      {blurred && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-white/80 p-4 backdrop-blur-[4px]">
          {children}
        </div>
      )}
    </div>
  );
}
