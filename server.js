// Fartnite multiplayer relay server
//
// This is intentionally a "dumb" relay: it assigns players to slots
// (0-5), tells everyone who the host is, and forwards state/hit/match
// messages between clients. All game physics and rules live in the
// browser (public/index.html) — the server never simulates anything.
'use strict'

const http = require('http')
const fs   = require('fs')
const path = require('path')
const { WebSocketServer } = require('ws')

const PORT       = process.env.PORT || 3000
const PUBLIC_DIR = path.join(__dirname, 'public')
const MAX_SLOTS  = 6

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.mp3':  'audio/mpeg',
  '.wav':  'audio/wav',
}

// ─────────────────────────────────────────────────────────
//  Static file server
// ─────────────────────────────────────────────────────────
function serveStatic(req, res) {
  let reqPath
  try { reqPath = decodeURIComponent(req.url.split('?')[0]) }
  catch (e) { res.writeHead(400); res.end('Bad request'); return }
  if (reqPath === '/api/music') {
    fs.readdir(path.join(PUBLIC_DIR, 'music'), (err, files) => {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(err ? [] : files.filter(f => /\.mp3$/i.test(f))))
    })
    return
  }
  if (reqPath === '/game') { res.writeHead(301, { Location: '/game/' }); res.end(); return }
  if (reqPath.endsWith('/')) reqPath += 'index.html'
  const filePath = path.normalize(path.join(PUBLIC_DIR, reqPath))

  // Prevent path traversal outside of PUBLIC_DIR
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403); res.end('Forbidden'); return
  }

  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return }
    const ext = path.extname(filePath)
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
    res.end(data)
  })
}

const server = http.createServer(serveStatic)

// ─────────────────────────────────────────────────────────
//  Room state — a single shared match (per instructions: everyone
//  who opens the URL joins the same room automatically)
// ─────────────────────────────────────────────────────────
const slots = new Array(MAX_SLOTS).fill(null)  // slot -> { ws, id, name }
let nextId = 1
const WEAPON_TYPES = ['blunderbuss', 'musket', 'cannon']
const weaponHolders = { blunderbuss: null, musket: null, cannon: null }   // weapon -> slot or null

function lowestConnectedSlot() {
  for (let i = 0; i < MAX_SLOTS; i++) if (slots[i]) return i
  return -1
}

function rosterPayload() {
  const out = {}
  const hostSlot = lowestConnectedSlot()
  for (let i = 0; i < MAX_SLOTS; i++) {
    out[i] = {
      name: slots[i] ? slots[i].name : null,
      connected: !!slots[i],
      isHost: i === hostSlot && !!slots[i],
    }
  }
  return out
}

function broadcastRoster() {
  const payload = JSON.stringify({ type: 'roster', slots: rosterPayload() })
  for (const s of slots) if (s) safeSend(s.ws, payload)
}

function safeSend(ws, data) {
  if (ws.readyState === ws.OPEN) ws.send(data)
}

// Relay a message to every connected client EXCEPT the sender.
function broadcastExcept(senderWs, obj) {
  const data = JSON.stringify(obj)
  for (const s of slots) {
    if (s && s.ws !== senderWs) safeSend(s.ws, data)
  }
}

// Relay a message to every connected client, sender included.
function broadcastAll(obj) {
  const data = JSON.stringify(obj)
  for (const s of slots) if (s) safeSend(s.ws, data)
}

function isNum(x) { return typeof x === 'number' && Number.isFinite(x) }

// A slot's state updates are only trusted from the socket that actually
// occupies it, OR from the host broadcasting on behalf of an empty (bot) slot.
function isAllowedToClaim(senderSlot, claimedSlot) {
  if (claimedSlot === senderSlot) return true
  const isHost = senderSlot === lowestConnectedSlot()
  const isEmptySlot = claimedSlot >= 0 && claimedSlot < MAX_SLOTS && !slots[claimedSlot]
  return isHost && isEmptySlot
}

function validState(msg) {
  if (!isNum(msg.slot) || msg.slot < 0 || msg.slot >= MAX_SLOTS) return false
  const nums = ['px','py','pz','vx','vy','vz','rx','ry','rz','yaw','pitch','launches']
  for (const k of nums) if (msg[k] !== undefined && !isNum(msg[k])) return false
  return true
}

function validHit(msg) {
  if (!isNum(msg.targetSlot) || msg.targetSlot < 0 || msg.targetSlot >= MAX_SLOTS) return false
  const nums = ['vx','vy','vz','avx','avy','avz']
  for (const k of nums) if (!isNum(msg[k])) return false
  return true
}

function validShotFX(msg) {
  const nums = ['mx','my','mz','aimYaw','aimPitch','hits']
  for (const k of nums) if (!isNum(msg[k])) return false
  if (!isNum(msg.targetSlot) || msg.targetSlot < -1 || msg.targetSlot >= MAX_SLOTS) return false
  if (!WEAPON_TYPES.includes(msg.weapon)) return false
  return true
}

function validHostSettings(msg) {
  const s = msg.settings
  if (!s || typeof s !== 'object') return false
  const nums = ['matchLength','spatulaMult','bbMult','muMult','gravityMult','botCount']
  for (const k of nums) if (s[k] !== undefined && !isNum(s[k])) return false
  if (s.weaponSpawnsEnabled !== undefined && typeof s.weaponSpawnsEnabled !== 'boolean') return false
  return true
}

function validSheepState(msg) {
  if (typeof msg.active !== 'boolean') return false
  const nums = ['px','py','pz','tx','tz']
  for (const k of nums) if (!isNum(msg[k])) return false
  return true
}

function validSheepExplode(msg) {
  const nums = ['px','py','pz']
  for (const k of nums) if (!isNum(msg[k])) return false
  if (!Array.isArray(msg.affected) || msg.affected.length > MAX_SLOTS) return false
  const fields = ['slot','vx','vy','vz','avx','avy','avz']
  for (const a of msg.affected) {
    for (const k of fields) if (!isNum(a[k])) return false
    if (a.slot < 0 || a.slot >= MAX_SLOTS) return false
  }
  return true
}

// The cannon's continuous aim/position/reload state — broadcast every
// frame by whoever's currently mounted, same shape as the sheep's state.
function validCannonState(msg) {
  const nums = ['px','py','pz','yaw','pitch','carriageYaw','reload']
  for (const k of nums) if (!isNum(msg[k])) return false
  if (msg.mode !== 'fire' && msg.mode !== 'tow') return false
  return true
}

// A cannon shot's outcome: an optional direct-hit target (bigger force)
// plus a splash-affected list (everyone else in the AOE), mirroring
// sheepExplode's "affected[]" shape but with a separate direct-hit slot.
const CANNON_HIT_FIELDS = ['slot','vx','vy','vz','avx','avy','avz']
function validCannonHitEntry(a) {
  if (!a || typeof a !== 'object') return false
  for (const k of CANNON_HIT_FIELDS) if (!isNum(a[k])) return false
  if (a.slot < 0 || a.slot >= MAX_SLOTS) return false
  return true
}
function validCannonExplode(msg) {
  const nums = ['mx','my','mz','px','py','pz','nx','ny','nz']
  for (const k of nums) if (!isNum(msg[k])) return false
  if (msg.target !== null && !validCannonHitEntry(msg.target)) return false
  if (!Array.isArray(msg.affected) || msg.affected.length > MAX_SLOTS) return false
  for (const a of msg.affected) if (!validCannonHitEntry(a)) return false
  if (!isNum(msg.ownerSlot) || msg.ownerSlot < 0 || msg.ownerSlot >= MAX_SLOTS) return false
  return true
}

// A real fired projectile — just enough for every client to replay an
// identical visual trajectory (muzzle + direction; speed/gravity are
// shared constants). No collision info here — that comes later, from
// whichever cannonExplode the shooter eventually sends once it lands.
function validCannonFired(msg) {
  const nums = ['mx','my','mz','dx','dy','dz']
  for (const k of nums) if (!isNum(msg[k])) return false
  if (!isNum(msg.ownerSlot) || msg.ownerSlot < 0 || msg.ownerSlot >= MAX_SLOTS) return false
  return true
}

const wss = new WebSocketServer({ server, path: '/ws' })

wss.on('connection', (ws) => {
  const slot = slots.findIndex(s => s === null)

  if (slot === -1) {
    safeSend(ws, JSON.stringify({ type: 'full' }))
    ws.close()
    return
  }

  const id = nextId++
  const name = 'Player ' + (slot + 1)
  slots[slot] = { ws, id, name }

  const hostSlot = lowestConnectedSlot()
  safeSend(ws, JSON.stringify({ type: 'welcome', slot, id, isHost: slot === hostSlot }))
  broadcastRoster()

  ws.on('message', (raw) => {
    let msg
    try { msg = JSON.parse(raw) } catch (e) { return }
    if (!msg || typeof msg.type !== 'string') return

    switch (msg.type) {
      // The sender's own slot always trusted. The HOST may also broadcast
      // state on behalf of any currently-empty (bot) slot — that's how bot
      // movement/launches reach other clients. Anything else is rejected.
      case 'state':
        if (!validState(msg)) break
        if (!isAllowedToClaim(slot, msg.slot)) break
        broadcastExcept(ws, msg)
        break

      case 'hit':
        if (!validHit(msg)) break
        broadcastExcept(ws, msg)
        break

      // Visual-only (tracers/smoke) — no gameplay consequence, so a plain
      // validated relay is enough; no ownership/authority check needed.
      case 'shotFX':
        if (!validShotFX(msg)) break
        broadcastExcept(ws, msg)
        break

      // Match lifecycle (start/tick/end) is host-authoritative — only the
      // current host's socket is allowed to drive it.
      case 'matchStart':
      case 'matchTick':
      case 'matchEnd':
        if (slot !== lowestConnectedSlot()) break
        if (msg.type === 'matchTick' && !isNum(msg.matchTime)) break
        if (msg.type === 'matchStart') { weaponHolders.blunderbuss = null; weaponHolders.musket = null; weaponHolders.cannon = null }
        broadcastExcept(ws, msg)
        break

      // Weapon pickup is arbitrated here (not by clients) so two players
      // touching the same weapon in the same instant can't both "win" it —
      // the server decides once and tells everyone, including the requester.
      case 'weaponPickupRequest':
        if (WEAPON_TYPES.includes(msg.weapon) && weaponHolders[msg.weapon] === null) {
          weaponHolders[msg.weapon] = slot
          broadcastAll({ type: 'weaponPickup', weapon: msg.weapon, slot })
        }
        break

      case 'weaponReturn':
        if (WEAPON_TYPES.includes(msg.weapon)) {
          weaponHolders[msg.weapon] = null
          broadcastExcept(ws, msg)
        }
        break

      // Host-only, live-adjustable match settings (length, force
      // multipliers, gravity, weapon spawns). Same authority check as
      // match lifecycle — only the current host's socket may change these.
      case 'hostSettings':
        if (slot !== lowestConnectedSlot()) break
        if (!validHostSettings(msg)) break
        broadcastExcept(ws, msg)
        break

      // The sheep is entirely host-simulated — same authority check as
      // match lifecycle / host settings.
      case 'sheepState':
        if (slot !== lowestConnectedSlot()) break
        if (!validSheepState(msg)) break
        broadcastExcept(ws, msg)
        break

      case 'sheepExplode':
        if (slot !== lowestConnectedSlot()) break
        if (!validSheepExplode(msg)) break
        broadcastExcept(ws, msg)
        break

      // The cannon is driven by whoever's currently mounted (not
      // necessarily the host) — same authority model as the weapon
      // holder, just continuous state instead of a one-shot pickup.
      case 'cannonState':
        if (!validCannonState(msg)) break
        if (weaponHolders.cannon !== slot) break
        broadcastExcept(ws, msg)
        break

      case 'cannonExplode':
        if (!validCannonExplode(msg)) break
        if (weaponHolders.cannon !== slot) break
        broadcastExcept(ws, msg)
        break

      case 'cannonFired':
        if (!validCannonFired(msg)) break
        if (weaponHolders.cannon !== slot) break
        broadcastExcept(ws, msg)
        break

      default:
        break
    }
  })

  ws.on('close', () => {
    slots[slot] = null
    for (const weapon of WEAPON_TYPES) {
      if (weaponHolders[weapon] === slot) {
        weaponHolders[weapon] = null
        broadcastAll({ type: 'weaponReturn', weapon })
      }
    }
    broadcastRoster()
  })

  ws.on('error', () => {})
})

server.listen(PORT, () => {
  console.log(`Fartnite multiplayer server running on http://localhost:${PORT}`)
  console.log(`WebSocket relay listening on ws://localhost:${PORT}/ws`)
})
