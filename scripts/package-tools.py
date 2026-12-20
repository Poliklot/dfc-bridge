"""Pack only the public, self-contained agent tools. Run after agent-build.mjs."""
from pathlib import Path
import json
import shutil
import zipfile
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
pkg = json.loads((root / 'packaging/npm/package.json').read_text())
server = json.loads((root / 'server.json').read_text())
output = root / 'build/tools'
output.mkdir(exist_ok=True, parents=True)
with tempfile.TemporaryDirectory() as work:
    for source in ('packaging/npm/package.json', 'packaging/npm/run.mjs', 'packaging/npm/README.md',
                   'LICENSE', 'public/actoglyph.mjs', 'public/actoglyph-mcp.mjs'):
        path = root / source
        if path.resolve() != path or not path.is_file():
            raise ValueError(source)
        shutil.copy(path, work)
    subprocess.run(['npm', 'pack', '--ignore-scripts', '--pack-destination', str(output)],
                   cwd=work, check=True)

# MCP clients ask the operator for the file once. Models cannot change this path.
manifest = {
    'manifest_version': '0.3',
    'name': pkg['name'], 'display_name': server['title'], 'version': pkg['version'],
    'description': server['description'],
    'author': {'name': 'Poliklot', 'url': 'https://github.com/Poliklot'},
    'homepage': pkg['homepage'], 'repository': pkg['repository'], 'license': pkg['license'],
    'compatibility': {'runtimes': pkg['engines']},
    'server': {
        'type': 'node', 'entry_point': 'actoglyph-mcp.mjs',
        'mcp_config': {
            'command': 'node',
            'args': ['${__dirname}/actoglyph-mcp.mjs', '${user_config.bundle}']
        }
    },
    'user_config': {
        'bundle': {
            'type': 'file', 'title': 'Actoglyph handoff', 'required': True,
            'description': server['packages'][0]['packageArguments'][1]['description']
        }
    },
    'tools_generated': True
}
with zipfile.ZipFile(output / 'actoglyph.mcpb', 'w') as archive:
    for name, data in (
        ('manifest.json', json.dumps(manifest, indent=2).encode()),
        ('actoglyph-mcp.mjs', (root / 'public/actoglyph-mcp.mjs').read_bytes()),
        ('LICENSE', (root / 'LICENSE').read_bytes())
    ):
        archive.writestr(zipfile.ZipInfo(name), data, zipfile.ZIP_DEFLATED)
