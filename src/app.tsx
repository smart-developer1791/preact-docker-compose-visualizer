import { useMemo, useState } from 'preact/hooks'
import { parse } from 'yaml'
import {
  AlertTriangle,
  Boxes,
  Container,
  Database,
  FileCode2,
  FileText,
  GitBranch,
  HardDrive,
  Link,
  Network,
  Server,
  Upload,
} from 'lucide-preact'

type ComposeService = {
  image?: string
  build?: string | { context?: string }
  ports?: string[]
  depends_on?: string[] | Record<string, unknown>
  networks?: string[]
  volumes?: string[]
  environment?: Record<string, string> | string[]
}

type ComposeFile = {
  services?: Record<string, ComposeService>
  networks?: Record<string, unknown>
  volumes?: Record<string, unknown>
}
type GraphScope = 'all' | 'dependencies' | 'dependents'

const sampleCompose = `services:
  web:
    image: ghcr.io/acme/web:2.4
    ports:
      - "8080:80"
    depends_on:
      - api
    networks:
      - edge
  api:
    build:
      context: ./api
    depends_on:
      - postgres
      - redis
    networks:
      - edge
      - data
    environment:
      LOG_LEVEL: info
      FEATURE_FLAGS: compose-map
  postgres:
    image: postgres:16
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - data
  redis:
    image: redis:7-alpine
    networks:
      - data
networks:
  edge:
  data:
volumes:
  pgdata:`

const getDepends = (service: ComposeService) => {
  if (Array.isArray(service.depends_on)) {
    return service.depends_on
  }

  if (service.depends_on && typeof service.depends_on === 'object') {
    return Object.keys(service.depends_on)
  }

  return []
}

export function App() {
  const [compose, setCompose] = useState(sampleCompose)
  const [selectedName, setSelectedName] = useState('api')
  const [graphScope, setGraphScope] = useState<GraphScope>('all')

  const model = useMemo(() => {
    try {
      const parsed = parse(compose) as ComposeFile
      const services = Object.entries(parsed.services ?? {}).map(([name, service]) => ({ name, ...service }))
      return { parsed, services, error: '' }
    } catch (error) {
      return {
        parsed: {} as ComposeFile,
        services: [] as Array<ComposeService & { name: string }>,
        error: error instanceof Error ? error.message : 'Unable to parse compose file',
      }
    }
  }, [compose])

  const selected = model.services.find((service) => service.name === selectedName) ?? model.services[0]
  const networks = Object.keys(model.parsed.networks ?? {})
  const volumes = Object.keys(model.parsed.volumes ?? {})
  const edges = model.services.flatMap((service) => getDepends(service).map((target) => ({ from: service.name, to: target })))
  const scopedServiceNames = useMemo(() => {
    const allNames = model.services.map((service) => service.name)

    if (!selected || graphScope === 'all') {
      return new Set(allNames)
    }

    if (graphScope === 'dependencies') {
      return new Set([selected.name, ...getDepends(selected)])
    }

    return new Set([
      selected.name,
      ...model.services
        .filter((service) => getDepends(service).includes(selected.name))
        .map((service) => service.name),
    ])
  }, [graphScope, model.services, selected])
  const scopedServices = model.services.filter((service) => scopedServiceNames.has(service.name))
  const scopedEdges = edges.filter((edge) => scopedServiceNames.has(edge.from) && scopedServiceNames.has(edge.to))
  const graphPositions = useMemo(() => {
    const total = Math.max(scopedServices.length, 1)

    return Object.fromEntries(scopedServices.map((service, index) => {
      const angle = (Math.PI * 2 * index) / total - Math.PI / 2
      const radiusX = total <= 2 ? 24 : 32
      const radiusY = total <= 2 ? 18 : 28

      return [
        service.name,
        {
          x: 50 + Math.cos(angle) * radiusX,
          y: 50 + Math.sin(angle) * radiusY,
        },
      ]
    }))
  }, [scopedServices])
  const composeWarnings = useMemo(() => {
    const serviceNames = new Set(model.services.map((service) => service.name))

    return edges
      .filter((edge) => !serviceNames.has(edge.to))
      .map((edge) => `${edge.from} depends on missing service ${edge.to}`)
  }, [edges, model.services])

  const loadFile = async (file: File | null) => {
    if (!file) {
      return
    }

    setCompose(await file.text())
  }

  const loadSampleCompose = async () => {
    const response = await fetch('/sample-compose.yaml')
    setCompose(await response.text())
    setSelectedName('api')
  }

  return (
    <main class="min-h-screen bg-[#f4f7fb] text-slate-950">
      <section class="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <header class="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-700 text-white">
              <Boxes size={24} />
            </div>
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">Compose topology mapper</p>
              <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Preact Docker Compose Visualizer</h1>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              class="inline-flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100"
              type="button"
              onClick={loadSampleCompose}
            >
              <FileText size={16} />
              Load sample
            </button>
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
              <Upload size={16} />
              Load compose
              <input class="sr-only" type="file" accept=".yml,.yaml" onChange={(event) => void loadFile(event.currentTarget.files?.[0] ?? null)} />
            </label>
          </div>
        </header>

        <section class="grid gap-4 md:grid-cols-4">
          {[
            { label: 'Services', value: model.services.length, icon: Container },
            { label: 'Dependencies', value: edges.length, icon: GitBranch },
            { label: 'Networks', value: networks.length, icon: Network },
            { label: 'Volumes', value: volumes.length, icon: HardDrive },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-sky-50 text-sky-700">
                  <Icon size={18} />
                </div>
                <p class="text-sm text-slate-500">{item.label}</p>
                <p class="mt-1 text-3xl font-semibold tracking-tight">{item.value}</p>
              </div>
            )
          })}
        </section>

        {model.error ? (
          <div class="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={17} />
            {model.error}
          </div>
        ) : null}

        <section class="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)_340px]">
          <aside class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div class="flex items-center gap-2 border-b border-slate-200 p-4 text-sm font-semibold text-slate-950">
              <FileCode2 size={16} />
              compose.yaml
            </div>
            <textarea
              class="thin-scrollbar h-[680px] w-full border-0 bg-slate-950 p-4 font-mono text-sm leading-6 text-sky-50 outline-none"
              value={compose}
              onInput={(event) => setCompose(event.currentTarget.value)}
            />
          </aside>

          <section class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div class="flex items-center justify-between border-b border-slate-200 p-4">
              <div class="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Link size={16} />
                Service graph
              </div>
              <div class="flex flex-wrap items-center justify-end gap-2">
                {(['all', 'dependencies', 'dependents'] as const).map((item) => (
                  <button
                    class={`rounded-md px-2 py-1 text-xs font-semibold ${
                      graphScope === item ? 'bg-sky-50 text-sky-700' : 'text-slate-500 hover:bg-slate-50'
                    }`}
                    type="button"
                    onClick={() => setGraphScope(item)}
                  >
                    {item}
                  </button>
                ))}
                <span class="text-xs text-slate-500">{scopedEdges.length} links</span>
              </div>
            </div>
            <div class="bg-slate-50 p-4">
              <svg viewBox="0 0 100 100" class="h-[420px] w-full rounded-md border border-slate-200 bg-white">
                {scopedEdges.map((edge) => {
                  const from = graphPositions[edge.from] ?? { x: 50, y: 50 }
                  const to = graphPositions[edge.to] ?? { x: 50, y: 50 }
                  return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3 3" />
                })}
                {scopedServices.map((service) => {
                  const point = graphPositions[service.name] ?? { x: 50, y: 50 }
                  const isSelected = selected?.name === service.name
                  return (
                    <g onClick={() => setSelectedName(service.name)} class="cursor-pointer">
                      <rect x={point.x - 10} y={point.y - 6} width="20" height="12" rx="2" fill={isSelected ? '#0369a1' : '#e0f2fe'} stroke="#0284c7" />
                      <text x={point.x} y={point.y + 1} text-anchor="middle" font-size="3.2" font-weight="700" fill={isSelected ? '#ffffff' : '#075985'}>
                        {service.name}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
            <div class="grid gap-3 border-t border-slate-200 p-4 md:grid-cols-2">
              {scopedServices.map((service) => (
                <button
                  class={`rounded-md border p-3 text-left ${
                    selected?.name === service.name ? 'border-sky-300 bg-sky-50' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                  type="button"
                  onClick={() => setSelectedName(service.name)}
                >
                  <p class="font-semibold text-slate-950">{service.name}</p>
                  <p class="mt-1 truncate text-sm text-slate-500">{service.image ?? (typeof service.build === 'string' ? service.build : service.build?.context) ?? 'custom build'}</p>
                </button>
              ))}
            </div>
          </section>

          <aside class="grid gap-4">
            <div class="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div class="flex items-center gap-2 border-b border-slate-200 p-4 text-sm font-semibold text-slate-950">
                <Server size={16} />
                Service inspector
              </div>
              {selected ? (
                <div class="space-y-3 p-4">
                  {[
                    ['Name', selected.name],
                    ['Image/build', selected.image ?? (typeof selected.build === 'string' ? selected.build : selected.build?.context) ?? 'custom build'],
                    ['Ports', selected.ports?.join(', ') ?? 'none'],
                    ['Depends on', getDepends(selected).join(', ') || 'none'],
                    ['Networks', selected.networks?.join(', ') ?? 'default'],
                    ['Volumes', selected.volumes?.join(', ') ?? 'none'],
                  ].map(([label, value]) => (
                    <div class="rounded-md border border-slate-200 p-3">
                      <p class="text-xs text-slate-500">{label}</p>
                      <p class="mt-1 break-all font-mono text-sm font-semibold text-slate-950">{value}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div class="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div class="flex items-center gap-2 border-b border-slate-200 p-4 text-sm font-semibold text-slate-950">
                <Database size={16} />
                Resources
              </div>
              <div class="grid gap-3 p-4">
                <div class="rounded-md bg-slate-50 p-3">
                  <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Networks</p>
                  <p class="mt-2 text-sm font-semibold text-slate-950">{networks.join(', ') || 'default'}</p>
                </div>
                <div class="rounded-md bg-slate-50 p-3">
                  <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Volumes</p>
                  <p class="mt-2 text-sm font-semibold text-slate-950">{volumes.join(', ') || 'none'}</p>
                </div>
              </div>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div class="flex items-center gap-2 border-b border-slate-200 p-4 text-sm font-semibold text-slate-950">
                <AlertTriangle size={16} />
                Diagnostics
              </div>
              <div class="space-y-2 p-4">
                {composeWarnings.length === 0 ? (
                  <div class="rounded-md bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">No missing dependencies detected.</div>
                ) : (
                  composeWarnings.map((warning) => (
                    <div class="rounded-md bg-amber-50 p-3 text-sm font-semibold text-amber-800">{warning}</div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </section>
      </section>
    </main>
  )
}
