import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, useParams } from 'react-router';
import { listReceipts } from '../data/receipts';
import { useSiteProfile } from '../session';
import { SlipEditor } from './NewSlipPage';
import { toSlipForm } from './slipForm';

export function EditSlipPage() {
  const profile = useSiteProfile();
  const { id } = useParams();
  const receipts = useLiveQuery(() => listReceipts(profile.site.id), [profile.site.id]);
  if (!receipts) return null;
  const receipt = receipts.find((candidate) => candidate.id === id);
  if (!receipt || receipt.cancelled) return <Navigate to="/site" replace />;
  return (
    <SlipEditor
      key={receipt.id}
      profile={profile}
      start={toSlipForm(receipt)}
      suggested=""
      original={receipt}
    />
  );
}
