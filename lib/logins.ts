export interface Credentials {
  username: string;
  password: string;
}

export type Logins = Record<string, Credentials>;

export const STORAGE_KEY = 'logins';

export interface AuthChallenge {
  url: string;
  type: string;
  isProxy: boolean;
  initiator?: string;
  originUrl?: string;
  documentUrl?: string;
}

export function normalizeOrigin(input: string): string | undefined {
  const trimmed = input.trim();
  if (trimmed === '') return undefined;
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  if (url.hostname === '' || url.username !== '' || url.password !== '') return undefined;
  return url.origin;
}

export function permissionPattern(origin: string): string {
  const url = new URL(origin);
  return `${url.protocol}//${url.hostname}/*`;
}

export function isInsecure(origin: string): boolean {
  const { protocol, hostname } = new URL(origin);
  return (
    protocol === 'http:' &&
    hostname !== 'localhost' &&
    hostname !== '127.0.0.1' &&
    hostname !== '[::1]' &&
    !hostname.endsWith('.localhost')
  );
}

function originOf(url: string | undefined): string | undefined {
  if (url === undefined || url === 'null') return undefined;
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

export function credentialsFor(challenge: AuthChallenge, logins: Logins): Credentials | undefined {
  if (challenge.isProxy) return undefined;
  const target = originOf(challenge.url);
  if (target === undefined || !Object.hasOwn(logins, target)) return undefined;
  if (challenge.type !== 'main_frame') {
    // A foreign page must not get authenticated subresources or frames of a saved site.
    const source = originOf(challenge.initiator ?? challenge.documentUrl ?? challenge.originUrl);
    if (source !== target) return undefined;
  }
  return logins[target];
}
