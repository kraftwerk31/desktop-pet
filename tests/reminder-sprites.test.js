const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function make(mode = 'companion') {
  const c = vm.createContext({Date, HTMLCanvasElement: class {}, window: {DesktopPetI18n: {t: key => key}}, requestAnimationFrame: fn => fn()});
  for (const file of ['sprite-manager', 'pet', 'pet-health']) vm.runInContext(fs.readFileSync('src/js/' + file + '.js', 'utf8'), c);
  const {sprite, pet} = vm.runInContext('({sprite: new SpriteManager(), pet: Object.create(PetEngine.prototype)})', c);
  sprite.bind({style: {setProperty() {}}, dataset: {}});
  for (const [state, path] of Object.entries(sprite._states)) sprite._cache[state] = {src: 'assets/pet/' + path};
  Object.assign(pet, {sprite, mode, state: 'idle', _spritesReady: true, _pendingReminders: [], reminderEnabled: {}, quietUntil: 0,
    screenWidth: 1000, screenHeight: 760, character: {classList: {add() {}, remove() {}}},
    container: {style: {}, getBoundingClientRect: () => ({left: 200, top: 100})},
    _timers: {}, _setTimer(key, fn) {this._timers[key] = fn;}, _clearTimer(key) {delete this._timers[key];},
    hideBubble() {}, showBubble() {}, _positionBubble() {}, _getTexts: () => ({healthWater: ['water'], healthBreak: ['break']})});
  vm.runInContext('globalThis.pickRandom = items => items[0]', c);
  return {pet, sprite};
}
function show(pet, types) {
  pet.activeReminder = null; pet._pendingReminders = types;
  pet._flushReminders();
  const entry = pet.sprite.img.src.split('?')[0];
  if (pet.mode === 'reminder') pet._timers.state();
  assert.equal(pet.sprite.img.src.split('?')[0], entry, 'entry animation stays the same after bubble appears');
  pet.setState('reminding');
  assert.equal(pet.sprite.img.src.split('?')[0], entry, 'repeated state updates keep the chosen cat');
  return entry;
}
for (const mode of ['companion', 'reminder']) {
  test(mode + ': water reminders cycle all three closeups', () => {
    const {pet} = make(mode);
    const paths = Array.from({length: 4}, () => show(pet, ['healthWater']));
    assert.equal(new Set(paths.slice(0, 3)).size, 3);
    assert.equal(paths[0], 'assets/pet/remind/remind.gif');
    assert.ok(paths.some(path => path.endsWith('camera-sniff-cat.gif')));
    assert.ok(paths.some(path => path.endsWith('fisheye-closeup-cat.gif')));
    assert.equal(paths[3], paths[0]);
  });
  test(mode + ': rest reminders cycle the four walking cats', () => {
    const {pet} = make(mode);
    const paths = Array.from({length: 5}, () => show(pet, ['healthBreak']));
    assert.equal(new Set(paths.slice(0, 4)).size, 4);
    assert.ok(paths.every(path => path.startsWith('assets/pet/walk/')));
    assert.equal(paths[4], paths[0]);
  });
}
test('combined reminders use walking cats without consuming the water rotation', () => {
  const {pet} = make();
  assert.ok(show(pet, ['healthWater', 'healthBreak']).includes('/walk/'));
  assert.equal(show(pet, ['healthWater']), 'assets/pet/remind/remind.gif');
});
test('every registered GIF exists and has a GIF header', () => {
  const {sprite} = make();
  for (const path of Object.values(sprite._states)) assert.match(fs.readFileSync('src/assets/pet/' + path).subarray(0, 6).toString(), /^GIF8[79]a$/);
});
