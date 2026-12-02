import { useOutletContext } from 'react-router';
import type { LayoutOutletContext } from '@/components/layout/app-layout';

/** Actions exposed by the app shell to its pages (e.g. opening "Adicionar material"). */
export function useLayout() {
  return useOutletContext<LayoutOutletContext>();
}
