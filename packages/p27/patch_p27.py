import sys, os
f = sys.argv[1] if len(sys.argv) > 1 else os.environ['APP'] + '/custom/Espo/Custom/EntryPoints/PublicPackages.php'
s = open(f, encoding='utf-8').read()
if 'HKP27' in s:
    print('SKIP'); sys.exit(0)
a = "->limit(0, 24)"
if s.count(a) != 1:
    print('ANCHOR-MISSING'); sys.exit(1)
open(f, 'w', encoding='utf-8').write(s.replace(a, "->limit(0, 400) /* HKP27: was 24, which cut off every city after the first dates */"))
print('OK')
