import type { Judgment } from './types';
/** Only a definite mismatch becoming a match is an improvement claim. */
export function comparisonLabel(before:Judgment,after:Judgment):string {
 if(before==='unclear'||after==='unclear'||before==='no-result'||after==='no-result')return 'Needs another look';
 if(before==='matches')return after==='matches'?'Still matched':'Got worse';
 return after==='matches'?'Improved':'Still did not match';
}
