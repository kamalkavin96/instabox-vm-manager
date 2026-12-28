import type { AppFilterOption,AppStatus,CatalogFavorite,CatalogSearchField,CatalogSearchMatch,CatalogSearchQuery } from '../api/types';

export type ToggleFilter=''|'yes'|'no';
export type CommonFilters={
  category:string; tag:string; favorite:CatalogFavorite|'';
  searchField:CatalogSearchField; searchMatch:CatalogSearchMatch;
  hasDescription:ToggleFilter; hasLogo:ToggleFilter;
};
export type MyAppFilters=CommonFilters&{
  provider:string; status:AppStatus|''; environment:string; region:string; account:string; resource:string;
  monitor:ToggleFilter; sort:'name'|'updated';
};
export type UsefulAppFilters=CommonFilters&{sort:'name'|'updated'|'created'|'category'};

const commonDefaults=():CommonFilters=>({
  category:'',tag:'',favorite:'',searchField:'all',searchMatch:'contains',hasDescription:'',hasLogo:'',
});
export const myAppDefaults=():MyAppFilters=>({
  ...commonDefaults(),provider:'',status:'',environment:'',region:'',account:'',resource:'',monitor:'',sort:'name',
});
export const usefulAppDefaults=():UsefulAppFilters=>({...commonDefaults(),sort:'name'});

export function countActive<T extends object>(value:T,defaults:T):number{
  return (Object.keys(defaults) as (keyof T)[]).filter(key=>value[key]!==defaults[key]).length;
}
export function optionalBoolean(value:ToggleFilter):boolean|undefined{
  return value===''?undefined:value==='yes';
}
export function commonQuery(f:CommonFilters):CatalogSearchQuery&{category?:string;tag?:string;pinned:boolean}{
  return {
    category:f.category||undefined,tag:f.tag||undefined,pinned:false,
    favorite:f.favorite||undefined,
    searchField:f.searchField==='all'?undefined:f.searchField,
    searchMatch:f.searchMatch==='contains'?undefined:f.searchMatch,
    hasDescription:optionalBoolean(f.hasDescription),hasLogo:optionalBoolean(f.hasLogo),
  };
}
export function binaryOptions(yesLabel:string,noLabel:string,yes:number|undefined,total:number|undefined):AppFilterOption[]{
  return [
    {value:'yes',label:yesLabel,count:yes},
    {value:'no',label:noLabel,count:yes===undefined||total===undefined?undefined:Math.max(0,total-yes)},
  ];
}
export function favoriteOptions(pinned:number|undefined,total:number|undefined):AppFilterOption[]{
  return [
    {value:'pinned',label:'Favorites only',count:pinned},
    {value:'unpinned',label:'Not favorited',count:pinned===undefined||total===undefined?undefined:Math.max(0,total-pinned)},
  ];
}
export function searchPlaceholder(field:CatalogSearchField,match:CatalogSearchMatch):string{
  const labels:Record<CatalogSearchField,string>={all:'apps, URLs, tags',name:'name',url:'URL',description:'description',tag:'tag',category:'category',account:'hosting account',resource:'hosted resource',environment:'environment',region:'region'};
  return (match==='exact'?'Exact search: ':'Search ')+labels[field]+'…';
}
