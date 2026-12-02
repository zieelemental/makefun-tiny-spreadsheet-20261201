import fs from'fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const[V,D,R,N,A,U,C]='VALUE!|DIV/0!|REF!|NAME?|N/A|NUM!|CIRC!'.split('|').map(e=>({e:'#'+e}));
const isE=v=>v?.e>'';
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const parse=s=>{
  const ts=[];let m,i=0;TOK.lastIndex=0;
  while(m=TOK.exec(s))ts.push(m);
  const pr=b=>{
    let t=ts[i++],a;
    if('+-'.includes(t[5]))a=[4,t[5],pr(6)];
    else if(t[1])a=[0,+t[1]];
    else if(t[2])a=[0,t[2].slice(1,-1).replace(/""/g,'"')];
    else if(t[3]){const[p,q=p]=t[3].replace(/\$/g,'').split(':').map(x=>[x.charCodeAt(0)-64,+x.slice(1)]);a=[1,...[0,1].map(i=>Math.min(p[i],q[i])),...[0,1].map(i=>Math.max(p[i],q[i])),p==q]}
    else if(t[4]){const w=t[4].toUpperCase();if(ts[i]?.[5]!='(')a=w=='TRUE'||w=='FALSE'?[0,w=='TRUE']:[2,w];else{const q=[];for(i++;ts[i]?.[5]!=')';ts[i]?.[5]==','&&i++)q.push(pr(0));i++;a=[3,w,q]}}
    else{a=pr(0);i++}
    for(;;){const o=ts[i]?.[5];if(o=='%'){i++;a=[5,a];continue}const j='=<><=>=&+-*/^'.indexOf(o),p=+'1111111233445'[j]||0;if(!p||p<b)break;i++;a=[6,o,a,pr(p+1)]}
    return a;
  };
  return pr(0);
};
const workbook=text=>{
  const cells=new Map(),order=[];
  for(const line of text.split('\n'))if(line){
    const[ref,...w]=line.split('\t'),s=w.join('\t'),x={c:ref.charCodeAt(0)-64,r:+ref.slice(1),ref};
    if(s[0]=='='){x.a=parse(s.slice(1));order.push(x)}
    else x.v=s[0]=="'"?s.slice(1):s=='TRUE'?!0:s=='FALSE'?!1:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
    cells.set(x.r<<5|x.c,x);
  }
  const q=[...cells.values()].filter(x=>x.a);
  const walk=(n,c)=>{if(n?.forEach)n[0]==1?c(n):n.forEach(x=>walk(x,c))};
  for(const f of q){
    const s=new Set();
    walk(f.a,n=>{for(const g of q)if(g.c>=n[1]&&g.c<=n[3]&&g.r>=n[2]&&g.r<=n[4])s.add(g)});
    f.d=[...s];
  }
  const cyc=f=>{const s=new Set(),go=x=>x.d.some(y=>y==f||!s.has(y)&&s.add(y)&&go(y));return go(f)};
  const circ=new Set(q.filter(cyc));
  const get=(c,r)=>{const x=cells.get(r<<5|c);if(!x)return null;if(!x.a)return x.v;if(circ.has(x))return C;return x.v??=ev(x.a)??0};
  let m;
  const NRE=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
  const toN=v=>typeof v=='number'?v:v==null?0:isE(v)?v:typeof v=='boolean'?+v:(m=NRE.exec(v))?+m[1]/(m[2]?100:1):V;
  const toT=v=>typeof v=='string'?v:v==null?'':isE(v)?v:typeof v=='boolean'?(v?'TRUE':'FALSE'):''+ +v.toPrecision(15);
  const toB=v=>typeof v=='boolean'?v:isE(v)?v:v==null?!1:typeof v=='number'?v!==0:(m=v.toUpperCase())=='TRUE'?!0:m=='FALSE'?!1:V;
  const rk=v=>typeof v=='number'?0:typeof v=='string'?1:2;
  const bl=(v,o)=>v==null?(typeof o=='number'?0:typeof o=='string'?'':!1):v;
  const cp=(x,y)=>x<y?-1:+(x>y);
  const ord=(a,b)=>{a=bl(a,b);b=bl(b,a);const ra=rk(a),rb=rk(b);if(ra!=rb)return ra-rb;if(ra==1)return cp(a.toLowerCase(),b.toLowerCase());return cp(a,b)};
  const st=(a,b)=>a!=null&&b!=null&&!isE(a)&&!isE(b)&&rk(a)==rk(b);
  const lk=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(!st(x,v))continue;const o=ord(x,v);if(t==0){if(o==0)return k}else if(o*t<=0)f=k;else break}return f};
  const all=(c1,r1,c2,r2)=>{const o=[];for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)o.push(get(c,r));return o};
  const al=q=>all(q[1],q[2],q[3],q[4]);
  const rc=n=>n[0]==1?n:null;
  const nums=a=>{const o=[];for(const n of a){const q=rc(n);if(q){for(const v of al(q)){if(isE(v))return v;typeof v=='number'&&o.push(v)}}else{const v=toN(ev(n));if(isE(v))return v;o.push(v)}}return o};
  const wh=v=>isE(v)?v:Math.trunc(v);
  const T=a=>wh(toN(ev(a)));
  const fin=x=>isFinite(x)?x:U;
  const K=(a,l,h)=>a.length<l||a.length>h;
  const Nz=(a,f)=>{const x=nums(a);return isE(x)?x:f(x)};
  const ex=(x,hi)=>x.reduce((m,y)=>hi?Math.max(m,y):Math.min(m,y),x.length?x[0]:0);
  const side=(a,l)=>{if(K(a,1,2))return V;const t=toT(ev(a[0]));if(isE(t))return t;const n=a[1]?T(a[1]):1;if(isE(n))return n;if(n<0)return V;return l?t.slice(0,n):n==0?'':t.slice(-n)};
  const part=(a,f)=>{if(K(a,1,1))return V;let n=toN(ev(a[0]));if(isE(n))return n;n=Math.floor(n);return n<61||n>2958465?U:f(new Date((n-25569)*864e5))};
  const F={
    SUM:a=>Nz(a,x=>fin(x.reduce((s,y)=>s+y,0))),
    AVERAGE:a=>Nz(a,x=>x.length?fin(x.reduce((s,y)=>s+y,0)/x.length):D),
    MIN:a=>Nz(a,x=>ex(x,0)),MAX:a=>Nz(a,x=>ex(x,1)),
    COUNT:a=>{let n=0;for(const x of a){const q=rc(x);if(q){for(const v of al(q))typeof v=='number'&&n++}else{const v=ev(x);if(typeof v=='number')n++;else if(typeof v=='boolean'||(typeof v=='string'&&!isE(toN(v))))n++}}return n},
    IF:a=>{if(K(a,2,3))return V;const c=toB(ev(a[0]));return isE(c)?c:c?ev(a[1]):a[2]?ev(a[2]):!1},
    VLOOKUP:a=>{if(K(a,3,4))return V;const v=ev(a[0]);if(isE(v))return v;if(v==null)return A;const q=rc(a[1]);if(!q)return V;const c=T(a[2]);if(isE(c))return c;const p=a[3]?toB(ev(a[3])):!0;if(isE(p))return p;if(c<1)return V;if(c>q[3]-q[1]+1)return R;const k=lk(v,all(q[1],q[2],q[1],q[4]),p?1:0);return k<0?A:get(q[1]+c-1,q[2]+k)},
    INDEX:a=>{if(K(a,2,3))return V;const q=rc(a[0]);if(!q)return V;let r=T(a[1]);if(isE(r))return r;let c=1;if(a[2]){c=T(a[2]);if(isE(c))return c}else if(q[2]==q[4]&&q[3]>q[1]){c=r;r=1}if(r<1||c<1)return V;if(r>q[4]-q[2]+1||c>q[3]-q[1]+1)return R;return get(q[1]+c-1,q[2]+r-1)},
    MATCH:a=>{if(K(a,2,3))return V;const v=ev(a[0]);if(isE(v))return v;if(v==null)return A;const q=rc(a[1]);if(!q)return V;let t=1;if(a[2]){t=T(a[2]);if(isE(t))return t;t=Math.sign(t)}if(q[2]!=q[4]&&q[1]!=q[3])return A;const k=lk(v,al(q),t);return k<0?A:k+1},
    CONCAT:a=>{let s='';for(const n of a){const q=rc(n);for(const v of q?al(q):[ev(n)]){const t=toT(v);if(isE(t))return t;s+=t}}return s},
    LEFT:a=>side(a,1),RIGHT:a=>side(a,0),
    LEN:a=>{if(K(a,1,1))return V;const t=toT(ev(a[0]));return isE(t)?t:t.length},
    DATE:a=>{if(K(a,3,3))return V;const p=a.map(T);for(const x of p)if(isE(x))return x;const[y,mo,d]=p;if(y<1900||y>9999)return U;const s=Date.UTC(y,mo-1,d)/864e5+25569;return s<61||s>2958465?U:s},
    YEAR:a=>part(a,d=>d.getUTCFullYear()),MONTH:a=>part(a,d=>d.getUTCMonth()+1),DAY:a=>part(a,d=>d.getUTCDate()),
  };
  const bn=(op,a,b)=>{
    if(op=='&'){const s=toT(a);if(isE(s))return s;const t=toT(b);return isE(t)?t:s+t}
    if('=<><=>='.includes(op)){if(isE(a))return a;if(isE(b))return b;const o=ord(a,b);return op=='='?o==0:op=='<>'?o!=0:op=='<'?o<0:op=='>'?o>0:op=='<='?o<=0:o>=0}
    const x=toN(a);if(isE(x))return x;const y=toN(b);if(isE(y))return y;
    if(op!='^')return op=='/'&&y==0?D:fin(op=='+'?x+y:op=='-'?x-y:op=='*'?x*y:x/y);
    if(x==0)return y==0?U:y<0?D:x**y;
    const p=x**y;return p!=p?U:fin(p);
  };
  const ev=n=>{
    const k=n[0];
    if(!k)return n[1];
    if(k==1)return n[5]?get(n[1],n[2]):V;
    if(k==2)return N;
    if(k==3)return(F[n[1]]||(()=>N))(n[2]);
    if(k==4){const v=ev(n[2]);if(n[1]=='+')return v;const x=toN(v);return isE(x)?x:-x||0}
    if(k==5){const x=toN(ev(n[1]));return isE(x)?x:x/100}
    return bn(n[1],ev(n[2]),ev(n[3]));
  };
  const fmt=v=>isE(v)?v.e:typeof v=='boolean'?(v?'TRUE':'FALSE'):typeof v=='string'?JSON.stringify(v):String(v||0);
  return order.map(x=>`${x.ref}\t${fmt(get(x.c,x.r))}\n`).join('');
};
for(const d of fs.readdirSync(I).sort()){
  fs.mkdirSync(O+'/'+d,{recursive:!0});
  fs.writeFileSync(O+'/'+d+'/values.txt',workbook(fs.readFileSync(I+'/'+d+'/workbook.txt','utf8')));
}
