import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Field } from '../components/Field';
import { messageOf, UserError } from '../data/errors';
import {
  deleteDraft,
  getDraft,
  listMaterialNames,
  MAX_ITEMS,
  MAX_NUMBER,
  saveDraft,
  saveReceipt,
  suggestMrlNo,
} from '../data/receipts';
import type { SiteProfile } from '../data/types';
import { formatPaise } from '../lib/format';
import { useSiteProfile } from '../session';
import {
  emptyItem,
  emptySlip,
  slipTotal,
  toNewReceipt,
  type ItemForm,
  type SlipForm,
} from './slipForm';

const DRAFT_DELAY_MS = 300;
const NUMBER = {
  type: 'number',
  inputMode: 'decimal',
  step: '0.001',
  min: '0',
  max: MAX_NUMBER,
  required: true,
} as const;

export function NewSlipPage() {
  const profile = useSiteProfile();
  const { key, site } = profile;
  const [start, setStart] = useState<{ form: SlipForm; suggested: string }>();

  useEffect(() => {
    let current = true;
    void Promise.all([getDraft(key), suggestMrlNo(site.id)]).then(([draft, suggested]) => {
      if (!current) return;
      const form = { ...emptySlip(site.place), ...(draft as Partial<SlipForm> | undefined) };
      setStart({ form: { ...form, mrlNo: form.mrlNo || suggested }, suggested });
    });
    return () => {
      current = false;
    };
  }, [key, site.id, site.place]);

  return start ? (
    <SlipEditor profile={profile} start={start.form} suggested={start.suggested} />
  ) : null;
}

interface SlipEditorProps {
  profile: SiteProfile;
  start: SlipForm;
  suggested: string;
}

function SlipEditor({ profile, start, suggested }: SlipEditorProps) {
  const navigate = useNavigate();
  const materialListId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string | undefined }>();
  const materialNames = useLiveQuery(listMaterialNames) ?? [];

  useEffect(() => {
    if (form === start || saving) return;
    const draft = { ...form, mrlNo: form.mrlNo === suggested ? '' : form.mrlNo };
    const timer = setTimeout(() => void saveDraft(profile.key, draft), DRAFT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, start, suggested, saving, profile.key]);

  useEffect(() => {
    const input = error?.field && formRef.current?.elements.namedItem(error.field);
    if (input instanceof HTMLElement) input.focus();
  }, [error]);

  const change = (changes: Partial<SlipForm>) => setForm({ ...form, ...changes });
  const changeItem = (id: string, changes: Partial<ItemForm>) =>
    change({ items: form.items.map((item) => (item.id === id ? { ...item, ...changes } : item)) });

  const errorFor = (name: string) => (error?.field === name ? error.message : undefined);
  const slipField = (name: Exclude<keyof SlipForm, 'registered' | 'items'>) => ({
    name,
    value: form[name],
    error: errorFor(name),
    onChange: (event: { target: HTMLInputElement }) => change({ [name]: event.target.value }),
  });
  const itemField = (item: ItemForm, index: number, name: Exclude<keyof ItemForm, 'id'>) => ({
    name: `items.${index}.${name}`,
    value: item[name],
    error: errorFor(`items.${index}.${name}`),
    onChange: (event: { target: HTMLInputElement }) =>
      changeItem(item.id, { [name]: event.target.value }),
  });

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(undefined);
    try {
      const saved = await saveReceipt(profile, toNewReceipt(form));
      await deleteDraft(profile.key);
      void navigator.storage?.persist?.();
      await navigate('/site', { state: { saved } });
    } catch (problem) {
      setSaving(false);
      setError({
        message: messageOf(
          problem,
          'This device could not store the slip. Free some space and press Save again. Do not close this page.',
        ),
        field: problem instanceof UserError ? problem.field : undefined,
      });
    }
  }

  const total = slipTotal(form);

  return (
    <form ref={formRef} className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <h1 className="mb-2 sm:mb-6">Add received material</h1>

      <fieldset className="group-box" disabled={saving}>
        <legend>Slip</legend>
        <div className="fields">
          <Field
            label={suggested ? 'MRL number' : 'MRL number, type the first one'}
            required
            maxLength={40}
            {...slipField('mrlNo')}
          />
          <Field label="Received date" type="date" required {...slipField('receivedDate')} />
          <Field label="Place" maxLength={200} {...slipField('place')} />
          <Field label="Bill number" required maxLength={60} {...slipField('billNo')} />
          <Field label="Bill date" type="date" {...slipField('billDate')} />
          <Field label="Purchase order number" required maxLength={60} {...slipField('poNo')} />
          <Field label="Purchase order date" type="date" {...slipField('poDate')} />
          <Field label="Supplier name" required maxLength={200} {...slipField('supplier')} />
          <label className="block text-sm font-medium">
            Dealer
            <select
              className="input"
              value={form.registered ? 'yes' : 'no'}
              onChange={(event) => change({ registered: event.target.value === 'yes' })}
            >
              <option value="yes">Registered for GST</option>
              <option value="no">Not registered</option>
            </select>
          </label>
          {form.registered && (
            <Field
              label="Supplier GST number"
              required
              maxLength={20}
              autoCapitalize="characters"
              {...slipField('supplierGst')}
            />
          )}
          <Field label="Transport" maxLength={200} {...slipField('transport')} />
          <Field label="Unloading site" maxLength={200} {...slipField('unloading')} />
        </div>
      </fieldset>

      <datalist id={materialListId}>
        {materialNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {form.items.map((item, index) => (
        <fieldset key={item.id} className="group-box" disabled={saving}>
          <legend>{form.items.length === 1 ? 'Material' : `Material ${index + 1}`}</legend>
          <div className="fields">
            <Field
              label="Material description"
              required
              maxLength={300}
              list={materialListId}
              {...itemField(item, index, 'material')}
            />
            <Field label="Unit" required maxLength={12} {...itemField(item, index, 'unit')} />
            <Field label="Bill quantity" {...NUMBER} {...itemField(item, index, 'billQty')} />
            <Field
              label="Received quantity"
              {...NUMBER}
              min="0.001"
              {...itemField(item, index, 'received')}
            />
            <Field label="Rate ₹" {...NUMBER} {...itemField(item, index, 'rate')} />
            {form.registered && (
              <Field label="GST %" {...NUMBER} max="100" {...itemField(item, index, 'gst')} />
            )}
            <Field
              label="Test certificate number, if any"
              maxLength={80}
              {...itemField(item, index, 'tcNo')}
            />
            <Field label="Remarks" maxLength={200} {...itemField(item, index, 'remarks')} />
          </div>
          {form.items.length > 1 && (
            <button
              type="button"
              className="btn mt-4"
              onClick={() => change({ items: form.items.filter(({ id }) => id !== item.id) })}
            >
              Remove material {index + 1}
            </button>
          )}
        </fieldset>
      ))}

      <button
        type="button"
        className="btn justify-self-start"
        disabled={saving || form.items.length >= MAX_ITEMS}
        onClick={() => change({ items: [...form.items, emptyItem()] })}
      >
        Add another material
      </button>

      {error && !error.field && (
        <p role="alert" className="font-medium text-bad">
          {error.message}
        </p>
      )}
      <div className="glass glass-strong sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[1.9rem] p-2 pl-6">
        <Link to="/site" className="mr-auto">
          Back to the slips
        </Link>
        {total !== undefined && (
          <p className="text-soft">
            Slip total with GST <b className="text-lg text-ink">₹{formatPaise(total)}</b>
          </p>
        )}
        <button className="btn btn-main min-h-12 px-7" disabled={saving}>
          {saving ? 'Saving…' : 'Save slip'}
        </button>
      </div>
    </form>
  );
}
