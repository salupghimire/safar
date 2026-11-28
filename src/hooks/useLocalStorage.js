import {useState,useEffect} from 'react'
export default function useLocalStorage(k,init){
 const [v,setV]=useState(()=>{try{const s=localStorage.getItem(k);return s?JSON.parse(s):init}catch{return init}})
 useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},[k,v]);return [v,setV]}
