import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { listSites } from '../data/accounts';
import { useSession } from '../session';
import { Guide } from './Guide';
import { hasSeen, markSeen, requestTour, useTourRequest, type TourPart } from './progress';
import { Story } from './Story';

export function Tour() {
  const { isSetUp, profile } = useSession();
  const navigate = useNavigate();
  const requested = useTourRequest();
  const siteCount = useLiveQuery(async () => (await listSites()).length);
  const role = profile?.role ?? 'admin';

  let part: TourPart | null = requested;
  if (!part && !hasSeen('story', role) && (profile || !isSetUp)) part = 'story';
  if (!part && profile && !hasSeen('guide', role)) part = 'guide';
  if (part === 'guide' && !profile) part = null;

  const skip = useCallback(() => markSeen(role, 'story', 'guide'), [role]);
  const finishStory = useCallback(() => {
    markSeen(role, 'story');
    if (profile) requestTour('guide');
  }, [profile, role]);
  const isWithoutSites = role === 'admin' && siteCount === 0;
  const finishGuide = useCallback(
    (isDone: boolean) => {
      markSeen(role, 'story', 'guide');
      const home = role === 'site' ? '/site' : '/admin';
      if (isDone) void navigate(isWithoutSites ? '/admin/accounts' : home);
    },
    [isWithoutSites, navigate, role],
  );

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
      {part === 'story' && (
        <Story
          key="story"
          role={role}
          lastAction={profile ? 'Show me around' : 'Set up this device'}
          onFinish={finishStory}
          onSkip={skip}
        />
      )}
      {part === 'guide' && (
        <Guide
          key={`guide ${role}`}
          role={role}
          lastAction={isWithoutSites ? 'Add the first site' : 'Start using it'}
          onFinish={finishGuide}
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}
