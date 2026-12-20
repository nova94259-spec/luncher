import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  sizeClass: string;
  borderClass?: string;
  iconName?: string;
}

export function Avatar({
  src,
  name,
  sizeClass,
  borderClass = 'border-2 border-light-primary dark:border-dark-primary',
  iconName,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const initials = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} ${borderClass} rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0 shadow-sm select-none`}
        aria-label={name}
      >
        {iconName ? (
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
            {iconName}
          </span>
        ) : (
          <span className="font-headline text-title-lg font-bold">{initials || '؟'}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${borderClass} rounded-full object-cover shrink-0`}
    />
  );
}
