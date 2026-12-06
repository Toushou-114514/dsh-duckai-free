/**
 * DuckAI Free - an LLM adapter plugin for DeepSeek Harness.
 *
 * Exposes one provider route ("duckaifree") backed by a local DuckAI2API
 * relay: an OpenAI-compatible bridge to duck.ai. The relay ships as a single
 * Windows exe (dist/DuckAI2API.exe) and is started automatically when this
 * plugin is enabled - no Python, no venv, no batch file.
 *
 * The "GPT Image 2" entry is routed to the relay's /v1/images/generations
 * endpoint and its answer is delivered as Markdown image text.
 */

import { spawn, execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Schema for the plugin's settings page. Volatile fields apply in place.
 *  DSH's loader resolves this bare specifier from the active profile's scope. */
let z = null
try {
  const mod = await import('@deepseek-ai/schemastery')
  z = mod.default ?? mod
} catch {}

export const Config = z === null ? undefined : z.object({
  baseURL: z.string().volatile(),
  relayPort: z.number().step(1).min(1).max(65535).default(54188).volatile(),
  proxyUrl: z.string().volatile(),
  serviceEnabled: z.boolean().default(true).volatile(),
  hidePaid: z.boolean().default(false).volatile(),
  // JSON-encoded maps/lists, kept as strings so the auto-generated form shows
  // a single editable text field per setting.
  effortsJson: z.string().default('{}').volatile(),
  hiddenJson: z.string().default('[]').volatile(),
  // Control channel: the settings page writes "action:nonce" here to ask the
  // host to start/stop/refresh. The nonce makes every press a distinct change.
  command: z.string().default('').volatile(),
})

/** The Harness LLM seam, when this package can resolve it. */
let seam = {}
try {
  seam = await import('@deepseek-ai/dsh-llm')
} catch {
  // Without the seam package every member used below is duck-typed at runtime.
}

const BaseAdapter = seam.LlmAdapter ?? class {}
const LlmError = seam.LlmError ?? class extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'LlmError'
    this.code = code
  }
}
const attributionHeaders = seam.attributionHeaders ?? (() => ({}))

export const name = 'duckai-free'
export const inject = ['llm']

/** Provider route key; the model picker groups every model under it. */
const PROVIDER = 'duckaifree'
const PROVIDER_NAME = 'DuckAI Free'

/** duck.ai's own effort ids, in ascending order of effort. */
const EFFORT_ORDER = ['none', 'low', 'medium']

/**
 * Picker labels for the official tier ids. duck.ai decides which of them a
 * model accepts; nothing here is offered unless the catalog lists it.
 */
const EFFORT_LABELS = {
  none: { name: 'none', description: '不思考，直接回答' },
  low: { name: 'low', description: '轻度思考' },
  medium: { name: 'medium', description: '深度思考，最强' },
}

/** Used only while the relay cannot be asked which tiers a model supports. */
const EFFORT_FALLBACK = ['none', 'low', 'medium']

/**
 * Snapshot used only when the relay cannot be asked. duck.ai rotates its
 * catalog, so the live /v1/models answer always wins.
 */
const STATIC_MODELS = [
  { id: 'gpt-5.6-luna', name: 'GPT-5.6 Luna', description: 'duck.ai 默认主力模型' },
  { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini', description: '轻量快速' },
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
  { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', description: '轻量快速' },
  { id: 'claude-opus-4-8', name: 'Claude Opus 4.8', description: '最强推理' },
  { id: 'mistral-small-2603', name: 'Mistral Small' },
  { id: 'tinfoil/gpt-oss-120b', name: 'GPT-OSS 120B' },
  { id: 'tinfoil/gemma4-31b', name: 'Gemma 4 31B' },
]

/** Served by /v1/images/generations rather than /v1/chat/completions. */
const IMAGE_MODEL = {
  id: 'gpt-image-2',
  name: 'GPT Image 2',
  description: '生图：走 /v1/images/generations，约 25-30 秒',
}

/** How long a /v1/models answer is reused before asking the relay again. */
const CATALOG_TTL_MS = 15000
const CATALOG_TIMEOUT_MS = 5000

/** Where this plugin lives on disk (works for npm installs and junctions). */
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const RELAY_EXE = join(PLUGIN_DIR, 'dist', 'DuckAI2API.exe')

/** Default relay port; overridable through the row config. */
const DEFAULT_RELAY_PORT = 54188

function isImageModel(id) {
  return id === IMAGE_MODEL.id
}

function withImageModel(models) {
  return [...models.filter(entry => entry.id !== IMAGE_MODEL.id), { ...IMAGE_MODEL }]
}

function textOf(blocks) {
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter(block => block !== null && typeof block === 'object' && block.type === 'text')
    .map(block => String(block.text ?? ''))
    .join('')
}

function lastUserText(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role !== 'user') continue
    const text = textOf(messages[i].content)
    if (text) return text
  }
  return ''
}

/** Project Harness messages onto the OpenAI chat-completions message array. */
function toWireMessages(messages, system) {
  const out = []
  if (typeof system === 'string' && system.length > 0) out.push({ role: 'system', content: system })
  for (const message of messages) {
    const role = message?.role
    const blocks = Array.isArray(message?.content) ? message.content : []
    if (role === 'system' || role === 'developer') {
      const text = textOf(blocks)
      if (text) out.push({ role: 'system', content: text })
      continue
    }
    if (role === 'user') {
      out.push({ role: 'user', content: textOf(blocks) })
      continue
    }
    if (role === 'assistant') {
      const calls = blocks.filter(block => block?.type === 'tool-call')
      const entry = { role: 'assistant', content: textOf(blocks) || (calls.length > 0 ? null : '') }
      if (calls.length > 0) {
        entry.tool_calls = calls.map(call => ({
          id: String(call.id ?? ''),
          type: 'function',
          function: { name: String(call.name ?? ''), arguments: String(call.arguments ?? '{}') },
        }))
      }
      out.push(entry)
      continue
    }
    if (role === 'tool') {
      out.push({
        role: 'tool',
        tool_call_id: String(message?.toolCallId ?? message?.source?.callId ?? ''),
        content: textOf(blocks),
      })
    }
  }
  return out
}

function finishOf(reason) {
  switch (reason) {
    case 'length': return { kind: 'max-tokens' }
    case 'tool_calls':
    case 'function_call': return { kind: 'tool-calls' }
    default: return { kind: 'stop' }
  }
}

function usageOf(raw) {
  if (raw === null || typeof raw !== 'object') return { inputTokens: 0, outputTokens: 0 }
  const input = Number.isFinite(raw.prompt_tokens) ? raw.prompt_tokens : 0
  const output = Number.isFinite(raw.completion_tokens) ? raw.completion_tokens : 0
  const total = Number.isFinite(raw.total_tokens) ? raw.total_tokens : input + output
  return { inputTokens: input, outputTokens: output, totalTokens: total }
}

/** Read the KEY=VALUE pairs out of a .env sitting next to the exe. */
function loadEnvFile(envPath) {
  if (!existsSync(envPath)) return {}
  const out = {}
  for (const raw of readFileSync(envPath, 'utf8').split('\n')) {
    const line = raw.trim()
    if (line.length === 0 || line.startsWith('#') || !line.includes('=')) continue
    const index = line.indexOf('=')
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim().replace(/^"|"$/g, '')
    if (key.length > 0) out[key] = value
  }
  return out
}

/** Poll the relay until it answers /v1/models. */
async function waitForRelay(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/v1/models`, {
        signal: AbortSignal.timeout(1500),
      })
      if (response.ok) return true
    } catch {
      // not up yet
    }
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  return false
}

/**
 * Start the bundled relay exe when nothing is listening yet. The child is
 * detached so the relay outlives this plugin, and hidden so no console flash.
 */
/** Port the plugin manages, for killing an untracked relay on the same port. */
let managedPort = null
/** PIDs of relay children spawned by this plugin, for stop/start control. */
const spawnedChildren = new Set()
let lastStartPort = null

function killPortProcesses(port) {
  try {
    const { execSync } = require('node:child_process')
    const output = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8', windowsHide: true })
    const pids = new Set()
    for (const line of output.split('\n')) {
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (pid && !isNaN(Number(pid)) && Number(pid) !== 0) pids.add(Number(pid))
    }
    for (const pid of pids) {
      try { execSync(`taskkill /F /PID ${pid}`, { encoding: 'utf8', windowsHide: true }) } catch {}
    }
  } catch {}
}

function stopRelay() {
  for (const child of spawnedChildren) {
    try { child.kill() } catch {}
  }
  spawnedChildren.clear()
  if (managedPort) killPortProcesses(managedPort)
  return spawnedChildren.size === 0
}

async function ensureRelay(port, proxyUrl) {
  if (await waitForRelay(port, 1500)) return 'already-running'
  if (!existsSync(RELAY_EXE)) return 'exe-missing'

  const cwd = dirname(RELAY_EXE)
  const env = { ...loadEnvFile(join(cwd, '.env')), ...process.env, PORT: String(port) }
  const proxy = proxyUrl || env.DUCKAI_PROXY
  if (proxy) env.DUCKAI_PROXY = proxy

  const child = spawn(RELAY_EXE, [], {
    cwd,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env,
  })
  child.unref()
  spawnedChildren.add(child)
  managedPort = port
  lastStartPort = port

  return (await waitForRelay(port, 25000)) ? 'started' : 'timeout'
}

/** Safe JSON parse with a fallback for the string-valued settings fields. */
function parseSetting(raw, fallback) {
  if (typeof raw === 'object' && raw !== null) return raw
  try {
    const value = JSON.parse(String(raw ?? ''))
    return value ?? fallback
  } catch {
    return fallback
  }
}

class DuckAIAdapter extends BaseAdapter {
  constructor(baseURL, settings) {
    super()
    this.baseURL = baseURL
    this.origin = baseURL.replace(/\/+$/, '').replace(/\/v1$/, '')
    /** Live settings from the plugin's volatile config fields. */
    this.settings = settings ?? {}
    /** Last usable catalog, and when it was fetched. */
    this.cached = null
    this.cachedAt = 0
  }

  /** Re-read volatile settings and drop the catalog so overrides apply now. */
  updateSettings(settings) {
    this.settings = settings ?? {}
    this.cached = null
    this.cachedAt = 0
  }

  /** Force a fresh catalog fetch, used by the settings page's Refresh button. */
  refreshCatalog() {
    this.cached = null
    this.cachedAt = 0
    return this.catalog()
  }

  providerInfo(provider) {
    return { id: provider, name: PROVIDER_NAME }
  }

  /** Harness defaults are fine: no route-specific retry tuning here. */
  providerRetryPolicy() {
    return undefined
  }

  /** Mirror of the base implementation, kept for the seam-less fallback. */
  async prepareCall(provider, model, signal) {
    return {
      model: await this.resolveModel(provider, model, signal),
      stream: options => this.stream(options),
    }
  }

  async listModels(provider) {
    const models = await this.catalog()
    return models.map(entry => {
      const info = { provider, id: entry.id, name: entry.name, inputModalities: ['text'] }
      if (entry.description !== undefined) info.description = entry.description
      return info
    })
  }

  /**
   * Current models, asked of the relay at most once per CATALOG_TTL_MS.
   * A relay that is down or slow never breaks the picker: the last answer,
   * or the shipped snapshot, is served instead.
   */
  async catalog() {
    const now = Date.now()
    if (this.cached !== null && now - this.cachedAt < CATALOG_TTL_MS) return this.cached
    this.cachedAt = now
    try {
      const response = await fetch(this.baseURL + '/models', {
        headers: { accept: 'application/json', ...attributionHeaders() },
        signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS),
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const payload = await response.json()
      const live = Array.isArray(payload?.data) ? payload.data : []
      const s = this.settings
      const efforts = parseSetting(s.effortsJson, {})
      const hidden = parseSetting(s.hiddenJson, [])
      const hidePaid = s.hidePaid === true || s.hidePaid === 'true'
      const hiddenSet = Array.isArray(hidden) ? new Set(hidden.map(String)) : new Set()
      const models = []
      for (const item of live) {
        if (typeof item?.id !== 'string' || item.id.length === 0) continue
        if (hiddenSet.has(item.id)) continue
        let base = typeof item.display_name === 'string' && item.display_name.length > 0
          ? item.display_name
          : item.id
        // The picker shows the name only, so the paid marker has to live there.
        const paid = item.access === 'paid'
        if (hidePaid && paid) continue
        let effortList = Array.isArray(item.capabilities?.reasoning_effort)
          ? item.capabilities.reasoning_effort.filter(tier => typeof tier === 'string')
          : []
        if (Array.isArray(efforts[item.id])) effortList = efforts[item.id].filter(tier => typeof tier === 'string')
        models.push({
          id: item.id,
          name: paid ? base + '（付费）' : base,
          description: paid ? '需 duck.ai 订阅' : '免费',
          efforts: effortList,
        })
      }
      if (models.length === 0) throw new Error('empty catalog')
      this.cached = withImageModel(models)
      return this.cached
    } catch {
      if (this.cached !== null) return this.cached
      return withImageModel(STATIC_MODELS)
    }
  }

  async resolveModel(provider, model) {
    const image = isImageModel(model)
    const info = {
      provider,
      id: model,
      name: image ? IMAGE_MODEL.name : model,
      inputModalities: ['text'],
      context: { contextWindow: image ? 8192 : 262144 },
    }
    if (image) {
      info.description = IMAGE_MODEL.description
      return info
    }
    // Ask the relay for the live catalog so the offered tiers are the ones
    // duck.ai actually accepts for this model right now.
    await this.catalog()
    const known = STATIC_MODELS.find(entry => entry.id === model)
      ?? (this.cached === null ? undefined : this.cached.find(entry => entry.id === model))
    if (known !== undefined) {
      info.name = known.name
      if (known.description !== undefined) info.description = known.description
    }
    const supported = this.effortsFor(model)
    // An empty list is a real answer: the model exposes no thinking control.
    if (supported !== null && supported.length === 0) return info
    const ids = supported === null ? EFFORT_FALLBACK : supported
    info.reasoning = {
      efforts: ids.map(id => ({
        id,
        name: EFFORT_LABELS[id]?.name ?? id,
        description: EFFORT_LABELS[id]?.description ?? id,
      })),
      defaultEffort: ids[0],
    }
    return info
  }

  /** The efforts the model advertises, or null when the catalog has no answer. */
  effortsFor(model) {
    if (this.cached === null) return null
    const entry = this.cached.find(candidate => candidate.id === model)
    if (entry === undefined || !Array.isArray(entry.efforts)) return null
    return entry.efforts
  }

  /**
   * duck.ai rejects the whole request when it asks for an effort the model
   * does not list, so walk down to the closest supported tier instead.
   */
  static clampEffort(desired, supported) {
    const order = EFFORT_ORDER
    if (!Array.isArray(supported)) return desired
    if (supported.length === 0) return undefined
    const start = order.indexOf(desired)
    if (start < 0) return desired
    for (let i = start; i >= 0; i -= 1) {
      if (supported.includes(order[i])) return order[i]
    }
    for (let i = start + 1; i < order.length; i += 1) {
      if (supported.includes(order[i])) return order[i]
    }
    return undefined
  }

  /** The next weaker tier this model can actually run, if any. */
  static lowerEffort(wire, supported) {
    const order = EFFORT_ORDER
    const list = Array.isArray(supported) && supported.length > 0 ? supported : order
    const start = order.indexOf(wire)
    if (start <= 0) return undefined
    for (let i = start - 1; i >= 0; i -= 1) {
      if (list.includes(order[i])) return order[i]
    }
    return undefined
  }

  headers() {
    return {
      'content-type': 'application/json',
      accept: 'text/event-stream',
      ...attributionHeaders(),
    }
  }

  async post(path, body, signal) {
    let response
    try {
      response = await fetch(this.baseURL + path, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(body),
        signal,
      })
    } catch (error) {
      if (signal !== undefined && signal.aborted) throw error
      const detail = error === null || error === undefined ? String(error) : String(error.message ?? error)
      throw new LlmError(
        'DuckAI2API relay is not reachable at ' + this.baseURL
          + ' - the bundled relay may still be starting. ' + detail,
        'CONNECTION_FAILED',
      )
    }
    if (!response.ok) {
      let detail = ''
      try { detail = (await response.text()).slice(0, 600) } catch {}
      throw new LlmError('DuckAI2API relay returned HTTP ' + response.status + '. ' + detail, 'PROVIDER_ERROR')
    }
    return response
  }

  async *stream(options) {
    if (isImageModel(options.model)) {
      yield* this.imageStream(options)
      return
    }
    yield* this.chatStream(options)
  }

  async *imageStream(options) {
    const prompt = lastUserText(options.messages ?? []) || 'a simple illustration'
    const response = await this.post('/images/generations', {
      model: 'gpt-image-2',
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'url',
    }, options.signal)
    let payload = {}
    try { payload = await response.json() } catch {}
    const item = Array.isArray(payload?.data) ? payload.data[0] : undefined
    const alt = prompt.replace(/[\[\]\n\r]/g, ' ').slice(0, 120)
    let markdown
    if (typeof item?.url === 'string' && item.url.length > 0) {
      let href = item.url
      try { href = new URL(item.url, this.origin + '/').href } catch {}
      markdown = '![' + alt + '](' + href + ')'
    } else if (typeof item?.b64_json === 'string' && item.b64_json.length > 0) {
      markdown = '![' + alt + '](data:image/png;base64,' + item.b64_json + ')'
    } else {
      markdown = '生图失败：' + JSON.stringify(payload).slice(0, 800)
    }
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: markdown }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: markdown } }
    yield { type: 'usage', usage: { inputTokens: 0, outputTokens: 0 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }

  async *chatStream(options, wireOverride, attempt) {
    const tries = attempt ?? 0
    const body = {
      model: options.model,
      messages: toWireMessages(options.messages ?? [], options.system),
      stream: true,
      stream_options: { include_usage: true },
    }
    if (options.temperature !== undefined) body.temperature = options.temperature
    if (options.maxTokens !== undefined) body.max_tokens = options.maxTokens
    if (Array.isArray(options.stop) && options.stop.length > 0) body.stop = options.stop
    if (Array.isArray(options.tools) && options.tools.length > 0) {
      body.tools = options.tools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description ?? '',
          parameters: tool.parameters ?? { type: 'object', properties: {} },
        },
      }))
    }
    const supported = this.effortsFor(options.model)
    let wire = wireOverride
    if (wire === undefined && options.reasoningEffort !== undefined) {
      // The tiers offered in the picker ARE duck.ai's own ids, so the chosen
      // value goes to the wire unchanged.
      wire = String(options.reasoningEffort)
    }
    if (wire !== undefined && supported !== null) {
      wire = DuckAIAdapter.clampEffort(wire, supported)
    }
    if (wire !== undefined) body.reasoning_effort = wire

    let response
    try {
      response = await this.post('/chat/completions', body, options.signal)
    } catch (error) {
      const weaker = DuckAIAdapter.lowerEffort(wire, supported)
      if (error?.code === 'PROVIDER_ERROR' && weaker !== undefined && tries < 2) {
        yield* this.chatStream(options, weaker, tries + 1)
        return
      }
      throw error
    }

    const out = []
    const state = { open: null, next: 0 }
    let usage
    let reason

    const closeOpen = () => {
      const block = state.open
      if (block === null) return
      state.open = null
      if (block.type === 'tool-call') {
        out.push({
          type: 'block-end',
          index: block.index,
          block: {
            type: 'tool-call',
            id: block.id ?? 'call_' + block.index,
            name: block.name ?? 'tool',
            arguments: block.args.length > 0 ? block.args : '{}',
          },
        })
        return
      }
      out.push({ type: 'block-end', index: block.index, block: { type: block.type, text: block.text } })
    }

    const openBlock = (type, extra) => {
      closeOpen()
      const more = extra ?? {}
      state.open = {
        index: state.next,
        type,
        text: '',
        args: '',
        slot: more.slot ?? null,
        id: more.id ?? null,
        name: more.name ?? null,
      }
      state.next += 1
      out.push({ type: 'block-start', index: state.open.index, blockType: type })
    }

    const ensure = type => {
      if (state.open !== null && state.open.type === type) return
      openBlock(type)
    }

    const consume = event => {
      if (event?.usage !== null && typeof event?.usage === 'object') usage = event.usage
      const choice = Array.isArray(event?.choices) ? event.choices[0] : undefined
      if (choice === undefined || choice === null) return
      const delta = choice.delta ?? {}
      let thinking = ''
      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content.length > 0) {
        thinking = delta.reasoning_content
      } else if (typeof delta.reasoning === 'string') {
        thinking = delta.reasoning
      }
      if (thinking.length > 0) {
        ensure('reasoning')
        state.open.text += thinking
        out.push({ type: 'reasoning-delta', index: state.open.index, text: thinking })
      }
      if (typeof delta.content === 'string' && delta.content.length > 0) {
        ensure('text')
        state.open.text += delta.content
        out.push({ type: 'text-delta', index: state.open.index, text: delta.content })
      }
      if (Array.isArray(delta.tool_calls)) {
        for (const call of delta.tool_calls) {
          const slot = call?.index ?? 0
          if (state.open === null || state.open.type !== 'tool-call' || state.open.slot !== slot) {
            openBlock('tool-call', { slot, id: call?.id, name: call?.function?.name })
            out.push({
              type: 'tool-call-delta',
              index: state.open.index,
              id: state.open.id ?? 'call_' + state.open.index,
              name: state.open.name ?? 'tool',
              argumentsDelta: '',
            })
          }
          const fragment = call?.function?.arguments
          if (typeof fragment === 'string' && fragment.length > 0) {
            state.open.args += fragment
            out.push({
              type: 'tool-call-delta',
              index: state.open.index,
              id: state.open.id ?? 'call_' + state.open.index,
              argumentsDelta: fragment,
            })
          }
        }
      }
      if (typeof choice.finish_reason === 'string') reason = finishOf(choice.finish_reason)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let done = false
    try {
      while (!done) {
        const chunk = await reader.read()
        if (chunk.done) break
        buffer += decoder.decode(chunk.value, { stream: true })
        let newline = buffer.indexOf('\n')
        while (newline >= 0) {
          let line = buffer.slice(0, newline)
          buffer = buffer.slice(newline + 1)
          if (line.endsWith('\r')) line = line.slice(0, -1)
          if (line.startsWith('data:')) {
            const payload = line.slice(5).trim()
            if (payload === '[DONE]') {
              done = true
              break
            }
            let event
            try { event = JSON.parse(payload) } catch { event = undefined }
            if (event !== undefined) consume(event)
          }
          for (const piece of out) yield piece
          out.length = 0
          if (done) break
          newline = buffer.indexOf('\n')
        }
      }
    } finally {
      try { await reader.cancel() } catch {}
    }

    // duck.ai can accept a tier and still stream nothing at all (its medium
    // mode does this today). Nothing has been yielded yet, so fall back to a
    // weaker tier instead of returning an empty answer.
    if (state.next === 0 && tries < 2) {
      const weaker = DuckAIAdapter.lowerEffort(wire, supported)
      if (weaker !== undefined) {
        yield* this.chatStream(options, weaker, tries + 1)
        return
      }
    }

    closeOpen()
    for (const piece of out) yield piece
    out.length = 0
    yield { type: 'usage', usage: usage === undefined ? { inputTokens: 0, outputTokens: 0 } : usageOf(usage) }
    yield { type: 'finish', reason: reason ?? { kind: 'stop' } }
  }
}

/** Read one config field that may be a plain value or a volatile object. */
function cfg(config, key, fallback) {
  const raw = config?.[key]
  if (raw !== undefined && typeof raw === 'object' && typeof raw.get === 'function') return raw.get()
  return raw ?? fallback
}

/** Snapshot every setting the adapter and relay control use. */
function readSettings(config) {
  return {
    relayPort: cfg(config, 'relayPort', DEFAULT_RELAY_PORT),
    proxyUrl: cfg(config, 'proxyUrl', ''),
    baseURL: cfg(config, 'baseURL', ''),
    serviceEnabled: cfg(config, 'serviceEnabled', true),
    hidePaid: cfg(config, 'hidePaid', false),
    effortsJson: cfg(config, 'effortsJson', '{}'),
    hiddenJson: cfg(config, 'hiddenJson', '[]'),
    command: cfg(config, 'command', ''),
  }
}

/** Expose the control surface used by the settings page, on the Cordis ctx. */
function exposeControls(ctx, adapter, getPort) {
  if (typeof ctx.reflect?.provide !== 'function') return
  ctx.reflect.provide('duckaiFree', {
    status: async () => {
      const port = getPort()
      const up = await waitForRelay(port, 1200)
      return { running: up, port, models: adapter.cached?.length ?? 0 }
    },
    refresh: async () => {
      await adapter.refreshCatalog()
      return { ok: true, models: adapter.cached?.length ?? 0 }
    },
    start: async () => {
      const r = await ensureRelay(getPort(), cfg(adapter.settings, 'proxyUrl', ''))
      return { ok: r !== 'exe-missing' && r !== 'timeout', result: r }
    },
    stop: async () => {
      stopRelay()
      return { ok: true, note: '已停止本插件启动的中继进程' }
    },
    applySettings: async (patch) => {
      adapter.updateSettings({ ...adapter.settings, ...(patch ?? {}) })
      return { ok: true }
    },
  })
}

/**
 * Mount the provider route for as long as this plugin is enabled.
 * @param ctx - Cordis context carrying the llm service.
 * @param config - row config; baseURL points at the relay /v1 root.
 */
export function apply(ctx, config) {
  const settings = readSettings(config)
  const port = Number(settings.relayPort) || DEFAULT_RELAY_PORT
  const proxyUrl = String(settings.proxyUrl ?? '')

  // Bring the bundled relay up as soon as the plugin is enabled.
  ctx.effect(() => {
    if (settings.serviceEnabled === false || settings.serviceEnabled === 'false') return () => {}
    ensureRelay(port, proxyUrl).then(result => {
      console.log('[duckai-free] relay: ' + result)
    }).catch(error => {
      console.error('[duckai-free] relay start failed: ' + (error?.message ?? error))
    })
    return () => {}
  })

  const baseURL = String(settings.baseURL || 'http://127.0.0.1:' + port + '/v1').replace(/\/+$/, '')
  const adapter = new DuckAIAdapter(baseURL, settings)

  // Volatile fields can change at runtime; follow them and rebuild the catalog.
  if (config && typeof config === 'object') {
    for (const key of ['hidePaid', 'effortsJson', 'hiddenJson', 'proxyUrl']) {
      const field = config[key]
      if (field !== null && typeof field === 'object' && typeof field.get === 'function') {
        ctx.effect(() => {
          // Reading get() tracks the observable value.
          const value = field.get()
          adapter.updateSettings({ ...adapter.settings, [key]: value })
        }, 'duckai-free: setting ' + key)
      }
    }
  }

  exposeControls(ctx, adapter, () => Number(readSettings(config).relayPort) || DEFAULT_RELAY_PORT)

  // Control channel: the settings page writes a "action:nonce" command string.
  // We react once per distinct value so a button press is never missed.
  let seenCommand = null
  ctx.effect(() => {
    const command = String(cfg(config, 'command', '') ?? '')
    if (command.length === 0 || command === seenCommand) return
    seenCommand = command
    const action = command.split(':')[0]
    void (async () => {
      try {
        if (action === 'start') {
          await ensureRelay(Number(readSettings(config).relayPort) || DEFAULT_RELAY_PORT, String(cfg(config, 'proxyUrl', '')))
        } else if (action === 'stop') {
          stopRelay()
        } else if (action === 'refresh') {
          await adapter.refreshCatalog()
        }
      } catch (error) {
        console.error('[duckai-free] command ' + action + ' failed: ' + (error?.message ?? error))
      }
    })()
  }, 'duckai-free: command channel')

  ctx.effect(() => ctx.llm.registerAdapter([PROVIDER], adapter))
}
