import sharedConfig from '../../../shared_config.json';
const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
export class ApiError extends Error { constructor(public status:number, message:string){super(message)} }
async function request<T>(path:string, options:RequestInit={}):Promise<T>{
 const token=sessionStorage.getItem(sharedConfig.auth.storage_key); const headers=new Headers(options.headers); if(token) headers.set('Authorization',`Bearer ${token}`); if(options.body&&!headers.has('Content-Type')) headers.set('Content-Type','application/json');
 const response=await fetch(`${API_BASE}${sharedConfig.api_base_path}${path}`,{...options,headers});
 if(response.status===401){sessionStorage.removeItem(sharedConfig.auth.storage_key); window.location.assign('/login'); throw new ApiError(401,'세션이 만료되었습니다.')}
 if(!response.ok){const body=await response.json().catch(()=>({detail:'요청을 처리할 수 없습니다.'})); throw new ApiError(response.status,body.detail||'요청을 처리할 수 없습니다.')}
 return response.status===204 ? null as T : response.json() as Promise<T>
}
export type User={id:string;username:string;role:string}; export type Flow={correlation_id:string;execution_mode:string;state:string;plan_changed:boolean;result:Record<string,any>};
export type HistoryItem={correlation_id:string;actor:string;action:string;severity:string;entity_type:string;entity_id:string;details:Record<string,any>;occurred_at?:string|null};
export const apiClient={login:(username:string,password:string)=>request<{access_token:string;user:User}>('/auth/login',{method:'POST',body:JSON.stringify({username,password})}),me:()=>request<User>('/me'),start:(execution_mode:string,correlation_id:string)=>request<Flow>('/flows',{method:'POST',body:JSON.stringify({execution_mode,correlation_id})}),approve:(correlation_id:string,decision:'APPROVED'|'REJECTED')=>request<Flow>(`/flows/${encodeURIComponent(correlation_id)}/approval`,{method:'POST',body:JSON.stringify({decision})}),history:(correlation_id:string)=>request<{items:HistoryItem[];total:number}>(`/flows/${encodeURIComponent(correlation_id)}/history`)};
