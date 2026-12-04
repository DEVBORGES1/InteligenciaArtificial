import { useCallback, useState } from 'react';
import { ApiError } from '@/services/api';
import { validateFile } from '@/services/sources';

export interface UploadItem {
  key: string;
  name: string;
  state: 'sending' | 'sent' | 'error';
  message?: string;
}

export const uploadErrorText = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Não foi possível enviar.';

/** Sends files one at a time (keeps memory and server load predictable) and tracks each one. */
export function useUploadQueue(onUpload: (file: File) => Promise<unknown>) {
  const [items, setItems] = useState<UploadItem[]>([]);

  const sendFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const update = (key: string, patch: Partial<UploadItem>) =>
        setItems((current) =>
          current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
        );
      const batch = files.map((file, index) => ({
        file,
        key: `${Date.now()}-${index}-${file.name}`,
        invalid: validateFile(file),
      }));
      setItems((current) => [
        ...batch.map(({ key, file, invalid }) => ({
          key,
          name: file.name,
          state: invalid ? ('error' as const) : ('sending' as const),
          ...(invalid && { message: invalid }),
        })),
        ...current,
      ]);
      for (const { file, key, invalid } of batch) {
        if (invalid) continue;
        try {
          await onUpload(file);
          update(key, { state: 'sent' });
        } catch (error) {
          update(key, { state: 'error', message: uploadErrorText(error) });
        }
      }
    },
    [onUpload],
  );

  return { items, sendFiles };
}
