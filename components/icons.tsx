import type { Lang } from '@/lib/site';

/** The owner writes what a room has in their own words, so the icon is found from those words, in English or French. The first match counts. */
const KNOWN: [words: RegExp, path: string][] = [
  [/wi-?fi|internet/, 'M3 9.5a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.500a4.200 4.200 0 0 1 6 0M12 20h.01'],
  [/breakfast|petit[- ]d[ée]j/, 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.500h1.500a2.500 2.500 0 0 1 0 5H17M8 3v2.500M12.500 3v2.500'],
  [/laundry|washing machine|blanchisserie|lave-linge|lessive/, 'M5 3h14v18H5zM12 9a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M8 6h.01M11 6h.01'],
  [/airport|a[ée]roport|transfer|shuttle|navette|pick-?up/, 'M3 16v-4l2.500-5.500h11L20 12l1 .5V16zM3.500 12H20M7 16v2.500M17 16v2.500'],
  [/parking/, 'M4 4h16v16H4zM9.500 17V7.500h3.200a2.900 2.900 0 0 1 0 5.800H9.500'],
  [/\btours?\b|excursion|visites?\b/, 'M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20'],
  [/shower|douche/, 'M4 21V6.500a3.500 3.500 0 0 1 7 0V8M7 11a4 4 0 0 1 8 0zM8 14.500v1M11 14.500v1M14 14.500v1M8 18.500v1M11 18.500v1M14 18.500v1'],
  [/bath|salle de bains?|baignoire|toilet|\bwc\b/, 'M3 12h18v2.500a4.500 4.500 0 0 1-4.500 4.500h-9A4.500 4.500 0 0 1 3 14.500zM6 12V5.500A2.500 2.500 0 0 1 8.500 3c1.200 0 2 .8 2.300 1.800M9 7l4-2M7 19l-1 2M17 19l1 2'],
  [/balcon|terrace|terrasse|veranda|v[ée]randa/, 'M3 13h18M4 13v8M20 13v8M3 21h18M8 13v8M12 13v8M16 13v8M7 13V3h10v10M12 3v10'],
  [/garden|jardin/, 'M12 21v-9M12 12c0-4 2.500-7 7-7 0 4.500-3 7-7 7M12 15c0-3-2-5.500-6-5.500 0 3.500 2.500 5.500 6 5.500M7 21h10'],
  [/\bview|\bvue/, 'M2 20 9 8l4.500 7.500L16 12l6 8zM17 7.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
  [/desk|bureau|work ?space|espace de travail/, 'M3 11h18M5 11v9M19 11v9M13 15h6M13 11v4M7 11V5h7v6M10.500 8h.01'],
  [/sleeps|people|persons?\b|personnes?|guests?\b|voyageurs?/, 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20a6.500 6.500 0 0 1 13 0M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800'],
  [/mosquito|moustiquaire/, 'M12 3 4 20h16zM12 3v17M8 11.500h8M6 16h12'],
  [/\btv\b|t[ée]l[ée]|television|netflix/, 'M3 5h18v12H3zM8 21h8M12 17v4'],
  [/air[- ]?con|\bac\b|a\/c|climatis|\bclim\b/, 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500'],
  [/\bfan\b|ventilat/, 'M12 13.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3M12 10.500c-3-2-3-7 .5-7s3 4.500-.5 7M13.300 12.800c3.200-1.600 7.500 1 5.800 4s-5.400.4-5.800-4M10.700 12.800c-.3 3.600-4.700 6-6.400 3s2.500-5 6.400-3'],
  [/heat|chauff/, 'M7 4c-2 3 2 5 0 8s0 4 0 5M12 4c-2 3 2 5 0 8s0 4 0 5M17 4c-2 3 2 5 0 8s0 4 0 5M4 21h16'],
  [/hot water|eau chaude/, 'M12 3c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11M9.500 14.500a2.500 2.500 0 0 0 2.500 2.500'],
  [/coffee|\btea\b|kettle|caf[ée]|\bth[ée]\b|bouilloire/, 'M6 9h10l1 11H5zM16 11h2a2 2 0 0 1 0 5h-1.500M8 9V6h6v3M11 3v3'],
  [/kitchen|cuisine|cook/, 'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7M17 14c-2 0-3-2.500-3-5.500S15.500 3 17 3z'],
  [/fridge|minibar|mini-bar|frigo|r[ée]frig/, 'M6 3h12v18H6zM6 10h12M9 6v1.500M9 13v3'],
  [/\bsafe\b|coffre/, 'M4 4h16v15H4zM12 15a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M12 11.500h.01M7 19v2M17 19v2'],
  [/pool|piscine/, 'M2 17c2 0 2 1.500 4 1.500S8 17 10 17s2 1.500 4 1.500 2-1.500 4-1.500 2 1.500 4 1.500M8 14V5.500a2 2 0 0 1 4 0M16 14V5.500a2 2 0 0 1 4 0M8 10h8'],
  [/\bbeds?\b|\blits?\b|cot\b|berceau/, 'M3 19V6M3 16h18v3M21 16v-2.500a3.500 3.500 0 0 0-3.500-3.500H11v6M7 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
];
const TICK = 'M4.500 12.500l5 5 10-11';
export const iconFor = (text: string) => { const s = text.toLowerCase(); return KNOWN.find(([words]) => words.test(s))?.[1] ?? null; };
export const Icon = ({ text, size = 22, other = TICK }: { text: string; size?: number; other?: string }) => <svg className="ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={iconFor(text) ?? other} /></svg>;

/** Drawn, because Windows doesn't show flag emoji. */
export const Flag = ({ lang }: { lang: Lang }) => <svg className="flag" width="24" height="16" viewBox="0 0 60 40" aria-hidden="true">{lang === 'fr'
  ? <><path fill="#fff" d="M0 0h60v40H0z" /><path fill="#0055a4" d="M0 0h20v40H0z" /><path fill="#ef4135" d="M40 0h20v40H40z" /></>
  : <><path fill="#012169" d="M0 0h60v40H0z" /><path stroke="#fff" strokeWidth="8" d="M0 0l60 40M60 0 0 40" /><path stroke="#c8102e" strokeWidth="3" d="M0 0l60 40M60 0 0 40" /><path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" /><path stroke="#c8102e" strokeWidth="8" d="M30 0v40M0 20h60" /></>}</svg>;
