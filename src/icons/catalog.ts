import type { SimpleIcon } from 'simple-icons';

export type IconCategory =
  | 'all'
  | 'iconoir'
  | 'social'
  | 'aws'
  | 'gcp'
  | 'azure'
  | 'k8s'
  | 'oracle'
  | 'networking'
  | 'tech'
  | 'general';

export interface IconEntry {
  name: string;        // DSL slug e.g. 'aws-ec2', 'docker', 'k8s-pod'
  label: string;       // Display label
  category: Exclude<IconCategory, 'all'>;
  glyph: string;       // Short 2-4 char fallback badge
  color: string;       // Brand / category hex color
  svgPath?: string;    // Optional 24x24 filled SVG path for crisp Canvas2D Path2D rendering
  svgBody?: string;    // Optional raw SVG inner markup (Iconoir / Social Icons)
  viewBox?: string;    // Defaults to '0 0 24 24'
}

export const ICON_CATEGORIES: { id: IconCategory; label: string; color: string }[] = [
  { id: 'all', label: 'All', color: '#60a5fa' },
  { id: 'iconoir', label: 'Iconoir', color: '#e4e4e7' },
  { id: 'social', label: 'Social Media', color: '#f472b6' },
  { id: 'aws', label: 'AWS', color: '#f59e0b' },
  { id: 'gcp', label: 'GCP', color: '#3b82f6' },
  { id: 'azure', label: 'Azure', color: '#0ea5e9' },
  { id: 'k8s', label: 'Kubernetes', color: '#326ce5' },
  { id: 'oracle', label: 'Oracle Cloud', color: '#ef4444' },
  { id: 'networking', label: 'Networking', color: '#10b981' },
  { id: 'tech', label: 'Tech Logos', color: '#a78bfa' },
  { id: 'general', label: 'General', color: '#a1a1aa' },
];

// Simple crisp 24x24 SVG paths for general / networking / cloud concepts
const P = {
  server: 'M4 4h16v6H4zM4 14h16v6H4zM7 7h2v1H7zM7 17h2v1H7z',
  database: 'M12 3C7 3 3 4.8 3 7v10c0 2.2 4 4 9 4s9-1.8 9-4V7c0-2.2-4-4-9-4zm0 2c4.4 0 7 1.3 7 2s-2.6 2-7 2-7-1.3-7-2 2.6-2 7-2zm7 12c0 .7-2.6 2-7 2s-7-1.3-7-2v-2.2c1.8 1.2 4.6 1.7 7 1.7s5.2-.5 7-1.7V17zm0-5c0 .7-2.6 2-7 2s-7-1.3-7-2V9.8c1.8 1.2 4.6 1.7 7 1.7s5.2-.5 7-1.7V12z',
  cloud: 'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z',
  shield: 'M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z',
  cpu: 'M9 2h2v2h2V2h2v2h1a2 2 0 0 1 2 2v1h2v2h-2v2h2v2h-2v2h2v2h-2v1a2 2 0 0 1-2 2h-1v2h-2v-2h-2v2H9v-2H8a2 2 0 0 1-2-2v-1H4v-2h2v-2H4v-2h2V9H4V7h2V6a2 2 0 0 1 2-2h1V2zm-1 4v12h8V6H8zm2 2h4v8h-4V8z',
  lambda: 'M5 20l5-10L8 5h3l6 15h-3l-2.5-6.5L8 20H5z',
  bucket: 'M4 6h16l-1.5 13a2 2 0 0 1-2 1.8H7.5a2 2 0 0 1-2-1.8L4 6zm1 0a7 3 0 0 1 14 0',
  layers: 'M12 2L2 7l10 5 10-5-10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  zap: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2c2 0 3.7 3 4 7H8c.3-4 2-7 4-7zm0 16c-2 0-3.7-3-4-7h8c-.3 4-2 7-4 7z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1zm2 0h6V7a3 3 0 0 0-6 0v3z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0v1H5v-1z',
  monitor: 'M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
  storage: 'M3 5h18v14H3V5zm2 2v10h14V7H5zm2 2h10v2H7V9zm0 4h6v2H7v-2z',
  box: 'M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.5 8 12 11.7 5.5 8 12 4.3zM5 9.8l6 3.4v6.5l-6-3.4V9.8zm14 0v6.5l-6 3.4v-6.5l6-3.4z',
  network: 'M12 2l3 3-3 3-3-3 3-3zM5 13l3 3-3 3-3-3 3-3zm14 0l3 3-3 3-3-3 3-3zM12 8v5m0 0l-7 3m7-3l7 3',
  git: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm12 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0-6v6m12-6c0 4-12 2-12 6',
  k8s: 'M12 2l8.5 4.9v9.8L12 21.6l-8.5-4.9V6.9L12 2zm0 4.5l-4.5 2.6v5.2L12 16.9l4.5-2.6V9.1L12 6.5z',
  router: 'M4 13h16v6H4v-6zm3 3h2v1H7v-1zm4 0h2v1h-2v-1zm-4-9a7 7 0 0 1 10 0m-8 3a4 4 0 0 1 6 0',
  mail: 'M3 5h18v14H3V5zm0 0l9 7 9-7',
  chart: 'M4 19h16v2H2V3h2v16zm4-4h3v3H8v-3zm5-5h3v8h-3v-8zm5-4h3v12h-3V6z',
  code: 'M8 7l-5 5 5 5m8-10l5 5-5 5m-3-12l-2 14',
  key: 'M14 2a6 6 0 0 0-5.7 7.8L2 16v6h6v-3h3v-3h2.2A6 6 0 1 0 14 2zm1 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
};

const AWS_ICONS: IconEntry[] = [
  ['aws', 'AWS Cloud', 'AWS', P.cloud],
  ['aws-ec2', 'EC2 Compute', 'EC2', P.cpu],
  ['aws-s3', 'S3 Bucket', 'S3', P.bucket],
  ['aws-lambda', 'Lambda', 'λ', P.lambda],
  ['aws-rds', 'RDS Database', 'RDS', P.database],
  ['aws-dynamodb', 'DynamoDB', 'DDB', P.database],
  ['aws-elasticache', 'ElastiCache', 'EC', P.zap],
  ['aws-api-gateway', 'API Gateway', 'APIGW', P.router],
  ['aws-vpc', 'VPC Network', 'VPC', P.network],
  ['aws-cloudfront', 'CloudFront CDN', 'CDN', P.globe],
  ['aws-route53', 'Route 53 DNS', 'R53', P.globe],
  ['aws-elb', 'Elastic Load Balancer', 'ELB', P.router],
  ['aws-ecs', 'ECS Container', 'ECS', P.box],
  ['aws-eks', 'EKS Kubernetes', 'EKS', P.k8s],
  ['aws-fargate', 'Fargate', 'FG', P.box],
  ['aws-ecr', 'ECR Registry', 'ECR', P.box],
  ['aws-sqs', 'SQS Queue', 'SQS', P.layers],
  ['aws-sns', 'SNS Topics', 'SNS', P.mail],
  ['aws-eventbridge', 'EventBridge', 'EB', P.zap],
  ['aws-step-functions', 'Step Functions', 'SFN', P.layers],
  ['aws-kinesis', 'Kinesis Stream', 'KIN', P.zap],
  ['aws-iam', 'IAM Access', 'IAM', P.shield],
  ['aws-kms', 'KMS Encryption', 'KMS', P.key],
  ['aws-secrets-manager', 'Secrets Manager', 'SEC', P.lock],
  ['aws-cognito', 'Cognito Auth', 'COG', P.user],
  ['aws-waf', 'WAF Firewall', 'WAF', P.shield],
  ['aws-shield', 'AWS Shield', 'SHD', P.shield],
  ['aws-cloudwatch', 'CloudWatch', 'CW', P.chart],
  ['aws-redshift', 'Redshift DW', 'RS', P.database],
  ['aws-athena', 'Athena SQL', 'ATH', P.database],
  ['aws-glue', 'Glue ETL', 'GLU', P.layers],
  ['aws-sagemaker', 'SageMaker AI', 'SM', P.cpu],
  ['aws-bedrock', 'Bedrock AI', 'BR', P.zap],
  ['aws-codepipeline', 'CodePipeline', 'CI', P.git],
  ['aws-amplify', 'Amplify', 'AMP', P.cloud],
  ['aws-ebs', 'EBS Volume', 'EBS', P.storage],
  ['aws-efs', 'EFS File System', 'EFS', P.storage],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'aws' as const,
  glyph,
  color: '#f59e0b',
  svgPath,
}));

const GCP_ICONS: IconEntry[] = [
  ['google-cloud', 'Google Cloud', 'GCP', P.cloud],
  ['gcp-compute-engine', 'Compute Engine', 'GCE', P.cpu],
  ['gcp-gke', 'Google Kubernetes Engine', 'GKE', P.k8s],
  ['gcp-cloud-run', 'Cloud Run', 'RUN', P.box],
  ['gcp-cloud-functions', 'Cloud Functions', 'GCF', P.lambda],
  ['gcp-app-engine', 'App Engine', 'GAE', P.server],
  ['gcp-cloud-storage', 'Cloud Storage', 'GCS', P.bucket],
  ['gcp-cloud-sql', 'Cloud SQL', 'SQL', P.database],
  ['gcp-spanner', 'Cloud Spanner', 'SPN', P.database],
  ['gcp-firestore', 'Firestore', 'FS', P.database],
  ['gcp-bigquery', 'BigQuery', 'BQ', P.chart],
  ['gcp-pubsub', 'Pub/Sub', 'PUB', P.layers],
  ['gcp-vpc', 'VPC Network', 'VPC', P.network],
  ['gcp-cloud-cdn', 'Cloud CDN', 'CDN', P.globe],
  ['gcp-cloud-dns', 'Cloud DNS', 'DNS', P.globe],
  ['gcp-iam', 'Cloud IAM', 'IAM', P.shield],
  ['gcp-kms', 'Cloud KMS', 'KMS', P.key],
  ['gcp-cloud-monitoring', 'Cloud Monitoring', 'MON', P.chart],
  ['gcp-dataflow', 'Dataflow', 'DF', P.zap],
  ['gcp-composer', 'Cloud Composer', 'CMP', P.layers],
  ['gcp-vertex-ai', 'Vertex AI', 'VTX', P.cpu],
  ['gcp-artifact-registry', 'Artifact Registry', 'AR', P.box],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'gcp' as const,
  glyph,
  color: '#3b82f6',
  svgPath,
}));

const AZURE_ICONS: IconEntry[] = [
  ['azure', 'Azure Cloud', 'AZ', P.cloud],
  ['azure-vm', 'Virtual Machine', 'VM', P.server],
  ['azure-aks', 'AKS Kubernetes', 'AKS', P.k8s],
  ['azure-functions', 'Azure Functions', 'FN', P.lambda],
  ['azure-app-service', 'App Service', 'APP', P.monitor],
  ['azure-blob', 'Blob Storage', 'BLB', P.bucket],
  ['azure-sql', 'Azure SQL', 'SQL', P.database],
  ['azure-cosmosdb', 'Cosmos DB', 'CDB', P.database],
  ['azure-redis', 'Cache for Redis', 'RDS', P.zap],
  ['azure-vnet', 'Virtual Network', 'VNT', P.network],
  ['azure-api-management', 'API Management', 'APM', P.router],
  ['azure-front-door', 'Front Door', 'AFD', P.globe],
  ['azure-cdn', 'Azure CDN', 'CDN', P.globe],
  ['azure-keyvault', 'Key Vault', 'KV', P.key],
  ['azure-entra-id', 'Entra ID / AD', 'AD', P.user],
  ['azure-service-bus', 'Service Bus', 'SB', P.layers],
  ['azure-event-hubs', 'Event Hubs', 'EH', P.zap],
  ['azure-monitor', 'Azure Monitor', 'MON', P.chart],
  ['azure-container-registry', 'Container Registry', 'ACR', P.box],
  ['azure-synapse', 'Synapse Analytics', 'SYN', P.chart],
  ['azure-openai', 'Azure OpenAI', 'OAI', P.cpu],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'azure' as const,
  glyph,
  color: '#0ea5e9',
  svgPath,
}));

const K8S_ICONS: IconEntry[] = [
  ['k8s', 'Kubernetes', 'K8S', P.k8s],
  ['k8s-control-plane', 'Control Plane', 'CP', P.k8s],
  ['k8s-api', 'API Server', 'API', P.server],
  ['k8s-node', 'Worker Node', 'NOD', P.server],
  ['k8s-pod', 'Pod', 'POD', P.box],
  ['k8s-deployment', 'Deployment', 'DEP', P.layers],
  ['k8s-service', 'Service', 'SVC', P.router],
  ['k8s-ingress', 'Ingress', 'ING', P.globe],
  ['k8s-configmap', 'ConfigMap', 'CM', P.code],
  ['k8s-secret', 'Secret', 'SEC', P.lock],
  ['k8s-pv', 'Persistent Volume', 'PV', P.storage],
  ['k8s-pvc', 'Volume Claim', 'PVC', P.storage],
  ['k8s-statefulset', 'StatefulSet', 'STS', P.database],
  ['k8s-daemonset', 'DaemonSet', 'DS', P.layers],
  ['k8s-job', 'Job', 'JOB', P.cpu],
  ['k8s-cronjob', 'CronJob', 'CRN', P.zap],
  ['k8s-hpa', 'HPA Autoscaler', 'HPA', P.chart],
  ['k8s-namespace', 'Namespace', 'NS', P.box],
  ['k8s-etcd', 'etcd Store', 'ETC', P.database],
  ['k8s-scheduler', 'Scheduler', 'SCH', P.cpu],
  ['k8s-kubelet', 'Kubelet', 'KBL', P.server],
  ['k8s-kube-proxy', 'Kube Proxy', 'KPX', P.router],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'k8s' as const,
  glyph,
  color: '#326ce5',
  svgPath,
}));

const ORACLE_ICONS: IconEntry[] = [
  ['oracle', 'Oracle Cloud', 'OCI', P.cloud],
  ['oci-compute', 'OCI Compute', 'VM', P.cpu],
  ['oci-oke', 'OKE Kubernetes', 'OKE', P.k8s],
  ['oci-functions', 'OCI Functions', 'FN', P.lambda],
  ['oci-object-storage', 'Object Storage', 'OBJ', P.bucket],
  ['oci-autonomous-db', 'Autonomous DB', 'ADB', P.database],
  ['oci-vcn', 'Virtual Cloud Network', 'VCN', P.network],
  ['oci-load-balancer', 'Load Balancer', 'LB', P.router],
  ['oci-api-gateway', 'API Gateway', 'GW', P.router],
  ['oci-iam', 'OCI IAM', 'IAM', P.shield],
  ['oci-vault', 'OCI Vault', 'VLT', P.key],
  ['oci-streaming', 'OCI Streaming', 'STR', P.zap],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'oracle' as const,
  glyph,
  color: '#ef4444',
  svgPath,
}));

const NETWORKING_ICONS: IconEntry[] = [
  ['router', 'Router', 'RTR', P.router],
  ['switch', 'Switch', 'SW', P.network],
  ['firewall', 'Firewall', 'FW', P.shield],
  ['load-balancer', 'Load Balancer', 'LB', P.router],
  ['dns', 'DNS Server', 'DNS', P.globe],
  ['vpn', 'VPN Tunnel', 'VPN', P.lock],
  ['gateway', 'Gateway', 'GW', P.router],
  ['subnet', 'Subnet', 'SUB', P.network],
  ['proxy', 'Reverse Proxy', 'PRX', P.server],
  ['cdn', 'CDN Edge', 'CDN', P.globe],
  ['nat', 'NAT Gateway', 'NAT', P.network],
  ['waf', 'WAF Filter', 'WAF', P.shield],
  ['tls', 'TLS / SSL', 'TLS', P.key],
  ['mesh', 'Service Mesh', 'MSH', P.network],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'networking' as const,
  glyph,
  color: '#10b981',
  svgPath,
}));

const GENERAL_ICONS: IconEntry[] = [
  ['server', 'Server', 'SRV', P.server],
  ['database', 'Database', 'DB', P.database],
  ['cloud', 'Cloud', 'CLD', P.cloud],
  ['shield', 'Auth / Shield', 'SEC', P.shield],
  ['cpu', 'Compute / CPU', 'CPU', P.cpu],
  ['layers', 'Queue / Stack', 'QUE', P.layers],
  ['zap', 'Cache / Event', 'ZAP', P.zap],
  ['globe', 'Web / Globe', 'WEB', P.globe],
  ['lock', 'Secrets / Lock', 'KEY', P.lock],
  ['user', 'User / Client', 'USR', P.user],
  ['monitor', 'Browser / UI', 'APP', P.monitor],
  ['hard-drive', 'Storage / Disk', 'DSK', P.storage],
  ['git-branch', 'Repo / CI', 'GIT', P.git],
  ['box', 'Container', 'CTR', P.box],
  ['mail', 'Email / Notification', 'MSG', P.mail],
  ['chart', 'Analytics / Metrics', 'MET', P.chart],
  ['code', 'Service / Code', 'SRC', P.code],
  ['key', 'API Key', 'KEY', P.key],
].map(([name, label, glyph, svgPath]) => ({
  name,
  label,
  category: 'general' as const,
  glyph,
  color: '#94a3b8',
  svgPath,
}));

export const ALL_ICONS: IconEntry[] = [
  ...AWS_ICONS,
  ...GCP_ICONS,
  ...AZURE_ICONS,
  ...K8S_ICONS,
  ...ORACLE_ICONS,
  ...NETWORKING_ICONS,
  ...GENERAL_ICONS,
];

const ICON_MAP = new Map<string, IconEntry>();
for (const entry of ALL_ICONS) {
  if (!ICON_MAP.has(entry.name.toLowerCase())) {
    ICON_MAP.set(entry.name.toLowerCase(), entry);
  }
}

let extendedLoadPromise: Promise<void> | null = null;
let extendedLoaded = false;
const listeners = new Set<() => void>();

export function isExtendedIconsLoaded(): boolean {
  return extendedLoaded;
}

export function onIconsLoaded(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function ensureExtendedIconsLoaded(): Promise<void> {
  if (extendedLoaded) return Promise.resolve();
  if (extendedLoadPromise) return extendedLoadPromise;

  extendedLoadPromise = Promise.all([
    import('simple-icons'),
    import('@iconify-json/iconoir/icons.json'),
    import('react-social-icons'),
  ])
    .then(([simpleIconsMod, iconoirMod, socialMod]) => {
      const techLogos: IconEntry[] = Object.values(simpleIconsMod)
        .filter((v): v is SimpleIcon => Boolean(v && typeof v === 'object' && 'slug' in v && 'path' in v))
        .map((si) => ({
          name: si.slug,
          label: si.title,
          category: 'tech' as const,
          glyph: si.title.slice(0, 3).toUpperCase(),
          color: si.hex ? `#${si.hex}` : '#a78bfa',
          svgPath: si.path,
        }));

      const iconoirRaw = (iconoirMod.default ?? iconoirMod) as { icons: Record<string, { body: string }> };
      const iconoirIcons: IconEntry[] = Object.entries(iconoirRaw.icons || {}).map(([slug, data]) => ({
        name: `iconoir-${slug}`,
        label: slug.replace(/-/g, ' '),
        category: 'iconoir' as const,
        glyph: slug.slice(0, 3).toUpperCase(),
        color: '#e4e4e7',
        svgBody: data.body,
      }));

      const reactSocial = socialMod.social_icons;
      const socialIcons: IconEntry[] = Object.entries(
        reactSocial instanceof Map
          ? Object.fromEntries(reactSocial.entries())
          : (reactSocial as Record<string, { color: string; path: string }>)
      ).map(([network, info]) => {
        const safeId = network.replace(/[^a-z0-9]/gi, '');
        const fill = info.color || '#3b82f6';
        const body = `<defs><clipPath id="sc-${safeId}"><circle cx="32" cy="32" r="31"/></clipPath></defs><g clip-path="url(#sc-${safeId})"><rect width="64" height="64" fill="#ffffff"/><path d="${info.path}" fill="${fill}"/></g>`;
        return {
          name: `social-${network}`,
          label: network.replace(/\./g, ' '),
          category: 'social' as const,
          glyph: network.slice(0, 3).toUpperCase(),
          color: fill,
          svgBody: body,
          viewBox: '0 0 64 64',
        };
      });

      const extras = [...socialIcons, ...iconoirIcons, ...techLogos];
      ALL_ICONS.push(...extras);
      for (const entry of extras) {
        const key = entry.name.toLowerCase();
        if (!ICON_MAP.has(key)) {
          ICON_MAP.set(key, entry);
        }
      }
      extendedLoaded = true;
      for (const cb of listeners) cb();
    })
    .catch(() => {
      extendedLoadPromise = null;
    });

  return extendedLoadPromise;
}

export function findIcon(name?: string): IconEntry | undefined {
  if (!name) return undefined;
  const key = name.toLowerCase().trim();
  const found =
    ICON_MAP.get(key) ||
    ICON_MAP.get(`iconoir-${key}`) ||
    ICON_MAP.get(`social-${key}`);
  if (!found && !extendedLoaded) {
    void ensureExtendedIconsLoaded();
  }
  return found;
}

export function getIconsByCategory(category: IconCategory, query = '', limit = 120): IconEntry[] {
  const q = query.trim().toLowerCase();
  const out: IconEntry[] = [];
  for (const icon of ALL_ICONS) {
    if (category !== 'all' && icon.category !== category) continue;
    if (q && !icon.name.toLowerCase().includes(q) && !icon.label.toLowerCase().includes(q)) {
      continue;
    }
    out.push(icon);
    if (out.length >= limit) break;
  }
  return out;
}
