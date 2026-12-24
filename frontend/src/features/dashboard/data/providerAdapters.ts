import { type Adapter, type Part, type Role, type Row, type Source, type Status, str, num, metric, product, stateMap, expiryAlert, dateValue } from './dashboardModel';

type Options = Partial<Omit<Part,'id'|'label'|'role'|'category'|'href'>>;
const part=(id:string,label:string,category:string,href:string,role:Role='resource',options:Options={}):Part=>({id,label,category,href,role,...options});
const detail=(path:string,...fields:string[]) => (r:Row):string|undefined => {
  const segments=fields.map(f=>str(r,f));return segments.every(Boolean)?path+'/'+segments.map(encodeURIComponent).join('/'):undefined;
};
const list=(path:string,p:Part,params?:Record<string,string>):Source=>({path,params,parts:[p]});
const page=(path:string,p:Part,params?:Record<string,string>):Source=>({...list(path,p,params),paged:true});
const accounts=(p:string,path='/'+p+'/accounts',href=path,paged=false):Source=>
  (paged?page:list)(path,part('accounts','Accounts','Accounts',href,'account',{names:['accountName','name','username','displayName','tenancyName']}));
const scope=(path:string,id:string,label:string,href=path,paged=false,params?:Record<string,string>):Source=>
  (paged?page:list)(path,part(id,label,label,href,'scope',{names:['organizationName','projectName','displayName','name','compartmentName']}),params);
const lifecycle=(fields:string[],groups:Partial<Record<Status,string[]>>):Options=>({
  state:fields,classify:r=>stateMap(str(r,...fields),groups),
});
const serviceGroups:Partial<Record<Status,string[]>>={
  ready:['RUNNING','ACTIVE','LIVE','AVAILABLE','HEALTHY','READY','IDLE','NORMAL','SUCCEEDED','COMPLETED','DEPLOYED'],
  inactive:['STOPPED','PAUSED','SUSPENDED','POWEROFF','POWERED_OFF','SLEEPING','INACTIVE','EXITED','DELETED','TERMINATED','SCALED_TO_ZERO'],
  transition:['STARTING','STOPPING','CREATING','IN_PROGRESS','PULLING','PROVISIONING','PENDING','QUEUED','UPDATING','BUILDING','DEPLOYING','RESTARTING','REBALANCING','REBUILDING','SUSPENDING','RESUMING','DELETING','INITIALIZING','SCHEDULING','RUNNING_BUILDING','WAITING','PROGRESSING'],
  attention:['FAILED','ERROR','UNHEALTHY','DOWN','CRASH_LOOP_BACK_OFF','DEGRADED','CRASHED','UNAVAILABLE','BUILD_ERROR','RUNTIME_ERROR','CONFIG_ERROR','NO_APP_FILE','BUILD_FAILED','DEPLOY_FAILED','DEAD'],
};
const service=(...fields:string[])=>lifecycle(fields,serviceGroups);
const bytes=(id:string,label:string,r:Row,field:string)=>metric(id,label,'GiB',num(r,field)===undefined?undefined:num(r,field)!/1024**3);
const memoryMiB=(id:string,label:string,r:Row,field:string)=>metric(id,label,'GiB',num(r,field)===undefined?undefined:num(r,field)!/1024);
const simple=(p:string,id:string,label:string,category:string,options:Options={},role:Role='resource')=>
  list('/'+p+'/'+id,part(id,label,category,'/'+p+'/'+id,role,{detail:detail('/'+p+'/resources','id'),...options}));
const atlas='/mongodb/atlas';
const renderKind=(id:string,label:string,category:string,kinds:string,href:string,role:Role='resource',options:Options={})=>
  page('/render/resources',part(id,label,category,href,role,{names:['aliasName','name'],detail:detail(href,'id'),...options}),{kinds});
const vercelKind=(kind:string,id:string,label:string,category:string,role:Role='resource',options:Options={})=>
  page('/vercel/resources',part(id,label,category,'/vercel/'+id,role,{detail:detail('/vercel/'+id,'id'),...options}),{kind});
const hosting=(p:string,kind:string,id:string,label:string,category:string,role:Role='resource',options:Options={})=>
  page('/'+p+'/resources',part(id,label,category,'/'+p+'/'+id,role,{detail:detail('/'+p+'/resources','id'),...options}),{kind});
const azure=(kind:string,id:string,label:string,role:Role,options:Options={})=>
  page('/azure/nodes',part(id,label,label,'/azure/'+id,role,{detail:detail('/azure/nodes','id'),...options}),{kind});

export const providerAdapters: Adapter[] = [
  {id:'instabox',sources:[
    scope('/instabox/organizations','organizations','Organizations'),
    simple('instabox','machines','Virtual machines','Compute',{
      names:['name','machineName'],detail:detail('/instabox/machines','machineId'),...service('state'),
      alerts:(r,now)=>[
        ...(dateValue(str(r,'cooldownUntil'))>now?['Sandbox cooldown active']:[]),
        ...(str(r,'state').toUpperCase()==='RUNNING'&&r.runtimeReady===false?['Runtime not ready']:[]),
        ...((num(r,'oomKills')??0)>0?['Recorded out-of-memory kills']:[]),
      ],
      metrics:r=>[...metric('vcpu','Allocated virtual CPUs','vCPU',num(r,'vcpus')),...memoryMiB('ram','Allocated memory',r,'memMiB'),...metric('disk','Provisioned disk','GiB',num(r,'persistentDiskGiB'))],
    }),
    list('/machines/ports',part('ports','Published ports','Networking','/instabox/ports','resource',{
      names:['portName','name','portNumber'],alerts:(r,now)=>[...expiryAlert(str(r,'expiresAt'),now,'Port link'),...(str(r,'access').toLowerCase()==='public'?['Public port']:[])],
    })),
    {path:'/instabox/docker/fleet',parts:[
      part('containers','Docker containers','Containers','/instabox/docker','resource',{field:'containers',unwrap:'container',names:['containerName','containerId'],state:['state'],classify:r=>str(r,'healthStatus').toLowerCase()==='unhealthy'?'attention':stateMap(str(r,'state'),serviceGroups)}),
      part('images','Docker images','Container assets','/instabox/docker','auxiliary',{field:'images',names:['repository','name','imageId']}),
      part('volumes','Docker volumes','Container assets','/instabox/docker','auxiliary',{field:'volumes',names:['volumeName','name']}),
      part('networks','Docker networks','Container assets','/instabox/docker','auxiliary',{field:'networks',names:['networkName','name']}),
    ]},
  ],notes:['Docker counts are the last inventoried fleet, not a new scan. Container and VM records are separate layers.']},
  {id:'cloudflare',sources:[
    accounts('cloudflare'),
    simple('cloudflare','workers','Workers','Applications',{names:['workerName','name'],detail:detail('/cloudflare/workers','accountId','workerId')}),
    simple('cloudflare','domains','Domains','Domains',{names:['domainName','name'],detail:detail('/cloudflare/domains','accountId','domainName'),...lifecycle(['status'],{ready:['ACTIVE'],attention:['EXPIRED','SUSPENDED','FAILED'],transition:['PENDING']}),alerts:(r,now)=>expiryAlert(str(r,'domainExpiresAt'),now,'Domain')}),
    simple('cloudflare','zones','DNS zones','Networking',{names:['name','zoneName'],detail:detail('/cloudflare/zones','accountId','zoneId'),state:['status'],classify:r=>r.paused===true?'inactive':stateMap(str(r,'status'),{ready:['ACTIVE'],transition:['PENDING','INITIALIZING'],attention:['MOVED','DEACTIVATED']})}),
    simple('cloudflare','tunnels','Tunnels','Networking',{...service('status'),names:['name','tunnelName'],detail:detail('/cloudflare/tunnels','accountId','tunnelId')}),
    simple('cloudflare','mesh','Mesh networks','Networking',{...service('status'),detail:detail('/cloudflare/mesh','accountId','nodeId')}),
    simple('cloudflare','r2','R2 buckets','Object storage',{names:['bucketName','name'],detail:detail('/cloudflare/r2','accountId','bucketName')}),
  ],notes:['Worker inventory does not report uptime. D1 is not included because the supplied frontend has no inventory API for it.']},
  {id:'huggingface',sources:[
    list('/huggingface/accounts',part('accounts','Accounts','Accounts','/huggingface/accounts','account',{names:['name','fullname','accountId'],referenceField:'accountId'})),
    simple('huggingface','spaces','Spaces','Applications',{
      names:['managerAlias','spaceName','title','spaceId'],detail:r=>{const owner=str(r,'spaceId').split('/')[0];return detail('/huggingface/spaces','accountId','owner','spaceName')({...r,owner});},state:['stage'],classify:r=>r.disabled===true?'inactive':str(r,'sdk').toLowerCase()==='static'?'unreported':stateMap(str(r,'stage'),serviceGroups),
      metrics:r=>metric('hf-replicas','Space replicas','replicas',num(r,'currentReplicas')),
    }),
    simple('huggingface','buckets','Buckets','Object storage',{
      names:['managerAlias','bucketName','bucketId'],detail:detail('/huggingface/buckets','accountId','owner','bucketName'),alerts:r=>r.privateBucket===false?['Public bucket']:[],
      metrics:r=>[...bytes('object-bytes','Reported object storage',r,'size'),...metric('objects','Reported files / objects','objects',num(r,'totalFiles'))],
    }),
  ],notes:['Enable live Hub repositories to include models and datasets. Results are account/repository records; shared repositories can be counted under multiple accounts.']},
  {id:'oracle',sources:[
    accounts('oracle','/oracle/tenancies','/oracle/tenancies'),
    scope('/oracle/compartments','compartments','Compartments'),
    simple('oracle','instances','Compute instances','Compute',{
      names:['displayName','instanceName','instanceId'],detail:detail('/oracle/instances','tenancyId','instanceId'),...service('lifecycleState'),metrics:r=>[...metric('ocpu','Allocated Oracle CPUs','OCPU',num(r,'ocpus')),...metric('oci-memory','Allocated Oracle memory','GB',num(r,'memoryInGBs'))],
    }),
    simple('oracle','heatwave','MySQL HeatWave','Databases',{names:['displayName','dbSystemId'],detail:detail('/oracle/heatwave','tenancyId','dbSystemId'),...service('lifecycleState'),metrics:r=>metric('db-disk','Reported database allocation','GB',num(r,'dataStorageSizeInGBs'))}),
    simple('oracle','storage','Volume inventory','Storage resources',{names:['displayName','name','resourceId'],detail:detail('/oracle/storage','tenancyId','resourceId'),...service('lifecycleState'),metrics:r=>['BLOCK_VOLUME','BOOT_VOLUME'].includes(str(r,'resourceType'))?metric('oracle-volume','Allocated block / boot volume','GB',num(r,'sizeInGBs')):[]}),
    simple('oracle','object-storage','Object storage buckets','Object storage',{names:['bucketName','name'],detail:detail('/oracle/object-storage','id'),metrics:r=>[...bytes('object-bytes','Reported object storage',r,'approximateSize'),...metric('objects','Reported files / objects','objects',num(r,'approximateCount'))]}),
  ],notes:['Object storage sizes may be approximate. Volume inventory can include backup and replica records. Per-VM Docker and live host metrics remain on the instance detail pages.']},
  {id:'tailscale',sources:[
    accounts('tailscale'),simple('tailscale','devices','Devices','Networking',{
      names:['name','hostname','deviceName'],detail:detail('/tailscale/devices','accountId','deviceId'),classify:r=>r.authorized===false?'attention':'unreported',
      alerts:(r,now)=>[...(r.authorized===false?['Device not authorized']:[]),...(r.keyExpiryDisabled===true?[]:expiryAlert(str(r,'expiresAt','expires'),now,'Device key')),...(now-dateValue(str(r,'lastSeen'))>86400000?['Device not seen in 24 hours']:[]),...(r.updateAvailable===true?['Client update available']:[])],
    }),
  ],notes:['Device authorization and last-seen timestamps are not live connectivity tests. Auth keys and policies are not fetched.']},
  {id:'gcp',sources:[accounts('gcp','/gcp/organizations/accounts','/gcp/organizations'),scope('/gcp/organizations','organizations','Organizations'),scope('/gcp/projects','projects','Projects')],notes:['The current integration inventories organizations and projects, not individual running Google Cloud workloads.']},
  {id:'aws',sources:[
    accounts('aws'),simple('aws','dynamodb','DynamoDB tables','Databases',{names:['tableName','name'],detail:detail('/aws/dynamodb','accountId','region','tableName'),...service('tableStatus'),metrics:r=>[...bytes('db-storage','Reported database storage',r,'tableSizeBytes'),...metric('db-items','DynamoDB items','items',num(r,'itemCount')),...metric('read-capacity','Provisioned DynamoDB read capacity','RCU',num(r,'readCapacityUnits')),...metric('write-capacity','Provisioned DynamoDB write capacity','WCU',num(r,'writeCapacityUnits'))]}),
  ]},
  {id:'aiven',sources:[
    accounts('aiven'),scope('/aiven/organizations','organizations','Organizations'),scope('/aiven/projects','projects','Projects'),
    simple('aiven','services','Managed services','Managed services',{names:['serviceName','name'],detail:detail('/aiven/services','projectId','serviceName'),...service('state'),metrics:r=>[
      ...metric('nodes','Aiven service nodes','nodes',num(r,'nodeCount')),
      ...metric('vcpu','Allocated virtual CPUs','vCPU',product(num(r,'nodeCount'),num(r,'nodeCpuCount'))),
      ...metric('aiven-memory','Allocated Aiven memory','MB',product(num(r,'nodeCount'),num(r,'nodeMemoryMb'))),
      ...metric('aiven-disk','Reported Aiven disk allocation','MB',num(r,'diskSpaceMb')),
    ]}),
  ]},
  {id:'mongodb-atlas',sources:[
    accounts('mongodb-atlas',atlas+'/accounts',atlas+'/accounts',true),
    scope(atlas+'/organizations','organizations','Organizations',atlas+'/organizations',true),
    scope(atlas+'/projects','projects','Projects',atlas+'/projects',true),
    page(atlas+'/clusters',part('clusters','Clusters','Databases',atlas+'/clusters','resource',{
      names:['clusterName','name'],detail:detail(atlas+'/clusters','id'),state:['stateName'],classify:r=>r.paused===true?'inactive':str(r,'resourceStatus').toUpperCase()==='UNAVAILABLE'?'attention':stateMap(str(r,'stateName'),serviceGroups),
      metrics:r=>metric('db-disk','Reported database allocation','GB',num(r,'diskSizeGb')),
    })),
  ]},
  {id:'render',sources:[
    accounts('render'),
    renderKind('workspaces','Workspaces','Workspaces','WORKSPACE','/render/workspaces','scope'),
    renderKind('projects','Projects','Projects','PROJECT','/render/projects','scope'),
    renderKind('services','Services','Applications','SERVICE','/render/services','resource',service('status')),
    renderKind('databases','Databases','Databases','POSTGRES,KEY_VALUE','/render/databases','resource',service('status')),
    renderKind('disks','Disks','Storage resources','DISK','/render/services','resource',{detail:()=>undefined}),
    renderKind('workflows','Workflows','Applications','WORKFLOW','/render/services','resource'),
  ]},
  {id:'vercel',sources:[
    accounts('vercel'),
    vercelKind('TEAM','teams','Teams','Teams','scope'),
    vercelKind('PROJECT','projects','Projects / apps','Applications'),
    vercelKind('DOMAIN','domains','Domains','Domains'),
    vercelKind('DEPLOYMENT','deployments','Deployment records','Deployment history','auxiliary',service('status')),
  ],notes:['Historical deployments are counted separately from current applications and current-state alerts.']},
  {id:'azure',sources:[
    accounts('azure'),
    azure('subscription','subscriptions','Subscriptions','scope'),
    azure('group','resource-groups','Resource groups','scope'),
    azure('resource','resources','Cloud resources','resource',{
      state:['status'],classify:r=>str(r,'availability').toUpperCase()==='MISSING'?'attention':stateMap(str(r,'status'),serviceGroups),
    }),
    azure('deployment','deployments','Deployment records','auxiliary',service('status')),
  ],notes:['A resource provisioning state is not equivalent to application uptime.']},
  {id:'amplify',sources:[
    accounts('amplify'),scope('/amplify/scopes','regions','Regions','/amplify/regions'),
    hosting('amplify','app','apps','Apps','Applications'),
    hosting('amplify','branch','branches','Branches','Deployment assets','auxiliary'),
    hosting('amplify','domain','domains','Domains','Domains', 'resource',service('status')),
    hosting('amplify','job','jobs','Build jobs','Deployment history','auxiliary',service('status')),
    hosting('amplify','backend-environment','backend-environments','Backend environments','Environments','scope'),
    hosting('amplify','webhook','webhooks','Webhooks','Deployment assets','auxiliary'),
  ]},
  {id:'koyeb',sources:[
    accounts('koyeb'),scope('/koyeb/scopes','organizations','Organizations','/koyeb/organizations'),
    hosting('koyeb','project','projects','Projects','Projects','scope'),
    hosting('koyeb','app','apps','Apps','Applications','scope'),
    hosting('koyeb','service','services','Services','Applications','resource',service('status')),
    hosting('koyeb','instance','instances','Instances','Compute','resource',service('status')),
    hosting('koyeb','domain','domains','Domains','Domains'),
    hosting('koyeb','volume','volumes','Volumes','Storage resources','resource',service('status')),
    hosting('koyeb','deployment','deployments','Deployments','Deployment history','auxiliary',service('status')),
    hosting('koyeb','regional-deployment','regional-deployments','Regional deployments','Deployment history','auxiliary',service('status')),
    hosting('koyeb','snapshot','snapshots','Snapshots','Storage assets','auxiliary'),
  ]},
];
