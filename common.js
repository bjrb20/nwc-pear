const { blake2b } = require('@noble/hashes/blake2b')
const b4a = require('b4a')

function topicFromNwcPubkeyHex(nwcPubkeyHex) {
  // topic = BLAKE2b-256("nwc:" || pubkeyHex)
  const h = blake2b.create({ dkLen: 32 })
  h.update(b4a.from('nwc:'))
  h.update(b4a.from(nwcPubkeyHex, 'hex'))
  const out = h.digest()
  return b4a.toString(out, 'hex')
}

function newlineReader(stream, onLine) {
  let buf = b4a.alloc(0)
  stream.on('data', chunk => {
    buf = b4a.concat([buf, chunk])
    let idx
    while ((idx = b4a.indexOf(buf, b4a.from('\n'))) !== -1) {
      const line = b4a.toString(buf.subarray(0, idx))
      buf = buf.subarray(idx + 1)
      onLine(line)
    }
  })
}

function writeJSON(stream, obj) {
  const line = JSON.stringify(obj) + '\n'
  stream.write(b4a.from(line))
}

function parseBootstrapStrings() {
  // Comma-separated list like: "127.0.0.1:49737,host2:port"
  const env = process.env.HYPERSWARM_BOOTSTRAP || process.env.DHT_BOOTSTRAP
  if (!env) return undefined
  const list = env.split(',').map(s => s.trim()).filter(Boolean)
  return list.length ? list : undefined
}

module.exports = {
  topicFromNwcPubkeyHex,
  newlineReader,
  writeJSON,
  parseBootstrapStrings
}
