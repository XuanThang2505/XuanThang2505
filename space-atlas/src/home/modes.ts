/** The games that live on the Solar System screen. 'free' = the normal 3D view. */
export type HomeMode = 'free' | 'find' | 'build' | 'speed' | 'daynight'

/** Planets a 3-year-old knows first: big, with a clear colour or ring. */
export const EASY_PLANETS = ['earth', 'mars', 'jupiter', 'saturn'] as const

/** Games already built, in menu order (the picker shows only these). */
export const READY_MODES: Exclude<HomeMode, 'free'>[] = ['find']
