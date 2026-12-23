import sys,re
p=sys.argv[1]; s=open(p).read(); blk=open(sys.argv[2]).read()
if 'HKOFFICE219' in s: print('php: already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor:',a[:60].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
# 1 staffUb: UB must be in this login's office
rep("""        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Booking not found.');
        }

        if ($e->get('stage') !== 'UB'""","""        $e = null;

        if ($id !== '') {
            $q = $this->scopedUbs()->where(['id' => $id])->build(); /* HKOFFICE219: only inside the login's own office */
            $e = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->findOne();
        }

        if (!$e) {
            throw new NotFound('Booking not found.');
        }

        if ($e->get('stage') !== 'UB'""")
# 2 openUbs inside the office
rep("""        $list = $this->entityManager->getRDBRepository('CPackageBooking')->where(['stage' => 'UB', 'status!=' => ['Cancelled', 'Expired', 'Confirmed']])->order('createdAt', 'DESC')->limit(0, 300)->find();""","""        $q = $this->scopedUbs()->where(['stage' => 'UB', 'status!=' => ['Cancelled', 'Expired', 'Confirmed']])->order('createdAt', 'DESC')->limit(0, 300)->build();
        $list = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->find();""")
# 3 notifications stay inside the office
m=re.search(r"    private function staffUsers\(\): array\n    \{.*?\n    \}\n",s,re.S)
if not m: print('STOP staffUsers'); sys.exit(1)
new="""    private function staffUsers(?Entity $e = null): array
    {
        $ids = [];
        $root = $e ? $this->ubOfficeRoot($e) : null; /* HKOFFICE219: only the office that owns the UB (and the admin) hear about it */

        try {
            foreach ($this->entityManager->getRDBRepository('User')->where(['type' => ['admin', 'regular'], 'isActive' => true])->find() as $u) {
                $d = $u->get('cDepartments');

                if ($u->isAdmin()) {
                    $ids[] = $u->getId();
                } elseif (((is_array($d) && $d) || $u->get('cCanConfirmTravel')) && (!$e || $this->officeRootOf($u) === $root)) {
                    $ids[] = $u->getId();
                }
            }
        } catch (\\Throwable $x) {
        }

        return $ids;
    }
"""
s=s[:m.start()]+new+s[m.end():]
s=s.replace("$this->staffUsers()","$this->staffUsers($e)")
# 4 replace old rights methods with office + delegation
i=s.find("    /** HKDEP184: GET CPackageBooking/action/staffRights")
j=s.find("    /* HKDEPT213")
if i<0 or j<0 or j<i: print('STOP rights slice',i,j); sys.exit(1)
s=s[:i]+blk+s[j:]
# 5 queue tells the page whether the login may open staff rights
rep("'keys' => self::KEYS, 'isAdmin' => $this->user->isAdmin()];","'keys' => self::KEYS, 'isAdmin' => $this->user->isAdmin(), 'canDelegate' => $this->rightsLevel() !== ''];")
open(p,'w').write(s); print('php: patched')
