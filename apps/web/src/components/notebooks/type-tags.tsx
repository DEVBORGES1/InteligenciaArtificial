import type { SourceType } from '@/types/domain';
import { sourceTypeTag } from '@/lib/source-labels';
import { TypeTag } from '../ui/source-status';

/** File-type tags of a notebook's sources (PDF, PPTX, URL…). */
export function TypeTags({ types, max }: { types: SourceType[]; max?: number }) {
  const shown = max === undefined ? types : types.slice(0, max);
  if (shown.length === 0) return null;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {shown.map((type) => (
        <TypeTag key={type}>{sourceTypeTag(type)}</TypeTag>
      ))}
      {max !== undefined && types.length > max && (
        <span className="text-[11px] text-faint">+{types.length - max}</span>
      )}
    </span>
  );
}
