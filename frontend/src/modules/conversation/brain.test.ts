import { createBrain, parseTime } from './brain';

test('conversation rules', () => {
  const at = (h: number) => ({ now: () => new Date(2026, 11, 10, h, 0) });

  let b = createBrain(at(15));
  expect(b.respond("Hey Nibo, remind me to call my friend at 7").text).toMatch(/today at 7 PM/);
  let r = b.respond("yes");
  expect(r.save).toEqual( { kind: "reminder", what: "call my friend", when: "Today, 7 PM" });
  expect(r.text).toMatch(/can't ring/);

  b = createBrain(at(21));
  expect(b.respond("I need to set an alarm for tomorrow").text).toMatch(/What time/);
  expect(b.respond("7").text).toMatch(/tomorrow at 7 AM/);
  expect(b.respond("yes").save?.when).toBe("Tomorrow, 7 AM");

  b = createBrain(at(9));
  b.respond("set an alarm at 6:30");
  expect(b.respond("no").text).toMatch(/dropped/);
  expect(b.pending).toBe(null);
  expect(b.respond("yes").save).toBe(undefined);

  b = createBrain(at(9));
  expect(b.respond("remind me").text).toMatch(/about/);
  expect(b.respond("water the plant").text).toMatch(/When/);
  expect(b.respond("6 pm").text).toMatch(/today at 6 PM/);

  // changing the subject drops the question
  b.respond("set an alarm");
  expect(b.respond("explain Godzilla").ai).toBe(true);
  expect(b.pending).toBe(null);

  // money never reaches an action, even mid-question
  for (const s of ["pay Ravi 500", "send money to amma", "open gpay", "order pizza"]) expect(createBrain().respond(s).text).toMatch(/payments/);
  b.respond("set an alarm"); b.respond("buy me a clock"); expect(b.pending).toBe(null);

  expect(parseTime("99")).toBe(null);
  expect(createBrain().respond("open YouTube").text).toMatch(/can't/);
  const r1 = createBrain().respond("turn off the lights").room;
  expect(r1).toEqual({ ceiling: false, floor: false, bed: false });
  expect(createBrain().respond("switch on the floor lamp").room?.floor).toBe(true);
  expect(createBrain().respond("turn on the bedside lamp").room?.bed).toBe(true);
  expect(createBrain().respond("let's watch TV").activity).toBe("watch");
  expect(createBrain().respond("turn on the TV and switch off the lights").room).toEqual({ ceiling: false, floor: false, bed: false, tv: true });
  expect(createBrain().respond("make the room cosy").room?.floor).toBe(true);
  expect(createBrain().respond("I want to sleep").activity).toBe("sleep");
  expect(createBrain().respond("open the curtains").room?.curtains).toBe(false);
  expect(createBrain().respond("open YouTube").text).toMatch(/can't/);
});

test('small talk gets a short answer, not an error', () => {
  for (const s of ['nothing', 'Nothing much.', 'ok', 'hmm']) expect(createBrain().respond(s).text).toMatch(/sitting here/);
});

test('asks to watch its series and goes only when told', () => {
  let b = createBrain();
  expect(b.askSeries().text).toMatch(/favourite series/);
  const yes = b.respond('ok go and watch');
  expect(yes.activity).toBe('watch');
  expect(yes.room).toEqual({ tv: true });
  expect(b.pending).toBe(null);

  b = createBrain();
  b.askSeries();
  expect(b.respond('no, stay with me').activity).toBeUndefined();

  b = createBrain();
  b.askSeries();
  expect(b.respond('turn on the bedside lamp').room?.bed).toBe(true);

  expect(createBrain().respond('Nibo come here').text).toMatch(/Coming|here/);
  expect(createBrain().respond('go and study').activity).toBe('study');
  b = createBrain();
  b.askSeries();
  expect(b.respond('yes but pay my bill').text).toMatch(/payments/);
});

test('drinks and eats when asked', () => {
  expect(createBrain().respond('drink some water').activity).toBe('drink');
  expect(createBrain().respond('go eat something').activity).toBe('eat');
  expect(createBrain().respond('order food').text).toMatch(/payments/);
});

test('opens the space game only when asked to', () => {
  for (const s of ['play a game', "let's play", 'Let’s play!', 'Nibo, open the game', 'start the space game', 'play with me']) expect(createBrain().respond(s).open).toBe('game');
  for (const s of ['play music', 'play a song', 'remind me to play a game at 7', "don't open the game", "let's play music", 'open YouTube']) expect(createBrain().respond(s).open).toBeUndefined();
  const b = createBrain();
  b.respond('remind me');
  expect(b.respond('play with the dog').text).toMatch(/When/);
  b.respond('set an alarm');
  expect(b.respond("let's play a game").open).toBe('game');
  expect(b.pending).toBe(null);
});

test('keeps what it is asked to remember, and only that', () => {
  expect(createBrain().respond('Nibo, remember that I like tea.').remember).toEqual({ group: 'Preferences', text: 'I like tea' });
  expect(createBrain().respond('remember my goal is to walk daily').remember?.group).toBe('Goals');
  for (const s of ['do you remember me?', 'remember to call mom', 'remember that my bank pin is 1234']) expect(createBrain().respond(s).remember).toBeUndefined();
});
