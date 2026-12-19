import test from 'node:test';
import assert from 'node:assert/strict';
import {stickVector} from '../public/mobile.js';

test('thumbstick dead zone, direction, analog walk and bounded diagonal',()=>{
  assert.deepEqual(stickVector(.04,-.03),{s:0,f:0,sprint:false});
  const w=stickVector(0,-.5);assert.ok(w.f>0&&w.f<1);assert.equal(w.sprint,false);
  const d=stickVector(-2,2);
  assert.ok(d.s<0&&d.f<0&&Math.hypot(d.s,d.f)<=1);
});
test('sprint beyond the forward stop, stable at the edge, never from a sideways swipe',()=>{
  assert.equal(stickVector(0,-1.1).sprint,false);
  assert.equal(stickVector(.25,-1.4).sprint,true);
  assert.equal(stickVector(0,-1.1,true).sprint,true);
  assert.equal(stickVector(0,-.7,true).sprint,false);
  assert.equal(stickVector(4,-1.4).sprint,false);
});
