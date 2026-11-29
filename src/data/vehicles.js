// file = BigSoundBank CC0 sound number (see public/sounds & README). rate = playback speed/pitch. Missing sounds fall back to a synthesized horn.
// Horn (fallback) = synthesized with Web Audio (original, no sound files). hz = [low, high] tones.
export const vehicles = [
 {id:'truck',label:'Truck',hz:[110,138],ms:900,file:'2721',rate:1},{id:'bus',label:'Bus',hz:[220,277],ms:700,file:'2721',rate:1.3},
 {id:'ev',label:'EV',hz:[420,520],ms:300,file:'0258',rate:1.15},{id:'suv',label:'Jeep / SUV',hz:[330,415],ms:450,file:'0260',rate:1},
 {id:'bike',label:'Motorcycle',hz:[500,630],ms:250,file:'0257',rate:1.6}]
export const SOUND_BASE = 'https://bigsoundbank.com/UPLOAD/mp3/'
