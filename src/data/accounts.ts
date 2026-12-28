import { hashPassword, verifyPassword } from '../lib/password';
import { db, getMeta, setMeta } from './db';
import { UserError } from './errors';
import type { Profile, Site, User } from './types';

const MIN_PASSWORD_LENGTH = 8;

const toKey = (name: string) => name.trim().toLowerCase();

function checkCredentials(username: string, password: string) {
  if (!username.trim()) throw new UserError('Enter a user name.', 'username');
  checkPassword(password);
}

function checkPassword(password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new UserError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`, 'password');
  }
}

export async function hasUsers(): Promise<boolean> {
  return (await db.users.count()) > 0;
}

/** Creates the first login of this device, an administrator, and signs in. */
export async function setUpDevice(username: string, password: string): Promise<void> {
  checkCredentials(username, password);
  const user: User = {
    key: toKey(username),
    username: username.trim(),
    password: await hashPassword(password),
    siteId: null,
  };
  await db.transaction('rw', db.users, db.meta, async () => {
    if (await hasUsers()) throw new UserError('This device is already set up. Sign in instead.');
    await db.users.add(user);
    await setMeta('session', user.key);
  });
}

export async function signIn(username: string, password: string): Promise<void> {
  const user = await db.users.get(toKey(username));
  if (!user || !(await verifyPassword(password, user.password))) {
    throw new UserError('User name or password is wrong.');
  }
  await setMeta('session', user.key);
}

export async function signOut(): Promise<void> {
  await db.meta.delete('session');
}

/** The signed-in person, or null. */
export async function getProfile(): Promise<Profile | null> {
  const key = await getMeta('session');
  const user = key ? await db.users.get(key) : undefined;
  if (!user) return null;
  const { username } = user;
  if (user.siteId === null) return { key: user.key, username, role: 'admin' };
  const site = await db.sites.get(user.siteId);
  return site ? { key: user.key, username, role: 'site', site } : null;
}

export async function addSite(name: string, place: string): Promise<Site> {
  const site: Site = {
    id: crypto.randomUUID(),
    name: name.trim().replace(/\s+/g, ' '),
    nameKey: toKey(name).replace(/\s+/g, ' '),
    place: place.trim(),
  };
  if (!site.name) throw new UserError('Enter the site name.', 'name');
  await db.transaction('rw', db.sites, db.meta, async () => {
    if (await db.sites.get({ nameKey: site.nameKey })) {
      throw new UserError(`There is already a site called ${site.name}.`, 'name');
    }
    await db.sites.add(site);
    await setMeta('changedAt', new Date().toISOString());
  });
  return site;
}

/** Adds a login. Without a site it is an administrator. */
export async function addUser(
  username: string,
  password: string,
  siteId: string | null,
): Promise<void> {
  checkCredentials(username, password);
  const user: User = {
    key: toKey(username),
    username: username.trim(),
    password: await hashPassword(password),
    siteId,
  };
  await db.transaction('rw', db.users, db.sites, async () => {
    if (siteId !== null && !(await db.sites.get(siteId))) {
      throw new UserError('Choose a site.', 'siteId');
    }
    if (await db.users.get(user.key)) {
      throw new UserError(`The user name ${user.username} is already in use.`, 'username');
    }
    await db.users.add(user);
  });
}

export async function changePassword(userKey: string, password: string): Promise<void> {
  checkPassword(password);
  await db.users.update(userKey, { password: await hashPassword(password) });
}

export async function removeUser(userKey: string): Promise<void> {
  await db.transaction('rw', db.users, db.drafts, db.meta, async () => {
    if ((await getMeta('session')) === userKey) {
      throw new UserError('You cannot remove the login you are using.');
    }
    await db.users.delete(userKey);
    await db.drafts.delete(userKey);
  });
}

export const listSites = () => db.sites.orderBy('nameKey').toArray();
export const listUsers = () => db.users.orderBy('key').toArray();
