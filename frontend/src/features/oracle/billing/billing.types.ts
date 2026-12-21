export interface UsageRow {
  start:string;end:string;service:string|null;region:string|null;compartmentId:string|null;resourceId:string|null;sku:string|null;unit:string|null;currency:string|null;subscriptionId:string|null;amount:number|null;quantity:number|null;forecast:boolean;
}
export interface Budget {id:string;displayName:string;amount:number;actualSpend:number|null;forecastedSpend:number|null;alertRuleCount:number;targets?:string[];timeSpendComputed?:string;resetPeriod?:string;}
export interface Alert {id:string;displayName:string;type:string;threshold:number;thresholdType:string;recipients?:string;}
export interface CostReport {name:string;size:number|null;modified:string|null;}
export interface LimitValue {name:string;value:number;scopeType:string;availabilityDomain?:string;}
export interface LimitService {name:string;description?:string;}
export interface Availability {used:number|null;available:number|null;quota:number|null;}
