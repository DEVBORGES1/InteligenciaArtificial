import { useCallback, useState } from 'react';
import type { SourceDto } from '@/services/sources';

/** Which sources an AI request is limited to (empty = all). Ids of vanished sources are ignored. */
export function useSourceSelection(sources: SourceDto[]) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = useCallback(
    (id: string) =>
      setSelected((current) =>
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      ),
    [],
  );
  return { selected: selected.filter((id) => sources.some((source) => source.id === id)), toggle };
}
