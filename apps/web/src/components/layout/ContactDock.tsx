import { CONTACT, formatPhone } from '@/lib/contact';
import { FacebookIcon, ZaloIcon } from '@/components/brand/SocialIcons';

/** Floating Zalo / Facebook shortcuts, bottom-right, clear of the iOS home indicator. */
export function ContactDock() {
  const link =
    'group relative grid size-12 place-items-center rounded-2xl shadow-lg shadow-ink/10 ring-1 ring-black/5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0';
  const tip =
    'pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100';
  return (
    <nav
      aria-label="Liên hệ nhanh"
      className="fixed right-4 z-40 flex flex-col gap-3 sm:right-6"
      style={{ bottom: 'max(1.25rem, calc(env(safe-area-inset-bottom) + 0.75rem))' }}
    >
      <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" className={`${link} animate-halo`} aria-label={`Chat Zalo ${formatPhone(CONTACT.zaloPhone)}`}>
        <ZaloIcon className="size-12 rounded-2xl" />
        <span className={tip} aria-hidden>
          Zalo {formatPhone(CONTACT.zaloPhone)}
        </span>
      </a>
      <a href={CONTACT.facebookUrl} target="_blank" rel="noopener noreferrer" className={link} aria-label="Nhắn tin qua Facebook">
        <FacebookIcon className="size-12 rounded-2xl" />
        <span className={tip} aria-hidden>
          Facebook
        </span>
      </a>
    </nav>
  );
}
