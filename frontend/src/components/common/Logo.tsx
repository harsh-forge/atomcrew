import { Link } from 'react-router-dom'
import { BRAND } from 'shared/brand'
import logo from 'shared/logo.svg'

/** Product mark: the app icon (packages/shared/src/logo.svg, D-57) and the name. */
export function Logo({ to = '/', className = '' }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label={`${BRAND.name} home`}>
      <img src={logo} alt="" width={32} height={32} className="h-8 w-8 shadow-sm" />
      <span className="font-display text-lg font-bold tracking-tight text-fg">{BRAND.name}</span>
    </Link>
  )
}
