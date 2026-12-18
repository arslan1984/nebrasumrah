import sys,re
f=sys.argv[1]
s=open(f).read()
if 'HKN47' in s:
    print('already'); sys.exit(0)
m=re.search(r'^([ \t]*)location ~ \^/\(hotels\|book\|umrah-packages\|agent-login\)\(/\.\*\)\?\$ \{', s, re.M)
if not m:
    print('NGINX-ANCHOR-MISSING'); sys.exit(2)
ind=m.group(1)
block=(ind+'# HKN47 signed-in agents go to the portal, not the public website (a reload on /agent-login logged them out)\n'
       +ind+'location ~ ^/agent-login/?$ {\n'
       +ind+'    if ($cookie_auth_token != "") { return 302 /portal/; }\n'
       +ind+'    return 302 /?hkp=agent-login;\n'
       +ind+'}\n')
s=s[:m.start()]+block+s[m.start():]
open(f,'w').write(s)
print('OK nginx47')
