export type CalendarDate = { year:number; month:number; day:number };

export function calendarDay(date:Date):CalendarDate {
  return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1,day:date.getUTCDate()};
}

export function isoCalendarDate({year,month,day}:CalendarDate):string {
  return [String(year).padStart(4,'0'),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
}

export function lastBirthMonth(year:number,today:CalendarDate):number {
  return year>today.year?0:year===today.year?today.month:12;
}

export function lastBirthDay(year:number,month:number,today:CalendarDate):number {
  if(month<1||month>lastBirthMonth(year,today))return 0;
  if(year===today.year&&month===today.month)return today.day;
  if(month===2)return year%4===0&&(year%100!==0||year%400===0)?29:28;
  return [4,6,9,11].includes(month)?30:31;
}
