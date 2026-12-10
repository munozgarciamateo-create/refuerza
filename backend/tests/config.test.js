const { parseBoolean } = require('../src/config')

describe('config: parseBoolean (SEED_DEMO_DATA)', () => {
  it.each(['true', ' TRUE ', 'True'])('"%s" → true', (value) => {
    expect(parseBoolean(value)).toBe(true)
  })

  it.each([undefined, '', 'false', '1', 'yes'])('%j → false', (value) => {
    expect(parseBoolean(value)).toBe(false)
  })
})
