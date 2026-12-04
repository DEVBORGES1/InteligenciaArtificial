import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type * as covers from './lib/covers';
import { clampPosition, coverSources, validateCoverFile } from './lib/covers';
import { uploadCoverFile } from './lib/supabase';
import { coversApi, type NotebookDto } from './services/notebooks';
import { createFakeNotebooksApi } from './test/fake-api';
import { renderApp } from './test/render-app';

// jsdom never loads images: do not wait for the new cover before swapping it in.
vi.mock('@/lib/covers', async (importOriginal) => ({
  ...(await importOriginal<typeof covers>()),
  preloadImage: async () => undefined,
}));

const AT = '2026-12-01T10:00:00.000Z';

const notebook = (overrides: Partial<NotebookDto> = {}): NotebookDto => ({
  id: 'nb-1',
  title: 'Citologia',
  description: 'Células e organelas',
  sourceCount: 0,
  sourceTypes: [],
  cover: null,
  lastActivityAt: AT,
  createdAt: AT,
  updatedAt: AT,
  ...overrides,
});

const WITH_PRESET = notebook({
  cover: { type: 'preset', preset: 'brasa', positionX: 50, positionY: 70 },
});

function setup(notebooks: NotebookDto[], path: string) {
  const api = createFakeNotebooksApi(notebooks);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

const coverImage = (container: HTMLElement) => container.querySelector('img');

function coverRequests(api: ReturnType<typeof createFakeNotebooksApi>) {
  return api.fetchMock.mock.calls
    .map(([input, init]) => [(init?.method ?? 'GET').toUpperCase(), String(input)] as const)
    .filter(([, url]) => url.includes('/cover'));
}

describe('notebook covers in the library', () => {
  it('shows the saved cover with its framing, and a placeholder otherwise', async () => {
    setup([WITH_PRESET, notebook({ id: 'nb-2', title: 'Genética' })], '/biblioteca');

    const withCover = await screen.findByRole('article', { name: 'Citologia' });
    const image = coverImage(withCover);
    expect(image).toHaveAttribute('src', '/covers/brasa-thumb.webp');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveStyle({ objectPosition: '50% 70%' });

    const withoutCover = screen.getByRole('article', { name: 'Genética' });
    expect(coverImage(withoutCover)).toBeNull();
    expect(
      within(withoutCover).getByRole('button', { name: 'Adicionar capa de Genética' }),
    ).toBeInTheDocument();
  });

  it('saves a preset cover chosen from the card, without reloading the page', async () => {
    const { api, user } = setup([notebook()], '/biblioteca');
    const card = await screen.findByRole('article', { name: 'Citologia' });

    await user.click(within(card).getByRole('button', { name: 'Adicionar capa de Citologia' }));
    const dialog = screen.getByRole('dialog', { name: 'Capa do caderno' });
    await user.click(within(dialog).getByRole('button', { name: 'Capa Aurora' }));

    const adjust = screen.getByRole('dialog', { name: 'Ajustar capa' });
    await user.click(within(adjust).getByRole('button', { name: 'Confirmar capa' }));

    expect(await screen.findByText('Capa atualizada')).toBeInTheDocument();
    expect(coverRequests(api)).toEqual([['PUT', expect.stringContaining('/notebooks/nb-1/cover')]]);
    expect(api.notebooks[0]!.cover).toEqual({
      type: 'preset',
      preset: 'aurora',
      positionX: 50,
      positionY: 50,
    });
    expect(coverImage(screen.getByRole('article', { name: 'Citologia' }))).toHaveAttribute(
      'src',
      '/covers/aurora-thumb.webp',
    );
  });

  it('rolls the cover back and explains when saving fails', async () => {
    const { api, user } = setup([notebook()], '/biblioteca');
    api.failCovers = true;
    const card = await screen.findByRole('article', { name: 'Citologia' });

    await user.click(within(card).getByRole('button', { name: 'Adicionar capa de Citologia' }));
    await user.click(screen.getByRole('button', { name: 'Capa Duna' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar capa' }));

    expect(await screen.findByText('Não foi possível salvar a capa')).toBeInTheDocument();
    expect(screen.getByText('Armazenamento indisponível no momento.')).toBeInTheDocument();
    await waitFor(() =>
      expect(coverImage(screen.getByRole('article', { name: 'Citologia' }))).toBeNull(),
    );
    expect(api.notebooks[0]!.cover).toBeNull();
  });
});

describe('notebook cover banner', () => {
  it('shows the cover above the title, with its controls', async () => {
    const { container } = setup([WITH_PRESET], '/cadernos/nb-1');
    await screen.findByRole('heading', { level: 1, name: 'Citologia' });

    const banner = container.querySelector('.group\\/banner');
    const image = banner?.querySelector('img');
    expect(image).toHaveAttribute('src', '/covers/brasa.webp');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(screen.getByRole('button', { name: 'Alterar capa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reposicionar' })).toBeInTheDocument();
  });

  it('offers to add a cover when the notebook has none', async () => {
    const { user } = setup([notebook()], '/cadernos/nb-1');
    await screen.findByRole('heading', { level: 1, name: 'Citologia' });

    await user.click(screen.getByRole('button', { name: 'Adicionar capa' }));
    const dialog = screen.getByRole('dialog', { name: 'Capa do caderno' });
    expect(within(dialog).getAllByRole('button', { name: /^Capa / })).toHaveLength(8);
    expect(within(dialog).queryByRole('button', { name: 'Remover capa' })).toBeNull();
  });

  it('repositions the cover with the keyboard and saves only the position', async () => {
    const { api, user } = setup([WITH_PRESET], '/cadernos/nb-1');
    await screen.findByRole('heading', { level: 1, name: 'Citologia' });

    await user.click(screen.getByRole('button', { name: 'Reposicionar' }));
    const dialog = screen.getByRole('dialog', { name: 'Ajustar capa' });
    const frame = within(dialog).getByRole('group', { name: /Enquadramento da capa/ });
    fireEvent.keyDown(frame, { key: 'ArrowRight' });
    fireEvent.keyDown(frame, { key: 'ArrowUp', shiftKey: true });
    expect(within(dialog).getByRole('slider', { name: 'Horizontal' })).toHaveValue('52');
    expect(within(dialog).getByRole('slider', { name: 'Vertical' })).toHaveValue('60');

    await user.click(within(dialog).getByRole('button', { name: 'Salvar posição' }));

    expect(await screen.findByText('Posição da capa salva')).toBeInTheDocument();
    expect(coverRequests(api)).toEqual([
      ['PATCH', expect.stringContaining('/notebooks/nb-1/cover')],
    ]);
    expect(api.notebooks[0]!.cover).toMatchObject({
      preset: 'brasa',
      positionX: 52,
      positionY: 60,
    });
  });

  it('asks before removing the cover', async () => {
    const { api, user, container } = setup([WITH_PRESET], '/cadernos/nb-1');
    await screen.findByRole('heading', { level: 1, name: 'Citologia' });

    await user.click(screen.getByRole('button', { name: 'Alterar capa' }));
    await user.click(screen.getByRole('button', { name: 'Remover capa' }));
    const confirm = screen.getByRole('dialog', { name: 'Remover capa?' });

    // Cancel goes back to the choices without touching the cover.
    await user.click(within(confirm).getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('dialog', { name: 'Capa do caderno' })).toBeInTheDocument();
    expect(coverRequests(api)).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Remover capa' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Remover capa?' })).getByRole('button', {
        name: 'Remover capa',
      }),
    );

    expect(await screen.findByText('Capa removida')).toBeInTheDocument();
    expect(coverRequests(api)).toEqual([
      ['DELETE', expect.stringContaining('/notebooks/nb-1/cover')],
    ]);
    expect(api.notebooks[0]!.cover).toBeNull();
    expect(container.querySelector('.group\\/banner')).toBeNull();
    expect(screen.getByRole('button', { name: 'Adicionar capa' })).toBeInTheDocument();
  });

  it('creates a notebook with a cover chosen in the form', async () => {
    const { api, user } = setup([], '/biblioteca');
    const [create] = await screen.findAllByRole('button', { name: 'Novo caderno' });
    await user.click(create!);
    const form = screen.getByRole('dialog', { name: 'Novo caderno' });
    await user.type(within(form).getByLabelText('Título'), 'Química orgânica');
    await user.click(within(form).getByRole('button', { name: 'Escolher capa' }));
    await user.click(screen.getByRole('button', { name: 'Capa Oceano' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar capa' }));
    await user.click(within(form).getByRole('button', { name: 'Criar caderno' }));

    const card = await screen.findByRole('article', { name: 'Química orgânica' });
    await waitFor(() =>
      expect(coverImage(card)).toHaveAttribute('src', '/covers/oceano-thumb.webp'),
    );
    expect(api.notebooks[0]!.cover).toMatchObject({ type: 'preset', preset: 'oceano' });
  });
});

describe('cover upload service', () => {
  const SLOT = {
    uploadId: 'up-1',
    bucket: 'notebook-covers',
    extension: 'png',
    maxBytes: 5 * 1024 * 1024,
    maxVariantBytes: 2 * 1024 * 1024,
    original: { path: 'user-1/nb-1/up-1/original.png', contentType: 'image/png' },
    thumb: { path: 'user-1/nb-1/up-1/thumb.webp', contentType: 'image/webp' },
    display: { path: 'user-1/nb-1/up-1/display.webp', contentType: 'image/webp' },
  };

  function fakeUploadApi() {
    return vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const data = url.endsWith('/cover/uploads')
        ? SLOT
        : notebook({ cover: { type: 'preset', preset: 'brasa', positionX: 50, positionY: 50 } });
      return new Response(JSON.stringify({ data, method: init.method }), {
        status: url.endsWith('/cover/uploads') ? 201 : 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
  }

  it('sends the original and the reduced versions to Storage, then completes', async () => {
    const fetchMock = fakeUploadApi();
    vi.stubGlobal('fetch', fetchMock);
    const file = new File(['png'], 'foto.png', { type: 'image/png' });
    const thumb = new Blob(['t'], { type: 'image/webp' });

    // A cover change carries more than the position: only the position is sent.
    const change = { kind: 'file', previewUrl: 'blob:x', positionX: 30, positionY: 60 };
    await coversApi.upload('nb-1', file, { thumb, display: null }, change);

    expect(uploadCoverFile).toHaveBeenCalledWith(
      'notebook-covers',
      SLOT.original.path,
      file,
      'image/png',
    );
    expect(uploadCoverFile).toHaveBeenCalledWith(
      'notebook-covers',
      SLOT.thumb.path,
      thumb,
      'image/webp',
    );
    const [, complete] = fetchMock.mock.calls;
    expect(String(complete![0])).toContain('/notebooks/nb-1/cover/uploads/up-1/complete');
    expect(JSON.parse(String(complete![1]!.body))).toEqual({
      extension: 'png',
      positionX: 30,
      positionY: 60,
    });
  });

  it('does not complete the upload when Storage refuses the original', async () => {
    const fetchMock = fakeUploadApi();
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(uploadCoverFile).mockRejectedValueOnce(new Error('storage down'));
    const file = new File(['png'], 'foto.png', { type: 'image/png' });

    await expect(
      coversApi.upload(
        'nb-1',
        file,
        { thumb: null, display: null },
        { positionX: 50, positionY: 50 },
      ),
    ).rejects.toMatchObject({ code: 'UPLOAD_FAILED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('cover helpers', () => {
  it('checks type, emptiness and size before reading a file', () => {
    expect(validateCoverFile(new Blob(['x'], { type: 'image/gif' }))).toMatch(/Formato/);
    expect(validateCoverFile(new Blob([], { type: 'image/png' }))).toMatch(/vazio/);
    expect(
      validateCoverFile(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' })),
    ).toMatch(/5 MB/);
    expect(validateCoverFile(new Blob(['x'], { type: 'image/webp' }))).toBeNull();
  });

  it('picks the reduced version that is enough for each place', () => {
    const image = {
      type: 'image' as const,
      url: 'https://cdn/o.jpg',
      thumbUrl: 'https://cdn/t.webp',
      displayUrl: 'https://cdn/d.webp',
      positionX: 50,
      positionY: 50,
    };
    expect(coverSources(image, 'thumb')).toEqual({ src: 'https://cdn/t.webp', srcSet: undefined });
    expect(coverSources(image, 'display')).toEqual({
      src: 'https://cdn/d.webp',
      srcSet: 'https://cdn/t.webp 720w, https://cdn/d.webp 1920w',
    });
    // Without reduced versions both point to the original: no srcset.
    const original = { ...image, thumbUrl: image.url, displayUrl: image.url };
    expect(coverSources(original, 'display').srcSet).toBeUndefined();
  });

  it('keeps positions between 0 and 100', () => {
    expect(clampPosition(-4)).toBe(0);
    expect(clampPosition(104)).toBe(100);
    expect(clampPosition(33.333)).toBe(33.3);
  });
});
