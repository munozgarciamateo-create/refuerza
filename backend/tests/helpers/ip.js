// IPs ficticias de los rangos de documentación (RFC 5737: TEST-NET-1, 2 y 3), una distinta por llamada.
// Con TRUST_PROXY_HOPS=1 se mandan en X-Forwarded-For para que cada prueba tenga su propio
// contador del límite de intentos de login (R-07) y no se mezclen entre pruebas.
const TEST_NETS = ['192.0.2', '198.51.100', '203.0.113']
const FIRST_HOST = 1
const LAST_HOST = 254
const HOSTS_PER_NET = LAST_HOST - FIRST_HOST + 1

let counter = 0

function nextTestIp() {
  const net = TEST_NETS[Math.floor(counter / HOSTS_PER_NET) % TEST_NETS.length]
  const host = FIRST_HOST + (counter % HOSTS_PER_NET)
  counter += 1
  return `${net}.${host}`
}

module.exports = { nextTestIp }
