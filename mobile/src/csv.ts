/** Data export as CSV: one block per section (title, header, rows). The BOM makes Excel read Arabic correctly. */
export function toCsv(data:unknown):string{
  const cell=(v:unknown)=>{
    let s=v===null||v===undefined?'':typeof v==='object'?JSON.stringify(v):String(v);
    if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s; // never let a spreadsheet run a value as a formula
    return /[",\r\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;
  };
  const blocks=Object.entries((data??{}) as Record<string,unknown>).map(([name,value])=>{
    const rows=(Array.isArray(value)?value:[value]).filter(r=>r!==null&&r!==undefined).map((r):Record<string,unknown>=>typeof r==='object'?r as Record<string,unknown>:{value:r});
    const keys=[...new Set(rows.flatMap(r=>Object.keys(r).filter(k=>r[k]!==undefined)))];
    return [cell(name),...(rows.length?[keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))]:[])].join('\r\n');
  });
  return '\uFEFF'+blocks.join('\r\n\r\n')+'\r\n';
}
