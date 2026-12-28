import { beforeEach, expect, it } from 'vitest';
import { clearDatabase } from '../test/helpers';
import {
  addSite,
  addUser,
  changePassword,
  getProfile,
  hasUsers,
  removeUser,
  setUpDevice,
  signIn,
  signOut,
} from './accounts';

beforeEach(clearDatabase);

it('sets up the first administrator once', async () => {
  expect(await hasUsers()).toBe(false);
  await setUpDevice('Office', 'a good password');
  expect(await getProfile()).toMatchObject({ username: 'Office', role: 'admin' });
  await expect(setUpDevice('Other', 'a good password')).rejects.toThrow('already set up');
});

it('signs a site login in and out', async () => {
  const site = await addSite('North yard', 'Salem');
  await addUser('Ravi', 'a good password', site.id);
  await expect(signIn('Ravi', 'something else')).rejects.toThrow('wrong');
  await expect(signIn('Nobody', 'a good password')).rejects.toThrow('wrong');
  await signIn(' RAVI ', 'a good password');
  expect(await getProfile()).toMatchObject({ role: 'site', site: { name: 'North yard' } });
  await signOut();
  expect(await getProfile()).toBeNull();
});

it('refuses weak passwords and names that are taken', async () => {
  await expect(setUpDevice('Office', 'short')).rejects.toMatchObject({ field: 'password' });
  await addSite('North yard', '');
  await expect(addSite('north  YARD', '')).rejects.toMatchObject({ field: 'name' });
  await addUser('Office', 'a good password', null);
  await expect(addUser('office', 'a good password', null)).rejects.toMatchObject({
    field: 'username',
  });
  await expect(addUser('Ravi', 'a good password', 'no such site')).rejects.toThrow('site');
});

it('changes passwords and removes other logins only', async () => {
  await setUpDevice('Office', 'a good password');
  await addUser('Helper', 'a good password', null);
  await changePassword('office', 'a better password');
  await expect(signIn('Office', 'a good password')).rejects.toThrow('wrong');
  await signIn('Office', 'a better password');
  await expect(removeUser('office')).rejects.toThrow('cannot remove');
  await removeUser('helper');
  await expect(signIn('Helper', 'a good password')).rejects.toThrow('wrong');
});
