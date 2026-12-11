export default function DreamyDecor({ variant = "hero" }) {
  return (
    <div className={`dreamy-decor dreamy-decor-${variant}`} aria-hidden="true">
      {/* Y2K 4-point chrome sparkle */}
      <svg className="decor-item decor-sparkle-1" viewBox="0 0 40 40" fill="none">
        <path
          d="M20 2C21.6 13.4 26.6 18.4 38 20C26.6 21.6 21.6 26.6 20 38C18.4 26.6 13.4 21.6 2 20C13.4 18.4 18.4 13.4 20 2Z"
          fill="url(#chromePinkSparkle)"
        />
        <defs>
          <linearGradient id="chromePinkSparkle" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF7FA" />
            <stop offset="0.45" stopColor="#FFA7C4" />
            <stop offset="1" stopColor="#FC789C" />
          </linearGradient>
        </defs>
      </svg>

      {/* Pastel Heart */}
      <svg className="decor-item decor-heart-1" viewBox="0 0 32 32" fill="none">
        <path
          d="M16 27.5C16 27.5 4.5 20.1 4.5 11.8C4.5 8.1 7.4 5.2 11 5.2C13.2 5.2 15.1 6.3 16 8C16.9 6.3 18.8 5.2 21 5.2C24.6 5.2 27.5 8.1 27.5 11.8C27.5 20.1 16 27.5 16 27.5Z"
          fill="#FFD1E0"
          stroke="#FC809F"
          strokeWidth="1.4"
        />
      </svg>

      {/* Delicate Coquette Ribbon Bow */}
      <svg className="decor-item decor-bow-1" viewBox="0 0 48 36" fill="none">
        <path
          d="M24 17C18 10 9 7 6 12C3 17 11 22 24 19C37 22 45 17 42 12C39 7 30 10 24 17Z"
          fill="#FFE0EB"
          stroke="#FC809F"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M24 18L17 31L21 28L24 20L27 28L31 31L24 18Z"
          fill="#FFC4D8"
          stroke="#FC809F"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="17.5" r="3" fill="#FC809F" />
      </svg>

      {/* Tiny Blossom Flower */}
      <svg className="decor-item decor-flower-1" viewBox="0 0 36 36" fill="none">
        <circle cx="18" cy="9" r="5" fill="#FFE3EE" stroke="#F8A1BA" strokeWidth="1.2" />
        <circle cx="26.5" cy="15.2" r="5" fill="#FFE3EE" stroke="#F8A1BA" strokeWidth="1.2" />
        <circle cx="23.2" cy="25.2" r="5" fill="#FFE3EE" stroke="#F8A1BA" strokeWidth="1.2" />
        <circle cx="12.8" cy="25.2" r="5" fill="#FFE3EE" stroke="#F8A1BA" strokeWidth="1.2" />
        <circle cx="9.5" cy="15.2" r="5" fill="#FFE3EE" stroke="#F8A1BA" strokeWidth="1.2" />
        <circle cx="18" cy="18" r="4.2" fill="#FFF4D6" stroke="#F6B8C9" strokeWidth="1.2" />
      </svg>

      {/* Secondary mini sparkle */}
      <svg className="decor-item decor-sparkle-2" viewBox="0 0 28 28" fill="none">
        <path
          d="M14 2C15 10 18 13 26 14C18 15 15 18 14 26C13 18 10 15 2 14C10 13 13 10 14 2Z"
          fill="#FFD3E2"
        />
      </svg>
    </div>
  );
}
