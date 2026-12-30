import assert from 'node:assert/strict';
import {toCsv} from '../src/csv.ts';
const csv=toCsv({exportedAt:1,user:{name:'راشد, "A"',phone:'=1+1',x:undefined},requests:[]});
assert.ok(csv.startsWith('\uFEFFexportedAt\r\nvalue\r\n1\r\n'));
assert.ok(csv.includes('name,phone\r\n"راشد, ""A""",\'=1+1\r\n'));
assert.ok(csv.endsWith('requests\r\n'));
console.log('PASS csv export');
