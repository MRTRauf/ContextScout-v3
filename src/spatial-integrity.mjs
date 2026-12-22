import {requireValid, sameKeys} from './integrity.mjs';

export const SPATIAL_ROOT = '/snapshots/v3-spatial/';
export const SPATIAL_FILE = 'player_spatial_12x8.json';
export const SPATIAL_MANIFEST_SHA256 = '7bdc13fa43296ac29e51d9debf5984f233182eaeaf605cc95414b565fa5d90d8';

export function verifySpatialManifest(manifest, verifiedCoreDigest) {
  sameKeys(manifest, ['schema_version', 'payload', 'source', 'coverage', 'grid'], 'spatial manifest fields');
  sameKeys(manifest.payload, ['bytes', 'sha256'], 'spatial payload entry');
  sameKeys(manifest.source, ['candidate_sha256','candidate_manifest_sha256','core_snapshot_sha256','provider','provider_commit'], 'spatial source fields');
  sameKeys(manifest.coverage, ['fixtures','first_date','last_date','min_passes','profiles'], 'spatial coverage fields');
  sameKeys(manifest.grid, ['columns','rows','native_length','native_width','attacking_direction','lateral_direction'], 'spatial pitch fields');
  const {coverage, grid, payload, source} = manifest;
  requireValid(manifest.schema_version === '1.0.0-v3-spatial-manifest' &&
    Number.isSafeInteger(payload.bytes) && payload.bytes > 0 && /^[a-f0-9]{64}$/.test(payload.sha256), 'spatial manifest version and payload');
  requireValid(source.core_snapshot_sha256 === verifiedCoreDigest && source.provider === 'StatsBomb Open Data' &&
    source.provider_commit === '4b73468fc5b0f1950f9f66fada70ad3a4f9327cb' &&
    source.candidate_sha256 === 'cdf0dd075454f63bfa407f0266cbe16e6772197790053704916e15c95581fcad' &&
    source.candidate_manifest_sha256 === '652dbeca0b67c7b2a596e93e79a7fc9adcecd9a7cbbbda52b34fb313501734ce', 'spatial source boundary');
  requireValid(coverage.fixtures === 603 && coverage.profiles === 338 && coverage.min_passes === 100 &&
    coverage.first_date === '2015-08-08' && coverage.last_date === '2016-02-29', 'spatial coverage');
  requireValid(grid.rows === 8 && grid.columns === 12 && grid.native_length === 120 && grid.native_width === 80 &&
    grid.attacking_direction === 'increasing_x' && grid.lateral_direction === 'left_to_right', 'spatial orientation');
}

const count = n => Number.isSafeInteger(n) && n >= 0;
const matrix = value => Array.isArray(value) && value.length === 8 &&
  value.every(row => Array.isArray(row) && row.length === 12 && row.every(count));
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;

export function validateSpatial(data, manifest, profiles) {
  sameKeys(data, ['schema_version','profiles'], 'spatial snapshot fields');
  const {coverage} = manifest;
  const eligible = new Map(profiles.filter(p => p.openPasses >= coverage.min_passes).map(p => [p.id, p]));
  const result = new Map();
  requireValid(data.schema_version === '3.0.0-signed-pass-grid' && Array.isArray(data.profiles) &&
    data.profiles.length === coverage.profiles && eligible.size === coverage.profiles, 'spatial schema and eligible count');
  for (const row of data.profiles) {
    sameKeys(row, ['profile_id','contributing_matches','first_contributing_date','last_contributing_date',
      'open_passes','completed_passes','attempts','completed'], 'signed profile fields');
    const core = eligible.get(row.profile_id);
    requireValid(core && !result.has(row.profile_id) &&
      row.open_passes === core.openPasses && row.completed_passes === core.completedPasses,
    'eligible StatsBomb profile and frozen totals');
    requireValid(count(row.contributing_matches) && row.contributing_matches > 0 &&
      row.contributing_matches <= core.matches && row.contributing_matches <= row.open_passes &&
      date(row.first_contributing_date) && date(row.last_contributing_date) &&
      row.first_contributing_date >= coverage.first_date && row.last_contributing_date <= coverage.last_date &&
      (row.contributing_matches === 1 ? row.first_contributing_date === row.last_contributing_date :
        row.first_contributing_date < row.last_contributing_date), 'contributing coverage');
    requireValid(matrix(row.attempts) && matrix(row.completed), 'signed 8 by 12 grids');
    let attempts = 0, completions = 0;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 12; x++) {
        const a = row.attempts[y][x], c = row.completed[y][x];
        requireValid(c <= a, 'completed passes within cell attempts');
        attempts += a;
        completions += c;
      }
    }
    requireValid(attempts === row.open_passes && completions === row.completed_passes, 'signed grid count conservation');
    result.set(row.profile_id, row);
  }
  return result;
}
