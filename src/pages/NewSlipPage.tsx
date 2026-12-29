import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Field } from '../components/Field';
import { GstField } from '../components/GstField';
import { SelectFieldInput } from '../components/opensource-ui/select-field-input';
import { SwitchFieldInput } from '../components/opensource-ui/switch-field-input';
import { ThermalReceiptCard } from '../components/opensource-ui/thermal-receipt-card';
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
import { formatDate, formatPaise, formatQty, formatRate } from '../lib/format';
import { useSiteProfile } from '../session';
import {
  emptyItem,
  emptySlip,
  priceSlip,
  toNewReceipt,
  UNITS,
  type ItemForm,
  type SlipForm,
} from './slipForm';

const DRAFT_DELAY_MS = 300;
const FIELDS = 'grid gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-3';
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
      const items = form.items.map((item) => ({
        ...item,
        unit: UNITS.find((unit) => unit.toLowerCase() === item.unit.toLowerCase()) ?? '',
      }));
      setStart({ form: { ...form, items, mrlNo: form.mrlNo || suggested }, suggested });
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

  return (
    <form
      ref={formRef}
      className="grid items-start gap-x-6 gap-y-8 xl:grid-cols-[minmax(0,1fr)_20rem]"
      onSubmit={(event) => void submit(event)}
      onInvalidCapture={(event) => {
        const first = event.currentTarget.querySelector<HTMLElement>(
          'input:invalid, select:invalid',
        );
        if (first !== event.target) return;
        const box = first.matches('select') ? first.parentElement?.querySelector('button') : first;
        setTimeout(() => box?.focus());
      }}
    >
      <div className="grid min-w-0 gap-5">
        <h1>Add received material</h1>
        <fieldset className="surface min-w-0" disabled={saving}>
          <legend className="float-left mb-4 w-full text-sm font-semibold tracking-tight">
            Slip
          </legend>
          <div className={`${FIELDS} clear-both`}>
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
          <div className="mt-5">
            <SwitchFieldInput
              label="Supplier is registered for GST"
              hint="Turn this off if the supplier has no GST number."
              containerClassName="max-w-sm"
              checked={form.registered}
              onCheckedChange={(registered) => change({ registered })}
            />
          </div>
        </fieldset>

        <datalist id={materialListId}>
          {materialNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {form.items.map((item, index) => (
          <fieldset key={item.id} className="surface min-w-0" disabled={saving}>
            <legend className="float-left mb-4 w-full text-sm font-semibold tracking-tight">
              {form.items.length === 1 ? 'Material' : `Material ${index + 1}`}
            </legend>
            <div className={`${FIELDS} clear-both`}>
              <Field
                label="Material description"
                required
                maxLength={300}
                list={materialListId}
                {...itemField(item, index, 'material')}
              />
              <SelectFieldInput
                label="Unit"
                required
                placeholder="Choose…"
                errorMessage={errorFor(`items.${index}.unit`) ?? 'Choose a unit.'}
                error={Boolean(errorFor(`items.${index}.unit`))}
                containerClassName="max-w-none"
                options={UNITS.map((unit) => ({ value: unit, label: unit }))}
                name={`items.${index}.unit`}
                value={item.unit}
                onValueChange={(unit) => changeItem(item.id, { unit })}
              />
              <Field label="Rate ₹" {...NUMBER} {...itemField(item, index, 'rate')} />
              <Field label="Bill quantity" {...NUMBER} {...itemField(item, index, 'billQty')} />
              <Field
                label="Received quantity"
                {...NUMBER}
                min="0.001"
                {...itemField(item, index, 'received')}
              />
              {form.registered && (
                <GstField
                  name={`items.${index}.gst`}
                  value={item.gst}
                  error={errorFor(`items.${index}.gst`)}
                  onValueChange={(gst) => changeItem(item.id, { gst })}
                />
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
      </div>

      <div className="grid justify-items-center gap-5 xl:sticky xl:top-8">
        <DraftReceipt form={form} siteName={profile.site.name} />
        {error && !error.field && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error.message}
          </p>
        )}
        <div className="grid w-full max-w-xs gap-3 text-center">
          <button className="btn btn-main" disabled={saving}>
            {saving ? 'Saving…' : 'Save slip'}
          </button>
          <Link className="link text-sm" to="/site">
            Back to the slips
          </Link>
        </div>
      </div>
    </form>
  );
}

function DraftReceipt({ form, siteName }: { form: SlipForm; siteName: string }) {
  const { lines, value, gst } = priceSlip(form);
  return (
    <ThermalReceiptCard
      title={form.mrlNo || 'New slip'}
      subtitle={form.supplier || 'Supplier'}
      meta={`${siteName}, ${formatDate(form.receivedDate)}`}
      items={lines.map((line) => ({
        key: line.id,
        name: line.material || 'Material',
        detail: `${formatQty(Number(line.received))} ${line.unit} × ₹${formatRate(Number(line.rate))}`,
        price: formatPaise(line.value),
      }))}
      totals={[
        { label: 'Material', value: formatPaise(value) },
        { label: 'GST', value: formatPaise(gst) },
        { label: 'TOTAL ₹', value: formatPaise(value + gst), isStrong: true },
      ]}
      footer="Check it against the supplier's bill"
    />
  );
}
