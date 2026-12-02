/** Marks screens that show demonstration data instead of real user data. */
export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-primary-light/40 bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary-light">
      Dados demonstrativos
    </span>
  );
}
