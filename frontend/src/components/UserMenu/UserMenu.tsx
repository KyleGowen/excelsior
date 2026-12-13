import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../app/AuthProvider';
import { IconChevronDown } from '../icons';
import { ProfileMenuContent } from '../ProfileMenu/ProfileMenuContent';
import { resolveUserDisplayName } from '../../lib/auth/resolveUserDisplayName';
import { HelpFeedbackFlow } from '../HelpFeedback';
import './UserMenu.css';

export function UserMenu({ variant = 'header' }: { variant?: 'header' | 'rail' }) {
  const { user, isGuest } = useAuth();
  const [open, setOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      if (ref.current?.contains(document.activeElement)) toggleRef.current?.focus();
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const shownName = isGuest ? 'Guest' : resolveUserDisplayName(user);
  const initial = (shownName || '?').charAt(0).toUpperCase();
  const isRail = variant === 'rail';

  const openHelp = () => {
    setOpen(false);
    setHelpOpen(true);
  };

  return (
    <>
      <div className={isRail ? 'user-menu user-menu--rail' : 'user-menu'} ref={ref}>
        <button
          ref={toggleRef}
          type="button"
          className="user-menu__toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label={isRail ? `Account menu for ${shownName}` : undefined}
          aria-haspopup="menu"
          aria-expanded={open}
          title={isRail ? 'Account menu' : undefined}
        >
          <span className="user-menu__avatar" aria-hidden="true">{initial}</span>
          {!isRail && (
            <>
              <span className="user-menu__name">{shownName}</span>
              <IconChevronDown className="user-menu__caret" />
            </>
          )}
        </button>

        {open ? (
          <div className="user-menu__dropdown" role="menu">
            <ProfileMenuContent
              onClose={() => setOpen(false)}
              onOpenHelp={openHelp}
              variant="dropdown"
            />
          </div>
        ) : null}
      </div>
      <HelpFeedbackFlow open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
