import assert from "node:assert";
import { createBrain, parseTime } from "./brain.js";

const at = (h) => ({ now: () => new Date(2026, 11, 10, h, 0) });

let b = createBrain(at(15));
assert.match(b.respond("Hey Nibo, remind me to call my friend at 7").text, /today at 7 PM/);
let r = b.respond("yes");
assert.deepEqual(r.save, { kind: "reminder", what: "call my friend", when: "Today, 7 PM" });
assert.match(r.text, /can't ring/);

b = createBrain(at(21));
assert.match(b.respond("I need to set an alarm for tomorrow").text, /What time/);
assert.match(b.respond("7").text, /tomorrow at 7 AM/);
assert.equal(b.respond("yes").save.when, "Tomorrow, 7 AM");

b = createBrain(at(9));
b.respond("set an alarm at 6:30");
assert.match(b.respond("no").text, /dropped/);
assert.equal(b.pending, null);
assert.equal(b.respond("yes").save, undefined);

b = createBrain(at(9));
assert.match(b.respond("remind me").text, /about/);
assert.match(b.respond("water the plant").text, /When/);
assert.match(b.respond("6 pm").text, /today at 6 PM/);

// changing the subject drops the question
b.respond("set an alarm");
assert.equal(b.respond("explain Godzilla").ai, true);
assert.equal(b.pending, null);

// money never reaches an action, even mid-question
for (const s of ["pay Ravi 500", "send money to amma", "open gpay", "order pizza"]) assert.match(createBrain().respond(s).text, /payments/, s);
b.respond("set an alarm"); b.respond("buy me a clock"); assert.equal(b.pending, null);

assert.equal(parseTime("99"), null);
assert.match(createBrain().respond("open YouTube").text, /can't/);
const r1 = createBrain().respond("turn off the lights").room;
assert.deepEqual(r1, { ceiling: false, floor: false, bed: false });
assert.equal(createBrain().respond("switch on the floor lamp").room.floor, true);
assert.equal(createBrain().respond("turn on the bedside lamp").room.bed, true);
assert.equal(createBrain().respond("let's watch TV").activity, "watch");
assert.deepEqual(createBrain().respond("turn on the TV and switch off the lights").room, { ceiling: false, floor: false, bed: false, tv: true });
assert.equal(createBrain().respond("make the room cosy").room.floor, true);
assert.equal(createBrain().respond("I want to sleep").activity, "sleep");
assert.equal(createBrain().respond("open the curtains").room.curtains, false);
assert.match(createBrain().respond("open YouTube").text, /can't/);
console.log("brain ok");
