/** Slow-moving glow behind dark brand panels. The parent must be `relative isolate overflow-hidden`. */
export function Aurora() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
      <span className="absolute -top-1/3 -left-[10%] size-96 animate-drift rounded-full bg-brand-500/45 blur-3xl" />
      <span className="absolute right-[2%] -bottom-1/2 size-[28rem] animate-drift rounded-full bg-brand-600/60 blur-3xl [animation-delay:-6s] [animation-direction:alternate-reverse]" />
      <span className="absolute top-[8%] left-[48%] size-56 animate-drift rounded-full bg-gold-400/25 blur-3xl [animation-delay:-11s]" />
    </div>
  );
}
