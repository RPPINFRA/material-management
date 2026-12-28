import { createContext, useContext } from 'react';
import type { Profile, SiteProfile } from './data/types';

export interface Session {
  isSetUp: boolean;
  profile: Profile | null;
}

export const SessionContext = createContext<Session>({ isSetUp: false, profile: null });

export const useSession = () => useContext(SessionContext);

/** For pages inside the site routes, where a site login is certain. */
export function useSiteProfile(): SiteProfile {
  const { profile } = useSession();
  if (profile?.role !== 'site') throw new Error('This page needs a site login.');
  return profile;
}
