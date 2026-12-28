/**
 * Runs as a browser bookmark on the owner's own Letterboxd pages. It reads the posters, Top 4 or
 * watchlist shown there and opens this admin with them filled in. Letterboxd only shows custom
 * posters and the watchlist to a browser: its feed, which our server reads, has neither.
 */
export function bookmarklet(username: string, adminOrigin: string): string {
  const code = `(()=>{
const me=${JSON.stringify(username.toLowerCase())};
const path=location.pathname.toLowerCase();
if(location.hostname!=='letterboxd.com'||path.split('/')[1]!==me){alert('Open letterboxd.com/'+me+' first, then click this bookmark again.');return}
const read=root=>[...new Map([...root.querySelectorAll('[data-item-slug]')].map(e=>[e.dataset.itemSlug,{slug:e.dataset.itemSlug,name:e.dataset.itemName||'',url:(e.querySelector('img')||{}).src||''}])).values()];
const ready=f=>f.url.startsWith('https://a.ltrbxd.com/resized/');
const favs=document.querySelector('#favourites');
const favorites=favs?read(favs):[];
const all=read(document);
const onList=path.split('/')[2]==='watchlist';
if(onList&&!/^\\/[^/]+\\/watchlist\\/?$/.test(path)){alert('Open the first page of your watchlist, without sorting or filters.');return}
const wanted=onList?all.slice(0,12):[];
const waiting=wanted.findIndex(f=>!ready(f));
const watchlist=onList?wanted.slice(0,waiting<0?12:waiting):undefined;
const posters=(onList?watchlist:all.filter(ready)).slice(0,100).map(f=>({slug:f.slug,url:f.url,custom:!f.url.includes('/film-poster/')}));
if(onList&&!all.length){alert('No films found on this page. If your watchlist has films, let it finish loading and click again.');return}
if(!posters.length||!favorites.every(ready)||(onList&&watchlist.length<Math.min(4,all.length))){alert('The posters are still loading. Wait a moment, then click again.');return}
const text=JSON.stringify({posters,favorites,watchlist});
if(!window.open(${JSON.stringify(adminOrigin)}+'/admin/letterboxd#copied='+encodeURIComponent(text)))prompt('Copy this text, then paste it into your admin:',text)
})()`;
  return `javascript:${encodeURIComponent(code)}`;
}
