import type { ReactNode } from 'react';

const S = ({ n = 24, box = 24, children }: { n?: number; box?: number; children: ReactNode }) => (
  <svg width={n} height={n} viewBox={`0 0 ${box} ${box}`} fill="none" aria-hidden="true">{children}</svg>
);
const line = { stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Back = () => <S n={20} box={20}><path d="M16 10H4.5M9 5l-5 5 5 5" {...line} /></S>;
export const Down = () => <S n={12} box={12}><path d="M2.5 4.5 6 8l3.5-3.5" {...line} strokeWidth={1.8} /></S>;
export const Next = () => <S n={16} box={16}><path d="m6 3.5 4.5 4.500L6 12.500" {...line} /></S>;
export const Check = ({ n = 18 }) => <S n={n} box={18}><path d="m3.5 9.500 3.700 3.700 7.300-8" {...line} strokeWidth={2.4} /></S>;
export const Globe = () => <S n={18} box={18}><path d="M9 1.800a7.200 7.200 0 1 0 0 14.400A7.200 7.200 0 0 0 9 1.800ZM2 9h14M9 1.800c2 2 3 4.400 3 7.200s-1 5.200-3 7.200c-2-2-3-4.400-3-7.200s1-5.200 3-7.200Z" {...line} strokeWidth={1.7} /></S>;
export const Cross = () => <S n={22} box={22}><path d="m5.500 5.500 11 11M16.500 5.500l-11 11" {...line} strokeWidth={2.4} /></S>;
export const Plus = () => <S n={18} box={18}><circle cx="9" cy="9" r="8" fill="currentColor" /><path d="M9 5.600v6.800M5.600 9h6.800" stroke="var(--cut, #fff)" strokeWidth="1.8" strokeLinecap="round" /></S>;
export const Home = () => <S><path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M10.2 2.900a3 3 0 0 1 3.600 0l5.600 4.200A4 4 0 0 1 21 10.300V17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-6.700a4 4 0 0 1 1.600-3.200zM12 14a1 1 0 0 0-1 1v2a1 1 0 1 0 2 0v-2a1 1 0 0 0-1-1" /></S>;
export const Camera = () => <S><path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M9.200 3.500a2 2 0 0 0-1.700 1L6.800 5.800H6a4 4 0 0 0-4 4v6.700a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4V9.800a4 4 0 0 0-4-4h-.8l-.7-1.300a2 2 0 0 0-1.700-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8" /></S>;
export const Mic = () => <S><rect x="8" y="2.500" width="8" height="13" rx="4" fill="currentColor" /><path d="M4.800 11.500a7.200 7.200 0 0 0 14.400 0M12 18.700v2.800" {...line} /></S>;
export const Sound = () => <S><path fill="currentColor" d="M3 9.500A1.500 1.500 0 0 1 4.500 8H7l4.300-3.700A1 1 0 0 1 13 5v14a1 1 0 0 1-1.700.7L7 16H4.500A1.500 1.500 0 0 1 3 14.500z" /><path d="M16 9a4.200 4.200 0 0 1 0 6M18.800 6.200a8.200 8.200 0 0 1 0 11.600" {...line} /></S>;
export const Stop = () => <S><rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor" /></S>;
export const Page = () => <S><path fill="currentColor" d="M6 2h8.500L20 7.500V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2" /><path d="M8 12h8M8 16h5" stroke="var(--cut, #fff)" strokeWidth="1.900" strokeLinecap="round" /></S>;
export const Stack = () => <S><rect x="3" y="7.500" width="18" height="13.500" rx="3.500" fill="currentColor" /><path d="M6.500 4.200h11" {...line} /></S>;
export const Picture = () => <S><rect x="3" y="3.500" width="18" height="17" rx="4" fill="currentColor" /><circle cx="8.500" cy="9" r="1.800" fill="var(--cut, #fff)" /><path d="m5.500 17 4.300-4.300 2.700 2.700 2.700-3.200 3.300 4.800" stroke="var(--cut, #fff)" strokeWidth="1.700" strokeLinejoin="round" strokeLinecap="round" /></S>;
export const Keys = () => <S n={22} box={22}><rect x="2" y="5" width="18" height="12.500" rx="3.500" fill="currentColor" /><path d="M6 9h.01M9.300 9h.01M12.700 9h.01M16 9h.01M7.500 13.500h7" stroke="var(--cut, #fff)" strokeWidth="1.800" strokeLinecap="round" /></S>;
export const Mail = () => <S><rect x="2.500" y="4.500" width="19" height="15" rx="4" fill="currentColor" /><path d="m6.500 9 5.500 4 5.500-4" stroke="var(--cut, #fff)" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Copy = () => <S><rect x="8" y="8" width="13" height="13" rx="3.500" fill="currentColor" /><path d="M5 15.500A2.500 2.500 0 0 1 3 13V6a3 3 0 0 1 3-3h7a2.500 2.500 0 0 1 2.500 2" {...line} /></S>;
export const Share = () => <S><path d="M7.500 10.700 16 6.300M7.500 13.300l8.500 4.400" {...line} /><circle cx="6" cy="12" r="3.200" fill="currentColor" /><circle cx="17.500" cy="5.500" r="3.200" fill="currentColor" /><circle cx="17.500" cy="18.500" r="3.200" fill="currentColor" /></S>;
export const Pen = () => <S><path fill="currentColor" d="M15.600 4a2.800 2.800 0 0 1 4 0l.4.400a2.800 2.800 0 0 1 0 4L9 19.400l-4.600 1.200a.8.800 0 0 1-1-1L4.600 15z" /></S>;
export const Bell = () => <S><path fill="currentColor" d="M12 2.500a6.500 6.500 0 0 0-6.500 6.500v3.500L4 15.700A1.300 1.300 0 0 0 5.200 17.500h13.600a1.300 1.300 0 0 0 1.200-1.800l-1.500-3.200V9A6.500 6.500 0 0 0 12 2.500M9.300 19a2.800 2.800 0 0 0 5.400 0z" /></S>;
export const Clip = () => <S><path d="m19.500 11.500-7.300 7.300a4.700 4.700 0 0 1-6.700-6.700l7.600-7.500a3.100 3.100 0 0 1 4.400 4.400L10 16.500a1.500 1.500 0 0 1-2.200-2.200l6.700-6.600" {...line} strokeWidth={1.900} /></S>;
export const Card = () => <S><path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M6 4.500h12A3.500 3.500 0 0 1 21.500 8v8a3.500 3.500 0 0 1-3.500 3.500H6A3.500 3.500 0 0 1 2.500 16V8A3.500 3.500 0 0 1 6 4.500M2.500 9.200v2h19v-2zM6.500 14.500a.9.900 0 0 0 0 1.800h3.800a.9.900 0 0 0 0-1.800z" /></S>;
export const Bolt = () => <S><path fill="currentColor" d="M13.500 2 4.500 13.800a.7.700 0 0 0 .6 1.100h5.200L9 22l9.700-12.300a.7.700 0 0 0-.6-1.100h-5.400z" /></S>;
export const Lock = () => <S><rect x="4.500" y="10" width="15" height="11.500" rx="3.500" fill="currentColor" /><path d="M8 10V7.500a4 4 0 0 1 8 0V10" {...line} /></S>;
export const Ask = () => <S><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M9.500 9.600a2.600 2.600 0 1 1 3.700 2.400c-.8.400-1.200.900-1.200 1.700M12 16.700h.01" stroke="var(--cut, #fff)" strokeWidth="2" strokeLinecap="round" /></S>;
export const Bin = () => <S n={22}><path d="M4.500 6.500h15M9.500 6V4.500a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6M6.500 6.500l.8 12a2 2 0 0 0 2 1.900h5.400a2 2 0 0 0 2-1.900l.8-12M10 11v5M14 11v5" {...line} strokeWidth={1.900} /></S>;
export const Target = ({ c }: { c: string }) => <S n={20} box={20}><circle cx="10" cy="10" r="8.500" stroke={c} strokeWidth="1.500" strokeDasharray="2.200 2.250" /><circle cx="10" cy="10" r="3.200" fill={c} /></S>;
export const Send = () => <S><path fill="currentColor" d="M20.300 3.200 3.600 8.700a1 1 0 0 0-.1 1.900l6 2.700 7-6-5.900 7.200 2.800 6a1 1 0 0 0 1.900-.1l5.900-16.300a.8.800 0 0 0-.9-.9" /></S>;
export const Cal = () => <S><path fillRule="evenodd" clipRule="evenodd" fill="currentColor" d="M8 2.200a1.100 1.100 0 0 1 1.100 1.100V4h5.800v-.7a1.100 1.100 0 0 1 2.200 0V4A3.900 3.900 0 0 1 21 7.900v9.200a3.900 3.900 0 0 1-3.900 3.900H6.900A3.900 3.900 0 0 1 3 17.100V7.900A3.900 3.900 0 0 1 6.900 4v-.7A1.100 1.100 0 0 1 8 2.200M5.200 10v7.100c0 .9.800 1.700 1.700 1.700h10.200c.9 0 1.700-.8 1.700-1.700V10z" /></S>;
export const Find = () => <S><circle cx="10.500" cy="10.500" r="6.300" {...line} strokeWidth={2.300} /><path d="m15.300 15.300 4.700 4.700" {...line} strokeWidth={2.600} /></S>;
export const Go = () => <S n={20} box={20}><path d="M4 10h11.500M11 5l5 5-5 5" {...line} strokeWidth={2.200} /></S>;
export const Undo = () => <S><path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H15a5 5 0 0 1 0 10h-4" {...line} strokeWidth={2.200} /></S>;
export const File = () => <S><path fill="currentColor" d="M7 2h6.200v4.500A2.500 2.500 0 0 0 15.700 9H20v9.500a3.500 3.500 0 0 1-3.500 3.500h-9A3.500 3.500 0 0 1 4 18.500v-13A3.500 3.500 0 0 1 7 2" /><path fill="currentColor" d="M15.200 2.600 19.400 7h-3.200a1 1 0 0 1-1-1z" /></S>;
export const Play = ({ n = 18 }) => <S n={n}><path fill="currentColor" d="M7 4.600v14.800a1.400 1.400 0 0 0 2.150 1.180l11.500-7.400a1.400 1.400 0 0 0 0-2.360l-11.500-7.400A1.400 1.400 0 0 0 7 4.600Z" /></S>;
export const Pause = () => <S n={26}><path fill="currentColor" d="M7.500 4h1.500A1.500 1.500 0 0 1 10.500 5.500v13A1.500 1.500 0 0 1 9 20H7.500A1.500 1.500 0 0 1 6 18.500v-13A1.500 1.500 0 0 1 7.500 4ZM15 4h1.500A1.500 1.500 0 0 1 18 5.500v13a1.500 1.500 0 0 1-1.500 1.500H15a1.500 1.500 0 0 1-1.500-1.500v-13A1.500 1.500 0 0 1 15 4Z" /></S>;
