import { env } from 'cloudflare:workers';
import { contentRequest } from '../../../lib/content-store.mjs';
import { getChatGPTUser } from '../../chatgpt-auth';
export const dynamic='force-dynamic';
export async function POST(request:Request){
  const user=await getChatGPTUser();
  return contentRequest(request,env.DB,Date.now(),user?.userId??null);
}
