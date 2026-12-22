const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {homepage}=require('../package.json');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function local(link){
  assert.ok(link.startsWith(homepage),link);
  const name=link.slice(homepage.length).split(/[?#]/)[0];
  return !name||name.endsWith('/')?name+'index.html':name;
}
test('Карта сайта соответствует всем страницам кроме автономной формы',()=>{
  const urls=Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
  const pages=['index.html',...fs.readdirSync(path.join(root,'research'),{recursive:true}).filter(x=>x.endsWith('.html')).map(x=>'research/'+x.split(path.sep).join('/'))];
  assert.deepEqual(urls.map(local).sort(),pages.sort());
  for(const url of urls){
    const html=read(local(url));
    assert.equal(html.split('rel="canonical"').length,2);
    assert.ok(html.includes('rel="canonical" href="'+url+'"'));
    assert.ok(html.includes('property="og:url" content="'+url+'"'));
    const img=html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(fs.statSync(path.join(root,local(img))).size>1000);
  }
});
test('Главная ссылка README помечена, все адреса проекта разрешаются в файлы',()=>{
  const md=read('README.md');
  assert.ok(md.includes('[Открыть калькулятор]('+homepage+'?utm_source=github)'));
  for(const [,url] of md.matchAll(/\]\(([^)]+)\)/g)){
    if(url.startsWith('https://')&&!url.startsWith(homepage))continue;
    assert.ok(fs.existsSync(path.join(root,url.startsWith(homepage)?local(url):url)),url);
  }
  assert.ok(read('CITATION.cff').includes(homepage));
});
test('Переходы к компании открывают главную и сохраняют метки пилота',()=>{
  const files=['README.md','docs/how-to-choose-operator.md','index.html','offer.html',...fs.readdirSync(path.join(root,'research'),{recursive:true}).filter(x=>x.endsWith('.html')).map(x=>'research/'+x)];
  const traffic=require('../attribution.js');
  for(const name of files){
    const urls=Array.from(read(name).matchAll(/https:\/\/elizarenkogroup\.ru\/[^"\s)]+/g),m=>m[0].replaceAll('&amp;','&'));
    assert.ok(urls.length,name);
    for(const url of urls){
      const base=new URL(url);
      assert.equal(base.pathname,'/',name);
      assert.equal(base.hash,'');
      assert.equal(base.searchParams.get('utm_campaign'),'short_term_rental_calculator');
      assert.ok(base.searchParams.get('utm_content'));
      const click=new URL(traffic.service(url,{source:'chatgpt.com',via:'card'}));
      assert.equal(click.pathname,'/');
      assert.deepEqual(['utm_source','via','utm_content'].map(k=>click.searchParams.get(k)),['chatgpt.com','card',base.searchParams.get('utm_content')]);
    }
  }
});
