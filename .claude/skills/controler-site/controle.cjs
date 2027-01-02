// Contrôle en lecture seule des pages publiques. Usage : node controle.cjs [adresse] [--sans-api]
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const args = process.argv.slice(2)
const base = (args.find((a) => !a.startsWith('--')) ?? 'https://cp-coaching.fr').replace(/\/$/, '')
const withApi = !args.includes('--sans-api')
const pages = ['/', '/tarifs', '/recettes', '/login', '/mentions-legales', '/confidentialite']
const widths = [375, 1280]
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-site-'))

async function checkPage(browser, url, width) {
  // Sans service worker, sinon une ancienne version gardée en mémoire pourrait être contrôlée.
  const context = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' })
  const page = await context.newPage()
  const problems = []
  page.on('pageerror', (e) => problems.push(`erreur : ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) problems.push(`console : ${m.text()}`)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(base)) problems.push(`${r.status()} sur ${r.url()}`)
  })
  let title = ''
  try {
    const response = await page.goto(base + url, { waitUntil: 'load', timeout: 30000 })
    if (!response?.ok()) problems.push(`réponse ${response?.status()}`)
    const heading = page.locator('h1, h2').first()
    await heading.waitFor({ timeout: 10000 }).catch(() => problems.push('aucun titre affiché'))
    title = (await heading.innerText({ timeout: 1000 }).catch(() => '')).replace(/\s+/g, ' ')
    // Les sections n'apparaissent qu'au défilement : tout parcourir avant la capture.
    await page.evaluate(async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await pause(120)
      }
      await pause(1000)
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await page.waitForTimeout(500)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (overflow > 1) problems.push(`déborde de ${overflow} px en largeur`)
    await page.screenshot({ path: path.join(outDir, `${width}${url.replaceAll('/', '_')}.png`), fullPage: true })
  } catch (e) {
    problems.push(e.message.split('\n')[0])
  }
  await context.close()
  return { name: `${width} px ${url}`, title, problems }
}

async function checkApi() {
  const problems = []
  try {
    const response = await fetch(`${base}/api/client/program`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    })
    if (response.status !== 401) problems.push(`réponse ${response.status}, 401 attendu`)
  } catch (e) {
    problems.push(e.cause?.message ?? e.message)
  }
  return { name: 'serveur', title: 'refuse une demande sans connexion', problems }
}

async function main() {
  let chromium
  try {
    ;({ chromium } = require('playwright'))
  } catch {
    throw new Error('Playwright est absent : faire le contrôle à la main dans un navigateur.')
  }
  const browser = await chromium.launch()
  // Une page à la fois : l'hébergement refuse les visites trop nombreuses en même temps (erreur 508).
  const results = []
  for (const w of widths) for (const p of pages) results.push(await checkPage(browser, p, w))
  if (withApi) results.push(await checkApi())
  await browser.close()
  for (const { name, title, problems } of results) {
    console.log(problems.length ? `ÉCHEC  ${name} : ${problems.join(' ; ')}` : `OK     ${name} : ${title}`)
  }
  console.log(`Captures : ${outDir}`)
  if (results.some((r) => r.problems.length)) process.exitCode = 1
}

main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
