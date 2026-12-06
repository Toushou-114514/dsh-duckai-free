/**
 * DuckAI Free — browser-side settings section.
 *
 * Registers a "DuckAI Free" section in DSH's Settings panel through the
 * `settings.section` slot. All values are written through DSH's config system
 * (ctx.configForms) into the plugin row's volatile config, so changes apply
 * without a DSH restart.
 */
window.__ModuleLoader__.load({
  id: 'dsh-duckai-free',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useState = React.useState
    const useEffect = React.useEffect

    const NS = 'duckai-free'
    const VERSION = '1.5.2'

    const en = {
      title: 'DuckAI Free',
      description: 'Free duck.ai models through a local relay',
      service: 'Service', status: 'Status', running: 'Running', stopped: 'Stopped',
      refresh: 'Refresh model list',
      region: 'Region check', regionChecking: 'Detecting...', recheck: 'Recheck',
      regionCN: 'Your IP is in mainland China. duck.ai models are unavailable — configure a proxy or switch to a supported region.',
      regionOK: 'Your IP is in a duck.ai-supported region. Models are available.',
      regionUnknown: 'Could not determine your region.',
      free: 'Free', paid: 'Paid', access: 'Paid status',
      port: 'Relay port', portHint: 'Port the local relay listens on (default 54188).',
      proxy: 'Proxy URL', proxyHint: 'HTTP proxy for duck.ai access; required in mainland China.',
      models: 'Model list',
      hidePaid: 'Hide paid models', hidePaidHint: 'Hide models that need a duck.ai subscription.',
      colName: 'Model name', colEffort: 'Thinking tiers',
      about: 'About', author: 'Author', repo: 'Repository', npm: 'npm', version: 'Version',
      note: 'Changes are saved to the plugin config. Refresh the model picker after editing.',
      loading: 'Loading models…', error: 'Failed to load models',
      empty: 'No models (check proxy or paid filter)',
    }
    const zh = {
      title: 'DuckAI Free',
      description: '通过本地中继使用 duck.ai 免费模型',
      service: '服务', status: '状态', running: '运行中', stopped: '已停止',
      refresh: '刷新模型列表',
      region: 'IP 地区检测', regionChecking: '检测中...', recheck: '重新检测',
      regionCN: '你的 IP 位于中国大陆，duck.ai 模型不可用。请配置代理或切换到 duck.ai 支持的地区。',
      regionOK: '你的 IP 位于 duck.ai 支持的地区，模型可以使用。',
      regionUnknown: '无法确定你的地区。',
      free: '免费', paid: '付费', access: '付费情况',
      port: '中继端口', portHint: '本地中继监听的端口（默认 54188）。',
      proxy: '代理地址', proxyHint: '访问 duck.ai 用的 HTTP 代理；中国大陆必填。',
      models: '模型列表',
      hidePaid: '隐藏付费模型', hidePaidHint: '隐藏需要 duck.ai 订阅的模型。',
      colName: '模型名称', colEffort: '思考强度',
      about: '关于', author: '作者', repo: '仓库', npm: 'npm', version: '版本',
      note: '设置会保存到插件配置。修改后请刷新模型选择框。',
      loading: '正在加载模型…', error: '加载模型失败',
      empty: '暂无模型（检查代理或付费过滤）',
    }

    function useT() {
      const lang = String(navigator.language || '').toLowerCase()
      const dict = lang.startsWith('zh') ? zh : en
      return (key, vars) => {
        let str = dict[key] ?? en[key] ?? key
        if (vars) {
          Object.entries(vars).forEach(([k, v]) => { str = str.replace('{' + k + '}', v) })
        }
        return str
      }
    }

    const S = {
      wrap: { maxWidth: 900 },
      box: { background: 'var(--dsw-alias-bg-secondary, rgba(127,127,127,.08))', borderRadius: 10, padding: '14px 16px', marginBottom: 12 },
      h: { margin: '0 0 10px', fontSize: 15, fontWeight: 600 },
      p: { margin: 0, fontSize: 13, lineHeight: 1.7, color: 'var(--dsw-alias-fg-secondary, #aaa)' },
      label: { display: 'block', fontSize: 12, color: 'var(--dsw-alias-fg-secondary, #888)', margin: '10px 0 4px' },
      input: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--dsw-alias-border, rgba(127,127,127,.3))', background: 'var(--dsw-alias-bg-primary, transparent)', color: 'var(--dsw-alias-fg-primary, inherit)', fontSize: 13, outline: 'none', transition: 'border-color 0.15s' },
      row: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 },
      btn: { padding: '7px 14px', borderRadius: 6, border: '1px solid var(--dsw-alias-border, rgba(127,127,127,.3))', background: 'var(--dsw-alias-bg-tertiary, rgba(127,127,127,.12))', color: 'var(--dsw-alias-fg-primary, inherit)', fontSize: 13, cursor: 'pointer', transition: 'transform 0.15s, background 0.15s' },
      badge: { display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 11, marginLeft: 8, background: '#e8f5e9', color: '#2e7d32' },
      badgePaid: { display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 11, marginLeft: 8, background: '#fff3e0', color: '#ef6c00' },
      regionBox: { marginTop: 12, padding: '10px 12px', borderRadius: 8, fontSize: 12, lineHeight: 1.6 },
      regionOK: { background: '#e8f5e9', color: '#2e7d32' },
      regionCN: { background: '#ffebee', color: '#c62828' },
      regionUnknown: { background: 'var(--dsw-alias-bg-tertiary, rgba(127,127,127,.12))', color: 'var(--dsw-alias-fg-secondary, #888)' },
      link: { color: 'var(--dsw-alias-accent, #4c8bf5)', textDecoration: 'none' },
      table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
      th: { textAlign: 'left', padding: '10px 12px', borderBottom: '2px solid var(--dsw-alias-border, rgba(127,127,127,.3))', color: 'var(--dsw-alias-fg-secondary, #888)', fontWeight: 600 },
      td: { padding: '9px 12px', borderBottom: '1px solid var(--dsw-alias-border, rgba(127,127,127,.15))' },
      // 配置弹窗：黑底白字
      modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 },
      modal: { background: '#1a1a1a', borderRadius: 16, padding: 0, width: 460, maxWidth: '100%', maxHeight: '85vh', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.6)', display: 'flex', flexDirection: 'column', color: '#f5f5f5' },
      modalHeader: { padding: '20px 24px 16px', borderBottom: '1px solid rgba(255,255,255,.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
      modalHeaderText: { flex: 1, minWidth: 0 },
      modalTitle: { margin: 0, fontSize: 17, fontWeight: 600, lineHeight: 1.4, color: '#fff' },
      closeX: { width: 28, height: 28, flexShrink: 0, borderRadius: 6, border: '1px solid rgba(255,255,255,.2)', background: 'transparent', color: '#ccc', fontSize: 18, lineHeight: '26px', textAlign: 'center', cursor: 'pointer', transition: 'background 0.15s, color 0.15s' },
      confirmBtn: { padding: '7px 20px', borderRadius: 6, border: 'none', background: 'var(--dsw-alias-accent, #4c8bf5)', color: '#fff', fontSize: 12, cursor: 'pointer', transition: 'transform 0.15s, background 0.15s' },
      modalSubtitle: { margin: '4px 0 0', fontSize: 12, color: '#aaa', fontFamily: 'monospace' },
      modalBody: { padding: '18px 24px', overflowY: 'auto', flex: 1, color: '#f5f5f5' },
      modalFooter: { padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,.12)', display: 'flex', justifyContent: 'flex-end' },
      section: { marginBottom: 22 },
      sectionTitle: { margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#bbb' },
      modalInput: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,.2)', background: '#2a2a2a', color: '#fff', fontSize: 13, outline: 'none', transition: 'border-color 0.15s' },
      modalHint: { margin: '6px 0 0', fontSize: 11, color: '#888', lineHeight: 1.6 },
      tierRow: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, padding: '10px 12px', borderRadius: 8, background: '#262626' },
      tierLabel: { minWidth: 90, fontSize: 12, color: '#ccc', fontWeight: 500 },
      tierInput: { flex: 1, minWidth: 0, padding: '7px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,.2)', background: '#2a2a2a', color: '#fff', fontSize: 12, outline: 'none' },
      smallBtn: { padding: '5px 10px', borderRadius: 5, border: '1px solid rgba(255,255,255,.2)', background: '#333', color: '#f5f5f5', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'transform 0.15s, background 0.15s' },
      smallBtnActive: { padding: '5px 10px', borderRadius: 5, border: '1px solid var(--dsw-alias-accent, #4c8bf5)', background: 'var(--dsw-alias-accent, #4c8bf5)', color: '#fff', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' },
    }

    function parseJson(raw, fallback) {
      if (typeof raw === 'object' && raw !== null) return raw
      try { return JSON.parse(String(raw ?? '')) ?? fallback } catch { return fallback }
    }

    function btnStyle(active) {
      const base = { ...S.btn }
      if (active) {
        base.transform = 'scale(0.96)'
        base.background = 'var(--dsw-alias-bg-secondary, rgba(127,127,127,.2))'
      }
      return base
    }
    function sBtnStyle(active) {
      const base = { ...S.smallBtn }
      if (active) {
        base.transform = 'scale(0.95)'
        base.background = 'var(--dsw-alias-bg-secondary, rgba(127,127,127,.2))'
      }
      return base
    }

    function Section(props) {
      const t = useT()
      const form = props.form
      const snap = form ? form.getSnapshot() : { value: {} }
      const set = (key, value) => form && form.set(key, value)
      const get = (key, dflt) => {
        const v = snap?.value?.[key]
        return v === undefined || v === null ? dflt : v
      }

      const [models, setModels] = useState([])
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [pressedBtn, setPressedBtn] = useState(null)
      const [region, setRegion] = useState('checking')

      const port = String(get('relayPort', 54188))
      const hidePaid = get('hidePaid', false) === true || get('hidePaid', false) === 'true'

      // 通过 Cloudflare trace 检测 IP 地区（国内可访问、支持 CORS）
      const detectRegion = async () => {
        setRegion('checking')
        // Cloudflare 的 /cdn-cgi/trace 返回纯文本 loc=XX
        try {
          const res = await fetch('https://www.cloudflare.com/cdn-cgi/trace?_=' + Date.now(), {
            signal: AbortSignal.timeout(8000), cache: 'no-store',
          })
          if (res.ok) {
            const text = await res.text()
            const locMatch = text.match(/(?:^|\n)loc=([^\n]+)/)
            const ipMatch = text.match(/(?:^|\n)ip=([^\n]+)/)
            if (locMatch) {
              const loc = locMatch[1].trim().toUpperCase()
              setRegion(loc === 'CN' ? 'cn' : 'ok')
              return
            }
          }
        } catch {}
        // 备用：ip-api.com（HTTP，支持 CORS）
        try {
          const res = await fetch('http://ip-api.com/json/?fields=status,countryCode', {
            signal: AbortSignal.timeout(8000),
          })
          if (res.ok) {
            const data = await res.json()
            const country = String(data.countryCode || '').toUpperCase()
            setRegion(country === 'CN' ? 'cn' : (data.status === 'success' ? 'ok' : 'unknown'))
            return
          }
        } catch {}
        setRegion('unknown')
      }

      const fetchModels = async () => {
        setLoading(true)
        setError(null)
        try {
          const relayUrl = `http://127.0.0.1:${port}/v1`
          const res = await fetch(`${relayUrl.replace(/\/+$/, '')}/models`, { signal: AbortSignal.timeout(10000) })
          if (!res.ok) throw new Error('HTTP ' + res.status)
          const data = await res.json()
          const live = Array.isArray(data?.data) ? data.data : []
          setModels(live)
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      useEffect(() => { fetchModels(); detectRegion() }, [])

      const visibleModels = models.filter(m => {
        if (hidePaid && m.access === 'paid') return false
        return true
      })

      const handlePress = (id) => setPressedBtn(id)
      const handleRelease = () => setPressedBtn(null)

      return h('div', { style: S.wrap },
        h('h2', { style: { margin: '0 0 6px', fontSize: 18 } }, t('title')),
        h('p', { style: S.p }, t('description')),
        h('p', { style: { ...S.p, marginTop: 10, fontSize: 12 } }, t('note')),

        // Service
        h('div', { style: { ...S.box, marginTop: 16 } },
          h('div', { style: S.h }, t('service')),
          h('div', { style: S.row },
            h('button', {
              style: btnStyle(pressedBtn === 'refresh'),
              onMouseDown: () => handlePress('refresh'), onMouseUp: handleRelease, onMouseLeave: handleRelease,
              onClick: fetchModels,
            }, t('refresh')),
          ),
          h('label', { style: S.label }, t('port')),
          h('input', { style: S.input, value: port, onChange: e => set('relayPort', Number(e.target.value) || 54188) }),
          // IP 地区检测
          h('div', { style: { marginTop: 14 } },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              h('span', { style: S.label, margin: 0 }, t('region')),
              h('button', {
                style: { ...sBtnStyle(pressedBtn === 'region'), fontSize: 11 },
                onMouseDown: () => handlePress('region'), onMouseUp: handleRelease, onMouseLeave: handleRelease,
                onClick: detectRegion,
              }, t('recheck')),
            ),
            region === 'checking' && h('div', { style: { ...S.regionBox, ...S.regionUnknown } }, t('regionChecking')),
            region === 'ok' && h('div', { style: { ...S.regionBox, ...S.regionOK } }, t('regionOK')),
            region === 'cn' && h('div', { style: { ...S.regionBox, ...S.regionCN } }, t('regionCN')),
            region === 'unknown' && h('div', { style: { ...S.regionBox, ...S.regionUnknown } }, t('regionUnknown')),
          ),
        ),

        // Model list
        h('div', { style: S.box },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
            h('div', { style: S.h }, t('models')),
            h('label', { style: { ...S.label, display: 'flex', alignItems: 'center', gap: 8, margin: 0 } },
              h('input', { type: 'checkbox', checked: hidePaid, onChange: e => set('hidePaid', e.target.checked) }),
              t('hidePaid'),
            ),
          ),

          loading && h('p', { style: S.p }, t('loading')),
          error && h('p', { style: { ...S.p, color: '#c00' } }, t('error') + ': ' + error),

          !loading && !error && h('table', { style: S.table },
            h('thead',
              h('tr', null,
                h('th', { style: S.th }, t('colName')),
                h('th', { style: S.th }, t('colEffort')),
                h('th', { style: { ...S.th, width: 80 } }, t('access')),
              ),
            ),
            h('tbody', null,
              visibleModels.map(m => h('tr', { key: m.id, style: { cursor: 'default' } },
                h('td', { style: S.td }, m.display_name || m.id),
                h('td', { style: S.td },
                  (parseJson(get('effortsJson', '{}'), {})[m.id] || m.capabilities?.reasoning_effort || []).join(', ') || '—'
                ),
                h('td', { style: S.td }, m.access === 'paid' ? h('span', { style: S.badgePaid }, t('paid')) : h('span', { style: S.badge }, t('free'))),
              )),
            ),
          ),

          !visibleModels.length && !loading && !error && h('p', { style: S.p }, t('empty')),
        ),

        // About
        h('div', { style: S.box },
          h('div', { style: S.h }, t('about')),
          h('p', { style: S.p }, t('author') + ': Toushou'),
          h('p', { style: S.p }, t('repo') + ': ',
            h('a', { href: 'https://github.com/Toushou-114514/dsh-duckai-free', target: '_blank', rel: 'noreferrer', style: S.link }, 'github.com/Toushou-114514/dsh-duckai-free')),
          h('p', { style: S.p }, t('npm') + ': ',
            h('a', { href: 'https://www.npmjs.com/package/dsh-duckai-free', target: '_blank', rel: 'noreferrer', style: S.link }, 'npmjs.com/package/dsh-duckai-free')),
          h('p', { style: { ...S.p, marginTop: 8, fontSize: 11 } }, t('version') + ': ' + VERSION),
        ),
      )
    }

    return {
      inject: ['slots', 'configForms'],
      apply(ctx) {
        const form = ctx.configForms.get(NS)
        ctx.effect(() => form.subscribe(() => {}), 'dsh-duckai-free: form subscription')
        ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'duckai-free',
          order: 60,
          label: zh.title,
          inject: () => ({ form }),
        }, Section)), 'dsh-duckai-free: settings section')
      },
    }
  },
})