import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { addUser } from './data/accounts';
import { db, setMeta } from './data/db';
import { getDraft, listReceipts, saveReceipt, setIssued } from './data/receipts';
import { routes } from './routes';
import { forgetTour, hasSeen, markSeen, requestTour } from './tour/progress';
import firstVersionBackup from './test/first-version-backup.json';
import { clearDatabase, createSiteProfile, newItem, newReceipt } from './test/helpers';

const PASSWORD = 'a good password';

beforeEach(async () => {
  await clearDatabase();
  for (const user of ['north', 'ravi']) markSeen(user, 'story', 'guide');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
  return userEvent.setup();
}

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

const named = (label: string) =>
  new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*?$`);

async function choose(user: ReturnType<typeof userEvent.setup>, label: string, option: string) {
  await user.click(screen.getByLabelText(named(label), { selector: 'button' }));
  await user.click(await screen.findByRole('option', { name: option }));
}

it('shows the tour to an added user once, and to an administrator only on request', async () => {
  forgetTour();
  await signInAsSite('North');
  const user = open('/site');
  const tour = await screen.findByRole('dialog', { name: 'App tour' });
  expect(tour).toHaveTextContent('Welcome to North, North.');
  await user.click(screen.getByRole('button', { name: 'Start the tour' }));
  fireEvent.change(await screen.findByRole('slider', { name: /^Pipes you counted/ }), {
    target: { value: '90' },
  });
  expect(await screen.findByText(/^10 missing, worth ₹17,110/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Skip' }));
  await waitFor(() => expect(tour).not.toBeInTheDocument());
  expect([hasSeen('story', 'north'), hasSeen('guide', 'north')]).toEqual([true, true]);
  expect(hasSeen('story', 'ravi')).toBe(false);

  await signInAsAdmin();
  await screen.findByRole('heading', { name: 'Your first site is three steps away' });
  expect(screen.queryByRole('dialog', { name: 'App tour' })).not.toBeInTheDocument();
  act(() => requestTour());
  expect(await screen.findByRole('dialog', { name: 'App tour' })).toHaveTextContent(
    'your whole company on one wall',
  );
  act(() => markSeen('office', 'story', 'guide'));
});

it('goes from a new device to a site login', async () => {
  const user = open('/');
  await screen.findByRole('heading', { name: 'Set up this device' });
  await user.type(screen.getByLabelText(named('User name')), 'Office');
  await user.type(screen.getByLabelText(named('Password'), { selector: 'input' }), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Create administrator' }));

  await user.click(await screen.findByRole('link', { name: 'Add a site' }));
  await user.type(await screen.findByLabelText(named('Site name')), 'North yard');
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await screen.findByText(/North yard added/);
  await choose(user, 'Can open', 'North yard');
  await user.type(screen.getByLabelText(named('User name')), 'Ravi');
  await user.type(screen.getByLabelText(/^Password/, { selector: 'input' }), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Add login' }));
  await screen.findByText('Ravi can now sign in on this device.');

  await user.click(screen.getByRole('button', { name: /^(?!Change).*Office/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign in' });
  await user.type(screen.getByLabelText(named('User name')), 'ravi');
  await user.type(screen.getByLabelText(named('Password'), { selector: 'input' }), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'North yard' });
}, 20_000);

it('asks for a site before a site login can be made', async () => {
  await signInAsAdmin();
  const user = open('/admin/accounts');
  await screen.findByText(/^Add a site first/);
  await user.type(screen.getByLabelText(named('Site name')), 'North yard');
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await user.click(screen.getByLabelText(named('Can open'), { selector: 'button' }));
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
  await user.type(await screen.findByLabelText(named('User name')), 'Office');
  await user.type(
    screen.getByLabelText(named('Password'), { selector: 'input' }),
    'something else',
  );
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('User name or password is wrong.')).toBeInTheDocument();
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
    const input = screen.getAllByLabelText(named(label), { selector: 'input' })[index]!;
    await user.clear(input);
    await user.type(input, text);
  };
  await screen.findByRole('heading', { name: 'Add received material' });
  await type('MRL number', 'MRL/001');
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
    await user.click(screen.getAllByLabelText(named('Unit'), { selector: 'button' })[index]!);
    await user.click(await screen.findByRole('option', { name: 'mts' }));
  }
  expect(screen.getByText('TOTAL ₹').parentElement).toHaveTextContent('2,360.00');
  await user.click(screen.getAllByLabelText(named('GST'), { selector: 'button' })[1]!);
  await user.click(await screen.findByRole('option', { name: 'Custom' }));
  await type('Custom GST %', '5.5');
  expect(screen.getByText('TOTAL ₹').parentElement).toHaveTextContent('2,235.00');
  await type('Bill date', '5 jan 2026');
  await type('Invoice number', 'INV 9');
  await type('Invoice date', '6.1.26');
  await type('Purchase order date', '31.02.2026');
  await user.tab();
  expect(await screen.findByRole('alert')).toHaveTextContent('Type a date like 29.12.2026.');
  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  expect(await db.receipts.count()).toBe(0);
  await type('Purchase order date', '1/2/26');
  await waitFor(async () => expect(await getDraft('north')).toMatchObject({ billNo: 'B7' }));

  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('GST number is not valid');
  await waitFor(() => expect(screen.getByLabelText(named('Supplier GST number'))).toHaveFocus());

  await type('Supplier GST number', '27aapfu0939f1zv');
  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  await screen.findByText('Saved as MRL/001');
  await screen.findByLabelText('Issued, MS Pipe 50 x 3 mm, MRL/001');
  await screen.findByLabelText('Issued, Valve, MRL/001');
  expect(await db.drafts.count()).toBe(0);
  expect((await db.receipts.toArray())[0]).toMatchObject({
    billDate: '2026-01-05',
    invoiceNo: 'INV 9',
    invoiceDate: '2026-01-06',
    poDate: '2026-02-01',
    items: [
      { unit: 'mts', gst: 18 },
      { unit: 'mts', gst: 5.5 },
    ],
  });
}, 20_000);

it('corrects and cancels a slip from the list', async () => {
  const profile = await signInAsSite('North');
  await saveReceipt(profile, newReceipt({ mrlNo: '1', items: [newItem({ unit: 'Kg' })] }));
  const user = open('/site');
  await user.click(await screen.findByRole('link', { name: 'Correct' }));
  await screen.findByRole('heading', { name: 'Correct MRL 1' });
  const received = screen.getByLabelText(named('Received quantity'), { selector: 'input' });
  await user.clear(received);
  await user.type(received, '8');
  await user.type(screen.getByLabelText(/^Why is it corrected/), 'Counted again');
  await user.click(screen.getByRole('button', { name: 'Save correction' }));
  await screen.findByText('Corrected MRL 1');
  const list = await screen.findByRole('list', { name: 'Changes to this slip' });
  expect(list).toHaveTextContent('Received quantity of MS Pipe 50 x 3 mm: 10 8');
  expect(list).toHaveTextContent('Reason: Counted again');

  await user.click(screen.getByRole('button', { name: 'Cancel slip' }));
  await user.type(screen.getByLabelText(/^Why is MRL 1 cancelled/), 'Wrong site');
  await user.click(screen.getByRole('button', { name: 'Cancel this slip' }));
  await user.click(await screen.findByRole('button', { name: /^Cancelled/ }));
  await user.click(await screen.findByRole('button', { name: 'Details of MRL 1' }));
  await user.click(await screen.findByRole('button', { name: 'Restore this slip' }));
  await waitFor(async () => expect((await listReceipts())[0]?.cancelled).toBe(false));
});

it('fills in the unit it knows and asks before saving a bill twice', async () => {
  const profile = await signInAsSite('North');
  const first = newReceipt({ mrlNo: '1', billNo: '77', items: [newItem({ unit: 'Kg' })] });
  await saveReceipt(profile, first);
  const user = open('/site/new');
  const type = (label: string, text: string) =>
    user.type(screen.getByLabelText(named(label), { selector: 'input' }), text);
  await screen.findByRole('heading', { name: 'Add received material' });
  await type('Bill number', '77');
  await type('Purchase order number', 'P7');
  await type('Supplier name', first.supplier);
  await type('Supplier GST number', first.supplierGst);
  await type('Material description', 'MS Pipe 50 x 3 mm');
  await waitFor(() =>
    expect(screen.getByLabelText(named('Unit'), { selector: 'button' })).toHaveTextContent('Kg'),
  );
  await type('Bill quantity', '5');
  await type('Received quantity', '5');
  await type('Rate ₹', '10');
  expect(await screen.findByRole('status')).toHaveTextContent('already entered as MRL 1 at North');
  await user.click(screen.getByRole('button', { name: 'Save slip' }));
  await user.click(await screen.findByRole('button', { name: 'Save anyway' }));
  await screen.findByText('Saved as MRL 2');
}, 20_000);

it('changes an issued quantity and refuses too much', async () => {
  const profile = await signInAsSite('North');
  await saveReceipt(profile, newReceipt({ mrlNo: '1' }));
  const user = open('/site');
  const input = await screen.findByLabelText('Issued, MS Pipe 50 x 3 mm, MRL 1');
  await user.clear(input);
  await user.type(input, '4{Enter}');
  await waitFor(() => expect(screen.getByText('Stock').parentElement).toHaveTextContent('6'));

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
  await user.click(await screen.findByRole('button', { name: 'Site: All sites' }));
  await user.click(await screen.findByRole('menuitemcheckbox', { name: 'South' }));

  await user.click(screen.getByRole('link', { name: 'Stock' }));
  await screen.findByRole('heading', { name: 'Stock' });
  expect(screen.getByRole('rowheader', { name: /Valve/ })).toBeInTheDocument();
  expect(screen.queryByText('MS Pipe 50 x 3 mm')).not.toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: 'Slips' }));
  await screen.findByRole('button', { name: 'Download Excel report' });
  expect(screen.getAllByRole('button', { name: /^Details of/ })).toHaveLength(1);

  await user.click(screen.getByRole('link', { name: 'History' }));
  await screen.findByRole('cell', { name: '+4 nos' });
});

it('sums all sites on the dashboard and filters them', async () => {
  const north = await createSiteProfile('North');
  const south = await createSiteProfile('South');
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  await saveReceipt(south, newReceipt({ mrlNo: '1', items: [newItem({ material: 'Valve' })] }));
  await signInAsAdmin();
  const user = open('/admin');
  const total = async () => (await screen.findByText('TOTAL ₹')).parentElement;
  expect(await total()).toHaveTextContent('2,360.00');
  await user.type(screen.getByLabelText('Search', { selector: 'input' }), 'valve');
  expect(await total()).toHaveTextContent('1,180.00');
  await user.type(screen.getByLabelText('Search', { selector: 'input' }), 'nothing');
  await screen.findByText('Nothing matches these filters.');
});

it('finds a material from anywhere with the keyboard', async () => {
  const south = await createSiteProfile('South');
  await saveReceipt(south, newReceipt({ mrlNo: '1', items: [newItem({ material: 'Valve' })] }));
  await saveReceipt(south, newReceipt());
  await signInAsAdmin();
  const user = open('/admin/accounts');
  await screen.findByRole('heading', { name: 'Sites and logins' });
  await user.keyboard('{Control>}k{/Control}');
  await user.type(await screen.findByRole('combobox', { name: 'Find anything' }), 'valv');
  await screen.findByRole('option', { name: /Valve/ });
  await user.keyboard('{Enter}');
  await screen.findByRole('heading', { name: 'Stock' });
  expect(screen.getByRole('rowheader', { name: /Valve/ })).toBeInTheDocument();
  expect(screen.queryByText('MS Pipe 50 x 3 mm')).not.toBeInTheDocument();
});

it('adds a backup file after showing what is in it', async () => {
  await signInAsAdmin();
  const user = open('/admin/backup');
  const file = new File([JSON.stringify(firstVersionBackup)], 'old.json', {
    type: 'application/json',
  });
  await user.upload(await screen.findByLabelText('Backup file', { selector: 'input' }), file);
  await screen.findByText(/2 slips will be new here/);
  expect(await db.receipts.count()).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Restore these slips' }));
  await screen.findByText(/Added 2 slips/);
  expect(await db.receipts.count()).toBe(2);
});
