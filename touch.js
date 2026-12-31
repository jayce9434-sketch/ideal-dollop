export function protect(){
 const vote=e=>!e.target.closest?.('textarea,input,select,[contenteditable=true]')
 for(const name of ['contextmenu','selectstart','dblclick','dragstart'])document.addEventListener(name,e=>{if(vote(e))e.preventDefault()},{capture:true})
}
export const guard='<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}input,textarea,select,[contenteditable=true]{user-select:text;-webkit-user-select:text;-webkit-touch-callout:default}canvas{touch-action:none}</style><script>('+protect.toString()+')()</script>'
