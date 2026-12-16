import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const activation = readFileSync('ops/deploy-release.sh', 'utf8')
const setup = readFileSync('ops/server-bootstrap.sh', 'utf8')
const workflow = readFileSync('.github/workflows/timeweb.yml', 'utf8')
const smoke = readFileSync('ops/verify-release.sh', 'utf8')

describe('Timeweb release contract', () => {
  it('requires a verified main build and an explicit Timeweb target', () => {
    expect(workflow).toContain('branches: [main]')
    expect(workflow).toContain('needs: verify')
    expect(workflow).toContain("vars.IENEVO_TIMEWEB_ENABLED == 'true'")
    expect(workflow).toContain('StrictHostKeyChecking=yes')
    expect(workflow).not.toMatch(/secrets\.DEPLOY_|root@/)
  })

  it('tests packaged pages with a fresh schema, preserving production uploads', () => {
    expect(smoke).toContain('--schema-only')
    expect(smoke).toContain('createdb -U builder ienevo_smoke')
    expect(smoke).toContain('photo-source/site/curated/*.webp')
    expect(activation).toContain('ln -sT "$media" "$release/public/media"')
    expect(activation).toContain('link_release "$previous"')
    expect(activation).not.toContain('rm -rf "$media"')
    for (const path of ['/stays', '/banya', '/activities', '/contacts']) {
      expect(smoke).toContain(path)
      expect(activation).toContain(path)
    }
  })

  it('initializes only a new site and removes the seed credential', () => {
    expect(setup).toContain('if [[ ! -f "$envfile" ]]')
    expect(setup).not.toContain('YCLIENTS_DEMO_MODE=true')
    expect(activation).toContain('[[ -z "$previous" ]] || exit 65')
    expect(activation).toContain("sed -i '/^BOOTSTRAP_SEED_SECRET=/d'")
    expect(setup).toContain('location ^~ /next/seed')
  })
})
