import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Field } from '../components/Field';
import { GstField } from '../components/GstField';
import { SelectFieldInput } from '../components/opensource-ui/select-field-input';
import { SwitchFieldInput } from '../components/opensource-ui/switch-field-input';
import { ThermalReceiptCard } from '../components/opensource-ui/thermal-receipt-card';
import { correctReceipt } from '../data/corrections';
import { messageOf, UserError } from '../data/errors';
import { listMaterialUnits } from '../data/materials';
import {
  deleteDraft,
  findSameBill,
  getDraft,
  listMaterialNames,
  MAX_ITEMS,
  MAX_NUMBER,
  saveDraft,
  SameBillError,
  saveReceipt,
  suggestMrlNo,
} from '../data/receipts';
import type { Receipt, SiteProfile } from '../data/types';
import { cleanGstNo } from '../lib/gst';
import { materialKey } from '../lib/materialKey';
import { toUnit, UNITS } from '../lib/units';
import { formatDate, formatMrlNo, formatPaise, formatQty, formatRate } from '../lib/format';
import { useSiteProfile } from '../session';
import {
  emptyItem,
  emptySlip,
  priceSlip,
  toNewReceipt,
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
        unit: toUnit(item.unit) ?? '',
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
  original?: Receipt;
}

export function SlipEditor({ profile, start, suggested, original }: SlipEditorProps) {
  const navigate = useNavigate();
  const materialListId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string | undefined }>();
  const [reason, setReason] = useState('');
  const [sameBill, setSameBill] = useState<string>();
  const materialNames = useLiveQuery(listMaterialNames) ?? [];
  const units = useLiveQuery(listMaterialUnits);
  const { billNo, supplier } = form;
  const supplierGst = form.registered ? cleanGstNo(form.supplierGst) : '';
  const billNote = useLiveQuery(
    () => findSameBill({ billNo, supplier, supplierGst }, original?.id),
    [billNo, supplier, supplierGst, original?.id],
  );

  useEffect(() => {
    if (form === start || saving || original) return;
    const draft = { ...form, mrlNo: form.mrlNo === suggested ? '' : form.mrlNo };
    const timer = setTimeout(() => void saveDraft(profile.key, draft), DRAFT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, start, suggested, saving, profile.key, original]);

  useEffect(() => {
    const input = error?.field && formRef.current?.elements.namedItem(error.field);
    if (input instanceof HTMLElement) input.focus();
  }, [error]);

  const change = (changes: Partial<SlipForm>) => {
    setForm({ ...form, ...changes });
    setSameBill(undefined);
  };
  const changeItem = (id: string, changes: Partial<ItemForm>) =>
    change({ items: form.items.map((item) => (item.id === id ? { ...item, ...changes } : item)) });

  const unitOf = (material: string) => units?.get(materialKey(material));
  const changeMaterial = (item: ItemForm, material: string) => {
    const known = unitOf(material);
    const isFilledIn = item.unit !== '' && item.unit === unitOf(item.material);
    const unit = item.unit === '' || isFilledIn ? (toUnit(known ?? '') ?? '') : item.unit;
    changeItem(item.id, { material, unit });
  };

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

  async function save(allowSameBill = false) {
    if (saving) return;
    setSaving(true);
    setError(undefined);
    setSameBill(undefined);
    try {
      if (original) {
        await correctReceipt(profile, original, toNewReceipt(form), reason, allowSameBill);
        await navigate('/site', { state: { corrected: form.mrlNo.trim() } });
        return;
      }
      const saved = await saveReceipt(profile, toNewReceipt(form), allowSameBill);
      await deleteDraft(profile.key);
      void navigator.storage?.persist?.();
      await navigate('/site', { state: { saved } });
    } catch (problem) {
      setSaving(false);
      if (problem instanceof SameBillError) {
        setSameBill(problem.message);
        return;
      }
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
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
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
        <h1>{original ? `Correct ${formatMrlNo(original.mrlNo)}` : 'Add received material'}</h1>
        <fieldset className="surface min-w-0" disabled={saving}>
          <legend className="float-left mb-4 w-full text-sm font-semibold tracking-tight">
            Slip
          </legend>
          <div className={`${FIELDS} clear-both`}>
            <div data-tour="mrl">
              <Field label="MRL number" required maxLength={40} {...slipField('mrlNo')} />
            </div>
            <Field label="Received date" type="date" required {...slipField('receivedDate')} />
            <Field label="Place" maxLength={200} {...slipField('place')} />
            <div data-tour="bill">
              <Field label="Bill number" required maxLength={60} {...slipField('billNo')} />
            </div>
            <Field label="Bill date" type="date" {...slipField('billDate')} />
            <Field label="Invoice number" maxLength={60} {...slipField('invoiceNo')} />
            <Field label="Invoice date" type="date" {...slipField('invoiceDate')} />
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
          {billNote && (
            <p
              role="status"
              className="mt-5 rounded-[12px] bg-low px-4 py-2.5 text-body text-low-text"
            >
              {billNote} Check that this is not the same delivery.
            </p>
          )}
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
              <div {...(index === 0 && { 'data-tour': 'material' })}>
                <Field
                  label="Material description"
                  required
                  maxLength={300}
                  list={materialListId}
                  {...itemField(item, index, 'material')}
                  onChange={(event) => changeMaterial(item, event.target.value)}
                />
              </div>
              <SelectFieldInput
                label="Unit"
                required
                placeholder="Choose…"
                errorMessage={errorFor(`items.${index}.unit`) ?? 'Choose a unit.'}
                error={Boolean(errorFor(`items.${index}.unit`))}
                containerClassName="max-w-none"
                options={(item.unit && !UNITS.includes(item.unit)
                  ? [item.unit, ...UNITS]
                  : UNITS
                ).map((unit) => ({ value: unit, label: unit }))}
                {...unitHint(unitOf(item.material), item.unit)}
                name={`items.${index}.unit`}
                value={item.unit}
                onValueChange={(unit) => changeItem(item.id, { unit })}
              />
              <Field label="Rate ₹" {...NUMBER} {...itemField(item, index, 'rate')} />
              <Field label="Bill quantity" {...NUMBER} {...itemField(item, index, 'billQty')} />
              <div {...(index === 0 && { 'data-tour': 'received' })}>
                <Field
                  label="Received quantity"
                  {...NUMBER}
                  min="0.001"
                  {...itemField(item, index, 'received')}
                />
              </div>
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
        <div data-tour="receipt" className="w-full max-w-xs">
          <DraftReceipt form={form} siteName={profile.site.name} />
        </div>
        {original && (
          <Field
            label="Why is it corrected? (optional)"
            maxLength={200}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        )}
        {sameBill && (
          <div
            role="alert"
            className="grid w-full max-w-xs gap-3 rounded-[14px] bg-low p-4 text-body text-low-text"
          >
            <p>
              {sameBill} Save it only if this is another delivery on the same bill, or the stock
              will be counted twice.
            </p>
            <button type="button" className="btn" onClick={() => void save(true)}>
              Save anyway
            </button>
          </div>
        )}
        {error && !error.field && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error.message}
          </p>
        )}
        <div className="grid w-full max-w-xs gap-3 text-center">
          <button className="btn btn-main" data-tour="save" disabled={saving}>
            {saving ? 'Saving…' : original ? 'Save correction' : 'Save slip'}
          </button>
          <Link className="link text-sm" to="/site">
            Back to the slips
          </Link>
        </div>
      </div>
    </form>
  );
}

function unitHint(known: string | undefined, unit: string) {
  if (!known || !unit || known === unit) return {};
  return { hint: `Stock of this material is counted in ${known}. ${unit} will be kept apart.` };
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
