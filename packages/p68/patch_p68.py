import os,re,sys
A=os.environ.get('APP','/var/www/espocrm')
def sub(path,fn,mark):
    if not os.path.isfile(path): print('SKIP (no file)',path); return
    s=open(path).read()
    if mark in s: print(path,'already'); return
    n=fn(s)
    if n==s: print('NOTHING TO CHANGE',path); return
    open(path,'w').write(n); print(path,'patched')
import json
R=A+'/custom/Espo/Custom/Resources/routes.json'
r=json.load(open(R))
if not any(x.get('route')=='/HkPkgReport' for x in r):
    r.append({'route':'/HkPkgReport','method':'get','actionClassName':'Espo\\Custom\\Api\\HkPkgReport'})
    json.dump(r,open(R,'w'),indent=4)
# sub admin menu filter in MyTeam.php must know the new group names
sub(A+'/custom/Espo/Custom/Controllers/MyTeam.php',
    lambda s: s.replace("'Manage Packages' => ['Umrah Packages (Live)', 'Package Bookings']]","'Manage Packages' => ['Umrah Packages (Live)', 'Package Bookings'], 'Ticket Groups' => ['Live Groups', 'Group Bookings'], 'Umrah Packages' => ['Umrah Packages (Live)', 'Package Bookings']]"),
    "'Ticket Groups' =>")
# help assistant wording
def ask(s):
    s=s.replace('Open Manage Groups >','Open Ticket Groups >').replace('Manage Groups >','Ticket Groups >').replace('Open Manage Packages >','Open Umrah Packages >').replace('Manage Packages >','Umrah Packages >')
    s=s.replace('reserve seats from Manage Groups','reserve seats from Ticket Groups').replace('pending for Manage Groups','pending for Ticket Groups')
    return s
sub(A+'/client/custom/src/hk-ask.js',ask,'Open Ticket Groups >')
