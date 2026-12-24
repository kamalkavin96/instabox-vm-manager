const schema='https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#';
const base={$schema:schema,contentVersion:'1.0.0.0'};
const param=(name:string)=>"[parameters('"+name+"')]";
const location='[resourceGroup().location]';
export const templates={
 storage:{
  label:'Storage account',
  template:{...base,parameters:{storageName:{type:'string'}},resources:[{type:'Microsoft.Storage/storageAccounts',apiVersion:'2023-05-01',name:param('storageName'),location,kind:'StorageV2',sku:{name:'Standard_LRS'},properties:{allowBlobPublicAccess:false,minimumTlsVersion:'TLS1_2',supportsHttpsTrafficOnly:true}}]},
  parameters:{storageName:{value:'replacewithuniquename'}}
 },
 web:{
  label:'Linux web app + App Service plan (check billing)',
  template:{...base,parameters:{appName:{type:'string'},planName:{type:'string'},runtime:{type:'string',defaultValue:'NODE|22-lts'},sku:{type:'string',defaultValue:'B1'}},resources:[
   {type:'Microsoft.Web/serverfarms',apiVersion:'2024-11-01',name:param('planName'),location,kind:'linux',sku:{name:param('sku')},properties:{reserved:true}},
   {type:'Microsoft.Web/sites',apiVersion:'2024-11-01',name:param('appName'),location,kind:'app,linux',dependsOn:["[resourceId('Microsoft.Web/serverfarms',parameters('planName'))]"],properties:{serverFarmId:"[resourceId('Microsoft.Web/serverfarms',parameters('planName'))]",httpsOnly:true,siteConfig:{linuxFxVersion:param('runtime')}}}
  ]},parameters:{appName:{value:'replace-with-unique-app'},planName:{value:'cloud-manager-plan'},runtime:{value:'NODE|22-lts'},sku:{value:'B1'}}
 },
 container:{
  label:'Container App in an existing environment',
  template:{...base,parameters:{appName:{type:'string'},environmentId:{type:'string'},image:{type:'string'},port:{type:'int',defaultValue:80}},resources:[
   {type:'Microsoft.App/containerApps',apiVersion:'2025-07-01',name:param('appName'),location,properties:{managedEnvironmentId:param('environmentId'),configuration:{ingress:{external:true,targetPort:param('port'),allowInsecure:false}},template:{containers:[{name:'app',image:param('image'),resources:{cpu:0.25,memory:'0.5Gi'}}],scale:{minReplicas:0,maxReplicas:1}}}}
  ]},parameters:{appName:{value:'replace-with-app'},environmentId:{value:'/subscriptions/.../resourceGroups/.../providers/Microsoft.App/managedEnvironments/...'},image:{value:'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'},port:{value:80}}
 }
};
