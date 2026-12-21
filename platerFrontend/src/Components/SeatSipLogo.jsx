function SeatSipLogo({ variant = "header", className = "" }) {
  const mark = (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M27 11c1.8-2.2-1-4.5.8-7M33 12c1.8-2.2-1-4.5.8-7"
        stroke="#FB7500"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M22 16h14v7a7 7 0 0 1-14 0v-7Z" fill="#FB7500" />
      <path
        d="M36 18h3.5a3 3 0 0 1 0 6H36"
        stroke="#FB7500"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M10 23a4 4 0 0 1 4 4v5h22v-5a4 4 0 0 1 8 0v6a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-6a4 4 0 0 1 0-4Z"
        fill="currentColor"
      />
      <path
        d="M16 40v4M36 40v4"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );

  if (variant === "loading") {
    return (
      <div
        className={`flex h-20 w-20 items-center justify-center rounded-3xl bg-[#03114C] p-3 text-[#FFECD8] shadow-lg ${className}`}
      >
        <div className="h-full w-full animate-pulse">{mark}</div>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`inline-flex items-center gap-2 text-[#03114C] ${className}`}>
        <span className="inline-block h-6 w-6 shrink-0">{mark}</span>
        <span className="font-black tracking-[2px]">
          Seat<span className="text-[#FB7500]">Sip</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#03114C] p-1.5 text-[#FFECD8] shadow-sm">
        {mark}
      </div>
      <div>
        <h1 className="text-xl font-black tracking-[1.5px] text-[#03114C]">
          Seat<span className="text-[#FB7500]">Sip</span>
        </h1>
        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400">
          Sit · Sip · Enjoy
        </p>
      </div>
    </div>
  );
}