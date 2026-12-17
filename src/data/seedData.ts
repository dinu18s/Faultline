import {
  AccuracyTrendPoint,
  AuditLogEntry,
  ConsolidatedPattern,
  DeploymentRecord,
  EpisodicMemory,
  GraphEdge,
  GraphNode,
  ProceduralRule,
  SimulatorPreset,
} from '../types/aegis';

export const GRAPH_NODES: GraphNode[] = [
  {
    id: 'api-gateway',
    label: 'API Gateway',
    kind: 'infra',
    tier: 0,
    x: 480,
    y: 58,
    slaTarget: '99.99%',
    criticality: 'Tier-0',
    baseFailureProb: 18,
    guardrails: [
      'Enforce gateway timeout >= 1.5x sum(upstream retry budgets)',
      'Require 5% canary traffic shadow on ingress policy changes',
    ],
    description: 'Azure API Management & Envoy edge ingress routing 42k req/min across US-East.',
  },
  {
    id: 'auth-api',
    label: 'Auth API',
    kind: 'service',
    tier: 1,
    x: 210,
    y: 178,
    slaTarget: '99.99%',
    criticality: 'Tier-0',
    baseFailureProb: 14,
    guardrails: [
      'Verify Redis session fallback before key prefix migrations',
      'Pin Entra ID JWKS cache TTL >= 300s',
    ],
    description: 'OAuth2/OIDC token validator and session hydration service.',
  },
  {
    id: 'checkout',
    label: 'Checkout',
    kind: 'service',
    tier: 1,
    x: 480,
    y: 178,
    slaTarget: '99.95%',
    criticality: 'Tier-0',
    baseFailureProb: 26,
    guardrails: [
      'Cap retry attempts <= 2 with exponential jitter',
      'Verify PgBouncer pool headroom >= 30% prior to deploy',
    ],
    description: 'Core transactional cart, pricing, and payment orchestration service.',
  },
  {
    id: 'notification-service',
    label: 'Notification Service',
    kind: 'service',
    tier: 1,
    x: 760,
    y: 178,
    slaTarget: '99.90%',
    criticality: 'Tier-2',
    baseFailureProb: 9,
    guardrails: [
      'Ensure dead-letter queue consumer lag < 5,000 messages',
    ],
    description: 'Async email, webhook, and SMS dispatcher triggered by order lifecycle events.',
  },
  {
    id: 'billing-worker',
    label: 'Billing Worker',
    kind: 'service',
    tier: 2,
    x: 345,
    y: 302,
    slaTarget: '99.95%',
    criticality: 'Tier-1',
    baseFailureProb: 22,
    guardrails: [
      'Drain active invoice batches before AKS node rotation',
      'Lock idempotency keys for ledger writes',
    ],
    description: 'Background settlement, recurring invoicing, and ledger reconciliation workers.',
  },
  {
    id: 'order-events',
    label: 'Order Events',
    kind: 'service',
    tier: 2,
    x: 635,
    y: 302,
    slaTarget: '99.95%',
    criticality: 'Tier-1',
    baseFailureProb: 16,
    guardrails: [
      'Validate Avro schema backward compatibility in CI',
      'Monitor Service Bus partition consumer lag',
    ],
    description: 'Event-driven order state machine publishing to Azure Service Bus.',
  },
  {
    id: 'redis-cache',
    label: 'Redis Cache',
    kind: 'infra',
    tier: 3,
    x: 130,
    y: 432,
    slaTarget: '99.99%',
    criticality: 'Tier-0',
    baseFailureProb: 24,
    guardrails: [
      'Dual-read/dual-write required on key schema refactors',
      'Add +/- 20% TTL jitter to prevent thundering herd stampedes',
    ],
    description: 'Azure Managed Redis Enterprise cluster caching sessions, tokens, and hot catalog.',
  },
  {
    id: 'key-vault',
    label: 'Key Vault',
    kind: 'infra',
    tier: 3,
    x: 295,
    y: 432,
    slaTarget: '99.99%',
    criticality: 'Tier-0',
    baseFailureProb: 11,
    guardrails: [
      'Never rotate TLS/signing keys without dual-active overlap window',
      'Verify Managed Identity RBAC propagation before pod restart',
    ],
    description: 'Azure Key Vault storing DB credentials, JWT signing keys, and TLS certs.',
  },
  {
    id: 'pgbouncer',
    label: 'PgBouncer',
    kind: 'infra',
    tier: 3,
    x: 470,
    y: 432,
    slaTarget: '99.95%',
    criticality: 'Tier-0',
    baseFailureProb: 31,
    guardrails: [
      'Maintain sum(default_pool_size * pools) <= 0.85 * max_connections',
      'Disallow transaction pooling changes without load test verification',
    ],
    description: 'Connection multiplexer sitting in front of primary transactional database.',
  },
  {
    id: 'azure-sql',
    label: 'Azure SQL',
    kind: 'infra',
    tier: 3,
    x: 650,
    y: 432,
    slaTarget: '99.99%',
    criticality: 'Tier-0',
    baseFailureProb: 28,
    guardrails: [
      'Require lock_timeout <= 2000ms on all DDL migrations',
      'Block unindexed ALTER TABLE on tables > 5M rows',
    ],
    description: 'Primary Azure SQL / PostgreSQL Flexible Server cluster (US-East Primary).',
  },
  {
    id: 'aks-cluster',
    label: 'AKS Cluster',
    kind: 'infra',
    tier: 3,
    x: 825,
    y: 432,
    slaTarget: '99.95%',
    criticality: 'Tier-0',
    baseFailureProb: 19,
    guardrails: [
      'Keep HPA scaleDown stabilizationWindowSeconds >= 120s',
      'Require PodDisruptionBudget minAvailable >= 2 for Tier-0 workloads',
    ],
    description: 'Azure Kubernetes Service (prod-useast-01) hosting all core microservices.',
  },
];

export const GRAPH_EDGES: GraphEdge[] = [
  {
    id: 'e-gw-auth',
    source: 'api-gateway',
    target: 'auth-api',
    protocol: 'gRPC / TLS',
    latencyBudgetMs: 35,
    failureAmplification: 1.6,
    description: 'Every authenticated edge call validates JWT / session via Auth API.',
  },
  {
    id: 'e-gw-checkout',
    source: 'api-gateway',
    target: 'checkout',
    protocol: 'HTTPS / REST',
    latencyBudgetMs: 180,
    failureAmplification: 1.8,
    description: 'Primary revenue ingress path; gateway timeout mismatches trigger retry storms.',
  },
  {
    id: 'e-gw-notif',
    source: 'api-gateway',
    target: 'notification-service',
    protocol: 'HTTPS / Webhook',
    latencyBudgetMs: 120,
    failureAmplification: 1.1,
    description: 'Inbound webhook callbacks and preference endpoints.',
  },
  {
    id: 'e-auth-redis',
    source: 'auth-api',
    target: 'redis-cache',
    protocol: 'RESP3 / TLS',
    latencyBudgetMs: 8,
    failureAmplification: 1.9,
    description: 'Session lookup & revocation list; cache misses fall back directly to Azure SQL.',
  },
  {
    id: 'e-auth-kv',
    source: 'auth-api',
    target: 'key-vault',
    protocol: 'HTTPS / Managed ID',
    latencyBudgetMs: 45,
    failureAmplification: 1.5,
    description: 'JWT signing key retrieval and secret rotation sync.',
  },
  {
    id: 'e-auth-sql',
    source: 'auth-api',
    target: 'azure-sql',
    protocol: 'TDS / TLS',
    latencyBudgetMs: 25,
    failureAmplification: 1.7,
    description: 'Fallback identity store when Redis session keys miss or expire.',
  },
  {
    id: 'e-checkout-auth',
    source: 'checkout',
    target: 'auth-api',
    protocol: 'gRPC',
    latencyBudgetMs: 20,
    failureAmplification: 1.5,
    description: 'Per-checkout customer token verification and fraud claims.',
  },
  {
    id: 'e-checkout-redis',
    source: 'checkout',
    target: 'redis-cache',
    protocol: 'RESP3 / TLS',
    latencyBudgetMs: 10,
    failureAmplification: 1.7,
    description: 'Cart state, idempotency locks, and hot SKU inventory cache.',
  },
  {
    id: 'e-checkout-pgb',
    source: 'checkout',
    target: 'pgbouncer',
    protocol: 'Postgres Wire',
    latencyBudgetMs: 18,
    failureAmplification: 1.95,
    description: 'Transactional order writes multiplexed through PgBouncer.',
  },
  {
    id: 'e-checkout-events',
    source: 'checkout',
    target: 'order-events',
    protocol: 'AMQP / Service Bus',
    latencyBudgetMs: 40,
    failureAmplification: 1.4,
    description: 'Emits OrderPlaced and PaymentAuthorized domain events.',
  },
  {
    id: 'e-billing-pgb',
    source: 'billing-worker',
    target: 'pgbouncer',
    protocol: 'Postgres Wire',
    latencyBudgetMs: 30,
    failureAmplification: 1.85,
    description: 'Long-running batch queries & ledger commits via PgBouncer.',
  },
  {
    id: 'e-billing-kv',
    source: 'billing-worker',
    target: 'key-vault',
    protocol: 'HTTPS / Managed ID',
    latencyBudgetMs: 50,
    failureAmplification: 1.4,
    description: 'Payment processor API keys & encryption envelopes.',
  },
  {
    id: 'e-events-billing',
    source: 'order-events',
    target: 'billing-worker',
    protocol: 'AMQP / Consumer',
    latencyBudgetMs: 60,
    failureAmplification: 1.5,
    description: 'Consumes OrderPlaced events to trigger invoice settlement.',
  },
  {
    id: 'e-events-notif',
    source: 'order-events',
    target: 'notification-service',
    protocol: 'AMQP / Topic',
    latencyBudgetMs: 85,
    failureAmplification: 1.2,
    description: 'Fans out confirmation emails and merchant webhooks.',
  },
  {
    id: 'e-pgb-sql',
    source: 'pgbouncer',
    target: 'azure-sql',
    protocol: 'Postgres / TLS',
    latencyBudgetMs: 12,
    failureAmplification: 2.0,
    description: 'Backend connection pool to primary database engine; saturation stalls all writes.',
  },
  {
    id: 'e-aks-checkout',
    source: 'aks-cluster',
    target: 'checkout',
    protocol: 'K8s Control Plane',
    latencyBudgetMs: 15,
    failureAmplification: 1.6,
    description: 'Pod scheduling, HPA autoscaling, and ingress endpoints on AKS.',
  },
  {
    id: 'e-aks-events',
    source: 'aks-cluster',
    target: 'order-events',
    protocol: 'K8s Control Plane',
    latencyBudgetMs: 15,
    failureAmplification: 1.4,
    description: 'Container resource limits and node pool lifecycle on AKS.',
  },
];

export const INITIAL_EPISODIC_MEMORIES: EpisodicMemory[] = [
  {
    id: 'MEM-E01',
    deployId: 'DEP-1042',
    incidentId: 'INC-881',
    title: 'DB max_connections reduction exhausted PgBouncer backend slots',
    service: 'PgBouncer',
    changeType: 'Infra',
    commitSha: '9f4a21c',
    timestamp: '2026-11-28T14:22:00Z',
    keywords: [
      'max_connections',
      'pgbouncer',
      'default_pool_size',
      'pool_size',
      'connection pool',
      'azure sql',
      'postgres',
      'too many clients',
    ],
    filesPattern: ['infra/terraform/postgres.tf', 'helm/pgbouncer/values.yaml'],
    rootCause:
      'Reduced PostgreSQL max_connections from 400 to 150 in Terraform without updating PgBouncer default_pool_size (remained 180 across 3 pools).',
    downstreamImpact:
      'Checkout P99 latency spiked to 14.2s; Billing Worker threw FATAL: remaining connection slots are reserved; 18% checkout failure rate.',
    affectedServices: ['PgBouncer', 'Azure SQL', 'Checkout', 'Billing Worker', 'API Gateway'],
    mttrMinutes: 47,
    resolution:
      'Restored max_connections=400 and added CI validation enforcing PgBouncer pool budget <= 85% of DB max_connections.',
    severity: 'Critical',
    pinned: true,
    source: 'Seeded',
  },
  {
    id: 'MEM-E02',
    deployId: 'DEP-1036',
    incidentId: 'INC-844',
    title: 'API Gateway timeout tightened below upstream Checkout retry budget',
    service: 'API Gateway',
    changeType: 'Config',
    commitSha: '3b8e90d',
    timestamp: '2026-11-19T09:15:00Z',
    keywords: [
      'request_timeout',
      'timeout_ms',
      'max_retries',
      'retry',
      'gateway',
      'envoy',
      'backoff',
      'upstream',
      '504',
    ],
    filesPattern: ['config/gateway/routes.yaml', 'services/checkout/retry-policy.yaml'],
    rootCause:
      'Gateway request_timeout_ms lowered from 5000ms to 1200ms while Checkout client kept max_retries=4 with 300ms backoff, causing cascading retry storms.',
    downstreamImpact:
      'Traffic amplification 3.8x on Checkout and Auth API; API Gateway emitted 504 Gateway Timeout to 24% of US-East traffic.',
    affectedServices: ['API Gateway', 'Checkout', 'Auth API', 'PgBouncer'],
    mttrMinutes: 34,
    resolution:
      'Reverted gateway timeout to 4500ms and capped upstream retries to 2 with jitter.',
    severity: 'Critical',
    pinned: true,
    source: 'Seeded',
  },
  {
    id: 'MEM-E03',
    deployId: 'DEP-1029',
    incidentId: 'INC-819',
    title: 'Redis cache key prefix change triggered thundering-herd DB stampede',
    service: 'Redis Cache',
    changeType: 'App Code',
    commitSha: '7c1d44a',
    timestamp: '2026-11-08T18:40:00Z',
    keywords: [
      'redis',
      'cache key',
      'key_prefix',
      'session:v2',
      'ttl',
      'stampede',
      'cache',
      'invalidation',
      'schema',
    ],
    filesPattern: ['services/auth-api/src/cache/keys.ts', 'config/redis/cache-policy.yaml'],
    rootCause:
      'Renamed Redis key schema from session:{uid} to session:v2:{tenant}:{uid} during peak window without dual-read fallback or TTL jitter.',
    downstreamImpact:
      '100% cache miss rate for 640k active sessions; Auth API fell back to Azure SQL causing 98% CPU saturation and login outages.',
    affectedServices: ['Redis Cache', 'Auth API', 'Checkout', 'Azure SQL', 'API Gateway'],
    mttrMinutes: 52,
    resolution:
      'Implemented dual-read migration wrapper and randomized TTL jitter (+/- 20%).',
    severity: 'Critical',
    pinned: true,
    source: 'Seeded',
  },
  {
    id: 'MEM-E04',
    deployId: 'DEP-1024',
    incidentId: 'INC-792',
    title: 'AKS Helm CPU limit drop + short HPA cooldown caused OOMKill cascade',
    service: 'AKS Cluster',
    changeType: 'Infra',
    commitSha: 'e21f77b',
    timestamp: '2026-10-29T16:05:00Z',
    keywords: [
      'cpu',
      'limits',
      'memory',
      'hpa',
      'stabilizationwindowseconds',
      'cooldown',
      'oomkill',
      'helm',
      'aks',
    ],
    filesPattern: ['helm/checkout/values.yaml', 'infra/bicep/aks-nodepool.bicep'],
    rootCause:
      'Lowered container CPU limit to 250m while HPA scaleDown stabilizationWindowSeconds was set to 30s, flapping pods under burst load.',
    downstreamImpact:
      'Checkout and Order Events suffered 41 OOMKill restarts in 12 minutes; delayed order confirmation webhooks by 19 minutes.',
    affectedServices: ['AKS Cluster', 'Checkout', 'Order Events', 'Notification Service'],
    mttrMinutes: 29,
    resolution:
      'Raised CPU limit to 750m, set HPA scaleDown stabilization to 180s.',
    severity: 'High',
    pinned: false,
    source: 'Seeded',
  },
  {
    id: 'MEM-E05',
    deployId: 'DEP-1018',
    incidentId: 'INC-765',
    title: 'Unindexed ALTER TABLE migration acquired AccessExclusiveLock on orders',
    service: 'Azure SQL',
    changeType: 'DB Migration',
    commitSha: '5d9a12e',
    timestamp: '2026-10-17T11:30:00Z',
    keywords: [
      'alter table',
      'migration',
      'add column',
      'not null',
      'default',
      'lock_timeout',
      'index',
      'orders',
      'sql',
    ],
    filesPattern: ['migrations/20261017_add_tax_region.sql'],
    rootCause:
      'Executed ALTER TABLE orders ADD COLUMN tax_jurisdiction VARCHAR(32) NOT NULL without lock_timeout or concurrent backfill on 18M-row table.',
    downstreamImpact:
      'Blocked all Checkout inserts and Billing Worker updates for 16 minutes; PgBouncer queue filled to capacity.',
    affectedServices: ['Azure SQL', 'PgBouncer', 'Checkout', 'Billing Worker'],
    mttrMinutes: 24,
    resolution:
      'Terminated blocking PID, switched to nullable column + batched backfill + lock_timeout=1500ms.',
    severity: 'Critical',
    pinned: false,
    source: 'Seeded',
  },
  {
    id: 'MEM-E06',
    deployId: 'DEP-1012',
    incidentId: 'INC-740',
    title: 'Key Vault secret rotation removed active JWT signing key prematurely',
    service: 'Key Vault',
    changeType: 'Infra',
    commitSha: '8a0c33f',
    timestamp: '2026-10-04T07:50:00Z',
    keywords: [
      'key_vault',
      'key vault',
      'secret',
      'rotation',
      'jwt',
      'signing',
      'certificate',
      'bicep',
      'rbac',
    ],
    filesPattern: ['infra/bicep/keyvault-rotation.bicep'],
    rootCause:
      'Automated rotation script disabled previous JWT key version immediately instead of keeping 24h dual-verification overlap.',
    downstreamImpact:
      'Auth API rejected valid bearer tokens for 11 minutes; Billing Worker failed authenticated settlement webhooks.',
    affectedServices: ['Key Vault', 'Auth API', 'Billing Worker', 'API Gateway'],
    mttrMinutes: 19,
    resolution:
      'Re-enabled prior key version and added dual-active JWKS grace period rule.',
    severity: 'High',
    pinned: false,
    source: 'Seeded',
  },
  {
    id: 'MEM-E07',
    deployId: 'DEP-1007',
    incidentId: 'INC-718',
    title: 'Service Bus Avro schema removed optional field breaking Billing Worker',
    service: 'Order Events',
    changeType: 'App Code',
    commitSha: 'c42b61a',
    timestamp: '2026-09-22T15:10:00Z',
    keywords: [
      'avro',
      'schema',
      'order_events',
      'service bus',
      'deserialization',
      'dead-letter',
      'topic',
      'consumer',
    ],
    filesPattern: ['services/order-events/schemas/order_placed.avsc'],
    rootCause:
      'Dropped legacy discount_code field from OrderPlaced schema without updating Billing Worker consumer contract.',
    downstreamImpact:
      '14,200 order events routed to Dead-Letter Queue; invoice generation stalled for 38 minutes.',
    affectedServices: ['Order Events', 'Billing Worker', 'Notification Service'],
    mttrMinutes: 41,
    resolution:
      'Restored backward-compatible nullable field and replayed DLQ messages.',
    severity: 'High',
    pinned: false,
    source: 'Seeded',
  },
  {
    id: 'MEM-E08',
    deployId: 'DEP-1002',
    incidentId: 'INC-695',
    title: 'PgBouncer pool_mode switched to session mode under high concurrency',
    service: 'PgBouncer',
    changeType: 'Config',
    commitSha: '1f7d88c',
    timestamp: '2026-09-11T20:05:00Z',
    keywords: [
      'pool_mode',
      'session',
      'transaction',
      'pgbouncer',
      'idle_in_transaction',
      'connections',
    ],
    filesPattern: ['helm/pgbouncer/pgbouncer.ini'],
    rootCause:
      'Changed pool_mode from transaction to session to support prepared statements, starving Checkout worker threads.',
    downstreamImpact:
      'Connection wait queue exceeded 3,000ms within 90 seconds of rollout.',
    affectedServices: ['PgBouncer', 'Checkout', 'Billing Worker'],
    mttrMinutes: 22,
    resolution:
      'Reverted pool_mode=transaction and disabled server-side prepared statements in ORM.',
    severity: 'High',
    pinned: false,
    source: 'Seeded',
  },
];

export const INITIAL_CONSOLIDATED_PATTERNS: ConsolidatedPattern[] = [
  {
    id: 'PAT-01',
    signature:
      'DB max_connections drop + unadjusted PgBouncer pool_size -> Connection pool exhaustion cascade',
    description:
      'Lowering database connection ceilings or changing pool_mode without proportional PgBouncer default_pool_size recalculation consistently saturates Checkout and Billing Worker.',
    changeType: 'Infra',
    keywords: ['max_connections', 'pgbouncer', 'default_pool_size', 'pool_mode', 'pool_size', 'postgres'],
    targetNodes: ['pgbouncer', 'azure-sql', 'checkout', 'billing-worker'],
    occurrenceCount: 4,
    confidence: 94,
    avgMttrMinutes: 35,
    linkedEpisodicIds: ['MEM-E01', 'MEM-E08'],
    pinned: true,
  },
  {
    id: 'PAT-02',
    signature:
      'Gateway timeout tightening + multi-attempt upstream retry policy -> 3x-5x retry amplification storm',
    description:
      'When edge gateway timeouts drop below total upstream retry + backoff duration, callers retry prematurely and overload Tier-0 backend pods.',
    changeType: 'Config',
    keywords: ['request_timeout', 'timeout_ms', 'max_retries', 'retry', 'backoff', 'gateway'],
    targetNodes: ['api-gateway', 'checkout', 'auth-api'],
    occurrenceCount: 3,
    confidence: 91,
    avgMttrMinutes: 31,
    linkedEpisodicIds: ['MEM-E02'],
    pinned: true,
  },
  {
    id: 'PAT-03',
    signature:
      'Redis key namespace / TTL refactor without dual-read or jitter -> Thundering-herd SQL overload',
    description:
      'Simultaneous invalidation or renaming of hot Redis cache keys drives 100% miss traffic straight to Azure SQL primary.',
    changeType: 'App Code',
    keywords: ['redis', 'cache', 'key_prefix', 'session:v2', 'ttl', 'stampede', 'schema'],
    targetNodes: ['redis-cache', 'auth-api', 'azure-sql'],
    occurrenceCount: 3,
    confidence: 89,
    avgMttrMinutes: 46,
    linkedEpisodicIds: ['MEM-E03'],
    pinned: true,
  },
  {
    id: 'PAT-04',
    signature:
      'Helm CPU limit drops + HPA cooldown < 60s -> 78% OOMKill / pod thrashing probability',
    description:
      'Aggressive resource trimming paired with fast HPA scaleDown flaps critical pods during burst traffic.',
    changeType: 'Infra',
    keywords: ['cpu', 'limits', 'hpa', 'stabilizationwindowseconds', 'cooldown', 'helm', 'oomkill'],
    targetNodes: ['aks-cluster', 'checkout', 'order-events'],
    occurrenceCount: 5,
    confidence: 86,
    avgMttrMinutes: 27,
    linkedEpisodicIds: ['MEM-E04'],
    pinned: false,
  },
  {
    id: 'PAT-05',
    signature:
      'DDL ALTER TABLE on high-volume tables without lock_timeout -> Write queue stall',
    description:
      'Schema migrations acquiring AccessExclusiveLock without short lock_timeout block all transactional writes.',
    changeType: 'DB Migration',
    keywords: ['alter table', 'migration', 'not null', 'lock_timeout', 'orders', 'index'],
    targetNodes: ['azure-sql', 'pgbouncer', 'checkout'],
    occurrenceCount: 3,
    confidence: 92,
    avgMttrMinutes: 24,
    linkedEpisodicIds: ['MEM-E05'],
    pinned: false,
  },
  {
    id: 'PAT-06',
    signature:
      'Key Vault immediate secret/cert deactivation -> Auth & webhook 401 failure wave',
    description:
      'Rotating cryptographic keys or client secrets without a dual-active overlap breaks in-flight JWT validation.',
    changeType: 'Infra',
    keywords: ['key vault', 'key_vault', 'rotation', 'jwt', 'signing', 'secret'],
    targetNodes: ['key-vault', 'auth-api', 'billing-worker'],
    occurrenceCount: 2,
    confidence: 84,
    avgMttrMinutes: 19,
    linkedEpisodicIds: ['MEM-E06'],
    pinned: false,
  },
];

export const INITIAL_PROCEDURAL_RULES: ProceduralRule[] = [
  {
    id: 'RULE-01',
    name: 'Enforce PgBouncer Pool-to-DB Ceiling Ratio',
    conditionSummary:
      'Trigger when DB max_connections or PgBouncer pool_size/pool_mode changes; require pool budget <= 85% of DB ceiling.',
    triggerKeywords: ['max_connections', 'pgbouncer', 'default_pool_size', 'pool_mode', 'pool_size'],
    targetNodes: ['pgbouncer', 'azure-sql'],
    action: 'Block',
    riskWeightBoost: 18,
    mitigationChecklist: [
      'Verify sum(default_pool_size * active_pools) <= 0.85 * postgres.max_connections',
      'Confirm PgBouncer pool_mode remains "transaction" for Checkout & Billing Worker',
      'Run k6 2x peak connection soak test against staging PgBouncer before merge',
    ],
    rollbackCommand:
      'terraform apply -target=module.postgres.azurerm_postgresql_flexible_server_configuration.max_connections -var="max_connections=400" -auto-approve',
    retentionTtl: 'Permanent',
    enabled: true,
    pinned: true,
    createdFromId: 'MEM-E01',
  },
  {
    id: 'RULE-02',
    name: 'Gateway Timeout vs. Upstream Retry Budget Alignment',
    conditionSummary:
      'Trigger when gateway timeout_ms or upstream max_retries/backoff changes; block if gateway timeout < retry envelope.',
    triggerKeywords: ['request_timeout', 'timeout_ms', 'max_retries', 'retry', 'backoff', 'gateway'],
    targetNodes: ['api-gateway', 'checkout'],
    action: 'Block',
    riskWeightBoost: 16,
    mitigationChecklist: [
      'Compute worst-case upstream duration: (attempt_timeout * (1 + max_retries)) + sum(backoff)',
      'Ensure API Gateway request_timeout_ms >= 1.25x worst-case upstream duration',
      'Deploy to 5% Canary with Envoy 504 & retry-amplification alert threshold < 0.5%',
    ],
    rollbackCommand:
      'kubectl rollout undo deployment/api-gateway -n ingress-prod && az apim api release rollback --api-id checkout-v2',
    retentionTtl: 'Permanent',
    enabled: true,
    pinned: true,
    createdFromId: 'MEM-E02',
  },
  {
    id: 'RULE-03',
    name: 'Redis Key Schema Dual-Read & Stampede Jitter Gate',
    conditionSummary:
      'Trigger on Redis key prefix, TTL, or cache invalidation refactors; require dual-read fallback + probabilistic early expiration.',
    triggerKeywords: ['redis', 'cache', 'key_prefix', 'session:v2', 'ttl', 'stampede'],
    targetNodes: ['redis-cache', 'auth-api'],
    action: 'Require Canary',
    riskWeightBoost: 15,
    mitigationChecklist: [
      'Enable dual-read fallback (check new key prefix, then legacy key prefix) for 24h',
      'Add +/- 20% random TTL jitter to avoid synchronized cache expiration',
      'Pre-warm top 100k active session keys or enable circuit-breaker on Azure SQL fallback',
    ],
    rollbackCommand:
      'kubectl set env deployment/auth-api CACHE_DUAL_READ=true CACHE_KEY_VERSION=v1 -n core-prod',
    retentionTtl: 'Permanent',
    enabled: true,
    pinned: true,
    createdFromId: 'MEM-E03',
  },
  {
    id: 'RULE-04',
    name: 'DDL Lock Timeout & Online Index Verification',
    conditionSummary:
      'Trigger on SQL migrations modifying tables; require SET lock_timeout <= 2000ms and non-blocking backfill.',
    triggerKeywords: ['alter table', 'migration', 'not null', 'lock_timeout', 'add column'],
    targetNodes: ['azure-sql'],
    action: 'Block',
    riskWeightBoost: 15,
    mitigationChecklist: [
      'Prepend SET lock_timeout = "1500ms"; SET statement_timeout = "5000ms"; to migration SQL',
      'Split NOT NULL column additions into nullable DDL + batched backfill + NOT VALID constraint',
      'Verify pg_stat_activity lock wait < 200ms in staging clone',
    ],
    rollbackCommand:
      'flyway undo -target=current -url=jdbc:postgresql://prod-useast-db.postgres.database.azure.com/orders',
    retentionTtl: 'Permanent',
    enabled: true,
    pinned: false,
    createdFromId: 'MEM-E05',
  },
  {
    id: 'RULE-05',
    name: 'AKS Pod Resource & HPA Stabilization Guardrail',
    conditionSummary:
      'Trigger on Helm CPU/memory limit drops or HPA cooldown < 120s.',
    triggerKeywords: ['cpu', 'limits', 'hpa', 'stabilizationwindowseconds', 'cooldown', 'oomkill'],
    targetNodes: ['aks-cluster', 'checkout'],
    action: 'Require Canary',
    riskWeightBoost: 12,
    mitigationChecklist: [
      'Verify HPA scaleDown.stabilizationWindowSeconds >= 120',
      'Compare proposed CPU/memory limits against 14-day P99 container usage in Azure Monitor',
    ],
    rollbackCommand:
      'helm rollback checkout-prod --namespace core-prod --wait',
    retentionTtl: '90 days',
    enabled: true,
    pinned: false,
    createdFromId: 'MEM-E04',
  },
  {
    id: 'RULE-06',
    name: 'Key Vault Dual-Active Rotation Overlap',
    conditionSummary:
      'Trigger on Key Vault secret/key rotation policies; require >= 24h overlap before old version disable.',
    triggerKeywords: ['key vault', 'key_vault', 'rotation', 'jwt', 'signing', 'secret'],
    targetNodes: ['key-vault', 'auth-api'],
    action: 'Require Canary',
    riskWeightBoost: 12,
    mitigationChecklist: [
      'Ensure previous key version remains Enabled for >= 24h during JWKS cache propagation',
      'Verify Managed Identity secret-get permissions on target AKS workload identity',
    ],
    rollbackCommand:
      'az keyvault key set-attributes --vault-name aegis-prod-kv --name jwt-signing-key --version <prev> --enabled true',
    retentionTtl: '90 days',
    enabled: true,
    pinned: false,
    createdFromId: 'MEM-E06',
  },
];

export const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: 'preset-db-pool',
    name: 'DB Connection Pool Change',
    subtitle: 'max_connections lowered without PgBouncer tuning',
    branch: 'infra/pg-pool-hardening',
    author: 'd.patel@contoso.dev',
    changeType: 'Infra',
    targetNodeId: 'pgbouncer',
    files: ['infra/terraform/postgres.tf', 'helm/pgbouncer/values.yaml'],
    diff: `--- a/infra/terraform/postgres.tf
+++ b/infra/terraform/postgres.tf
@@ -42,7 +42,7 @@ resource "azurerm_postgresql_flexible_server_configuration" "max_connections" {
   name      = "max_connections"
   server_id = azurerm_postgresql_flexible_server.orders_primary.id
-  value     = "400"
+  value     = "120"
 }
 
--- a/helm/pgbouncer/values.yaml
+++ b/helm/pgbouncer/values.yaml
@@ -18,4 +18,5 @@ pgbouncer:
   pool_mode: transaction
   max_client_conn: 1500
-  default_pool_size: 180
+  default_pool_size: 180 # unchanged across 3 checkout/billing pools`,
  },
  {
    id: 'preset-gw-timeout',
    name: 'API Gateway Timeout Tightening',
    subtitle: 'Unmatched upstream retry policy',
    branch: 'config/gw-sla-tightening',
    author: 'm.chen@contoso.dev',
    changeType: 'Config',
    targetNodeId: 'api-gateway',
    files: ['config/gateway/routes.yaml', 'services/checkout/retry-policy.yaml'],
    diff: `--- a/config/gateway/routes.yaml
+++ b/config/gateway/routes.yaml
@@ -14,7 +14,7 @@ routes:
   - path: /api/v2/checkout
     cluster: checkout-prod
-    request_timeout_ms: 5000
+    request_timeout_ms: 1200
     idle_timeout_ms: 15000
--- a/services/checkout/retry-policy.yaml
+++ b/services/checkout/retry-policy.yaml
@@ -5,4 +5,5 @@ upstream_client:
   max_retries: 4
   per_try_timeout_ms: 900
   backoff_ms: 150`,
  },
  {
    id: 'preset-redis-key',
    name: 'Redis Cache Key Schema Refactor',
    subtitle: 'Cache stampede risk during peak traffic',
    branch: 'feat/multi-tenant-session-keys',
    author: 's.okafor@contoso.dev',
    changeType: 'App Code',
    targetNodeId: 'redis-cache',
    files: ['services/auth-api/src/cache/keys.ts', 'config/redis/cache-policy.yaml'],
    diff: `--- a/services/auth-api/src/cache/keys.ts
+++ b/services/auth-api/src/cache/keys.ts
@@ -8,5 +8,6 @@ export function buildSessionCacheKey(tenantId: string, userId: string): string {
-  return \`session:\${userId}\`;
+  // New multi-tenant Redis key schema (no dual-read fallback)
+  return \`session:v2:\${tenantId}:\${userId}\`;
 }
--- a/config/redis/cache-policy.yaml
+++ b/config/redis/cache-policy.yaml
@@ -3,3 +3,4 @@ session_cache:
   ttl_seconds: 3600
   jitter_enabled: false
+  invalidate_legacy_prefix_on_boot: true`,
  },
  {
    id: 'preset-safe-css',
    name: 'Safe CSS / Docs Hotfix',
    subtitle: 'Low-risk UI spacing & runbook update (score < 15)',
    branch: 'docs/oncall-badge-polish',
    author: 'e.rodriguez@contoso.dev',
    changeType: 'App Code',
    targetNodeId: 'notification-service',
    files: ['docs/runbooks/oncall-checklist.md', 'src/styles/badge-spacing.css'],
    diff: `--- a/docs/runbooks/oncall-checklist.md
+++ b/docs/runbooks/oncall-checklist.md
@@ -12,2 +12,3 @@
 - Verify Azure Monitor alert routing channel is #ops-alerts-prod.
+- Added direct link to AegisDeploy pre-flight dashboard.
--- a/src/styles/badge-spacing.css
+++ b/src/styles/badge-spacing.css
@@ -4,3 +4,3 @@
 .status-pill {
-  padding: 2px 6px;
+  padding: 2px 8px;
 }`,
  },
];

export const INITIAL_DEPLOYMENTS: DeploymentRecord[] = [
  {
    id: 'DEP-1048',
    timestamp: '2026-12-17T10:12:00Z',
    branch: 'infra/pg-pool-tune',
    commitSha: 'a41e82d',
    author: 'D. Patel',
    team: 'Platform Core',
    changeType: 'Infra',
    targetService: 'PgBouncer',
    diffSummary: 'Lowered max_connections to 140 without PgBouncer pool shrink',
    diffSnippet: 'max_connections = 140 // default_pool_size = 180',
    predictedRisk: 91,
    actualOutcome: 'Prevented',
    status: 'Blocked',
    downstreamImpact: 'Prevented Checkout & Billing Worker pool exhaustion',
    mttrMinutes: 0,
    rootCauseLink: 'INC-881',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Commit', timestamp: '10:08:11Z', actor: 'd.patel', detail: 'Pushed infra/pg-pool-tune (a41e82d)', status: 'info' },
      { stage: 'Build', timestamp: '10:09:42Z', actor: 'GitHub Actions', detail: 'Terraform plan generated (+1/-1 resource changes)', status: 'ok' },
      { stage: 'Pre-Flight Gate', timestamp: '10:09:43Z', actor: 'AegisDeploy', detail: 'Matched MEM-E01 (96% similarity) & RULE-01. Score: 91/100', status: 'error' },
      { stage: 'Production', timestamp: '10:12:00Z', actor: 'Review Gate', detail: 'Deployment blocked prior to prod apply; 0 customer impact', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1047',
    timestamp: '2026-12-17T08:45:00Z',
    branch: 'release/checkout-2.19',
    commitSha: 'f82c10b',
    author: 'M. Chen',
    team: 'Checkout',
    changeType: 'App Code',
    targetService: 'Checkout',
    diffSummary: 'Added idempotency jitter + reduced max_retries from 4 to 2',
    diffSnippet: 'max_retries: 2, jitter_ms: 80',
    predictedRisk: 22,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'None (0% error delta)',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Commit', timestamp: '08:30:02Z', actor: 'm.chen', detail: 'Merged PR #4112 into release/checkout-2.19', status: 'info' },
      { stage: 'Pre-Flight Gate', timestamp: '08:31:15Z', actor: 'AegisDeploy', detail: 'Risk Score 22/100 — aligns with RULE-02', status: 'ok' },
      { stage: 'Canary', timestamp: '08:36:00Z', actor: 'AKS Canary', detail: '5% traffic verified for 8m; P99 142ms', status: 'ok' },
      { stage: 'Production', timestamp: '08:45:00Z', actor: 'AegisDeploy', detail: '100% rollout clean', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1046',
    timestamp: '2026-12-16T21:18:00Z',
    branch: 'config/gw-cors-headers',
    commitSha: '61d0f9e',
    author: 'R. Vance',
    team: 'Edge Ingress',
    changeType: 'Config',
    targetService: 'API Gateway',
    diffSummary: 'Tightened gateway timeout to 1500ms on /v2/billing-preview',
    diffSnippet: 'request_timeout_ms: 1500 (upstream retry=2)',
    predictedRisk: 64,
    actualOutcome: 'Clean',
    status: 'Canary Approved',
    downstreamImpact: 'Monitored 5% Canary for 15m; zero 504 spikes',
    mttrMinutes: 0,
    rootCauseLink: 'INC-844',
    ingestedToMemory: false,
    timeline: [
      { stage: 'Commit', timestamp: '20:55:10Z', actor: 'r.vance', detail: 'Updated gateway route timeout', status: 'info' },
      { stage: 'Pre-Flight Gate', timestamp: '20:56:04Z', actor: 'AegisDeploy', detail: 'Elevated Risk 64/100; routed to 5% Canary Gate', status: 'warn' },
      { stage: 'Canary', timestamp: '21:10:00Z', actor: 'SRE On-Call', detail: 'Canary metrics nominal; promoted to prod', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1045',
    timestamp: '2026-12-16T15:30:00Z',
    branch: 'main',
    commitSha: '92b4e11',
    author: 'A. Kowalski',
    team: 'Notifications',
    changeType: 'App Code',
    targetService: 'Notification Service',
    diffSummary: 'Updated email template footer & retry log formatting',
    diffSnippet: 'template: order_shipped_v3.hbs',
    predictedRisk: 9,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'None',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Commit', timestamp: '15:20:00Z', actor: 'a.kowalski', detail: 'Merged minor template update', status: 'info' },
      { stage: 'Pre-Flight Gate', timestamp: '15:21:05Z', actor: 'AegisDeploy', detail: 'Low Risk 9/100 — fast-tracked', status: 'ok' },
      { stage: 'Production', timestamp: '15:30:00Z', actor: 'GitHub Actions', detail: 'Deployed cleanly to prod', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1044',
    timestamp: '2026-12-15T19:04:00Z',
    branch: 'main',
    commitSha: '4c77a08',
    author: 'S. Okafor',
    team: 'Identity',
    changeType: 'App Code',
    targetService: 'Auth API',
    diffSummary: 'Added dual-read Redis key wrapper for session:v2 migration',
    diffSnippet: 'CACHE_DUAL_READ=true + 20% TTL jitter',
    predictedRisk: 38,
    actualOutcome: 'Clean',
    status: 'Canary Approved',
    downstreamImpact: 'Cache hit ratio held at 99.4% across 5% & 100% rollout',
    mttrMinutes: 0,
    rootCauseLink: 'INC-819',
    ingestedToMemory: false,
    timeline: [
      { stage: 'Commit', timestamp: '18:40:00Z', actor: 's.okafor', detail: 'Included dual-read guard per RULE-03', status: 'info' },
      { stage: 'Pre-Flight Gate', timestamp: '18:41:00Z', actor: 'AegisDeploy', detail: 'Risk 38/100 — mitigation checklist verified', status: 'ok' },
      { stage: 'Canary', timestamp: '18:55:00Z', actor: 'AegisDeploy', detail: '5% Canary verified; hit rate 99.4%', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1043',
    timestamp: '2026-12-14T16:50:00Z',
    branch: 'main',
    commitSha: 'b318d5c',
    author: 'L. Nguyen',
    team: 'Data Platform',
    changeType: 'DB Migration',
    targetService: 'Azure SQL',
    diffSummary: 'ALTER TABLE invoices ADD COLUMN vat_id without lock_timeout',
    diffSnippet: 'ALTER TABLE invoices ADD COLUMN vat_id TEXT NOT NULL;',
    predictedRisk: 84,
    actualOutcome: 'Prevented',
    status: 'Blocked',
    downstreamImpact: 'Blocked lock-heavy DDL before production execution',
    mttrMinutes: 0,
    rootCauseLink: 'INC-765',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Commit', timestamp: '16:45:00Z', actor: 'l.nguyen', detail: 'Submitted migration 20261214_vat_id.sql', status: 'info' },
      { stage: 'Pre-Flight Gate', timestamp: '16:46:10Z', actor: 'AegisDeploy', detail: 'Matched MEM-E05 & RULE-04 (Score 84). Blocked!', status: 'error' },
    ],
  },
  {
    id: 'DEP-1042',
    incidentId: 'INC-881',
    timestamp: '2026-11-28T14:22:00Z',
    branch: 'infra/postgres-rightsizing',
    commitSha: '9f4a21c',
    author: 'D. Patel',
    team: 'Platform Core',
    changeType: 'Infra',
    targetService: 'PgBouncer',
    diffSummary: 'Reduced PostgreSQL max_connections 400 -> 150 (PgBouncer unchanged)',
    diffSnippet: 'max_connections = "150"',
    predictedRisk: 79,
    actualOutcome: 'Outage',
    status: 'Rolled Back',
    downstreamImpact: 'Checkout P99 14.2s; Billing Worker pool exhaustion (47m MTTR)',
    mttrMinutes: 47,
    rootCauseLink: 'INC-881',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Commit', timestamp: '14:10:00Z', actor: 'd.patel', detail: 'Merged infra/postgres-rightsizing', status: 'info' },
      { stage: 'Infra Plan', timestamp: '14:14:00Z', actor: 'Terraform', detail: 'Applied max_connections=150', status: 'warn' },
      { stage: 'Alert', timestamp: '14:22:00Z', actor: 'Azure Monitor', detail: 'P1 Alert: PgBouncer FATAL remaining connection slots reserved', status: 'error' },
      { stage: 'Rollback', timestamp: '14:58:00Z', actor: 'SRE On-Call', detail: 'Reverted max_connections=400; pool stabilized at 15:09Z', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '15:15:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E01 + synthesized RULE-01', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1041',
    timestamp: '2026-11-26T11:12:00Z',
    branch: 'release/billing-4.8',
    commitSha: '10e9a4f',
    author: 'J. Morales',
    team: 'Billing',
    changeType: 'App Code',
    targetService: 'Billing Worker',
    diffSummary: 'Added batched ledger chunking (500 rows/tx)',
    diffSnippet: 'BATCH_SIZE=500, tx_timeout_ms=4000',
    predictedRisk: 29,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'Reduced DB lock duration by 38%',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '11:02:00Z', actor: 'AegisDeploy', detail: 'Risk Score 29/100', status: 'ok' },
      { stage: 'Production', timestamp: '11:12:00Z', actor: 'GitHub Actions', detail: 'Rollout completed without errors', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1040',
    timestamp: '2026-11-23T09:40:00Z',
    branch: 'infra/kv-rbac-audit',
    commitSha: '88d2c19',
    author: 'K. Takahashi',
    team: 'Security',
    changeType: 'Infra',
    targetService: 'Key Vault',
    diffSummary: 'Added diagnostic logging sink to Azure Sentinel',
    diffSnippet: 'diagnostic_setting: audit_logs -> sentinel_ws',
    predictedRisk: 14,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'None',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '09:33:00Z', actor: 'AegisDeploy', detail: 'Risk Score 14/100', status: 'ok' },
      { stage: 'Production', timestamp: '09:40:00Z', actor: 'Terraform', detail: 'Applied cleanly', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1039',
    timestamp: '2026-11-21T17:20:00Z',
    branch: 'main',
    commitSha: '7e3b55a',
    author: 'M. Chen',
    team: 'Checkout',
    changeType: 'DB Migration',
    targetService: 'Azure SQL',
    diffSummary: 'Added concurrent index idx_orders_created_status with lock_timeout=1500ms',
    diffSnippet: 'CREATE INDEX CONCURRENTLY idx_orders_created_status',
    predictedRisk: 31,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'Query P95 improved 42ms -> 9ms',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '17:10:00Z', actor: 'AegisDeploy', detail: 'Passed RULE-04 check (lock_timeout present)', status: 'ok' },
      { stage: 'Production', timestamp: '17:20:00Z', actor: 'Flyway', detail: 'Index built online with zero blocking', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1038',
    timestamp: '2026-11-20T14:05:00Z',
    branch: 'infra/aks-hpa-tuning',
    commitSha: '2f91b0d',
    author: 'D. Patel',
    team: 'Platform Core',
    changeType: 'Infra',
    targetService: 'AKS Cluster',
    diffSummary: 'Attempted HPA stabilizationWindowSeconds=25s on Checkout',
    diffSnippet: 'stabilizationWindowSeconds: 25, cpu: 250m',
    predictedRisk: 78,
    actualOutcome: 'Prevented',
    status: 'Blocked',
    downstreamImpact: 'Prevented OOMKill pod thrashing cascade',
    mttrMinutes: 0,
    rootCauseLink: 'INC-792',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '14:01:00Z', actor: 'AegisDeploy', detail: 'Matched MEM-E04 & RULE-05. Score: 78/100', status: 'error' },
      { stage: 'Production', timestamp: '14:05:00Z', actor: 'Review Gate', detail: 'Blocked; author raised stabilizationWindowSeconds to 180s', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1036',
    incidentId: 'INC-844',
    timestamp: '2026-11-19T09:15:00Z',
    branch: 'config/gw-timeout-1200',
    commitSha: '3b8e90d',
    author: 'R. Vance',
    team: 'Edge Ingress',
    changeType: 'Config',
    targetService: 'API Gateway',
    diffSummary: 'Gateway request_timeout_ms lowered to 1200ms with 4x upstream retries',
    diffSnippet: 'request_timeout_ms: 1200 // max_retries: 4',
    predictedRisk: 72,
    actualOutcome: 'Outage',
    status: 'Rolled Back',
    downstreamImpact: '3.8x retry storm; 24% 504 errors across US-East (34m MTTR)',
    mttrMinutes: 34,
    rootCauseLink: 'INC-844',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Commit', timestamp: '09:01:00Z', actor: 'r.vance', detail: 'Changed gateway timeout in Read-Only shadow mode', status: 'info' },
      { stage: 'Alert', timestamp: '09:15:00Z', actor: 'Application Insights', detail: '504 rate > 24% on /api/v2/checkout', status: 'error' },
      { stage: 'Rollback', timestamp: '09:49:00Z', actor: 'SRE On-Call', detail: 'Restored 4500ms timeout', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '09:55:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E02 + created RULE-02', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1034',
    timestamp: '2026-11-14T13:25:00Z',
    branch: 'release/events-3.1',
    commitSha: 'c702d44',
    author: 'T. Brooks',
    team: 'Order Platform',
    changeType: 'App Code',
    targetService: 'Order Events',
    diffSummary: 'Added optional fulfillment_warehouse field to Avro schema',
    diffSnippet: '{"name": "fulfillment_warehouse", "type": ["null", "string"], "default": null}',
    predictedRisk: 24,
    actualOutcome: 'Clean',
    status: 'Passed',
    downstreamImpact: 'Zero DLQ messages',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '13:18:00Z', actor: 'AegisDeploy', detail: 'Backward compatibility verified', status: 'ok' },
      { stage: 'Production', timestamp: '13:25:00Z', actor: 'GitHub Actions', detail: 'Deployed cleanly', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1032',
    timestamp: '2026-11-11T10:05:00Z',
    branch: 'main',
    commitSha: '9d51a80',
    author: 'S. Okafor',
    team: 'Identity',
    changeType: 'Config',
    targetService: 'Redis Cache',
    diffSummary: 'Enabled TLS 1.3 cipher suite enforcement on Redis Enterprise',
    diffSnippet: 'minimum_tls_version: "1.3"',
    predictedRisk: 49,
    actualOutcome: 'Clean',
    status: 'Canary Approved',
    downstreamImpact: 'Verified Auth API handshake latency < 9ms',
    mttrMinutes: 0,
    ingestedToMemory: false,
    timeline: [
      { stage: 'Pre-Flight Gate', timestamp: '09:50:00Z', actor: 'AegisDeploy', detail: 'Risk 49/100; required 5% Canary', status: 'warn' },
      { stage: 'Canary', timestamp: '10:05:00Z', actor: 'SRE On-Call', detail: 'No TLS negotiation errors; promoted', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1029',
    incidentId: 'INC-819',
    timestamp: '2026-11-08T18:40:00Z',
    branch: 'feat/session-key-v2',
    commitSha: '7c1d44a',
    author: 'S. Okafor',
    team: 'Identity',
    changeType: 'App Code',
    targetService: 'Redis Cache',
    diffSummary: 'Renamed Redis key prefix session:{uid} -> session:v2:{tenant}:{uid}',
    diffSnippet: 'return `session:v2:${tenantId}:${userId}`',
    predictedRisk: 68,
    actualOutcome: 'Outage',
    status: 'Rolled Back',
    downstreamImpact: '100% cache miss stampede on Azure SQL (52m MTTR)',
    mttrMinutes: 52,
    rootCauseLink: 'INC-819',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Commit', timestamp: '18:22:00Z', actor: 's.okafor', detail: 'Merged key schema refactor (overrode advisory)', status: 'warn' },
      { stage: 'Alert', timestamp: '18:40:00Z', actor: 'Azure Monitor', detail: 'Azure SQL CPU 98%, Redis hit rate dropped to 1.2%', status: 'error' },
      { stage: 'Rollback', timestamp: '19:32:00Z', actor: 'SRE On-Call', detail: 'Reverted key prefix & warmed cache', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '19:45:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E03 + created RULE-03', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1024',
    incidentId: 'INC-792',
    timestamp: '2026-10-29T16:05:00Z',
    branch: 'infra/aks-cost-opt',
    commitSha: 'e21f77b',
    author: 'D. Patel',
    team: 'Platform Core',
    changeType: 'Infra',
    targetService: 'AKS Cluster',
    diffSummary: 'Dropped Checkout CPU limit to 250m + HPA cooldown 30s',
    diffSnippet: 'limits.cpu: 250m, stabilizationWindowSeconds: 30',
    predictedRisk: 61,
    actualOutcome: 'Degraded',
    status: 'Rolled Back',
    downstreamImpact: '41 OOMKills across Checkout & Order Events (29m MTTR)',
    mttrMinutes: 29,
    rootCauseLink: 'INC-792',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Build', timestamp: '15:52:00Z', actor: 'Helm', detail: 'Updated checkout chart', status: 'info' },
      { stage: 'Alert', timestamp: '16:05:00Z', actor: 'AKS Monitor', detail: 'CrashLoopBackOff / OOMKilled spike', status: 'error' },
      { stage: 'Rollback', timestamp: '16:34:00Z', actor: 'AegisDeploy', detail: 'Rolled back Helm release', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '16:40:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E04 + RULE-05', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1018',
    incidentId: 'INC-765',
    timestamp: '2026-10-17T11:30:00Z',
    branch: 'main',
    commitSha: '5d9a12e',
    author: 'L. Nguyen',
    team: 'Data Platform',
    changeType: 'DB Migration',
    targetService: 'Azure SQL',
    diffSummary: 'Unindexed ALTER TABLE orders ADD COLUMN tax_jurisdiction NOT NULL',
    diffSnippet: 'ALTER TABLE orders ADD COLUMN tax_jurisdiction VARCHAR(32) NOT NULL;',
    predictedRisk: 58,
    actualOutcome: 'Outage',
    status: 'Rolled Back',
    downstreamImpact: 'Blocked Checkout writes for 16 minutes (24m MTTR)',
    mttrMinutes: 24,
    rootCauseLink: 'INC-765',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Alert', timestamp: '11:30:00Z', actor: 'Azure SQL', detail: 'AccessExclusiveLock queue depth > 800', status: 'error' },
      { stage: 'Rollback', timestamp: '11:54:00Z', actor: 'DBA On-Call', detail: 'Killed migration PID; restored traffic', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '12:05:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E05 + RULE-04', status: 'ok' },
    ],
  },
  {
    id: 'DEP-1012',
    incidentId: 'INC-740',
    timestamp: '2026-10-04T07:50:00Z',
    branch: 'infra/kv-auto-rotate',
    commitSha: '8a0c33f',
    author: 'K. Takahashi',
    team: 'Security',
    changeType: 'Infra',
    targetService: 'Key Vault',
    diffSummary: 'Immediate disable of prior JWT signing key during rotation',
    diffSnippet: 'disable_previous_version = true',
    predictedRisk: 54,
    actualOutcome: 'Degraded',
    status: 'Rolled Back',
    downstreamImpact: '401 token errors on Auth API & Billing Worker (19m MTTR)',
    mttrMinutes: 19,
    rootCauseLink: 'INC-740',
    ingestedToMemory: true,
    timeline: [
      { stage: 'Alert', timestamp: '07:50:00Z', actor: 'App Insights', detail: 'Spike in 401 Unauthorized on Auth API', status: 'error' },
      { stage: 'Rollback', timestamp: '08:09:00Z', actor: 'Security On-Call', detail: 'Re-enabled prior key version', status: 'warn' },
      { stage: 'Memory Learned', timestamp: '08:15:00Z', actor: 'AegisDeploy', detail: 'Ingested MEM-E06 + RULE-06', status: 'ok' },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-908',
    timestamp: '2026-12-17T10:12:00Z',
    actor: 'AegisDeploy Review Gate',
    role: 'Entra Agent ID (Autonomous)',
    action: 'BLOCK_DEPLOY',
    targetId: 'DEP-1048',
    summary: 'Blocked infra/pg-pool-tune (Risk 91/100)',
    justification:
      'Matched MEM-E01 (INC-881) with 96% similarity; violates RULE-01 PgBouncer pool-to-DB ceiling.',
  },
  {
    id: 'AUD-907',
    timestamp: '2026-12-16T21:10:00Z',
    actor: 'R. Vance',
    role: 'Staff SRE (Approver)',
    action: 'CANARY_APPROVED',
    targetId: 'DEP-1046',
    summary: 'Approved 5% Canary for config/gw-cors-headers (Risk 64/100)',
    justification:
      'Upstream retry count capped at 2; 15m canary soak confirmed 0% 504 errors.',
  },
  {
    id: 'AUD-906',
    timestamp: '2026-12-14T16:46:12Z',
    actor: 'AegisDeploy Review Gate',
    role: 'Entra Agent ID (Autonomous)',
    action: 'BLOCK_DEPLOY',
    targetId: 'DEP-1043',
    summary: 'Blocked unindexed DDL migration on invoices (Risk 84/100)',
    justification:
      'Violates RULE-04 (missing SET lock_timeout <= 2000ms on table > 5M rows).',
  },
  {
    id: 'AUD-905',
    timestamp: '2026-11-28T15:15:00Z',
    actor: 'AegisDeploy Memory Consolidator',
    role: 'Foundry Memory Service',
    action: 'MEMORY_ADDED',
    targetId: 'MEM-E01',
    summary: 'Ingested INC-881 & synthesized RULE-01',
    justification:
      'Closed-loop post-mortem ingestion from DEP-1042 rollback (MTTR 47m).',
  },
  {
    id: 'AUD-904',
    timestamp: '2026-11-20T14:01:10Z',
    actor: 'AegisDeploy Review Gate',
    role: 'Entra Agent ID (Autonomous)',
    action: 'BLOCK_DEPLOY',
    targetId: 'DEP-1038',
    summary: 'Blocked AKS HPA cooldown reduction to 25s (Risk 78/100)',
    justification:
      'Matched PAT-04 (86% confidence) and RULE-05 stabilization window threshold.',
  },
  {
    id: 'AUD-903',
    timestamp: '2026-11-08T18:22:00Z',
    actor: 'S. Okafor',
    role: 'Principal Engineer',
    action: 'OVERRIDE_APPROVE',
    targetId: 'DEP-1029',
    summary: 'Overrode advisory warning on feat/session-key-v2 (Risk 68/100)',
    justification:
      'Emergency multi-tenant feature deadline — later resulted in INC-819; triggered Review Gate upgrade.',
  },
];

export const BASE_ACCURACY_TREND: AccuracyTrendPoint[] = [
  { week: 'Sep 15 · #1002', memoryCount: 2, failureRatePct: 14.2, predictionPrecisionPct: 68, outagesPrevented: 0 },
  { week: 'Oct 04 · #1012', memoryCount: 4, failureRatePct: 11.8, predictionPrecisionPct: 74, outagesPrevented: 1 },
  { week: 'Oct 17 · #1018', memoryCount: 6, failureRatePct: 9.4, predictionPrecisionPct: 81, outagesPrevented: 2 },
  { week: 'Oct 29 · #1024', memoryCount: 9, failureRatePct: 6.7, predictionPrecisionPct: 86, outagesPrevented: 3 },
  { week: 'Nov 19 · #1036', memoryCount: 12, failureRatePct: 4.3, predictionPrecisionPct: 91, outagesPrevented: 5 },
  { week: 'Dec 17 · #1048', memoryCount: 15, failureRatePct: 2.1, predictionPrecisionPct: 94.6, outagesPrevented: 7 },
];

export const GITHUB_WORKFLOW_YAML = `name: AegisDeploy Pre-Flight Risk Gate
on:
  pull_request:
    branches: [ main, "release/*", "infra/*" ]

permissions:
  contents: read
  pull-requests: write
  id-token: write # Entra Workload Identity Federation

jobs:
  aegis-preflight:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - name: Extract Git Diff & Terraform Plan
        id: diff
        run: |
          git diff origin/\${{ github.base_ref }}...HEAD > pr.diff

      - name: Invoke AegisDeploy Foundry Agent Gate
        id: aegis
        env:
          AEGIS_ENDPOINT: \${{ vars.VITE_AZURE_FOUNDRY_ENDPOINT }}
          ENTRA_CLIENT_ID: \${{ secrets.AEGIS_ENTRA_CLIENT_ID }}
        run: |
          curl -sS -X POST "$AEGIS_ENDPOINT/api/preflight/analyze" \\
            -H "Content-Type: application/json" \\
            -d @- <<EOF > verdict.json
          {
            "repo": "\${{ github.repository }}",
            "branch": "\${{ github.head_ref }}",
            "commitSha": "\${{ github.sha }}",
            "author": "\${{ github.actor }}",
            "diff": $(jq -Rs . < pr.diff)
          }
          EOF
          cat verdict.json

      - name: Enforce Governance Verdict
        run: |
          GATE=$(jq -r '.recommendedGate' verdict.json)
          SCORE=$(jq -r '.riskScore' verdict.json)
          echo "AegisDeploy Risk Score: $SCORE/100 | Gate: $GATE"
          if [ "$GATE" = "Block" ]; then
            echo "::error::Blocked by AegisDeploy Pre-Flight Gate. Review historical citations."
            exit 1
          fi`;
