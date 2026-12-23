import sys
p=sys.argv[1]; s=open(p).read(); blk=open(sys.argv[2]).read()
if 'HKDEPT213' in s: print('php: already patched'); sys.exit(0)
a="        $dep = $this->depts($e);\n        $dep[$i] = ['s' => $s,"
if s.count(a)!=1: print('STOP: department anchor count',s.count(a)); sys.exit(1)
g="        if ($s === 2) {\n            $miss = $this->deptGate($e, $i);\n\n            if ($miss) {\n                throw new BadRequest('Cannot mark Done yet: ' . implode('; ', $miss) . '.');\n            }\n        }\n\n"
s=s.replace(a,g+a)
i=s.rstrip().rfind('}')
s=s[:i].rstrip('\n')+'\n'+blk+'}\n'
open(p,'w').write(s); print('php: patched')
