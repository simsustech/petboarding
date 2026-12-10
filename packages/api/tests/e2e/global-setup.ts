import { execSync } from 'node:child_process'
import { chromium } from '@playwright/test'

import { composeFiles, shouldOwnStack } from './stack-lifecycle'
import { E2E_ROLES, saveAuthState } from './auth-state'

// This file owns the test stack's lifecycle, so a run never pays for it twice:
// the CI workflow only prepares the external `web` network before handing over
// (see .github/workflows/test staging.yaml). The image build is the cold cost
// on a fresh runner, so its budget is deliberately generous.
const BUILD_TIMEOUT_MS = Number(process.env.E2E_BUILD_TIMEOUT_MS ?? 900000)

/**
 * Log the seeded roles in once and save their storageState, so every test does
 * not repeat the OIDC round-trip. A failure here is not fatal: a test falls
 * back to a real login when its state file is missing.
 */
const captureAuthStates = async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] })
  try {
    // One role's shape must not cost the others their capture: a throw used to end the loop, so a
    // role that lands somewhere unexpected left a two-hour-old file behind for every later run.
    const captured: string[] = []
    const failed: string[] = []
    for (const email of E2E_ROLES) {
      console.log(`[global-setup] Capturing auth state for ${email}…`)
      try {
        // Two attempts per role: the first navigation of a run warms the interaction page's modules,
        // and a cold capture times out waiting for a form that is still being transformed.
        let lastError: Error | undefined
        for (let attempt = 1; attempt <= 2; attempt += 1) {
          try {
            await saveAuthState(browser, email)
            lastError = undefined
            break
          } catch (error) {
            lastError = error as Error
            console.log(`[global-setup] retry ${attempt} for ${email}`)
          }
        }
        if (lastError) throw lastError
        captured.push(email)
      } catch (error) {
        failed.push(`${email}: ${(error as Error).message.split(/\r?\n/)[0]}`)
      }
    }
    console.log(
      `[global-setup] auth states captured: ${captured.join(', ') || 'none'}`
    )
    if (failed.length)
      console.log(`[global-setup] auth states failed: ${failed.join(' | ')}`)
  } finally {
    await browser.close()
  }
}

export default async function globalSetup() {
  // A clean database per run. The suite writes as it runs, and `seed:test` skips whenever any
  // account exists, so a second run inherits the first run's rows — a test then fails because
  // another test moved its data, not because the code changed. Off unless asked for, because a
  // schema drop while a dev server holds connections answers 500 until the pool reconnects; the
  // runbook resets before starting the server.
  if (process.env.E2E_RESET_DB === '1') {
    console.log('[global-setup] resetting the e2e database…')
    execSync('node ./scripts/db-reset.mjs', {
      stdio: 'inherit',
      timeout: 300_000,
      env: process.env
    })
  }
  if (shouldOwnStack(process.env)) {
    const files = composeFiles(process.env)
      .map((file) => `-f ${file}`)
      .join(' ')

    execSync(`docker compose ${files} down --volumes --remove-orphans`, {
      stdio: 'inherit',
      timeout: 30000
    })
    console.log('[global-setup] Building test stack images…')
    execSync(`docker compose ${files} build app`, {
      stdio: 'inherit',
      timeout: BUILD_TIMEOUT_MS,
      env: {
        ...process.env
      }
    })
    console.log('[global-setup] Starting test stack…')
    // --no-build: the image was just built above, so a missing image should fail
    // here instead of rebuilding inside this step's shorter timeout.
    execSync(`docker compose ${files} up -d --wait --no-build`, {
      stdio: 'inherit',
      timeout: 300000
    })
    console.log('[global-setup] Stack ready.')
  } else {
    console.log('[global-setup] external stack, skipping')
  }

  try {
    await captureAuthStates()
  } catch (error) {
    console.log('[global-setup] auth-state capture skipped:', error)
  }
}
