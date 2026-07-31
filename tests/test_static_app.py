from pathlib import Path

root = Path(__file__).resolve().parents[1]
index = (root / 'site' / 'index.html').read_text()
app = (root / 'site' / 'app.js').read_text()
css = (root / 'site' / 'styles.css').read_text()

assert 'SerotoniX™ OS' in index
assert 'Investigational use only' in index
assert 'Device control' not in index
assert "Device control is not available" not in app
assert 'simulation environment' in index.lower()
assert 'Dose ledger' in app
assert 'Promising feasibility is not proven efficacy' in app
assert 'amplitude, frequency, pulse width' in app
assert 'exportCsv' in app
assert '.sidebar' in css
print('Static application checks passed.')
