import type { Site } from '../data/types';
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
  return names.length === 1 ? names[0]! : `${names.length} sites`;
}

export function SiteFilter({ sites, chosen, onChange }: SiteFilterProps) {
  const text = describe(sites, chosen);
  const options = [
    { key: 'all', name: 'All sites', isOn: chosen.length === 0, choose: () => onChange([]) },
    ...sites.map(({ id, name }) => {
      const isOn = chosen.includes(id);
      return {
        key: id,
        name,
        isOn,
        choose: () => onChange(isOn ? chosen.filter((other) => other !== id) : [...chosen, id]),
      };
    }),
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
        {options.map(({ key, name, isOn, choose }) => (
          <button
            key={key}
            type="button"
            role="menuitemcheckbox"
            aria-checked={isOn}
            onClick={choose}
            className="flex min-h-10 cursor-pointer items-center gap-3 rounded-[13px] px-3 text-left text-sm text-neutral-800 transition-colors hover:bg-neutral-100"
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
