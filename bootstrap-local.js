const DHT = require('hyperdht')

async function main() {
  const port = Number(process.env.BOOTSTRAP_PORT || 49737)
  const host = process.env.BOOTSTRAP_HOST || '127.0.0.1'
  DHT.bootstrapper(port, host)
  console.log(`[BOOTSTRAP] hyperdht bootstrap listening on ${host}:${port}`)
  process.stdin.resume()
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
