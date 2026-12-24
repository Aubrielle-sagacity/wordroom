// Prefer Albert for unrecorded words regardless of the system voice order.
const effects = /\b(bad news|bahh|bells|boing|bubbles|cellos|wobble|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|superstar|ralph|reed|rocko|sandy|shelley|trinoids|whisper|zarvox)\b/i
const preferred = ['albert','ava','allison','evan','zoe','nicky','aaron','samantha','alex','aria','jenny','guy','zira','david']

export function chooseWordVoice(voices) {
  const eligible = voices.filter(v => /^en([-_]US)?$/i.test(v.lang) && !effects.test(v.name))
  const local = eligible.filter(v => v.localService)
  const pool = local.length ? local : eligible
  for (const name of preferred) {
    const match = pool.find(v => v.name.toLowerCase().split(/[^a-z]+/).includes(name))
    if (match) return match
  }
  return pool.find(v => v.default) || pool[0] || null
}
