import { publicEnv } from '@/lib/env';
import { getAccessToken, uploadCoverFile } from '@/lib/supabase';
import { ApiError, apiRequest } from './api';

/**
 * Capa do caderno como a API retorna. `positionX`/`positionY` (0–100) são o
 * object-position da imagem; o arquivo original nunca é recortado.
 */
export type NotebookCoverDto =
  | {
      type: 'image';
      url: string;
      thumbUrl: string;
      displayUrl: string;
      positionX: number;
      positionY: number;
    }
  | { type: 'preset'; preset: string; positionX: number; positionY: number };

export interface CoverPosition {
  positionX: number;
  positionY: number;
}

/** Reduced versions made in the browser (optional: the original is used without them). */
export interface CoverVariants {
  thumb: Blob | null;
  display: Blob | null;
}

interface CoverUploadSlot {
  uploadId: string;
  bucket: string;
  extension: 'jpg' | 'png' | 'webp';
  maxVariantBytes: number;
  original: { path: string; contentType: string };
  thumb: { path: string; contentType: string };
  display: { path: string; contentType: string };
}

/** Caderno como a API retorna. */
export interface NotebookDto {
  id: string;
  title: string;
  description: string | null;
  sourceCount: number;
  sourceTypes: string[];
  cover: NotebookCoverDto | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotebookInput {
  title: string;
  description: string | null;
}

export const notebooksApi = {
  list: () => apiRequest<NotebookDto[]>('/notebooks'),
  create: (input: NotebookInput) =>
    apiRequest<NotebookDto>('/notebooks', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: Partial<NotebookInput>) =>
    apiRequest<NotebookDto>(`/notebooks/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  remove: (id: string) => apiRequest<void>(`/notebooks/${id}`, { method: 'DELETE' }),
};

const uploadFailed = () =>
  new ApiError(0, 'UPLOAD_FAILED', 'Não foi possível enviar a imagem. Tente novamente.');

/** Only the two coordinates: the API rejects any other field. */
const positionOf = ({ positionX, positionY }: CoverPosition): CoverPosition => ({
  positionX,
  positionY,
});

export const coversApi = {
  /**
   * Envio direto ao Storage (a API na Vercel não recebe corpos grandes):
   * reserva os caminhos, envia o original e as versões reduzidas, e pede à API
   * para conferir o conteúdo e salvar a capa.
   */
  upload: async (
    notebookId: string,
    file: Blob,
    variants: CoverVariants,
    position: CoverPosition,
  ) => {
    const base = `/notebooks/${notebookId}/cover/uploads`;
    const slot = await apiRequest<CoverUploadSlot>(base, {
      method: 'POST',
      body: JSON.stringify({ contentType: file.type, size: file.size }),
    });
    try {
      await uploadCoverFile(slot.bucket, slot.original.path, file, slot.original.contentType);
    } catch {
      throw uploadFailed();
    }
    // Reduced versions are an optimization: a failure here keeps the original only.
    await Promise.all(
      (['thumb', 'display'] as const).map(async (name) => {
        const blob = variants[name];
        if (!blob || blob.size > slot.maxVariantBytes) return;
        try {
          await uploadCoverFile(slot.bucket, slot[name].path, blob, slot[name].contentType);
        } catch {
          // The API notices the missing file and uses the original.
        }
      }),
    );
    return apiRequest<NotebookDto>(`${base}/${slot.uploadId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ extension: slot.extension, ...positionOf(position) }),
    });
  },
  setPreset: (notebookId: string, preset: string, position: CoverPosition) =>
    apiRequest<NotebookDto>(`/notebooks/${notebookId}/cover`, {
      method: 'PUT',
      body: JSON.stringify({ preset, ...positionOf(position) }),
    }),
  setPosition: (notebookId: string, position: CoverPosition) =>
    apiRequest<NotebookDto>(`/notebooks/${notebookId}/cover`, {
      method: 'PATCH',
      body: JSON.stringify(positionOf(position)),
    }),
  remove: (notebookId: string) =>
    apiRequest<NotebookDto>(`/notebooks/${notebookId}/cover`, { method: 'DELETE' }),
  /**
   * Baixa a imagem de uma URL pública pela API (com proteção contra SSRF) e a
   * devolve como arquivo, para seguir o mesmo fluxo de um envio.
   */
  importFromUrl: async (url: string): Promise<Blob> => {
    const token = await getAccessToken();
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    let response: Response;
    try {
      response = await fetch(`${publicEnv.apiUrl}/covers/import`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ url }),
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar à API.');
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: { code?: string; message?: string };
      } | null;
      throw new ApiError(
        response.status,
        body?.error?.code ?? 'UNKNOWN_ERROR',
        body?.error?.message ?? 'Não foi possível importar a imagem.',
      );
    }
    return response.blob();
  },
};
