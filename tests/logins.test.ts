import { describe, expect, it } from 'vitest';
import {
  type AuthChallenge,
  credentialsFor,
  isInsecure,
  normalizeOrigin,
  permissionPattern,
} from '../lib/logins';

const login = { username: 'user', password: 'secret' };
const logins = { 'https://wiki.example.com': login };

function challenge(overrides: Partial<AuthChallenge>): AuthChallenge {
  return { url: 'https://wiki.example.com/page', type: 'main_frame', isProxy: false, ...overrides };
}

describe('normalizeOrigin', () => {
  it('adds https to bare hosts', () => {
    expect(normalizeOrigin(' wiki.example.com/path ')).toBe('https://wiki.example.com');
  });

  it('keeps scheme and non-default port', () => {
    expect(normalizeOrigin('http://10.0.0.1:8080/x')).toBe('http://10.0.0.1:8080');
    expect(normalizeOrigin('https://example.com:443/')).toBe('https://example.com');
  });

  it('rejects other schemes, embedded credentials and garbage', () => {
    expect(normalizeOrigin('ftp://example.com')).toBeUndefined();
    expect(normalizeOrigin('https://a:b@example.com')).toBeUndefined();
    expect(normalizeOrigin('')).toBeUndefined();
    expect(normalizeOrigin('https://')).toBeUndefined();
  });
});

describe('permissionPattern', () => {
  it('drops the port', () => {
    expect(permissionPattern('https://example.com:8443')).toBe('https://example.com/*');
  });
});

describe('isInsecure', () => {
  it('flags http except loopback', () => {
    expect(isInsecure('http://example.com')).toBe(true);
    expect(isInsecure('http://localhost:3000')).toBe(false);
    expect(isInsecure('https://example.com')).toBe(false);
  });
});

describe('credentialsFor', () => {
  it('fills top-level navigations to the saved origin', () => {
    expect(credentialsFor(challenge({}), logins)).toEqual(login);
  });

  it('ignores other origins, schemes and ports', () => {
    expect(credentialsFor(challenge({ url: 'https://evil.example.com/' }), logins)).toBeUndefined();
    expect(credentialsFor(challenge({ url: 'http://wiki.example.com/' }), logins)).toBeUndefined();
    expect(
      credentialsFor(challenge({ url: 'https://wiki.example.com:8443/' }), logins),
    ).toBeUndefined();
  });

  it('ignores proxy challenges', () => {
    expect(credentialsFor(challenge({ isProxy: true }), logins)).toBeUndefined();
  });

  it('fills subresources requested by the site itself', () => {
    expect(
      credentialsFor(challenge({ type: 'image', initiator: 'https://wiki.example.com' }), logins),
    ).toEqual(login);
    expect(
      credentialsFor(
        challenge({ type: 'xmlhttprequest', documentUrl: 'https://wiki.example.com/a' }),
        logins,
      ),
    ).toEqual(login);
  });

  it('refuses subresources and frames requested by other sites', () => {
    expect(
      credentialsFor(challenge({ type: 'sub_frame', initiator: 'https://evil.com' }), logins),
    ).toBeUndefined();
    expect(
      credentialsFor(challenge({ type: 'image', documentUrl: 'https://evil.com/' }), logins),
    ).toBeUndefined();
    expect(credentialsFor(challenge({ type: 'image', initiator: 'null' }), logins)).toBeUndefined();
    expect(credentialsFor(challenge({ type: 'image' }), logins)).toBeUndefined();
  });

  it('ignores inherited object keys', () => {
    expect(credentialsFor(challenge({ url: 'https://constructor/' }), {})).toBeUndefined();
  });
});
