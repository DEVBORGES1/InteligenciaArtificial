/**
 * DEMONSTRATION DATA — Sprint 1 only.
 * Nothing here comes from the backend or a real user. It exists so the interface can be
 * navigated before Supabase (Sprint 2) is connected. Screens that use it must show <DemoBadge />.
 */
export interface DemoNotebook {
  id: string;
  title: string;
  sources: number;
  updatedAt: string;
}

export const demoNotebooks: DemoNotebook[] = [
  { id: 'demo-1', title: 'Redes de Computadores', sources: 4, updatedAt: '2026-11-28' },
  { id: 'demo-2', title: 'Cálculo II', sources: 7, updatedAt: '2026-11-25' },
  { id: 'demo-3', title: 'Direito Constitucional', sources: 3, updatedAt: '2026-11-20' },
];

export const demoStats = [
  { label: 'Cadernos', value: '3' },
  { label: 'Fontes', value: '14' },
  { label: 'Flashcards', value: '120' },
  { label: 'Simulados feitos', value: '6' },
] as const;
