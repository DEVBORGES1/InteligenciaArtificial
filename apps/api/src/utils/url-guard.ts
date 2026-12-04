import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { AppError } from './app-error.js';

function isPrivateIpv4(ip: string): boolean {
  const [a = 0, b = 0] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/** Expands an IPv6 literal (with "::" and an optional dotted tail) into 8 16-bit groups. */
function ipv6Groups(address: string): number[] | null {
  let text = address.toLowerCase();
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(text)?.[1];
  if (tail) {
    const [a = 0, b = 0, c = 0, d = 0] = tail.split('.').map(Number);
    text = `${text.slice(0, -tail.length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const rest = halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [
    ...head,
    ...Array<string>(halves.length === 2 ? missing : 0).fill('0'),
    ...rest,
  ].map((group) => Number.parseInt(group, 16));
  return groups.length === 8 && groups.every((g) => g >= 0 && g <= 0xffff) ? groups : null;
}

const toIpv4 = (high: number, low: number) => `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;

/**
 * True for loopback, private, link-local, CGNAT, multicast and other non-public addresses,
 * including IPv4 addresses hidden inside IPv6 (mapped, NAT64, 6to4 and IPv4-compatible).
 */
export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) return isPrivateIpv4(address);

  const groups = ipv6Groups(address);
  if (!groups) return true; // Unparseable: refuse rather than guess.
  const [g0 = 0, g1 = 0, g2 = 0, g3 = 0, g4 = 0, g5 = 0, g6 = 0, g7 = 0] = groups;

  if (groups.every((g) => g === 0) || (groups.slice(0, 7).every((g) => g === 0) && g7 === 1)) {
    return true; // :: and ::1
  }
  const leadingZeros = groups.slice(0, 5).every((g) => g === 0);
  if (leadingZeros && g5 === 0xffff) return isPrivateIpv4(toIpv4(g6, g7)); // ::ffff:a.b.c.d
  if (leadingZeros && g5 === 0) return isPrivateIpv4(toIpv4(g6, g7)); // ::a.b.c.d (deprecated)
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return isPrivateIpv4(toIpv4(g6, g7)); // NAT64
  }
  if (g0 === 0x2002) return isPrivateIpv4(toIpv4(g1, g2)); // 6to4

  return (
    (g0 & 0xfe00) === 0xfc00 || // fc00::/7 unique local
    (g0 & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (g0 & 0xff00) === 0xff00 // multicast
  );
}

type Resolver = (hostname: string) => Promise<string[]>;

const defaultResolver: Resolver = async (hostname) =>
  (await lookup(hostname, { all: true })).map((entry) => entry.address);

/**
 * SSRF guard for user-supplied URLs: only http(s), no credentials, and every resolved address
 * must be public. Callers must still connect to the validated address (or re-validate each
 * redirect) to avoid DNS rebinding.
 */
export async function assertPublicHttpUrl(
  rawUrl: string,
  resolve: Resolver = defaultResolver,
): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw AppError.badRequest('URL inválida.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw AppError.badRequest('Apenas URLs http e https são permitidas.');
  }
  if (url.username || url.password)
    throw AppError.badRequest('URLs com credenciais não são permitidas.');

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.internal')
  ) {
    throw AppError.badRequest('Endereço não permitido.');
  }

  let addresses: string[];
  if (isIP(hostname)) {
    addresses = [hostname];
  } else {
    try {
      addresses = await resolve(hostname);
    } catch {
      throw AppError.badRequest('Não foi possível resolver o endereço da URL.');
    }
  }

  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw AppError.badRequest('Endereço não permitido.');
  }
  return url;
}
