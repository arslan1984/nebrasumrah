import re,sys
p=sys.argv[1]
s=open(p).read()
# find the server block that listens on 443
m=re.search(r'^[ \t]*listen[ \t]+(\[::\]:)?443[ \t]+ssl',s,flags=re.M)
if not m: print('no secure server block found'); sys.exit(2)
st=s.rfind('server',0,m.start())
while st>=0 and not re.match(r'server\s*\{',s[st:]): st=s.rfind('server',0,st)
if st<0: print('no server block start'); sys.exit(2)
i=s.index('{',st);d=0;e=None
for k in range(i,len(s)):
    if s[k]=='{': d+=1
    elif s[k]=='}':
        d-=1
        if d==0: e=k+1;break
blk=s[st:e];orig=blk;changes=[]
def h2(m):
    l=m.group(0); return l if 'http2' in l else l.replace('ssl','ssl http2',1)
b2=re.sub(r'^[ \t]*listen[ \t]+(\[::\]:)?443[ \t]+ssl[^;]*;',h2,blk,flags=re.M)
if b2!=blk: changes.append('http2 on the secure port'); blk=b2
types='text/css application/javascript text/javascript application/json image/svg+xml text/plain text/html application/octet-stream'
if re.search(r'^[ \t]*gzip_types[ \t].*;',blk,flags=re.M):
    b2=re.sub(r'^([ \t]*)gzip_types[ \t].*;',r'\1gzip_types '+types+';',blk,flags=re.M)
elif re.search(r'^[ \t]*gzip[ \t]+on;',blk,flags=re.M):
    b2=re.sub(r'^([ \t]*)gzip[ \t]+on;',r'\1gzip on;\n\1gzip_types '+types+';',blk,count=1,flags=re.M)
else:
    b2=re.sub(r'^([ \t]*)(server_name[^\n]*;)',r'\1\2\n\1gzip on;\n\1gzip_types '+types+';',blk,count=1,flags=re.M)
if b2!=blk: changes.append('compress more file types, including the templates file'); blk=b2
if 'hk-speed' not in blk:
    add=('\n    # hk-speed: keep the versioned templates file and the home page pictures and videos in the browser\n'
         '    location ~* \\.tpl$ { expires 7d; }\n'
         '    location ~* ^/client/custom/res/.*\\.(mp4|jpg|jpeg|png)$ { expires 1h; }\n')
    b2=re.sub(r'^([ \t]*server_name[^\n]*;)',lambda m:m.group(1)+add,blk,count=1,flags=re.M)
    if b2!=blk: changes.append('browser caching for the templates file and home page media'); blk=b2
s=s[:st]+blk+s[e:]
open(p,'w').write(s)
print('; '.join(changes) if changes else 'nothing to change')
