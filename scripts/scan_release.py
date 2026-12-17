"""Offline KRNL release gate. Never print matched content."""
import argparse
import pathlib
import re
import subprocess
import sys
import zipfile

RULES = {
    'private key': rb'-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\xfe\xed\xfe\xed\x00\x00\x00\x02',
    'signing argument': rb'--(?:ks|key)-pass\s+pass:\S+',
    'access token': rb'(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{44,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-)?[\w-]{25,}|AIza[\w-]{35}|xox[bpars]-[\w-]{10,}|eyJ[\w-]{10,}\.eyJ[\w.-]{15,})',
    'credential assignment': rb'''(?i)\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password|storepass|keypass|secret)\s*['"]?\s*[:=]\s*['"][^\s'"]{8,}['"]''',
    'embedded URL credentials': rb'''(?i)https?://[^/\s<>'"]+:[^/\s<>'"]+@|https?://[^\s<>'"]*[?&](?:access_token|api_key|key|token|signature|secret|password)=[A-Za-z0-9._%/-]{12,}''',
    'calendar subscription': rb'''(?i)(?:webcal|https)://calendar\.proton(?:\.me|mail\.com)/api/calendar/v\d+/url/(?!test/)[\w%-]+/calendar\.ics''',
}
RULES = {name: re.compile(rule) for name, rule in RULES.items()}
PRIVATE = re.compile(r'(?i)(?:^|/)(?:\.env(?:\..*)?|local\.properties|id_rsa|id_ed25519|[^/]+\.(?:p12|pfx|jks|keystore|dpapi|key|pem|kdbx))$')

def inspect(path, data):
    if PRIVATE.search(path):
        yield path, 'private file'
    for label, pattern in RULES.items():
        match = pattern.search(data)
        if match:
            yield path + ':' + str(data.count(b'\n', 0, match.start()) + 1), label

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--apk')
    parser.add_argument('--self-test', action='store_true')
    options = parser.parse_args()
    if options.self_test:
        for name, value in [('a.jks', b''), ('a', b'--ks-pass '+b'pass:example'),
                            ('b', b'ghp_'+b'X'*36), ('c', b'api_key='+b'"'+b'z'*20+b'"'),
                            ('d', b'https://example.org/?token='+b'z'*24)]:
            if not list(inspect(name, value)):
                raise SystemExit('Scanner self-test failed')
    paths = subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
    files = {pathlib.Path(p) for p in paths if p}
    for root in ('assets','res','src','scripts','.github'):
        files.update(p for p in pathlib.Path(root).rglob('*') if p.is_file())
    findings = []
    for path in sorted(files):
        if path.is_symlink():
            findings.append((str(path),'symlink in source'))
        elif path.is_file():
            findings.extend(inspect(path.as_posix(), path.read_bytes()))
    if options.apk:
        with zipfile.ZipFile(options.apk) as package:
            for name in package.namelist():
                data = package.read(name)
                if name.endswith('.xml'):
                    data = data.replace(b'\0', b'')
                findings.extend(inspect(name, data))
    for path, label in findings:
        print(f'Blocked release: {label} in {path!r}', file=sys.stderr)
    if findings:
        raise SystemExit(1)
    print('KRNL sensitive-file and credential checks passed')

if __name__ == '__main__':
    main()
