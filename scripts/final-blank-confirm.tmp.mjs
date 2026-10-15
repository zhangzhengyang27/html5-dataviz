import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const ids = readFileSync('/tmp/antv-final-blank.txt', 'utf8').trim().split('\n')
const browser = await chromium.launch({ headless: false })
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const blank = []
for (const id of ids) {
  try {
    await page.goto(`http://localhost:5566/charts/antv/${id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(6000)
    const shot = await page.screenshot({ clip: { x: 197, y: 208, width: 1206, height: 594 } })
    const b64 = 'data:image/png;base64,' + shot.toString('base64')
    const r = await page.evaluate(async (dataUrl) => {
      const img = new Image()
      img.src = dataUrl
      await new Promise(ok => { img.onload = ok; img.onerror = ok })
      const cv = document.createElement('canvas')
      cv.width = img.width; cv.height = img.height
      const ctx = cv.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data
      let colored = 0
      const total = cv.width * cv.height
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i]-d[i+1]) > 20 || Math.abs(d[i+1]-d[i+2]) > 20) colored++
      }
      return +(colored/total).toFixed(4)
    }, b64)
    if (r < 0.002) { blank.push(id); console.log('确认空白:', id) }
  } catch (e) { blank.push(id); console.log('ERR:', id) }
}
await browser.close()
writeFileSync('/tmp/antv-todelete.txt', blank.join('\n'))
console.log(`\n最终待删 ${blank.length} / 复核 ${ids.length}`)
