import {STATIC_MODE} from './runtime-config.mjs';
if(STATIC_MODE&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
