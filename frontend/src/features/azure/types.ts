export type Account={id:string;name:string;tenantId:string;clientId:string;createdAt:string;verifiedAt:string|null;syncedAt:string|null;syncStatus:string;syncMessage:string|null;subscriptions:number};
export type Node={id:string;accountId:string;parentId:string|null;groupId:string|null;subscriptionId:string;remoteId:string;kind:'subscription'|'group'|'resource'|'deployment';category:string;name:string;resourceType:string;location:string;status:string;sku:string;availability:string;syncedAt:string};
export type Query={accountId?:string;parentId?:string;groupId?:string;subscriptionId?:string;kind?:string;category?:string;search?:string;includeMissing?:boolean;page?:number;size?:number};
export type Page={content:Node[];totalElements:number;totalPages:number;number:number;size:number};
export type Detail={node:Node;detail:unknown};
export type Operation={id:string;label:string;confirmation:boolean;readOnly:boolean;template:Record<string,unknown>;hint:string};
export type Task={id:string;accountId:string|null;nodeId:string|null;kind:'SYNC'|'REMOTE';action:string;status:string;startedAt:string;completedAt:string|null;nextPoll:string|null;total:number;completed:number;failed:number;resultAvailable:boolean;message:string|null};
export type Result={result:unknown;taskId:string|null;status:string;message:string};
export const labels:Record<string,string>={subscription:'Subscriptions',group:'Resource groups',resource:'All resources',deployment:'Deployments','virtual-machines':'Virtual machines','web-apps':'Web apps','function-apps':'Function apps','static-web-apps':'Static web apps','container-apps':'Containers','kubernetes-registries':'AKS & registries',storage:'Storage accounts','blob-containers':'Blob containers',databases:'Databases',networking:'Networking','key-vaults':'Key vaults',compute:'Disks & compute','app-service-plans':'App Service plans',other:'Other resources'};
export const categories=['virtual-machines','web-apps','function-apps','static-web-apps','container-apps','kubernetes-registries','storage','blob-containers','databases','networking','key-vaults','compute','app-service-plans','other'];
export const routesByKind:Record<string,string>={subscription:'subscriptions',group:'resource-groups',resource:'resources',deployment:'deployments'};
export function date(v?:string|null){if(!v)return '—';const d=new Date(v);return Number.isNaN(d.valueOf())?'—':d.toLocaleString();}
export function isObject(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
