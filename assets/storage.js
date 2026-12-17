'use strict'
// Android uses the vault. Standalone browser previews have no Android bridge.
const records=(()=>{
 const vault=window.KrnlVault
 const android=location.href.startsWith('file:///android_asset/')
 if(!vault&&!android)return {
  getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)
 }
 const blocked=new Set(),legacy=new Map()
 const fail=()=>{throw Error('Protected storage unavailable')}
 function getItem(k){
  if(blocked.has(k))return legacy.get(k)??null
  const value=vault.read(k)
  if(value==null)fail()
  return value||null
 }
 function store(k,value){
  if(blocked.has(k))fail()
  if(value===null&&vault.remove){
   if(!vault.remove(k))fail()
  }else if(!vault.write(k,value))fail()
  localStorage.removeItem(k)
 }
 for(const k of ['krnl','krnlUsage','krnlPeriods','cache']){
  try{
   const current=getItem(k)
   if(current!==null)legacy.set(k,current)
   const old=localStorage.getItem(k)
   if(old===null){legacy.delete(k);continue}
   if(current===null){
    legacy.set(k,old)
    if(!vault.write(k,old)||getItem(k)!==old)fail()
   }
   localStorage.removeItem(k)
   legacy.delete(k)
  }catch{
   blocked.add(k)
   if(k==='krnl'&&!legacy.has(k)){
    // Never start a default profile over unreadable settings or expose hidden apps.
    document.body.replaceChildren()
    const message=document.createElement('p'),retry=document.createElement('button')
    message.textContent='KRNL could not unlock your settings. Unlock Android and retry. Your saved data has been kept.'
    retry.textContent='Retry'
    retry.onclick=()=>location.reload()
    document.body.append(message,retry)
    throw Error('Protected settings unavailable')
   }
  }
 }
 return {getItem,setItem:store,removeItem:k=>store(k,null),blocked}
})()
