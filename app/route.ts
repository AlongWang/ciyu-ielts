import html from './home.html?raw'
import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth'
export const dynamic='force-dynamic'
export function GET(){
 return new Response(html.replace('SIGN_IN_URL',chatGPTSignInPath('/')).replace('SIGN_OUT_URL',chatGPTSignOutPath('/')), {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
}
