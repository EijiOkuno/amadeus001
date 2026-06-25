export type BootLine =
  | { type: 'header'; text: string; at: number }
  | { type: 'spacer' }
  | { type: 'status'; text: string; at: number; okAt?: number; noOk?: boolean }
  | { type: 'memory'; at: number; duration: number; target: number }
  | { type: 'plain'; text: string; at: number }
  | { type: 'ross'; label: string; at: number; okAt?: number; noOk?: boolean }

export const BOOT_DURATION_MS = 6000

export const BOOT_LINES: BootLine[] = [
  { type: 'header', text: 'Amadeus System Ver.1.09.2 rev.2123', at: 0 },
  { type: 'spacer' },
  { type: 'status', text: 'Initalize System', at: 150, okAt: 350 },
  { type: 'status', text: 'Detecting boot device', at: 400, okAt: 600 },
  { type: 'status', text: 'Loading Kerner', at: 650, okAt: 900 },
  { type: 'status', text: 'Detecting OS control device', at: 950, okAt: 1150 },
  { type: 'status', text: 'Booting', at: 1200, noOk: true },
  { type: 'status', text: 'Processor 0 is Activate', at: 1450, okAt: 1600 },
  { type: 'status', text: 'Processor 1 is Activate', at: 1650, okAt: 1800 },
  { type: 'status', text: 'Processor 2 is Activate', at: 1850, okAt: 2000 },
  { type: 'status', text: 'Processor 3 is Activate', at: 2050, okAt: 2200 },
  { type: 'memory', at: 2300, duration: 500, target: 32767 },
  { type: 'spacer' },
  { type: 'plain', text: 'INIT: Kernel version 2.04 booting...', at: 2900 },
  { type: 'spacer' },
  { type: 'plain', text: 'ROSS:', at: 3100 },
  { type: 'spacer' },
  { type: 'ross', label: 'Mounting proc at /proc...', at: 3300, okAt: 3450 },
  { type: 'ross', label: 'Mounting sysfs at /sts...', at: 3500, okAt: 3650 },
  { type: 'ross', label: 'Initakising network', at: 3700, noOk: true },
  { type: 'ross', label: 'Setting up localhost ...', at: 3850, okAt: 4000 },
  { type: 'ross', label: 'Setting up inet1 ...', at: 4050, okAt: 4200 },
  { type: 'ross', label: 'Setting up route ...', at: 4250, okAt: 4400 },
  { type: 'ross', label: 'Accessing Croud ...', at: 4450, okAt: 4600 },
  { type: 'ross', label: 'Starting system log at /log/sys...', at: 4650, okAt: 4800 },
  { type: 'ross', label: 'Cleaning /var/lock', at: 4850, okAt: 5000 },
  { type: 'ross', label: 'Cleaning /tmp', at: 5050, okAt: 5200 },
  { type: 'ross', label: 'Updating init.rc', at: 5250, okAt: 5400 },
]
