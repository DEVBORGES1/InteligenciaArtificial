import { describe, expect, it } from 'vitest';
import { assertPublicHttpUrl, isPrivateAddress } from '../src/utils/url-guard.js';

const publicResolver = async () => ['93.184.216.34'];

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('blocks %s', (address) => expect(isPrivateAddress(address)).toBe(true));

  it.each(['8.8.8.8', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111'])('allows %s', (a) =>
    expect(isPrivateAddress(a)).toBe(false),
  );
});

describe('assertPublicHttpUrl', () => {
  it('accepts a public https URL', async () => {
    const url = await assertPublicHttpUrl('https://example.com/a?b=1', publicResolver);
    expect(url.hostname).toBe('example.com');
  });

  it.each([
    'ftp://example.com',
    'file:///etc/passwd',
    'javascript:alert(1)',
    'not a url',
    'http://user:pass@example.com',
    'http://localhost:3333',
    'http://foo.localhost',
    'http://127.0.0.1',
    'http://[::1]/',
    'http://169.254.169.254/latest/meta-data',
  ])('rejects %s', async (raw) => {
    await expect(assertPublicHttpUrl(raw, publicResolver)).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('rejects hostnames that resolve to private addresses', async () => {
    await expect(
      assertPublicHttpUrl('https://evil.example', async () => ['93.184.216.34', '10.0.0.5']),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects unresolvable hostnames', async () => {
    await expect(
      assertPublicHttpUrl('https://nope.example', async () => {
        throw new Error('ENOTFOUND');
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
