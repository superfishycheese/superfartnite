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
  let reqPath = decodeURIComponent(req.url.split('?')[0])
  if (reqPath === '/') reqPath = '/index.html'
  const filePath = path.normalize(path.join(PUBLIC_DIR, reqPath))

  // Prevent path traversal outside of PUBLIC_DIR
  if (!filePath.startsWith(PUBLIC_DIR)) {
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
      // Trust the server's own bookkeeping of which slot this socket owns
      // for state updates, rather than whatever the client claims.
      case 'state':
        msg.slot = slot
        broadcastExcept(ws, msg)
        break
      case 'hit':
      case 'matchStart':
      case 'matchTick':
      case 'matchEnd':
        broadcastExcept(ws, msg)
        break
      default:
        break
    }
  })

  ws.on('close', () => {
    slots[slot] = null
    broadcastRoster()
  })

  ws.on('error', () => {})
})

server.listen(PORT, () => {
  console.log(`Fartnite multiplayer server running on http://localhost:${PORT}`)
  console.log(`WebSocket relay listening on ws://localhost:${PORT}/ws`)
})
