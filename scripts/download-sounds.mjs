// Downloads the CC0 horn recordings (BigSoundBank) into public/sounds so SAFAR serves them itself.
import {mkdir,writeFile} from 'node:fs/promises'
const IDS=['2721','0258','0260','0257']
await mkdir('public/sounds',{recursive:true})
for(const id of IDS){try{const r=await fetch(`https://bigsoundbank.com/UPLOAD/mp3/${id}.mp3`);if(!r.ok)throw new Error(r.status)
 await writeFile(`public/sounds/${id}.mp3`,Buffer.from(await r.arrayBuffer()));console.log('saved',id)}catch(e){console.warn('could not download',id,String(e))}}
