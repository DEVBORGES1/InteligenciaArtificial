import { use } from 'react';
import { NotebooksContext } from '@/contexts/notebooks-context';

export function useNotebooks() {
  const context = use(NotebooksContext);
  if (!context) throw new Error('useNotebooks must be used within <NotebooksProvider>');
  return context;
}
