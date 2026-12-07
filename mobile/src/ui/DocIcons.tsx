/** Document-type glyphs for the upload tiles (designed in Figma "Document icons": navy line glyphs, 40×40). */
import React from 'react';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {colors} from '../theme';

export type DocKind='id'|'passport'|'licence'|'photo'|'contract'|'poa'|'certificate'|'other'|'file';

/** Pick a glyph from a document id (ids come from the service catalogue). */
export function docKind(id:string):DocKind{
  if(/photo/.test(id))return 'photo';
  if(/passport|visa|visit|entry-permit/.test(id))return 'passport';
  if(/residency/.test(id))return 'id';
  if(/(^|-)id($|-)|emirates-id|signatory|owner-id|icp-card|establishment-card|pro-card/.test(id))return 'id';
  if(/licen[cs]e|trade|permit|mb-number/.test(id))return 'licence';
  if(/ejari|tenancy|contract|moa/.test(id))return 'contract';
  if(/poa|authority|approval/.test(id))return 'poa';
  if(/certificate|degree|fine|birth|marriage|medical|clearance|statement|noc|report|ticket/.test(id))return 'certificate';
  if(/other|extra/.test(id))return 'other';
  return 'file';
}

export function DocIcon({kind,size=30,color=colors.brand}:{kind:DocKind;size?:number;color?:string}){
  const p={stroke:color,strokeWidth:2,fill:'none',strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
  return <Svg width={size} height={size} viewBox="0 0 40 40">
    {kind==='id'&&<><Rect x="5" y="9" width="30" height="22" rx="5" {...p}/><Circle cx="14" cy="18" r="3.5" fill={color}/><Path d="M10 26h8M23 17h8M23 22h6" {...p}/></>}
    {kind==='passport'&&<><Rect x="9" y="5" width="22" height="30" rx="5" fill={color}/><Circle cx="20" cy="17" r="6" stroke="#fff" strokeWidth={2} fill="none"/><Path d="M14 28h12" stroke="#fff" strokeWidth={2} strokeLinecap="round"/></>}
    {kind==='licence'&&<><Rect x="8" y="5" width="24" height="30" rx="5" {...p}/><Path d="M13 13h14M13 19h9" {...p}/><Circle cx="24" cy="27" r="3.5" fill={color}/></>}
    {kind==='photo'&&<><Rect x="5" y="9" width="30" height="22" rx="5" {...p}/><Circle cx="14" cy="17" r="3" fill={color}/><Path d="M8 28l8-6 5 4 5-5 6 6" {...p}/></>}
    {kind==='contract'&&<><Rect x="8" y="5" width="24" height="30" rx="5" {...p}/><Path d="M13 13h14M13 19h14M13 25h8" {...p}/></>}
    {kind==='poa'&&<><Rect x="7" y="5" width="22" height="30" rx="5" {...p}/><Path d="M12 13h12M12 19h9M25 30l8-8" {...p}/></>}
    {kind==='certificate'&&<><Rect x="8" y="5" width="24" height="30" rx="5" {...p}/><Path d="M13 12h14" {...p}/><Circle cx="20" cy="22" r="5" {...p}/><Path d="M17 26l-2 6 5-2 5 2-2-6" {...p}/></>}
    {kind==='other'&&<><Path d="M6 13a4 4 0 0 1 4-4h6l3 4h11a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" {...p}/></>}
    {kind==='file'&&<><Rect x="8" y="5" width="24" height="30" rx="5" {...p}/><Path d="M13 15h14M13 21h14" {...p}/></>}
  </Svg>;
}
