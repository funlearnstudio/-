import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? {url,key} : null;
}

export function publicDb() {
  const settings = config();
  return settings ? createClient(settings.url,settings.key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})}}) : null;
}

export async function sessionDb() {
  const settings = config();
  if (!settings) return null;
  const jar = await cookies();
  return createServerClient(settings.url,settings.key,{global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})},cookieOptions:{secure:process.env.NODE_ENV==="production" && !process.env.SITE_URL?.startsWith("http://localhost"),sameSite:"lax",httpOnly:true},cookies:{
    getAll:()=>jar.getAll(),
    setAll(items){try {for(const {name,value,options} of items) jar.set(name,value,options);} catch {}},
  }});
}

export async function staff() {
  const db = await sessionDb();
  if (!db) redirect("/login");
  const {data} = await db.auth.getClaims();
  if (!data?.claims.sub) redirect("/login");
  const {data: permitted} = await db.rpc("allows",{capability:"staff"});
  if (!permitted) redirect("/access");
  return {db,id:data.claims.sub};
}

export function checked<T>(result:{data:T,error:{message:string}|null}):T {
  if (result.error) {
    console.error(result.error.message);
    throw new Error("資料操作未完成");
  }
  return result.data;
}
