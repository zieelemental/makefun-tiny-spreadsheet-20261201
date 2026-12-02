import fs from'node:fs';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const[V,D,R,N,A,U,C]=['#VALUE!','#DIV/0!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'].map(e=>({e}));
const isE=v=>v?.e>'';
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function parse(src){
  const ts=[];let m,i=0;TOK.lastIndex=0;
  while(m=TOK.exec(src))ts.push(m);
  const op=v=>ts[i]?.[5]==v;
  const bin=(nx,ops)=>()=>{let a=nx();while(ops.includes(ts[i]?.[5]))a=['b',ts[i++][5],a,nx()];return a};
  const prim=()=>{
    const t=ts[i++];
    if(t[1])return['l',+t[1]];
    if(t[2])return['l',t[2].slice(1,-1).replace(/""/g,'"')];
    if(t[3]){const[p,q=p]=t[3].replaceAll('$','').split(':').map(s=>[s.charCodeAt(0)-64,+s.slice(1)]);return['g',Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),p==q]}
    if(t[4]){const w=t[4].toUpperCase();if(!op('('))return w=='TRUE'||w=='FALSE'?['l',w[0]=='T']:['m',w];const a=[];for(i++;!op(')');op(',')&&i++)a.push(cmp());i++;return['f',w,a]}
    const e=cmp();return i++,e;
  };
  const un=()=>(op('-')|op('+')?['n',ts[i++][5],un()]:prim());
  const pc=()=>{let a=un();for(;op('%');i++)a=['p',a];return a};
  const cmp=bin(bin(bin(bin(bin(pc,['^']),['*','/']),['+','-']),['&']),['=','<>','<','>','<=','>=']);
  return cmp();
}
function workbook(text){
  const cells=new Map(),order=[];
  for(const line of text.split('\n'))if(line){
    const t=line.indexOf('\t'),ref=line.slice(0,t),s=line.slice(t+1),x={c:ref.charCodeAt(0)-64,r:+ref.slice(1),ref};
    if(s[0]=='='){x.a=parse(s.slice(1));order.push(x)}
    else x.v=s[0]=="'"?s.slice(1):s=='TRUE'?true:s=='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
    cells.set(x.r*32+x.c,x);
  }
  const fs=[...cells.values()].filter(x=>x.a);
  const walk=(n,cb)=>{if(n?.forEach)n[0]=='g'?cb(n):n.forEach(x=>walk(x,cb))};
  for(const f of fs){
    const s=new Set();
    walk(f.a,n=>{for(const g of fs)if(g.c>=n[1]&&g.c<=n[3]&&g.r>=n[2]&&g.r<=n[4])s.add(g)});
    f.d=[...s];
  }
  const cyc=f=>{const s=new Set(),go=x=>x.d.some(y=>y==f||!s.has(y)&&s.add(y)&&go(y));return go(f)};
  const circ=new Set(fs.filter(f=>cyc(f)));
  const get=(c,r)=>{const x=cells.get(r*32+c);if(!x)return null;if(!x.a)return x.v;if(circ.has(x))return C;if(x.v==null)x.v=ev(x.a)??0;return x.v};
  let m;
  const NRE=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
  const toN=v=>typeof v=='number'?v:v==null?0:isE(v)?v:typeof v=='boolean'?+v:(m=NRE.exec(v))?m[2]?m[1]/100:+m[1]:V;
  const toT=v=>typeof v=='string'?v:v==null?'':isE(v)?v:typeof v=='boolean'?(v?'TRUE':'FALSE'):''+ +v.toPrecision(15);
  const toB=v=>typeof v=='boolean'?v:isE(v)?v:v==null?false:typeof v=='number'?v!==0:(m=v.toUpperCase())=='TRUE'?true:m=='FALSE'?false:V;
  const rk=v=>typeof v=='number'?0:typeof v=='string'?1:2;
  const bl=(v,o)=>v==null?(typeof o=='number'?0:typeof o=='string'?'':false):v;
  const ord=(a,b)=>{a=bl(a,b);b=bl(b,a);const ra=rk(a),rb=rk(b);if(ra!=rb)return ra<rb?-1:1;if(ra==1){const x=a.toLowerCase(),y=b.toLowerCase();return x<y?-1:x>y?1:0}return a<b?-1:a>b?1:0};
  const st=(a,b)=>a!=null&&b!=null&&!isE(a)&&!isE(b)&&rk(a)==rk(b);
  const lk=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(!st(x,v))continue;const o=ord(x,v);if(t==0){if(o==0)return k}else if(t==1?o<=0:o>=0)f=k;else break}return f};
  const all=(c1,r1,c2,r2)=>{const o=[];for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)o.push(get(c,r));return o};
  const rc=n=>n[0]=='g'?n:null;
  const nums=a=>{const o=[];for(const n of a){const q=rc(n);if(q){for(const v of all(q[1],q[2],q[3],q[4])){if(isE(v))return v;typeof v=='number'&&o.push(v)}}else{const v=toN(ev(n));if(isE(v))return v;o.push(v)}}return o};
  const wh=v=>isE(v)?v:Math.trunc(v);
  const T=a=>wh(toN(ev(a)));
  const fin=x=>isFinite(x)?x:U;
  const K=(a,l,h)=>a.length<l||a.length>h;
  const sum=a=>{const x=nums(a);return isE(x)?x:fin(x.reduce((s,y)=>s+y,0))};
  const ext=(a,hi)=>{const x=nums(a);if(isE(x))return x;let m=x.length?x[0]:0;for(const y of x)if(hi?y>m:y<m)m=y;return m};
  const side=(a,l)=>{if(K(a,1,2))return V;const t=toT(ev(a[0]));if(isE(t))return t;const n=a.length==2?T(a[1]):1;if(isE(n))return n;if(n<0)return V;return l?t.slice(0,n):n==0?'':t.slice(-n)};
  const part=(a,f)=>{if(K(a,1,1))return V;let n=toN(ev(a[0]));if(isE(n))return n;n=Math.floor(n);return n<61||n>2958465?U:f(new Date((n-25569)*864e5))};
  const F={
    SUM:sum,
    AVERAGE:a=>{const x=nums(a);return isE(x)?x:x.length?fin(x.reduce((s,y)=>s+y,0)/x.length):D},
    MIN:a=>ext(a,0),MAX:a=>ext(a,1),
    COUNT:a=>{let n=0;for(const x of a){const q=rc(x);if(q){for(const v of all(q[1],q[2],q[3],q[4]))typeof v=='number'&&n++}else{const v=ev(x);if(typeof v=='number')n++;else if(typeof v=='boolean'||(typeof v=='string'&&!isE(toN(v))))n++}}return n},
    IF:a=>{if(K(a,2,3))return V;const c=toB(ev(a[0]));return isE(c)?c:c?ev(a[1]):a.length==3?ev(a[2]):false},
    VLOOKUP:a=>{if(K(a,3,4))return V;const v=ev(a[0]);if(isE(v))return v;if(v==null)return A;const q=rc(a[1]);if(!q)return V;const c=T(a[2]);if(isE(c))return c;const p=a.length==4?toB(ev(a[3])):true;if(isE(p))return p;if(c<1)return V;if(c>q[3]-q[1]+1)return R;const k=lk(v,all(q[1],q[2],q[1],q[4]),p?1:0);return k<0?A:get(q[1]+c-1,q[2]+k)},
    INDEX:a=>{if(K(a,2,3))return V;const q=rc(a[0]);if(!q)return V;let r=T(a[1]);if(isE(r))return r;let c=1;if(a.length==3){c=T(a[2]);if(isE(c))return c}else if(q[2]==q[4]&&q[3]>q[1]){c=r;r=1}if(r<1||c<1)return V;if(r>q[4]-q[2]+1||c>q[3]-q[1]+1)return R;return get(q[1]+c-1,q[2]+r-1)},
    MATCH:a=>{if(K(a,2,3))return V;const v=ev(a[0]);if(isE(v))return v;if(v==null)return A;const q=rc(a[1]);if(!q)return V;let t=1;if(a.length==3){t=T(a[2]);if(isE(t))return t;t=Math.sign(t)}if(q[2]!=q[4]&&q[1]!=q[3])return A;const k=lk(v,all(q[1],q[2],q[3],q[4]),t);return k<0?A:k+1},
    CONCAT:a=>{let s='';for(const n of a){const q=rc(n);for(const v of q?all(q[1],q[2],q[3],q[4]):[ev(n)]){const t=toT(v);if(isE(t))return t;s+=t}}return s},
    LEFT:a=>side(a,1),RIGHT:a=>side(a,0),
    LEN:a=>{if(K(a,1,1))return V;const t=toT(ev(a[0]));return isE(t)?t:t.length},
    DATE:a=>{if(K(a,3,3))return V;const p=[];for(const n of a){const x=T(n);if(isE(x))return x;p.push(x)}const[y,mo,d]=p;if(y<1900||y>9999)return U;const s=Date.UTC(y,mo-1,d)/864e5+25569;return s<61||s>2958465?U:s},
    YEAR:a=>part(a,d=>d.getUTCFullYear()),MONTH:a=>part(a,d=>d.getUTCMonth()+1),DAY:a=>part(a,d=>d.getUTCDate()),
  };
  function bn(op,a,b){
    if(op=='&'){const s=toT(a);if(isE(s))return s;const t=toT(b);return isE(t)?t:s+t}
    if(op=='='||op=='<>'||op=='<'||op=='>'||op=='<='||op=='>='){if(isE(a))return a;if(isE(b))return b;const o=ord(a,b);return op=='='?o==0:op=='<>'?o!=0:op=='<'?o<0:op=='>'?o>0:op=='<='?o<=0:o>=0}
    const x=toN(a);if(isE(x))return x;const y=toN(b);if(isE(y))return y;
    if(op=='+')return fin(x+y);
    if(op=='-')return fin(x-y);
    if(op=='*')return fin(x*y);
    if(op=='/')return y==0?D:fin(x/y);
    if(x==0&&y==0)return U;
    if(x==0&&y<0)return D;
    const p=x**y;return p!=p?U:fin(p);
  }
  function ev(n){
    const k=n[0];
    if(k=='l')return n[1];
    if(k=='g')return n[5]?get(n[1],n[2]):V;
    if(k=='m')return N;
    if(k=='n'){const v=ev(n[2]);if(n[1]=='+')return v;const x=toN(v);return isE(x)?x:x==0?0:-x}
    if(k=='p'){const x=toN(ev(n[1]));return isE(x)?x:x/100}
    if(k=='f'){const f=F[n[1]];return f?f(n[2]):N}
    return bn(n[1],ev(n[2]),ev(n[3]));
  }
  const fmt=v=>isE(v)?v.e:typeof v=='boolean'?(v?'TRUE':'FALSE'):typeof v=='string'?JSON.stringify(v):String(v||0);
  return order.map(x=>`${x.ref}\t${fmt(get(x.c,x.r))}\n`).join('');
}
for(const id of fs.readdirSync(I).sort()){
  fs.mkdirSync(O+'/'+id,{recursive:true});
  fs.writeFileSync(O+'/'+id+'/values.txt',workbook(fs.readFileSync(I+'/'+id+'/workbook.txt','utf8')));
}
