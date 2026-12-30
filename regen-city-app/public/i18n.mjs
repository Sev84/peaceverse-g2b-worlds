export const languages={en:'English',tr:'Türkçe',ro:'Română',uk:'Українська'};
const requested=new URLSearchParams(location.search).get('lang');
let saved;try{saved=localStorage.getItem('regen-language-v2')}catch{}
export const language=languages[requested]?requested:languages[saved]?saved:'en';
try{localStorage.setItem('regen-language-v2',language)}catch{}
document.documentElement.lang=language;
const read=async path=>{const r=await fetch(path);if(!r.ok)throw Error('Language file unavailable');return r.json()};
const [rawDictionary,learning]=language==='tr'?[{},null]:await Promise.all([read('./locales/ui-'+language+'.json'),read('./locales/learning-'+language+'.json')]);
const dictionary=Object.fromEntries(Object.entries(rawDictionary).map(([k,v])=>[k.replaceAll('\\n','\n'),v.replaceAll('\\n','\n')]));
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const keys=Object.keys(dictionary).sort((a,b)=>b.length-a.length);
const matcher=keys.length?new RegExp('(?<![\\p{L}\\p{N}_])(?:'+keys.map(escapeRE).join('|')+')(?![\\p{L}\\p{N}_])','gu'):null;
// Called only for authored interface literals, never for student work.
export function L(source){return matcher?String(source).replace(matcher,key=>dictionary[key]):source}
export function translateStatic(root=document.body){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
 while(node=walker.nextNode()){if(!node.parentElement.closest('script,style,[data-language-options]'))node.nodeValue=L(node.nodeValue)}
 for(const el of root.querySelectorAll('[aria-label],[alt],[title]'))for(const attr of ['aria-label','alt','title'])if(el.hasAttribute(attr))el.setAttribute(attr,L(el.getAttribute(attr)));
 document.title=L(document.title);
}
let canonicalRoles=[];
export function localizeData(raw){canonicalRoles=raw.roles||[];if(!learning)return raw;return {...raw,topics:raw.topics.map(t=>({...t,...learning.topics.find(x=>x.id===t.id)})),pairs:raw.pairs.map((p,i)=>({...p,...learning.pairs[i]}))}}
export function roleLabel(role){const index=canonicalRoles.indexOf(role);return learning?.roles[index]||role}
export function badgeLabel(score){return learning?.badges[score.total>=200?3:score.total>=100?2:score.total>=40?1:0]||score.badge}
export function mountLanguages(){const select=document.getElementById('language');if(!select)return;select.value=language;select.onchange=()=>{const next=select.value;if(!languages[next])return;try{localStorage.setItem('regen-language-v2',next)}catch{}const u=new URL(location.href);u.searchParams.set('lang',next);location.assign(u.href)}}
