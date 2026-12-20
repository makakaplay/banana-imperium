import test from 'node:test';
import assert from 'node:assert/strict';
import {navigation} from '../src/marine/navigation.js';
import {landSample,HARBORS} from '../src/world.js';

test('a standard starter vessel can sail to the Emerald Lagoon and back in the same sea',()=>{
 const nav=navigation(landSample), harbor=HARBORS.jungle;
 const vessel={x:harbor.shipX,z:0,yaw:Math.atan2(15,86),aboard:true,vessel:'fishing',speed:0,weather:'clear'};
 const run=(sec,forward)=>{for(let i=0;i<60*sec;i++)nav.stepBoat(1/60,vessel,{forward});};
 run(8.7,1);run(2,0);
 const land=nav.findLanding(vessel,12);
 assert.ok(land&&land.x< -120&&land.z>65&&land.z<109&&land.y>.2);
 assert.ok(vessel.speed<4);
 const parked={x:vessel.x,z:vessel.z};
 // At rest sea physics turns the hull before applying reverse-course thrust.
 for(let i=0;i<196;i++)nav.stepBoat(1/60,vessel,{right:1});
 assert.ok(Math.hypot(vessel.x-parked.x,vessel.z-parked.z)<2);
 vessel.yaw=Math.atan2(harbor.shipX-vessel.x,-vessel.z);
 run(8.2,1);run(1.7,0);
 assert.ok(Math.hypot(vessel.x-harbor.shipX,vessel.z)<17);
 assert.ok(Math.abs(vessel.z)<14&&vessel.speed<5.5);
});
