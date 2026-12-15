import React,{useLayoutEffect} from 'react'

const formatters=Array.from({length:4},(_,digits)=>new Intl.NumberFormat('ko-KR',{
 minimumFractionDigits:digits,maximumFractionDigits:digits
}))
export const num=(value,digits=0)=>formatters[digits].format(value)
export function money(value){
 const total=Math.round(value)
 return total>=10000?num(Math.floor(total/10000))+'경 '+num(total%10000):num(total)
}
export function eokMan(value){
 const total=Math.round(value)
 return total>=10000?num(Math.floor(total/10000))+'억 '+num(total%10000)+'만':num(total)+'만'
}
export function joEok(value){
 const total=Math.round(value)
 const jo=Math.floor(total/10000),eok=total%10000
 return jo?(eok?num(jo)+'조 '+num(eok)+'억':num(jo)+'조'):num(eok)+'억'
}
function format(value,digits,mode,suffix){
 const formats={money,eokMan,joEok,year:value=>String(Math.round(value))}
 return (formats[mode]?.(value)??num(value,digits))+suffix
}

export function Count({value,digits=0,mode='',suffix='' }){
 return <span className="counter" data-count={value} data-digits={digits} data-mode={mode} data-suffix={suffix}>
  <span className="finalValue">{format(value,digits,mode,suffix)}</span>
  <span className="runningValue" aria-hidden="true"/>
 </span>
}

export function useSlideCount(ref,trigger,featureTotal=false,customDuration){
 useLayoutEffect(()=>{
  const element=ref.current
  if(!element)return
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0
  const stop=()=>{
   cancelAnimationFrame(frame)
   if(!element)return
   element.classList.remove('counting','cost-intro','cost-arriving')
  }
  const start=()=>{
   stop()
   if(!element||!trigger||motion.matches)return
   const total=featureTotal?element.querySelector('.costTotal'):null
   const counters=[...(total??element).querySelectorAll('[data-count]')].map(node=>({
    output:node.querySelector('.runningValue'), value:Number(node.dataset.count),
    digits:Number(node.dataset.digits), mode:node.dataset.mode, suffix:node.dataset.suffix
   }))
   if(!counters.length)return
   if(total){
    const stage=element.getBoundingClientRect()
    const amount=total.getBoundingClientRect()
    const scale=stage.width/element.offsetWidth
    element.style.setProperty('--cost-center-x',`${(stage.left+stage.width/2-amount.left)/scale}px`)
    element.style.setProperty('--cost-center-y',`${(stage.top+stage.height/2-amount.top-amount.height/2)/scale}px`)
    element.classList.add('cost-intro')
   }
   const duration=customDuration??(total?3000:1050)
   const beginning=performance.now()
   const draw=now=>{
    const time=Math.min(1,Math.max(0,(now-beginning)/duration))
    const ease=1-(1-time)**(total?2:3)
    for(const {output,value,digits,mode,suffix} of counters){
     output.textContent=format(value*ease,digits,mode,suffix)
    }
    if(time<1){
     frame=requestAnimationFrame(draw)
    }else{
     element.classList.remove('counting','cost-intro')
     if(total)element.classList.add('cost-arriving')
    }
   }
   element.classList.add('counting')
   draw(beginning)
  }
  start()
  motion.addEventListener('change',start)
  return ()=>{
   stop()
   motion.removeEventListener('change',start)
  }
 },[ref,trigger,featureTotal,customDuration])
}
