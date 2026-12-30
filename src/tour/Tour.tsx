import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { listSites } from '../data/accounts';
import { listReceipts } from '../data/receipts';
import type { Profile } from '../data/types';
import { useSession } from '../session';
import { AdminStory } from './AdminStory';
import { Guide } from './Guide';
import { hasSeen, markSeen, requestTour, useTourRequest, type TourPart } from './progress';
import { Story } from './Story';

export function Tour() {
  const { profile } = useSession();
  return profile && <ProfileTour key={profile.key} profile={profile} />;
}

function ProfileTour({ profile }: { profile: Profile }) {
  const { key, role } = profile;
  const siteId = profile.role === 'site' ? profile.site.id : undefined;
  const navigate = useNavigate();
  const requested = useTourRequest();
  const counts = useLiveQuery(async () => {
    const [sites, receipts] = await Promise.all([listSites(), listReceipts(siteId)]);
    return { sites: sites.length, slips: receipts.filter(({ cancelled }) => !cancelled).length };
  }, [siteId]);

  let part: TourPart | null = requested;
  if (!part && role === 'site') {
    if (!hasSeen('story', key)) part = 'story';
    else if (!hasSeen('guide', key)) part = 'guide';
  }

  const skip = useCallback(() => markSeen(key, 'story', 'guide'), [key]);
  const finishStory = useCallback(() => {
    markSeen(key, 'story');
    requestTour('guide');
  }, [key]);

  const hasSlips = (counts?.slips ?? 0) > 0;
  const ending =
    role === 'site'
      ? hasSlips
        ? { action: 'Start using it', path: '/site' }
        : { action: 'Enter the first slip', path: '/site/new' }
      : counts?.sites === 0
        ? { action: 'Add the first site', path: '/admin/accounts' }
        : { action: 'Start using it', path: '/admin' };
  const finishGuide = (isDone: boolean) => {
    skip();
    if (isDone) void navigate(ending.path);
  };

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root || !part) return;
    root.inert = true;
    const holdShortcuts = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) event.stopImmediatePropagation();
    };
    document.addEventListener('keydown', holdShortcuts, true);
    return () => {
      root.inert = false;
      document.removeEventListener('keydown', holdShortcuts, true);
    };
  }, [part]);

  return createPortal(
    <AnimatePresence mode="wait">
      {part === 'story' && profile.role === 'site' && (
        <Story key="story" profile={profile} onFinish={finishStory} onSkip={skip} />
      )}
      {part === 'story' && profile.role === 'admin' && (
        <AdminStory key="admin" profile={profile} onFinish={finishStory} onSkip={skip} />
      )}
      {part === 'guide' && counts && (
        <Guide
          key="guide"
          role={role}
          hasSlips={hasSlips}
          lastAction={ending.action}
          onFinish={finishGuide}
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}
