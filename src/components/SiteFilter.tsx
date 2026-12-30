import type { Site } from '../data/types';
import { groupByMainSite } from '../lib/siteName';
import { SiteIcon } from './icons';
import { DropletPopover } from './opensource-ui/droplet-popover';

interface SiteFilterProps {
  sites: Site[];
  chosen: string[];
  onChange: (siteIds: string[]) => void;
}

function describe(sites: Site[], chosen: string[]): string {
  const names = sites.filter(({ id }) => chosen.includes(id)).map(({ name }) => name);
  if (names.length === 0) return 'All sites';
  const whole = groupByMainSite(sites).find(
    ({ sites: group }) =>
      group.length === chosen.length && group.every(({ site }) => chosen.includes(site.id)),
  );
  if (whole && names.length > 1) return `${whole.main}, all`;
  return names.length === 1 ? names[0]! : `${names.length} sites`;
}

export function SiteFilter({ sites, chosen, onChange }: SiteFilterProps) {
  const text = describe(sites, chosen);
  const toggle = (ids: string[]) => {
    const isOn = ids.every((id) => chosen.includes(id));
    const others = chosen.filter((id) => !ids.includes(id));
    onChange(isOn ? others : [...others, ...ids]);
  };
  const toOption = (name: string, ids: string[], isSub = false) => ({
    key: ids.join() + name,
    name,
    isSub,
    isOn: ids.every((id) => chosen.includes(id)),
    choose: () => toggle(ids),
  });
  const options = [
    {
      key: 'all',
      name: 'All sites',
      isSub: false,
      isOn: chosen.length === 0,
      choose: () => onChange([]),
    },
    ...groupByMainSite(sites).flatMap(({ main, sites: group }) =>
      group.length === 1
        ? [toOption(group[0]!.site.name, [group[0]!.site.id])]
        : [
            toOption(
              `${main}, all`,
              group.map(({ site }) => site.id),
            ),
            ...group.map(({ site, sub }) => toOption(sub || 'Main site', [site.id], true)),
          ],
    ),
  ];
  return (
    <DropletPopover
      label={`Site: ${text}`}
      role="menu"
      width={250}
      trigger={
        <>
          <SiteIcon />
          <span className="truncate">{text}</span>
        </>
      }
    >
      <div className="grid max-h-80 gap-0.5 overflow-y-auto p-1.5">
        {options.map(({ key, name, isSub, isOn, choose }) => (
          <button
            key={key}
            type="button"
            role="menuitemcheckbox"
            aria-checked={isOn}
            onClick={choose}
            className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-[13px] pr-3 text-left text-sm text-neutral-800 transition-colors hover:bg-neutral-100 ${isSub ? 'pl-9' : 'pl-3'}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-5 shrink-0 place-items-center rounded-md transition-colors ${isOn ? 'bg-received text-[#fff]' : 'bg-neutral-200'}`}
            >
              {isOn && (
                <svg
                  viewBox="0 0 16 16"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              )}
            </span>
            <span className="truncate">{name}</span>
          </button>
        ))}
      </div>
    </DropletPopover>
  );
}
