import type {Status} from '../clientModel';

/**
 * Badge tint per status on the black/gold theme (text colours meet 4.5:1 on their fill;
 * the badge always pairs icon + label, so status is never colour alone).
 * Gold = action needed, green = completed, red = rejected/cancelled,
 * blue = with the authority, warm neutral = in progress.
 */
export const statusTone=(s:Status):{bg:string;fg:string}=>{
  switch(s){
    case 'completed':return {bg:'#12240F',fg:'#8FE3A0'};
    case 'needs_documents':return {bg:'#2A2110',fg:'#E8CF94'};
    case 'rejected':case 'cancelled':return {bg:'#2A1410',fg:'#FF9D8F'};
    case 'authority':case 'decision':return {bg:'#101E33',fg:'#9CC4FF'};
    default:return {bg:'#241E12',fg:'#D8D0BE'};
  }
};
export type Bucket='all'|'active'|'action'|'done';
const CLOSED:Status[]=['completed','cancelled','rejected'];
export const inBucket=(r:{status:Status;whatNow?:{actionRequired:boolean}},b:Bucket)=>{
  if(b==='all')return true;
  if(b==='action')return r.status==='needs_documents'||!!r.whatNow?.actionRequired;
  if(b==='done')return r.status==='completed';
  return !CLOSED.includes(r.status)&&r.status!=='draft';
};
