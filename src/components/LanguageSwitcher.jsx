import { useTranslation } from 'react-i18next'

const LANGS = [
  { code: 'en', label: 'EN', nativeLabel: 'English' },
  { code: 'ka', label: 'KA', nativeLabel: 'ქართული' },
  { code: 'ru', label: 'RU', nativeLabel: 'Русский' },
]

export default function LanguageSwitcher({ className = '' }) {
  const { i18n } = useTranslation()
  const current  = i18n.language?.slice(0, 2) || 'en'

  return (
    <div className={`flex items-center gap-0.5 rounded-xl p-0.5 bg-gray-100 ${className}`}>
      {LANGS.map(({ code, label, nativeLabel }) => (
        <button
          key={code}
          onClick={() => i18n.changeLanguage(code)}
          title={nativeLabel}
          className={`px-2.5 py-1 rounded-lg text-xs transition-all ${
            current === code
              ? 'bg-[#89273B] text-white font-bold'
              : 'text-gray-500 hover:text-gray-800 font-medium'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
