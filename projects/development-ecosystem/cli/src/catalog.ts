const STATIC_ROLES={entry:'index.html'};
const REACT_ROLES={entry:'index.html',source:'src/main.tsx',packageManifest:'package.json',lockfile:'package-lock.json',compilerConfig:'tsconfig.json'};
export const PROFILES={
  'static-web':{revision:0,roles:STATIC_ROLES,capabilities:['static-web']},
  'react-ts':{revision:1,roles:REACT_ROLES,capabilities:['react','typescript','browser']}
} as const;
export type ProfileId=keyof typeof PROFILES;
export function isProfile(x:unknown):x is ProfileId {return typeof x==='string'&&Object.hasOwn(PROFILES,x);}
