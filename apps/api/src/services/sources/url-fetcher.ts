import { lookup as dnsLookup, type LookupAddress, type LookupOptions } from 'node:dns';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { LookupFunction } from 'node:net';
import { AppError } from '../../utils/app-error.js';
import { assertPublicHttpUrl, isPrivateAddress } from '../../utils/url-guard.js';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 15_000;
const ACCEPTED_TYPES = ['text/html', 'application/xhtml+xml', 'text/plain', 'text/markdown'];

/** What a download accepts: content types, size and the messages shown when refused. */
interface ResourceProfile {
  acceptedTypes: readonly string[];
  accept: string;
  maxBytes: number;
  tooLargeMessage: string;
  wrongTypeMessage: string;
}

const PAGE_PROFILE: ResourceProfile = {
  acceptedTypes: ACCEPTED_TYPES,
  accept: 'text/html,text/plain;q=0.9',
  maxBytes: MAX_BYTES,
  tooLargeMessage: 'A página é grande demais.',
  wrongTypeMessage:
    'A URL não aponta para uma página de texto. Para PDFs e documentos, baixe e envie o arquivo.',
};

export interface FetchedPage {
  url: string;
  contentType: string;
  body: string;
}

/**
 * DNS lookup that refuses private addresses at connection time. This closes
 * DNS rebinding: the address that is checked is the one the socket connects to.
 */
export const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...(options as LookupOptions), all: true }, (error, addresses) => {
    const list = addresses as unknown as LookupAddress[];
    if (error) return callback(error, '', 0);
    if (list.length === 0 || list.some((entry) => isPrivateAddress(entry.address))) {
      const blocked = Object.assign(new Error('Blocked address'), { code: 'EBLOCKED' });
      return callback(blocked, '', 0);
    }
    if ((options as LookupOptions).all) {
      return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    }
    callback(null, list[0]!.address, list[0]!.family);
  });
};

export interface FetchOptions {
  /** Hooks for tests; production validates with real DNS. */
  validate?: (url: string) => Promise<URL>;
  lookup?: LookupFunction;
}

const tooLarge = (profile: ResourceProfile) =>
  new AppError(413, 'PAYLOAD_TOO_LARGE', profile.tooLargeMessage);
const tooSlow = () => AppError.badRequest('A página demorou demais para responder.');

function get(
  url: URL,
  lookup: LookupFunction,
  signal: AbortSignal,
  accept: string,
): Promise<IncomingMessage> {
  const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: 'GET',
      lookup,
      signal,
      headers: {
        'user-agent': 'DocsenseBot/1.0 (study assistant)',
        accept,
        'accept-encoding': 'identity',
      },
    });
    req.on('response', resolve);
    req.on('error', reject);
    req.end();
  });
}

/**
 * Downloads a public web page safely: http(s) only, every redirect re-validated,
 * private addresses refused at connection time, timeout, size limit and textual
 * content types only. Uses node:http directly (no global fetch dispatcher changes).
 */
export async function fetchPublicPage(
  rawUrl: string,
  options: FetchOptions = {},
): Promise<FetchedPage> {
  const fetched = await fetchPublicResource(rawUrl, PAGE_PROFILE, options);
  return {
    url: fetched.url,
    contentType: fetched.contentType,
    body: new TextDecoder('utf-8').decode(fetched.body),
  };
}

export interface FetchedImage {
  url: string;
  contentType: string;
  body: Buffer;
}

/**
 * Downloads a public image with the same protections as `fetchPublicPage`.
 * The declared type only filters early: callers must check the content.
 */
export function fetchPublicImage(
  rawUrl: string,
  maxBytes: number,
  options: FetchOptions = {},
): Promise<FetchedImage> {
  return fetchPublicResource(
    rawUrl,
    {
      acceptedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
      accept: 'image/webp,image/png,image/jpeg;q=0.9',
      maxBytes,
      tooLargeMessage: `A imagem excede o limite de ${Math.floor(maxBytes / 1024 / 1024)} MB.`,
      wrongTypeMessage: 'A URL não aponta para uma imagem JPG, PNG ou WEBP.',
    },
    options,
  );
}

async function fetchPublicResource(
  rawUrl: string,
  profile: ResourceProfile,
  { validate = assertPublicHttpUrl, lookup = publicOnlyLookup }: FetchOptions = {},
): Promise<{ url: string; contentType: string; body: Buffer }> {
  let url = await validate(rawUrl);
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  for (let redirects = 0; ; redirects++) {
    let response: IncomingMessage;
    try {
      response = await get(url, lookup, signal, profile.accept);
    } catch (error) {
      if (signal.aborted) throw tooSlow();
      if ((error as { code?: string }).code === 'EBLOCKED') {
        throw AppError.badRequest('Endereço não permitido.');
      }
      throw AppError.badRequest('Não foi possível acessar a URL.');
    }

    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400) {
      response.resume();
      const location = response.headers.location;
      if (!location || redirects >= MAX_REDIRECTS) {
        throw AppError.badRequest('A URL redireciona demais.');
      }
      url = await validate(new URL(location, url).toString());
      continue;
    }

    if (status < 200 || status >= 300) {
      response.resume();
      throw AppError.badRequest(`A página respondeu com erro (${status}).`);
    }

    const contentType = (response.headers['content-type'] ?? '')
      .split(';')[0]!
      .trim()
      .toLowerCase();
    if (!profile.acceptedTypes.includes(contentType)) {
      response.resume();
      throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', profile.wrongTypeMessage);
    }

    if (Number(response.headers['content-length']) > profile.maxBytes) {
      response.destroy();
      throw tooLarge(profile);
    }

    return {
      url: url.toString(),
      contentType,
      body: await readLimited(response, signal, profile),
    };
  }
}

async function readLimited(
  response: IncomingMessage,
  signal: AbortSignal,
  profile: ResourceProfile,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of response) {
      size += (chunk as Buffer).length;
      if (size > profile.maxBytes) {
        response.destroy();
        throw tooLarge(profile);
      }
      chunks.push(chunk as Buffer);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (signal.aborted) throw tooSlow();
    throw AppError.badRequest('Não foi possível ler a página.');
  }
  return Buffer.concat(chunks);
}
