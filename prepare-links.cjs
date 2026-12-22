// Локальная подготовка GitHub Pages. Скрипт не выполняет сетевых запросов.
const fs=require('node:fs'),path=require('node:path');
const pkg=require('./package.json');
const base=new URL(process.argv[2]||pkg.homepage);
if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||!/^\/[A-Za-z0-9._\/-]*\/$|^\/$/.test(base.pathname))throw Error('Нужен HTTPS-адрес папки с завершающим /');
const file=f=>path.join(__dirname,f);
const read=f=>fs.readFileSync(file(f),'utf8');
const write=(f,v)=>fs.writeFileSync(file(f),v);
const pages=['index.html',...fs.readdirSync(file('research'),{recursive:true}).filter(x=>x.endsWith('.html')).map(x=>'research/'+x.split(path.sep).join('/')).sort()];
const canonical=name=>new URL(name.replace(/(^|\/)index\.html$/,'$1'),base).href;
for(const name of pages){
  const u=canonical(name);
  const html=read(name).replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g,'')
    .replace('</head>','<link rel="canonical" href="'+u+'"><meta property="og:url" content="'+u+'"></head>')
    .replace(/(<meta property="og:image" content=")([^"]+)"/g,(_,tag,src)=>{
      const asset=name==='index.html'?'docs/social.png':src;
      return tag+new URL(asset,u)+'"';
    });
  write(name,html);
}
const readme=read('README.md');
const targets=[...pages,'offer.html'];
write('README.md',readme.replace(/\]\(([^)]+)\)/g,(original,target)=>{
  const u=new URL(target,base);
  let name=target.split(/[?#]/)[0].replace(/^\.\//,'');
  if(name.startsWith('https://')){
    if(u.searchParams.get('utm_source')!=='github'||u.hostname==='elizarenkogroup.ru')return original;
    const match=targets.find(t=>u.pathname.endsWith('/'+t)||u.pathname.endsWith('/'+t.replace(/index\.html$/,''))&&t!=='index.html');
    name=match||(u.pathname.endsWith('/')?'index.html':'');
  }
  if(!targets.includes(name))return original;
  return ']('+canonical(name)+'?utm_source=github'+u.hash+')';
}));
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(name=>'  <url><loc>'+canonical(name)+'</loc></url>').join('\n')+'\n</urlset>\n');
