"""Pack only the public, self-contained agent tools. Run after agent-build.mjs."""
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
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
