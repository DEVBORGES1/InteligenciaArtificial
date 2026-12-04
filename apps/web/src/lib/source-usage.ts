import type { SourceDto } from '@/services/sources';
import { plural } from './format';

/** Sources usable by the tutor: processed and indexed. */
export const isUsable = (source: SourceDto) =>
  source.status === 'ready' && source.embeddedCount > 0;

export function usageLabel(usable: number, used: number) {
  if (usable === 0) return 'Nenhuma fonte pronta ainda';
  if (used === usable) {
    return usable === 1
      ? 'Usando a única fonte pronta'
      : `Usando todas as ${usable} fontes prontas`;
  }
  return `Usando ${used} de ${plural(usable, 'fonte', 'fontes')}`;
}
