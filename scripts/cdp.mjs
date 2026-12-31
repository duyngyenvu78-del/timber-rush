/** Tiny Chrome DevTools client, so no browser automation package is needed. */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function launch() {
  const profile = mkdtempSync('/dev/shm/timber-chrome-')
  const child = spawn(process.env.CHROME ?? '/usr/bin/google-chrome', [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' })
  const portFile = `${profile}/DevToolsActivePort`
  for (let i = 0; i < 150 && !existsSync(portFile); i++) await sleep(100)
  await sleep(200)
  const port = readFileSync(portFile, 'utf8').split('\n')[0]
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail })

  let id = 0
  const pending = new Map()
  const problems = []
  const send = (method, params = {}) => new Promise((ok, fail) => {
    pending.set(++id, { ok, fail })
    ws.send(JSON.stringify({ id, method, params }))
  })
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) {
      const p = pending.get(m.id)
      pending.delete(m.id)
      return m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result)
    }
    const a = m.params
    if (m.method === 'Runtime.exceptionThrown') problems.push(`exception: ${a.exceptionDetails.exception?.description}`)
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(a.type))
      problems.push(`console.${a.type}: ${a.args.map((v) => v.value ?? v.description).join(' ')}`)
    if (m.method === 'Log.entryAdded' && a.entry.level === 'error') problems.push(`log: ${a.entry.text} ${a.entry.url ?? ''}`)
    if (m.method === 'Network.responseReceived' && a.response.status >= 400)
      problems.push(`http ${a.response.status}: ${a.response.url}`)
  }
  for (const d of ['Runtime', 'Log', 'Network', 'Page']) await send(`${d}.enable`)

  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description)
    return r.result.value
  }
  const close = async () => {
    const gone = new Promise((ok) => child.once('exit', ok))
    // Chrome may drop the socket before replying, so wait for the process, not the reply.
    send('Browser.close').catch(() => {})
    const force = setTimeout(() => child.kill('SIGKILL'), 5000)
    await gone
    clearTimeout(force)
    await sleep(300)
    rmSync(profile, { recursive: true, force: true })
  }
  return { send, evaluate, problems, close }
}
