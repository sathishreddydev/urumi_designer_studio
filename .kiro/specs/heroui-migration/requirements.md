# HeroUI Migration Requirements

## Goal
Replace all shadcn/ui (Radix UI + CVA) components with HeroUI v3 components and upgrade Tailwind CSS v3 → v4. The app must look and function identically after migration, using HeroUI's design language throughout.

## Current Stack (to remove)
- `tailwindcss@^3.4.15` → upgrade to v4
- `@radix-ui/react-*` (13 packages) → remove all
- `class-variance-authority` → remove
- `tailwindcss-animate` → remove (HeroUI handles animations)
- `react-day-picker` → remove (HeroUI has DateRangePicker/Calendar)
- All `src/components/ui/*.tsx` shadcn wrappers → replace

## Target Stack
- `tailwindcss@latest` (v4)
- `@tailwindcss/postcss@latest`
- `@heroui/react@latest`
- `@heroui/styles@latest`
- `@internationalized/date@latest`
- `react-aria-components@latest`

---

## Phase 1 — Infrastructure ✅ complete
- [x] Create `heroui-migration` git branch
- [x] Install Tailwind v4, `@heroui/react`, `@heroui/styles`, `@internationalized/date`, `react-aria-components`
- [x] Update `postcss.config.js` → use `@tailwindcss/postcss`
- [x] Remove `tailwind.config.ts` (Tailwind v4 is CSS-first, no config file needed)
- [x] Rewrite `src/app/globals.css` with Tailwind v4, HeroUI styles, utilities, purple accent, and legacy token mappings
- [x] Configure the HeroUI `ToastProvider` in `src/components/providers.tsx`

HeroUI v3 theming is CSS-based and does not require a separate `HeroUIProvider`.

## Phase 2 — Replace `src/components/ui/` wrappers ✅ complete

Each shadcn wrapper is replaced with a thin re-export or HeroUI equivalent that keeps the **same import path** so consuming files don't break.

| File | Shadcn source | HeroUI replacement |
|---|---|---|
| `button.tsx` | `@radix-ui/react-slot` + CVA | `Button` from `@heroui/react` |
| `input.tsx` | native `<input>` + cn | `Input` from `@heroui/react` |
| `textarea.tsx` | native `<textarea>` + cn | `Textarea` from `@heroui/react` |
| `card.tsx` | plain divs + cn | `Card, CardBody, CardHeader, CardFooter` from `@heroui/react` |
| `badge.tsx` | plain div + CVA | `Chip` from `@heroui/react` |
| `select.tsx` | `@radix-ui/react-select` | `Select, SelectItem` from `@heroui/react` |
| `dialog.tsx` | `@radix-ui/react-dialog` | `Modal, ModalContent, ModalHeader, ModalBody, ModalFooter` from `@heroui/react` |
| `tabs.tsx` | `@radix-ui/react-tabs` | `Tabs, Tab` from `@heroui/react` |
| `popover.tsx` | `@radix-ui/react-popover` | `Popover, PopoverTrigger, PopoverContent` from `@heroui/react` |
| `tooltip.tsx` | `@radix-ui/react-tooltip` | `Tooltip` from `@heroui/react` |
| `checkbox.tsx` | `@radix-ui/react-checkbox` | `Checkbox` from `@heroui/react` |
| `switch.tsx` | `@radix-ui/react-switch` | `Switch` from `@heroui/react` |
| `radio-group.tsx` | `@radix-ui/react-radio-group` | `RadioGroup, Radio` from `@heroui/react` |
| `accordion.tsx` | `@radix-ui/react-accordion` | `Accordion, AccordionItem` from `@heroui/react` |
| `alert-dialog.tsx` | `@radix-ui/react-alert-dialog` | HeroUI `Modal` with confirm pattern |
| `progress.tsx` | `@radix-ui/react-progress` | `Progress` from `@heroui/react` |
| `avatar.tsx` | `@radix-ui/react-avatar` | `Avatar` from `@heroui/react` |
| `separator.tsx` | `@radix-ui/react-separator` | `Divider` from `@heroui/react` |
| `table.tsx` | plain `<table>` + cn | `Table, TableHeader, TableBody, TableRow, TableCell, TableColumn` from `@heroui/react` |
| `toast.tsx` / `toaster.tsx` | `@radix-ui/react-toast` | HeroUI `addToast` / `ToastProvider` |
| `calendar.tsx` | `react-day-picker` | `Calendar` / `RangeCalendar` / `DateRangePicker` from `@heroui/react` |
| `label.tsx` | `@radix-ui/react-label` | HeroUI inputs have built-in labels |
| `loading-button.tsx` | custom + Button | HeroUI `Button` with `isLoading` prop |
| `searchInput.tsx` | custom + Input | HeroUI `Input` with `startContent` search icon |

## Phase 3 — Update consuming components ✅ complete

The wrappers preserve the existing import paths and adapt legacy props to HeroUI v3. Direct HeroUI usage and date-range imports were updated where the wrapper could not preserve the old API. TypeScript and the production build pass.

### High priority (used everywhere)
- `src/components/sidebar.tsx` — Button, theme toggle
- `src/components/providers.tsx` — add HeroUIProvider
- `src/app/layout.tsx` — HeroUIProvider in tree
- `src/hooks/use-toast.ts` — rewrite for HeroUI addToast

### Dashboard pages
- `src/app/dashboard/page.tsx`
- `src/app/dashboard/layout.tsx`
- `src/app/dashboard/outfits/page.tsx`
- `src/app/dashboard/orders/page.tsx`
- `src/app/dashboard/customers/page.tsx`
- `src/app/dashboard/appointments/page.tsx`
- `src/app/dashboard/employees/page.tsx`
- `src/app/dashboard/expenditures/page.tsx`
- `src/app/dashboard/production/page.tsx`
- `src/app/dashboard/stitching-maggam/page.tsx`
- `src/app/dashboard/blockers/page.tsx`
- `src/app/dashboard/users/page.tsx`

### Forms & shared components
- `src/components/order-form.tsx`
- `src/components/outfit-form-fields.tsx`
- `src/components/outfit-measurements.tsx`
- `src/components/outfit-status-badge.tsx`
- `src/components/dashboard-reports.tsx`
- `src/components/dashboard/dashboard-reports.tsx`
- `src/components/filter-chip.tsx`
- `src/components/pagination.tsx`
- `src/components/phone-input.tsx`
- `src/components/body-measurements-edit-dialog.tsx`
- `src/components/whatsapp-notification-dialog.tsx`
- `src/components/outfit-addons-editor.tsx`

## Phase 4 — Cleanup ✅ complete
- [x] Remove direct `@radix-ui/react-*` dependencies from `package.json`
- [x] Remove `class-variance-authority`
- [x] Remove `tailwindcss-animate`
- [x] Remove `react-day-picker`
- [x] Remove `tailwind.config.ts`
- [x] Run `npm run build` — zero errors

---

## Design Decisions

### Color theme
Keep the existing purple primary (`hsl(262.1 83.3% 57.8%)`) by overriding HeroUI's `--accent` token and mapping legacy primary utilities to HeroUI theme tokens.

### Component API compatibility strategy
Where HeroUI's API differs from shadcn, the wrapper in `src/components/ui/` will adapt the props so consuming code changes are minimal. Example: `Card` keeps `CardContent`, `CardHeader` exports even though HeroUI uses `CardBody`.

### Toast
Replace the Radix toast implementation with HeroUI's `toast` queue and `<ToastProvider>`. The existing `toast({ title, description, variant })` call sites remain compatible through `use-toast.ts`.

### Calendar
Keep existing single-date and date-range call sites compatible by adapting `Date` values to HeroUI `Calendar` and `RangeCalendar` `CalendarDate` values.

### Tailwind v4 class names
Tailwind v4 removes some utility names. Key changes:
- `bg-background` / `text-foreground` etc. still work via CSS custom properties
- `ring-offset-*` → replaced with `outline-offset-*`
- Arbitrary values syntax unchanged
