const Hyperswarm = require('hyperswarm')
const DHT = require('hyperdht')
const b4a = require('b4a')
const { topicFromNwcPubkeyHex, newlineReader, writeJSON, parseBootstrapStrings } = require('./common')

const NWC_PUBKEY_HEX = process.env.NWC_PUBKEY_HEX || '02'.padEnd(66, '0')

function rpc(stream, req) {
  return new Promise((resolve) => {
    const onLine = (line) => {
      try {
        const msg = JSON.parse(line)
        if (msg.id === req.id) resolve(msg)
      } catch {}
    }
    newlineReader(stream, onLine)
    writeJSON(stream, req)
  })
}

async function main() {
  const topicHex = topicFromNwcPubkeyHex(NWC_PUBKEY_HEX)
  console.log('[CLIENT] topic:', topicHex)

  const bootstrap = parseBootstrapStrings()
  if (bootstrap) console.log('[SWARM] using DHT bootstrap strings:', bootstrap)
  const dht = new DHT({ bootstrap })
  await dht.ready()

  const swarm = new Hyperswarm({ dht })

  let connected = false
  swarm.on('peer', (peer) => {
    console.log('[CLIENT] discovered peer', {
      referrer: peer.from?.host + ':' + peer.from?.port,
      relay: peer.relay,
    })
  })

  swarm.on('connection', async (stream) => {
    if (connected) return
    connected = true
    console.log('[CLIENT] connected')

    let res = await rpc(stream, { id: '1', method: 'get_balance' })
    console.log('get_balance ->', res)

    res = await rpc(stream, { id: '2', method: 'pay_invoice', params: { invoice: 'lnbc1mock…' } })
    console.log('pay_invoice ->', res)
  })

  const topic = b4a.from(topicHex, 'hex')
  const discovery = swarm.join(topic, { server: false, client: true })
  await discovery.flushed()
  console.log('[SWARM] discovery flushed (client)')
  if (typeof swarm.listen === 'function') await swarm.listen()
  if (typeof swarm.flush === 'function')  await swarm.flush()

  setTimeout(() => {
    if (!connected) {
      console.error(new Error('Timed out waiting for peer connection'))
      process.exit(2)
    }
  }, 30000)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
