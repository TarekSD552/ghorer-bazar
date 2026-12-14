export function PaymentLogo({ id }: { id: string }) {
  switch (id) {
    case "cod":
      return (
        <svg viewBox="0 0 40 32" className="w-8 h-7 shrink-0" fill="none">
          <rect x="4" y="4" width="26" height="16" rx="2.5" fill="#2E7D32" />
          <rect x="6" y="6" width="22" height="12" rx="1.5" fill="#4CAF50" />
          <circle cx="17" cy="12" r="4" fill="#E8F5E9" />
          <text x="17" y="14.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#1B5E20">৳</text>
          <path d="M5 22.5 C9 21 13 24 20 24.5 L32 21.5 C33.5 21 34 23 32.5 24 L21 27.5 C15 28 10 26 5 25 Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="1" />
        </svg>
      );
    case "bkash":
      return (
        <svg viewBox="0 0 40 32" className="w-8 h-7 shrink-0" fill="none">
          {/* Official bKash Origami Bird Mark */}
          <path d="M9 5 L21 14 L15 21 Z" fill="#E2136E" />
          <path d="M21 14 L31 11 L24 22 Z" fill="#D10F63" />
          <path d="M15 21 L24 22 L12 28 Z" fill="#F43F8E" />
          <path d="M9 5 L15 21 L8 18 Z" fill="#9E0B4B" />
          <path d="M26 11 L33 10 L30 14 Z" fill="#E2136E" />
        </svg>
      );
    case "nagad":
      return (
        <svg viewBox="0 0 40 32" className="w-8 h-7 shrink-0" fill="none">
          {/* Official Nagad Flame-Knot Mark */}
          <circle cx="20" cy="16" r="12" fill="url(#nagadOfficial)" />
          <path d="M20 7.5 C23.5 11 25 15.5 22 23.5 C19.5 20.5 18.5 17 20 7.5 Z" fill="#FFFFFF" />
          <path d="M16 11.5 C19 14 19.5 17.5 17 22.5 C15 19.5 14.5 16 16 11.5 Z" fill="#FFE4D6" />
          <defs>
            <linearGradient id="nagadOfficial" x1="8" y1="4" x2="32" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F7941D" />
              <stop offset="1" stopColor="#EC1C24" />
            </linearGradient>
          </defs>
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 40 32" className="w-8 h-7 shrink-0" fill="none">
          {/* Official DBBL Rocket Purple Emblem */}
          <rect x="4" y="3" width="32" height="26" rx="6" fill="#8C3494" />
          <path d="M20 7 C24.5 11.5 25 17.5 22 23 L18 23 C15 17.5 15.5 11.5 20 7 Z" fill="#FFFFFF" />
          <circle cx="20" cy="15" r="2.5" fill="#8C3494" />
          <path d="M15 20 L11 24.5 L16 23 Z M25 20 L29 24.5 L24 23 Z" fill="#FDE047" />
        </svg>
      );
    default:
      return null;
  }
}
