"""Render the reviewed paired release command without changing the host."""
import base64
import gzip
import hashlib
import json
import re
import shlex
import subprocess

from aws_native_pilot import PRIVATE, REPO

REPOSITORY = "https://github.com/khushalmidha/MediPulse.git"
INSTANCE = "i-0e99a3d554dfd8921"
ACCOUNT = "250368538081"
REGION = "us-east-1"
UPDATER = "/usr/local/lib/medipulse-autodeploy/autodeploy.py"
MODELS = (
    "backend/model/appointment.js",
    "backend/model/message.js",
    "backend/model/opdToken.js",
    "backend/model/reel.js",
    "backend/model/staffMessage.js",
)


def render(source, updater):
    if not re.fullmatch(r"[a-f0-9]{40}", source):
        raise ValueError("Expected an immutable Git commit")
    payload = shlex.quote(base64.b64encode(gzip.compress(updater, mtime=0)).decode())
    checksum = shlex.quote(f"{hashlib.sha256(updater).hexdigest()}  {UPDATER}.next")
    model_arguments = " ".join(f"--reviewed-model {path}" for path in MODELS)
    return f"""set -euo pipefail
token=$(curl -fsS --max-time 5 -X PUT -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' http://169.254.169.254/latest/api/token)
test "$(curl -fsS --max-time 5 -H "X-aws-ec2-metadata-token: $token" http://169.254.169.254/latest/meta-data/instance-id)" = {INSTANCE}
unset token
test -f /srv/medipulse/.ec2-root-storage-approved
test -s /var/lib/medipulse-autodeploy/state.json
test -s {UPDATER}
test "$(git ls-remote {REPOSITORY} refs/heads/main | cut -f1)" = {source}
systemctl is-enabled --quiet medipulse-autodeploy.timer
umask 077
printf %s {payload} | base64 -d | gzip -d >{UPDATER}.next
printf '%s\\n' {checksum} | sha256sum -c -
/usr/bin/python3 -m py_compile {UPDATER}.next
mv {UPDATER}.next {UPDATER}
if ! systemd-run --unit=medipulse-care-media-release --wait --pipe --collect --property=Type=exec --property=RuntimeMaxSec=5400 --property=UMask=0077 --property=Nice=10 /usr/bin/python3 {UPDATER} --reviewed-source {source} {model_arguments} </dev/null; then
    echo CARE_MEDIA_RELEASE_FAILED
    log=/var/log/medipulse-autodeploy/{source}.log
    if test -f "$log"; then tail -n 40 "$log"; fi
    exit 1
fi
/usr/bin/python3 - {source} <<'PY'
import json
import sys
from pathlib import Path

source = sys.argv[1]
state = json.loads(Path('/var/lib/medipulse-autodeploy/state.json').read_text())
if state.get('frontend_source') != source or state.get('backend_source') != source:
    raise SystemExit('MediPulse deployment did not publish the reviewed revision')
print('CARE_MEDIA_RELEASE_DEPLOYED', source)
PY
"""


def render_cloudshell(source, owner_command):
    request = {
        "DocumentName": "AWS-RunShellScript",
        "InstanceIds": [INSTANCE],
        "TimeoutSeconds": 180,
        "Comment": f"MediPulse care and media release {source[:8]}",
        "Parameters": {"commands": [owner_command.strip()], "executionTimeout": ["5700"]},
    }
    payload = shlex.quote(json.dumps(request, separators=(",", ":")))
    invocation = f'--region {REGION} --command-id "$command_id" --instance-id {INSTANCE}'
    script = "; ".join([
        "set -eu",
        f"account=$(aws sts get-caller-identity --region {REGION} --query Account --output text --no-cli-pager)",
        f'test "$account" = {ACCOUNT} || {{ echo "Wrong AWS account. Release was not sent." >&2; exit 1; }}',
        f"command_id=$(aws ssm send-command --region {REGION} --cli-input-json {payload} --query Command.CommandId --output text --no-cli-pager)",
        'printf "SSM command ID: %s\\n" "$command_id"',
        f"aws ssm wait command-executed {invocation} || true",
        f"aws ssm get-command-invocation {invocation} --output json --no-cli-pager",
    ])
    return "/bin/bash -c " + shlex.quote(script) + "\n"


def main():
    source = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO, text=True).strip()
    updater = subprocess.check_output(["git", "show", f"{source}:deploy/aws/autodeploy.py"], cwd=REPO)
    script = render(source, updater)
    command = "/bin/bash -c " + shlex.quote(script) + "\n"
    path = PRIVATE / "release-care-media-owner-command.txt"
    path.write_bytes(command.encode())
    print(f"{source} {path} ({len(command)} characters)")
    cloudshell = PRIVATE / "release-care-media-cloudshell.txt"
    cloudshell.write_bytes(render_cloudshell(source, command).encode())
    print(f"{source} {cloudshell}")


if __name__ == "__main__":
    main()
