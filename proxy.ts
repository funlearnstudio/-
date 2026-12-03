import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const db = createServerClient(url,key,{cookieOptions:{httpOnly:true,sameSite:"lax",secure:request.nextUrl.protocol==="https:"},cookies:{
      getAll:()=>request.cookies.getAll(),
      setAll(items){
        for(const {name,value} of items) request.cookies.set(name,value);
        response = NextResponse.next({request});
        for(const {name,value,options} of items) response.cookies.set(name,value,options);
      },
    }});
    await db.auth.getClaims();
  }
  response.headers.set("Cache-Control","private, no-store");
  response.headers.set("X-Robots-Tag","noindex, nofollow");
  return response;
}
export const config = { matcher:["/admin/:path*","/login","/access"] };
