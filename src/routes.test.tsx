import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { addUser } from './data/accounts';
import { db, setMeta } from './data/db';
import { getDraft, listReceipts, saveReceipt, setIssued } from './data/receipts';
import { routes } from './routes';
import firstVersionBackup from './test/first-version-backup.json';
import { clearDatabase, createSiteProfile, newItem, newReceipt } from './test/helpers';

const PASSWORD = 'a good password';

beforeEach(async () => {
  await clearDatabase();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
  return userEvent.setup();
}

/** Creates a site with a login and signs in with it. */
async function signInAsSite(name: string) {
  const profile = await createSiteProfile(name);
  await addUser(name, PASSWORD, profile.site.id);
  await setMeta('session', profile.key);
  return profile;
}

async function signInAsAdmin() {
  await addUser('Office', PASSWORD, null);
  await setMeta('session', 'office');
}

it('goes from a new device to a site login', async () => {
  const user = open('/');
  await screen.findByRole('heading', { name: 'Set up this device' });
  await user.type(screen.getByLabelText('User name'), 'Office');
  await user.type(screen.getByLabelText('Password'), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Create administrator' }));

  await user.click(await screen.findByRole('link', { name: 'Add a site' }));
  await user.type(await screen.findByLabelText('Site name'), 'North yard');
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await screen.findByText(/North yard added/);
  await user.selectOptions(screen.getByLabelText('Can open'), 'North yard');
  await user.type(screen.getByLabelText('User name'), 'Ravi');
  await user.type(screen.getByLabelText(/^Password/), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Add login' }));
  await screen.findByText('Ravi can now sign in on this device.');

  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign in' });
  await user.type(screen.getByLabelText('User name'), 'ravi');
  await user.type(screen.getByLabelText('Password'), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'North yard' });
}, 20_000);

it('asks for a site before a site login can be made', async () => {
  await signInAsAdmin();
  const user = open('/admin/accounts');
  await screen.findByText(/^Add a site first/);
  await user.type(screen.getByLabelText('Site name'), 'North yard');
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await screen.findByRole('option', { name: 'North yard' });
  expect(screen.queryByText(/^Add a site first/)).not.toBeInTheDocument();
});

it('explains why the login in use cannot be removed', async () => {
  await signInAsAdmin();
  const user = open('/admin/accounts');
  await user.click(await screen.findByRole('button', { name: 'Change Office' }));
  await screen.findByText(/You are signed in with this login/);
  expect(screen.queryByRole('button', { name: /Remove login/ })).not.toBeInTheDocument();
});

it('shows a wrong password as an error', async () => {
  await addUser('Office', PASSWORD, null);
  const user = open('/login');
  await user.type(await screen.findByLabelText('User name'), 'Office');
  await user.type(screen.getByLabelText('Password'), 'something else');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('User name or password is wrong.');
});

it('keeps each role on its own pages', async () => {
  await signInAsSite('North');
  open('/admin');
  await screen.findByRole('heading', { name: 'North' });
});

it('saves a slip with two materials, points at mistakes and keeps a draft', async () => {
  await signInAsSite('North');
  const user = open('/site/new');
  const type = async (label: string, text: string, index = 0) => {
    const input = screen.getAllByLabelText(label)[index]!;
    await user.clear(input);
    await user.type(input, text);
  };
  await screen.findByRole('heading', { name: 'Add received material' });
  await type('MRL number, type the first one', 'MRL/001');
  await type('Bill number', 'B7');
  await type('Purchase order number', 'P7');
  await type('Supplier name', 'Pipe Traders');
  await type('Supplier GST number', '27AAPFU0939F1ZW');
  await user.click(screen.getByRole('button', { name: 'Add another material' }));
  for (const [index, material] of ['MS Pipe 50 x 3 mm', 'Valve'].entries()) {
    await type('Material description', material, index);
    await type('Bill quantity', '10', index);
    await type('Received quantity', '10', index);
    await type('Rate ₹', '100', index);
  }
  expect(screen.getByText('₹2,360.00')).toBeInTheDocument();
  await waitFor(async () => expect(await getDraft('north')).toMatchObject({ billNo: 'B7' }));

  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('GST number is not valid');
  await waitFor(() => expect(screen.getByLabelText('Supplier GST number')).toHaveFocus());

  await type('Supplier GST number', '27aapfu0939f1zv');
  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  await screen.findByText('Saved as MRL/001');
  const slip = await screen.findByRole('region', { name: 'MRL/001' });
  expect(within(slip).getAllByRole('row')).toHaveLength(3);
  expect(await db.drafts.count()).toBe(0);
}, 20_000);

it('changes an issued quantity and refuses too much', async () => {
  const profile = await signInAsSite('North');
  await saveReceipt(profile, newReceipt({ mrlNo: '1' }));
  const user = open('/site');
  const input = await screen.findByLabelText('Issued, MS Pipe 50 x 3 mm, MRL 1');
  await user.clear(input);
  await user.type(input, '4{Enter}');
  await screen.findByRole('cell', { name: '6' });

  await user.clear(input);
  await user.type(input, '11{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent('between 0 and 10');
  expect(input).toHaveValue(4);
});

it('leads a new administrator to the first slip', async () => {
  await signInAsAdmin();
  open('/admin');
  await screen.findByRole('link', { name: 'Add a site' });
  await createSiteProfile('North');
  await screen.findByRole('link', { name: 'Add a login for the site' });
});

it('keeps the filters when moving between reports', async () => {
  const north = await createSiteProfile('North');
  const south = await createSiteProfile('South');
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  await saveReceipt(south, newReceipt({ mrlNo: '1', items: [newItem({ material: 'Valve' })] }));
  const [slip] = await listReceipts(south.site.id);
  await setIssued(south, slip!.id, slip!.items[0]!.id, 0, 4);
  await signInAsAdmin();
  const user = open('/admin');
  await user.selectOptions(await screen.findByLabelText('Site'), 'South');

  await user.click(screen.getByRole('link', { name: 'Stock' }));
  await screen.findByRole('heading', { name: 'Stock' });
  expect(screen.getByRole('rowheader', { name: 'Valve' })).toBeInTheDocument();
  expect(screen.queryByText('MS Pipe 50 x 3 mm')).not.toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: 'Slips' }));
  await screen.findByRole('button', { name: 'Download for Excel' });
  expect(screen.getAllByRole('row')).toHaveLength(2);

  await user.click(screen.getByRole('link', { name: 'Issue history' }));
  await screen.findByRole('cell', { name: '+4 Nos' });
});

it('sums all sites on the dashboard and filters them', async () => {
  const north = await createSiteProfile('North');
  const south = await createSiteProfile('South');
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  await saveReceipt(south, newReceipt({ mrlNo: '1', items: [newItem({ material: 'Valve' })] }));
  await signInAsAdmin();
  const user = open('/admin');
  const total = async () => (await screen.findByText('Total with GST')).parentElement;
  expect(await total()).toHaveTextContent('₹2,360.00');
  await user.type(screen.getByLabelText('Search'), 'valve');
  expect(await total()).toHaveTextContent('₹1,180.00');
  await user.type(screen.getByLabelText('Search'), 'nothing');
  await screen.findByText('Nothing matches these filters.');
});

it('adds a backup file after showing what is in it', async () => {
  await signInAsAdmin();
  const user = open('/admin/backup');
  const file = new File([JSON.stringify(firstVersionBackup)], 'old.json', {
    type: 'application/json',
  });
  await user.upload(await screen.findByLabelText('Backup file'), file);
  await screen.findByText(/2 slips will be new on this device/);
  expect(await db.receipts.count()).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Add to this device' }));
  await screen.findByText(/Added 2 slips/);
  expect(await db.receipts.count()).toBe(2);
});
