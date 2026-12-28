/**
 * Runs as a browser bookmark on the owner's own Letterboxd page and copies the posters
 * shown there. Letterboxd only reveals custom posters to a browser, not to our server.
 */
export function bookmarklet(username: string): string {
  const code = `(async()=>{
const me=${JSON.stringify(username.toLowerCase())};
if(location.hostname!=='letterboxd.com'||location.pathname.split('/')[1].toLowerCase()!==me){alert('Open letterboxd.com/'+me+' first, then click this bookmark again.');return}
const read=root=>[...root.querySelectorAll('[data-item-slug]')].map(e=>({slug:e.dataset.itemSlug,name:e.dataset.itemName||'',url:(e.querySelector('img')||{}).src||''}));
const ready=f=>f.url.startsWith('https://a.ltrbxd.com/resized/');
const favs=document.querySelector('#favourites');
const favorites=favs?read(favs):[];
const all=read(document);
const posters=all.filter(ready).map(f=>({slug:f.slug,url:f.url,custom:!f.url.includes('/film-poster/')}));
if(!posters.length||!favorites.every(ready)){alert('The posters are still loading. Wait a moment, then click again.');return}
const text=JSON.stringify({posters,favorites});
try{await navigator.clipboard.writeText(text);alert('Copied '+posters.length+' posters'+(favorites.length?' and your Top 4':'')+'. Now paste them into your admin.')}
catch{prompt('Copy this text, then paste it into your admin:',text)}
})()`;
  return `javascript:${encodeURIComponent(code)}`;
}
