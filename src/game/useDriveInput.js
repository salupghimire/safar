import {useCallback,useEffect,useRef} from 'react'
// One input object for keyboard AND touch. Each source is tracked separately and merged,
// so releasing one never cancels the other and nothing can stay "stuck".
const KEYS={KeyW:'throttle',ArrowUp:'throttle',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'slow',ArrowDown:'slow',Space:'brake'}
const blank=()=>({throttle:false,left:false,right:false,slow:false,brake:false})
const typing=t=>!!t&&(t.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(t.tagName))
export default function useDriveInput(active=true){
 const input=useRef(blank()),kb=useRef(blank()),touch=useRef(blank()),binds=useRef({})
 const sync=useCallback(()=>{for(const k in input.current)input.current[k]=kb.current[k]||touch.current[k]},[])
 useEffect(()=>{if(!active)return
  const clear=()=>{kb.current=blank();touch.current=blank();sync()}
  const down=e=>{const a=KEYS[e.code];if(!a||typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();kb.current[a]=true;sync()}
  const up=e=>{const a=KEYS[e.code];if(!a)return;if(a==='brake')e.preventDefault();kb.current[a]=false;sync()}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear)
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear()}},[active,sync])
 const bind=useCallback(name=>{if(!binds.current[name]){const rel=()=>{touch.current[name]=false;sync()}
  binds.current[name]={onPointerDown:e=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}touch.current[name]=true;sync()},
   onPointerUp:rel,onPointerCancel:rel,onLostPointerCapture:rel,onContextMenu:e=>e.preventDefault()}}
  return binds.current[name]},[sync])
 return {input,bind}}
