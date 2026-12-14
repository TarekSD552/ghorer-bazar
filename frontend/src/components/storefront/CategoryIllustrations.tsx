export function CategoryIllustration({ slug }: { slug: string }) {
  switch (slug) {
    case "oil-and-ghee":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Spoon dripping ghee */}
          <path d="M22 14 L38 25" stroke="#8C5A2B" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="40" cy="26" rx="6" ry="3.5" fill="#F5B82E" stroke="#3D2B1F" strokeWidth="1.5" />
          <path d="M40 29 C40 34 38 36 40 39" stroke="#F5B82E" strokeWidth="2.5" strokeLinecap="round" />
          {/* Ghee Jar */}
          <rect x="24" y="34" width="32" height="32" rx="5" fill="#FFE27A" stroke="#3D2B1F" strokeWidth="1.8" />
          <rect x="26" y="30" width="28" height="6" rx="2" fill="#E5E7EB" stroke="#3D2B1F" strokeWidth="1.6" />
          <rect x="28" y="44" width="24" height="12" rx="2" fill="#FFF7D6" stroke="#3D2B1F" strokeWidth="1.2" />
          <text x="40" y="53" textAnchor="middle" fontSize="7" fontWeight="700" fill="#3D2B1F">GHEE</text>
        </svg>
      );
    case "gurr":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Palm leaf */}
          <path d="M48 42 C54 28 62 20 68 16" stroke="#4D8B31" strokeWidth="2" strokeLinecap="round" />
          <path d="M53 34 L63 32 M56 29 L66 26 M59 24 L67 21 M50 38 L58 39" stroke="#65A30D" strokeWidth="1.6" strokeLinecap="round" />
          {/* Bowl */}
          <path d="M18 44 C18 58 28 64 40 64 C52 64 62 58 62 44 Z" fill="#F3E5AB" stroke="#3D2B1F" strokeWidth="1.8" />
          {/* Gurr Cubes */}
          <polygon points="24,44 32,34 40,42 32,46" fill="#C2591B" stroke="#3D2B1F" strokeWidth="1.4" />
          <polygon points="36,44 43,32 52,38 45,45" fill="#D96B27" stroke="#3D2B1F" strokeWidth="1.4" />
          <polygon points="44,44 52,36 58,44" fill="#B45309" stroke="#3D2B1F" strokeWidth="1.4" />
          <rect x="52" y="56" width="7" height="6" rx="1" fill="#C2591B" stroke="#3D2B1F" strokeWidth="1.2" />
        </svg>
      );
    case "honey":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Honey Dipper */}
          <path d="M22 18 L40 30" stroke="#9A6B32" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="41" cy="30" rx="5" ry="4" fill="#D99B26" stroke="#3D2B1F" strokeWidth="1.4" />
          <path d="M41 34 L41 42" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          {/* Honey Pot */}
          <rect x="29" y="38" width="24" height="24" rx="8" fill="#D4A359" stroke="#3D2B1F" strokeWidth="1.8" />
          <path d="M31 44 H51 M30 50 H52 M31 56 H51" stroke="#8C5A2B" strokeWidth="1.3" />
          <path d="M32 38 C36 42 44 42 49 38" fill="#FBBF24" stroke="#3D2B1F" strokeWidth="1.3" />
          {/* Honeycomb */}
          <polygon points="18,56 24,52 30,56 30,62 24,65 18,62" fill="#FBBF24" stroke="#3D2B1F" strokeWidth="1.3" />
        </svg>
      );
    case "dates":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Plate */}
          <ellipse cx="40" cy="52" rx="26" ry="12" fill="#F3E5AB" stroke="#3D2B1F" strokeWidth="1.8" />
          <ellipse cx="40" cy="50" rx="20" ry="8" fill="#FFF8DC" stroke="#D4B483" strokeWidth="1.2" />
          {/* Dates */}
          <ellipse cx="30" cy="46" rx="6" ry="3.5" transform="rotate(-18 30 46)" fill="#7C2D12" stroke="#3D2B1F" strokeWidth="1.3" />
          <ellipse cx="41" cy="44" rx="6" ry="3.5" transform="rotate(10 41 44)" fill="#9A3412" stroke="#3D2B1F" strokeWidth="1.3" />
          <ellipse cx="50" cy="47" rx="6" ry="3.5" transform="rotate(-8 50 47)" fill="#6B210E" stroke="#3D2B1F" strokeWidth="1.3" />
          <ellipse cx="36" cy="51" rx="6" ry="3.5" transform="rotate(14 36 51)" fill="#854D0E" stroke="#3D2B1F" strokeWidth="1.3" />
          <ellipse cx="46" cy="52" rx="6" ry="3.5" transform="rotate(-15 46 52)" fill="#7C2D12" stroke="#3D2B1F" strokeWidth="1.3" />
        </svg>
      );
    case "spices":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Leaves */}
          <path d="M38 30 C34 22 38 18 42 22 C44 18 50 20 46 29" fill="#65A30D" stroke="#3D2B1F" strokeWidth="1.4" />
          {/* Spice Mounds */}
          <path d="M22 44 Q33 26 44 44 Z" fill="#F59E0B" stroke="#3D2B1F" strokeWidth="1.4" />
          <path d="M36 44 Q47 26 58 44 Z" fill="#DC2626" stroke="#3D2B1F" strokeWidth="1.4" />
          {/* Bowl */}
          <path d="M18 43 C18 58 28 64 40 64 C52 64 62 58 62 43 Z" fill="#F3E5AB" stroke="#3D2B1F" strokeWidth="1.8" />
        </svg>
      );
    case "nuts-and-seeds":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Cashews & Almonds */}
          <path d="M22 44 C18 36 28 32 32 38 C34 42 28 45 28 50 C28 54 22 52 22 44 Z" fill="#FDE68A" stroke="#3D2B1F" strokeWidth="1.5" />
          <path d="M36 36 C34 28 44 26 46 33 C47 38 40 40 40 45 C40 49 35 45 36 36 Z" fill="#FDE68A" stroke="#3D2B1F" strokeWidth="1.5" />
          <ellipse cx="52" cy="38" rx="8" ry="4.5" transform="rotate(-20 52 38)" fill="#B45309" stroke="#3D2B1F" strokeWidth="1.5" />
          <ellipse cx="46" cy="52" rx="8" ry="4.5" transform="rotate(15 46 52)" fill="#92400E" stroke="#3D2B1F" strokeWidth="1.5" />
          <circle cx="58" cy="48" r="2.5" fill="#E5E7EB" stroke="#3D2B1F" strokeWidth="1.2" />
          <circle cx="62" cy="54" r="2" fill="#E5E7EB" stroke="#3D2B1F" strokeWidth="1.2" />
        </svg>
      );
    case "beverage":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Bottle */}
          <rect x="14" y="34" width="12" height="28" rx="3" fill="#FDE68A" stroke="#3D2B1F" strokeWidth="1.5" />
          <rect x="17" y="24" width="6" height="10" rx="1.5" fill="#FDE68A" stroke="#3D2B1F" strokeWidth="1.5" />
          {/* Teapot */}
          <ellipse cx="44" cy="48" rx="14" ry="13" fill="#F59E0B" stroke="#3D2B1F" strokeWidth="1.7" />
          <path d="M58 43 C65 43 65 54 58 54" stroke="#3D2B1F" strokeWidth="2" />
          <path d="M30 46 L24 38" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <path d="M30 46 L24 38" stroke="#3D2B1F" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="44" cy="35" rx="7" ry="3" fill="#FBBF24" stroke="#3D2B1F" strokeWidth="1.5" />
          {/* Cup */}
          <path d="M52 54 H66 V60 C66 63 63 65 59 65 C55 65 52 63 52 60 Z" fill="#FBBF24" stroke="#3D2B1F" strokeWidth="1.5" />
        </svg>
      );
    case "certified":
    case "offer-zone":
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Oil bottle + organic veggies */}
          <rect x="34" y="28" width="16" height="32" rx="5" fill="#FACC15" stroke="#3D2B1F" strokeWidth="1.6" />
          <rect x="39" y="18" width="6" height="10" fill="#FDE047" stroke="#3D2B1F" strokeWidth="1.5" />
          <circle cx="26" cy="52" r="9" fill="#FFFBEB" stroke="#3D2B1F" strokeWidth="1.6" />
          <circle cx="56" cy="50" r="7" fill="#A21CAF" stroke="#3D2B1F" strokeWidth="1.5" />
          <path d="M54 43 C54 36 60 34 62 38" stroke="#65A30D" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-18 h-18" fill="none">
          {/* Rice / Lentils / Combos Bowl */}
          <path d="M18 42 C18 58 28 64 40 64 C52 64 62 58 62 42 Z" fill="#FDE68A" stroke="#3D2B1F" strokeWidth="1.8" />
          <path d="M22 42 Q40 24 58 42 Z" fill="#FFFBEB" stroke="#3D2B1F" strokeWidth="1.5" />
          <circle cx="34" cy="36" r="2" fill="#F59E0B" />
          <circle cx="42" cy="34" r="2" fill="#65A30D" />
          <circle cx="47" cy="38" r="2" fill="#F59E0B" />
        </svg>
      );
  }
}
