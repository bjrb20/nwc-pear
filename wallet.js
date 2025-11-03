const Hyperswarm = require('hyperswarm')
const DHT = require('hyperdht')
const b4a = require('b4a')
const { topicFromNwcPubkeyHex, newlineReader, writeJSON, parseBootstrapStrings } = require('./common')

const NWC_PUBKEY_HEX = process.env.NWC_PUBKEY_HEX || '02'.padEnd(66, '0')

async function handleRequest(req) {
  if (req && req.method === 'get_balance') {
    return { id: req.id, result_type: req.method, result: { sat: 123456 } }
  }
  if (req && req.method === 'pay_invoice') {
    return { id: req.id, result_type: req.method, result: { preimage: 'deadbeef', amountSat: 1000 } }
  }
  return { id: req?.id || '0', result_type: req?.method || 'unknown', error: { code: 'unsupported_method' } }
}

async function main() {
  const topicHex = topicFromNwcPubkeyHex(NWC_PUBKEY_HEX)
  console.log('[WALLET] topic:', topicHex)

  const bootstrap = parseBootstrapStrings()
  if (bootstrap) console.log('[SWARM] using DHT bootstrap strings:', bootstrap)
  const dht = new DHT({ bootstrap })
  await dht.ready()

  const swarm = new Hyperswarm({ dht })

  swarm.on('peer', (peer) => {
    console.log('[WALLET] discovered peer', {
      referrer: peer.from?.host + ':' + peer.from?.port,
      relay: peer.relay,
    })
  })

  swarm.on('connection', (stream) => {
    console.log('[WALLET] connection')
    newlineReader(stream, async (line) => {
      try {
        const req = JSON.parse(line)
        const res = await handleRequest(req)
        writeJSON(stream, res)
      } catch (e) {
        console.error('[WALLET] bad line:', e)
      }
    })
  })

  const topic = b4a.from(topicHex, 'hex')
  const discovery = swarm.join(topic, { server: true, client: false })
  await discovery.flushed()
  console.log('[SWARM] discovery flushed (server)')
  if (typeof swarm.listen === 'function') await swarm.listen()
  if (typeof swarm.flush === 'function')  await swarm.flush()
  console.log('[WALLET] joined topic, waiting for peers…')

  setInterval(() => console.log('[WALLET] waiting…'), 5000)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
