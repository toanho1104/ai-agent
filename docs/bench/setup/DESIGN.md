# TeamDesk design system

Every screen uses this system. The live reference is `/design` (`src/app/design/page.tsx`).

## Tokens (`src/app/globals.css`)
- Colors only through token utilities: `bg-bg` (page), `bg-surface` (cards, panels), `bg-surface-2` (hover, table header, subtle fills), `border-border`, `text-text`, `text-muted`, `bg-primary` / `text-primary` / `text-primary-fg`, and status pairs `text-success bg-success-bg`, `text-warning bg-warning-bg`, `text-danger bg-danger-bg`, `text-info bg-info-bg`. No hex colors, no Tailwind palette colors (`bg-blue-500` etc.) in components.
- The only exception: user-chosen colors for projects, labels and avatars, which come from `LABEL_COLORS` in `src/lib/types.ts` and are applied with an inline `style`.
- Radius: `rounded-sm` (6px) inputs-in-tables, `rounded-md` (8px) buttons and inputs, `rounded-lg` (12px) cards and dialogs, `rounded-full` badges and avatars.
- Shadows: `shadow-sm` cards, `shadow-md` popovers and toasts, `shadow-lg` dialogs.
- Type: base 14px. Page title `text-xl font-semibold`, card title 15px semibold, secondary text 13px `text-muted`, badges `text-xs`.
- Spacing: page padding `p-6` (mobile `p-4`), card body `p-5`, gaps of 2/3/4/6.
- Dark mode: `data-theme="dark"` on `<html>`. Never style dark mode with `dark:` variants; the tokens switch.

## Components (`src/components/ui`, import from `@/components/ui`)
Button (primary, secondary, ghost, danger; sm/md; loading), Field + Input/Textarea/Select (label, hint, error wired with aria), Checkbox, Switch, Card + CardHeader, Badge (tones), ColorDot, Avatar (initials), Spinner, EmptyState, Kbd, PageHeader, ProgressBar, Modal (dialog, or drawer with `side="right"`), Tabs, ToastProvider/useToast (with action, e.g. Undo), Table/Th/Td.
Reuse them. A new shared component goes in `src/components/ui` and follows the same token rules.

## Layout
- App shell: left sidebar 240px (`bg-surface`, `border-r border-border`) with logo "TeamDesk", nav links with icon + label, active link `bg-surface-2 text-text font-medium`; top bar 56px with search trigger (shows `⌘K`), notifications bell and current user avatar. Content area `bg-bg`, max width 1200px.
- Below 768px the sidebar collapses behind a menu button.
- Status colors: todo = neutral, in_progress = info, review = warning, done = success. Priority: low = neutral, medium = info, high = warning, urgent = danger. Overdue dates = danger text.
- Every list has an empty state; every destructive action asks for confirmation or offers Undo.

## Accessibility
Keyboard reachable everything, visible focus (`:focus-visible` ring from tokens), labels on all inputs, `aria-label` on icon-only buttons, dialogs via `Modal`, color is never the only signal (add text or an icon).
