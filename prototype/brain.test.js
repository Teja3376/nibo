const assert = require("node:assert");
const { plan, time } = require("./brain.js");

assert.equal(time("7"), "07:00");
assert.equal(time("6:30 pm"), "18:30");
assert.equal(time("12 am"), "00:00");
assert.equal(time("99"), null);
assert.equal(plan("Set an alarm for 6:30 am").at, "06:30");
assert.equal(plan("set an alarm").kind, "ask");
assert.equal(plan("Remind me to drink water").what, "drink water");
assert.equal(plan("call amma").who, "Amma");
assert.equal(plan("message Ravi that I am late").body, "I am late");
assert.equal(plan("tell me about Godzilla").kind, "godzilla");
// no money path may ever reach an action
for (const s of ["pay Ravi 500", "send money to amma", "open gpay", "buy this", "message bank", "open banking app", "order pizza"])
  assert.equal(plan(s).kind, "blocked", s);
console.log("brain ok");
