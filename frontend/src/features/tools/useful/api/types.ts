import type { AppFilterOption,CatalogSearchQuery } from "../../apps/api/types";

export interface UsefulAppInput {
  name:string;
  url:string;
  category:string;
  tags:string[];
  description:string;
  pinned:boolean;
  revision?:number;
  logoAction?:'KEEP'|'SET'|'REMOVE';
  logoPngBase64?:string;
}
export interface UsefulApp extends Omit<UsefulAppInput,'revision'|'logoAction'|'logoPngBase64'> {
  id:string;
  revision:number;
  logoVersion:string|null;
  createdAt:string;
  updatedAt:string;
}
export interface Category {
  id:string;
  label:string;
  group:string;
  count:number;
}
export interface Catalog {categories:Category[];total:number;pinned:number;tags:AppFilterOption[];withDescription:number;withLogo:number}
export type UsefulSort='name'|'updated'|'created'|'category';
export interface UsefulQuery extends CatalogSearchQuery {
  search?:string;
  category?:string;
  tag?:string;
  pinned:boolean;
  sort:UsefulSort;
  page:number;
  size:number;
}
