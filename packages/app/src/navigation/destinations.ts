/**
 * Single source for the shell's rail and phone bar.
 * Within a role, `order` decides which three reach the phone bar.
 */

// The reviewer's words, not mine: "Decide" told a person what to do, and "Operate"
// described a mode rather than an area. These name who the work belongs to.
export const NAV_GROUPS = [
  'FRONT_DESK',
  'BACK_OFFICE',
  'SETTINGS',
  // A customer is not staff: their rail groups under their own words, never "Front desk".
  'MY_ACCOUNT'
] as const
export type NavGroup = (typeof NAV_GROUPS)[number]

export const ROLES = [
  'employee',
  'manager',
  'intern',
  'administrator',
  'customer'
] as const
export type Role = (typeof ROLES)[number]

/** The rail renders the group label through these keys, in both locales. */
export const GROUP_LABEL_KEY: Record<NavGroup, string> = {
  FRONT_DESK: 'navigation.frontDesk',
  BACK_OFFICE: 'navigation.backOffice',
  SETTINGS: 'navigation.settings',
  MY_ACCOUNT: 'navigation.myAccount'
}

export interface Destination {
  to: string
  labelKey: string
  /** Shorter label for the 93px phone-bar slot; falls back to `labelKey`. */
  shortLabelKey?: string
  icon: string
  roles: Role[]
  group: NavGroup
  order: number
}

/** manager and intern map onto the employee set for navigation only. */
const EMPLOYEE_LIKE: Role[] = ['employee', 'manager', 'intern']
const ADMIN: Role[] = ['administrator']
const CUSTOMER: Role[] = ['customer']

export const DESTINATIONS: Destination[] = [
  {
    to: '/employee/overview',
    shortLabelKey: 'navigation.today',
    labelKey: 'dayOverview',
    icon: 'i-mdi-view-dashboard-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 1
  },
  {
    to: '/employee/agenda',
    labelKey: 'agenda.title',
    icon: 'i-mdi-calendar-month-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 2
  },
  {
    to: '/employee/kennellayout',
    shortLabelKey: 'navigation.kennels',
    labelKey: 'kennellayout.title',
    icon: 'i-mdi-home-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 3
  },
  {
    to: '/employee/customers',
    labelKey: 'customers',
    icon: 'i-mdi-account-multiple-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 4
  },
  {
    to: '/employee/pets',
    labelKey: 'pet.title',
    icon: 'i-mdi-paw',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 5
  },
  {
    to: '/employee/labels/pets',
    labelKey: 'labelsPage.title',
    icon: 'i-mdi-tag-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 6
  },
  {
    to: '/employee/labels/bookings',
    labelKey: 'labelsBookings',
    icon: 'i-mdi-tag-multiple-outline',
    roles: EMPLOYEE_LIKE,
    group: 'FRONT_DESK',
    order: 7
  },

  {
    to: '/admin/bookings',
    shortLabelKey: 'navigation.queue',
    labelKey: 'bookings.title',
    icon: 'i-mdi-clipboard-check-outline',
    roles: ADMIN,
    group: 'BACK_OFFICE',
    order: 1
  },
  {
    to: '/admin/daycare',
    labelKey: 'daycare.daycare',
    icon: 'i-mdi-dog',
    roles: ADMIN,
    group: 'BACK_OFFICE',
    order: 2
  },
  {
    // The complete customer record — the address block an employee may not read (ADR 007).
    to: '/admin/customers',
    labelKey: 'customers',
    icon: 'i-mdi-account-multiple-outline',
    roles: ADMIN,
    group: 'BACK_OFFICE',
    order: 3
  },
  {
    to: '/admin/occupancy',
    labelKey: 'occupancy.title',
    icon: 'i-mdi-bed-outline',
    roles: ADMIN,
    group: 'BACK_OFFICE',
    order: 3
  },
  {
    to: '/admin/financial/overview',
    labelKey: 'financial.title',
    icon: 'i-mdi-cash-multiple',
    roles: ADMIN,
    group: 'BACK_OFFICE',
    order: 4
  },

  {
    to: '/admin/configuration',
    labelKey: 'configuration.title',
    icon: 'i-mdi-cog-outline',
    roles: ADMIN,
    group: 'SETTINGS',
    order: 1
  },

  // Phone order: Account · Huisdieren · Boekingen · Meer.
  {
    to: '/account',
    labelKey: 'account.title',
    icon: 'i-mdi-account-circle-outline',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 1
  },
  {
    to: '/account/pets',
    labelKey: 'account.pets',
    icon: 'i-mdi-paw',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 2
  },
  {
    to: '/account/bookings',
    labelKey: 'account.bookings',
    icon: 'i-mdi-calendar-check-outline',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 3
  },
  {
    to: '/account/customer',
    labelKey: 'customer.title',
    icon: 'i-mdi-account-outline',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 4
  },
  {
    to: '/account/contactpeople',
    labelKey: 'contactPerson.title',
    icon: 'i-mdi-account-supervisor-outline',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 5
  },
  {
    to: '/account/daycare',
    labelKey: 'daycare.title',
    icon: 'i-mdi-dog-side',
    roles: CUSTOMER,
    group: 'MY_ACCOUNT',
    order: 6
  }
]

export const HOME: Destination = {
  to: '/',
  labelKey: 'home',
  icon: 'i-mdi-home',
  roles: [...EMPLOYEE_LIKE, ...ADMIN, ...CUSTOMER],
  group: 'FRONT_DESK',
  order: 0
}

/** The account roles that the rail and bar can be switched between. */
export const SWITCHABLE_ROLES: Role[] = [
  'administrator',
  'employee',
  'manager',
  'intern',
  'customer'
]

export function isRole(value: unknown): value is Role {
  return (
    typeof value === 'string' && (ROLES as readonly string[]).includes(value)
  )
}

/** Only an administrator's own set is the admin set; manager and intern read the employee set. */
export function normalizeRole(role: Role | undefined | null): Role {
  if (role === 'administrator') return 'administrator'
  if (role === 'customer') return 'customer'
  if (role === 'manager' || role === 'intern') return role
  return 'employee'
}

/** Resolves a dotted key (`agenda.title`) against the language object. */
/** The label the bar renders: the short key when there is one. */
export function barLabelKey(destination: Destination): string {
  return destination.shortLabelKey ?? destination.labelKey
}

export function labelFor(
  lang: Record<string, unknown> | undefined,
  key: string
): string {
  const parts = key.split('.')
  let node: unknown = lang
  for (const part of parts) {
    if (!node || typeof node !== 'object') return key
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : key
}

const groupRank = (destination: Destination): number =>
  NAV_GROUPS.indexOf(destination.group)

/** Group first, then order: a CONFIGURE entry must not outrank a DECIDE queue. */
const byOrder = (a: Destination, b: Destination): number =>
  groupRank(a) - groupRank(b) || a.order - b.order

export function roleDestinations(role: Role | undefined | null): Destination[] {
  // Signed out: no role set, no destinations — the shell shows Home and nothing else.
  if (!role) return []
  const effective = normalizeRole(role)
  return DESTINATIONS.filter((d) => d.roles.includes(effective)).sort(byOrder)
}

export interface GroupedDestinations {
  group: NavGroup
  destinations: Destination[]
}

export function groupedDestinations(
  role: Role | undefined | null
): GroupedDestinations[] {
  const list = roleDestinations(role)
  return NAV_GROUPS.map((group) => ({
    group,
    destinations: list.filter((d) => d.group === group)
  })).filter((entry) => entry.destinations.length > 0)
}

export interface PhoneBarEntry {
  destinations: Destination[]
  more: boolean
}

/** First three by order, plus a More marker when the role has anything beyond them. */
export function phoneBar(role: Role | undefined | null): PhoneBarEntry {
  const list = roleDestinations(role)
  if (list.length === 0) return { destinations: [HOME], more: false }
  const destinations = list.slice(0, 3)
  return { destinations, more: list.length > destinations.length }
}
