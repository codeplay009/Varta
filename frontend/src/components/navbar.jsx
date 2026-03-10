function SunIcon({ active }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={`h-4 w-4 transition ${active ? "text-amber-500" : "text-slate-400"}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
        </svg>
    )
}

function MoonIcon({ active }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={`h-4 w-4 transition ${active ? "text-sky-200" : "text-slate-400"}`}
            fill="currentColor"
        >
            <path d="M20.742 13.045a8.088 8.088 0 0 1-9.787-9.787 9 9 0 1 0 9.787 9.787Z" />
        </svg>
    )
}

export default function Navbar({ isDarkTheme, onToggleTheme, onLogout, onAddContact }) {
    return (
        <div className={`w-full min-h-14 rounded-xl flex items-center justify-between px-4 py-2 shadow-lg transition-colors duration-300 ${isDarkTheme ? "bg-slate-800/95 text-white" : "bg-white/80 text-slate-900"}`}>
            <button
                type="button"
                onClick={onLogout}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${isDarkTheme ? "border border-slate-600 bg-slate-700 hover:bg-slate-600" : "border border-slate-300 bg-slate-100 hover:bg-slate-200"}`}
            >
                Logout
            </button>
            <button
                type="button"
                onClick={onToggleTheme}
                className={`rounded-full px-6 py-2 text-sm font-semibold transition flex items-center gap-3 ${isDarkTheme ? "border border-slate-500 bg-slate-700 text-white hover:bg-slate-600" : "border border-amber-300 bg-amber-200 text-slate-900 hover:bg-amber-300"}`}
            >
                <SunIcon active={!isDarkTheme} />
                <span>{isDarkTheme ? "Dark Theme" : "Light Theme"}</span>
                <MoonIcon active={isDarkTheme} />
            </button>
            <button
                type="button"
                onClick={onAddContact}
                className="rounded-lg border border-emerald-400 bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-400"
            >
                Add Contact
            </button>
        </div>
    )
}
