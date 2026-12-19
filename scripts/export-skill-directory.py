"""Export the reviewed skill for the poliklot.github.io domain directory."""
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

root = Path(__file__).resolve().parents[1]
skill = root / 'skills/actoglyph'
dist = root / 'dist'
# Pages needs hidden-file uploads for this index. Reject incidental dotfiles.
for path in dist.rglob('*'):
    if path.name.startswith('.') or path.is_symlink():
        raise ValueError(f'Unexpected file in the clean Astro build: {path.relative_to(dist)}')
destination = dist / '.well-known/agent-skills'
guide = (skill / 'SKILL.md').read_text(encoding='utf-8')
header = re.match(r'^---\nname: actoglyph\ndescription: ([^\n]+)\n', guide)
if not header or len(header[1]) > 1024:
    raise ValueError('Check the skill name and single-line description')
if (skill / 'scripts/actoglyph.mjs').read_bytes() != (root / 'dist/actoglyph.mjs').read_bytes():
    raise ValueError('Build and check the skill before exporting')
if (skill / 'LICENSE').read_bytes() != (root / 'LICENSE').read_bytes():
    raise ValueError('Mismatched license')

# Explicit allowlist and fixed metadata keep local files and paths out of the archive.
buffer = io.BytesIO()
with zipfile.ZipFile(buffer, 'w') as archive:
    for name in ('SKILL.md', 'LICENSE', 'scripts/actoglyph.mjs'):
        path = skill / name
        if path.resolve() != path or not path.is_file():
            raise ValueError(name)
        archive.writestr(zipfile.ZipInfo(name), path.read_bytes(), zipfile.ZIP_DEFLATED)
data = buffer.getvalue()
digest = hashlib.sha256(data).hexdigest()
filename = f'actoglyph-{digest[:16]}.zip'
index = {
    '$schema': 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    'skills': [{
        'name': 'actoglyph', 'description': header[1], 'type': 'archive',
        'url': filename, 'digest': f'sha256:{digest}'
    }]
}
destination.mkdir(parents=True, exist_ok=True)
(destination / filename).write_bytes(data)
(destination / 'index.json').write_text(json.dumps(index, indent=2) + '\n', encoding='utf-8')
print(f'Exported index.json and {filename} in {destination.relative_to(root)}')
