import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import {totalDownloads} from '../downloads.mjs'

test('includes all seven packages without counting film downloads or draft releases',()=>{
  const assets = ['texere-0.2.0.tgz','texere-labs-core-0.2.0.tgz','texere-labs-openai-0.2.0.tgz',
    'texere-labs-anthropic-0.2.0.tgz','texere-labs-skill-0.2.1.tgz','texere-labs-openai-skill-0.2.1.tgz','texere-labs-anthropic-skill-0.2.1.tgz','film.mp4','SHA256SUMS'].map(name=>({name,download_count:2}))
  assert.equal(totalDownloads([1,2,3,4],[{assets},{draft:true,assets}]),24)
  assert.throws(()=>totalDownloads([undefined],[]))
})
import openai from '../../skills/texere/references/openai.json' with { type: 'json' }
import anthropic from '../../skills/texere/references/anthropic.json' with { type: 'json' }
const index = [...openai, ...anthropic]

const viewports = [
  [320, 568], [360, 800], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932],
  [640, 800], [641, 800], [768, 1024], [820, 1180], [844, 390], [864, 1100],
  [865, 1100], [915, 412], [1024, 768], [1080, 1920], [1120, 760], [1121, 760],
  [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3840, 2160],
]

test('Texere Pages site', async t => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  const base = process.env.TEXERE_SITE_URL || server.resolvedUrls.local[0]
  assert.equal(new URL(base).pathname, '/texere/')
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ locale: 'zh-TW', hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  await page.goto(base)
  await page.waitForSelector('h1')
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-Hant')

  await t.test('fits both languages and keeps interactive targets usable', async () => {
    for (const lang of ['zh', 'en']) {
      await page.goto(base + '?lang=' + lang)
      await page.waitForSelector('h1')
      for (const [width, height] of viewports) {
        await page.setViewportSize({ width, height })
        const issues = await page.evaluate(async () => {
          await document.fonts.ready
          const issues = []
          const root = document.documentElement
          if (root.scrollWidth > root.clientWidth) issues.push('page overflow')
          if (innerWidth <= 640 && document.documentElement.lang === 'zh-Hant') {
            for (const phrase of document.querySelectorAll('.intro p span')) {
              if (phrase.clientHeight > parseFloat(getComputedStyle(phrase).lineHeight) + 1) issues.push('split phrase '+phrase.textContent)
            }
            const title=document.querySelector('h1')
            if(title.clientHeight > 2*parseFloat(getComputedStyle(title).lineHeight)+1) issues.push('heading wraps')
          }
          const select = document.querySelector('#reference')
          const arrow = document.querySelector('.reference-picker svg').getBoundingClientRect()
          const field = select.getBoundingClientRect()
          const inset = field.right - arrow.right
          const padding = getComputedStyle(select)
          const centerY = arrow.y + arrow.height / 2
          if (Math.abs(inset - parseFloat(padding.paddingLeft)) > 1) issues.push('asymmetric select padding')
          if (Math.abs(field.y + field.height / 2 - centerY) > 1) issues.push('off-center arrow')
          if (parseFloat(padding.paddingRight) <= inset + arrow.width) issues.push('select text overlap')
          if (centerY >= 0 && centerY < root.clientHeight &&
              document.elementFromPoint(arrow.x + arrow.width / 2, centerY) !== select) issues.push('blocked arrow')
          const media = document.querySelector('video')
          if (Math.abs(media.clientWidth - media.clientHeight * 16 / 9) > 2) issues.push('video ratio')
          const corners = new Set()
          for (const el of document.querySelectorAll('button, a, h1, .player, .composer, select, .duration')) {
            const box = el.getBoundingClientRect()
            if (!box.width && !box.height) continue
            if (el.matches('button, a, select') && (box.height < 43.9 || box.width < 43.9)) issues.push('touch target ' + el.outerHTML.slice(0,60))
            if (el.scrollWidth > el.clientWidth + 1) issues.push('overflow ' + el.outerHTML.slice(0, 80))
            const radius = getComputedStyle(el).borderTopLeftRadius
            if (radius !== '0px') corners.add(radius)
          }
          if (corners.size !== 1) issues.push('inconsistent radius')
          if (Array.from(document.images).some(img => !img.naturalWidth)) issues.push('missing image')
          return issues
        })
        assert.deepEqual(issues, [], lang + ' ' + width + 'x' + height + ' ' + issues)
      }
    }
  })

  await t.test('first playback works on desktop and mobile without the fallback link', async () => {
    for (const width of [1440, 393]) {
      await page.setViewportSize({width, height:852})
      await page.goto(base + '?lang=zh')
      await page.waitForFunction(()=>document.querySelector('#films video')?.readyState >= 1)
      assert.equal(await page.locator('#films .error').count(),0)
      assert.equal(await page.locator('#films video').evaluate(v=>v.currentSrc.includes('/mobile-')),width===393)
      await page.locator('#films .play').tap({timeout:3000})
      await page.waitForFunction(()=>document.querySelector('#films video').currentTime > .15)
      await page.locator('#films video').evaluate(v=>v.pause())
    }
  })

  await t.test('compares all releases and restores the selected film from the URL', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(base + '?lang=en&film=0.1.0#films')
    const player = page.locator('#films video')
    const selected = page.locator('.film-choices [aria-pressed=true]')
    for (const [version, title, seconds] of [['0.1.0','Night Crossing',22], ['0.1.1','Hear Every Layer',60], ['0.2.0','Follow the Moon',60]]) {
      if (version !== '0.1.0') await page.getByRole('button',{name:version}).tap()
      assert.match(await selected.innerText(),new RegExp(title))
      assert.equal(await player.getAttribute('aria-label'),title)
      assert.equal(new URL(page.url()).searchParams.get('film'),version)
      assert.equal(await player.evaluate(v=>v.paused),true)
      await page.locator('#films .play').tap()
      await page.waitForFunction(expected=>{
        const v=document.querySelector('#films video')
        return v.currentTime>0 && v.duration===expected
      },seconds)
    }
    await page.reload()
    assert.match(await selected.innerText(),/Follow the Moon/)
    await page.getByRole('button',{name:'中文'}).tap()
    await page.getByRole('group',{name:'比較版本示範影片'}).waitFor()
    assert.equal(new URL(page.url()).searchParams.get('film'),'0.2.0')
  })

  await t.test('plays inline and preserves the playhead and language', async () => {
    await page.goto(base + '?lang=en')
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(await page.locator('#films video').getAttribute('aria-label'),'Follow the Moon')
    await page.locator('.play').tap()
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0)
    const video = page.locator('video')
    const time = await video.evaluate(v => { v.pause(); return v.currentTime })
    await page.getByRole('button', { name: '中文' }).tap()
    await page.waitForSelector('html[lang=zh-Hant]')
    assert.equal(await video.evaluate(v => v.currentTime), time)
    assert.match(await page.locator('h1').textContent(), /產品宣傳片/)
    assert.match(page.url(), /lang=zh/)
    await page.getByRole('button', { name: 'English' }).tap()
    await page.goto(base)
    await page.waitForSelector('html[lang=en] h1')
    assert.match(await page.locator('h1').textContent(), /launch films/)
  })

  await t.test('copies only the installer and selects it if clipboard access fails', async () => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = async value => { window.copied = value }
    })
    await page.locator('.intro .install button').tap()
    assert.equal(await page.evaluate(() => window.copied), 'npx @texere-labs/skill install')
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('denied') }
    })
    await page.locator('.intro .install button').tap()
    assert.equal(await page.evaluate(() => getSelection().toString()), 'npx @texere-labs/skill install')
  })
  await t.test('reference choices come from skill metadata in either language', async () => {
    for (const lang of ['zh', 'en']) {
      await page.goto(base + '?lang=' + lang)
      const picker = page.locator('#reference')
      await picker.waitFor()
      assert.equal(await picker.locator('optgroup[label="Anthropic"] option').count(), anthropic.length)
      const choices = await picker.locator('option').evaluateAll(nodes => nodes.slice(1).map(n => [n.value, n.text]))
      assert.deepEqual(new Map(choices), new Map(index.map(ref => [ref.id, ref.title])))
      assert.ok((await page.locator('.install-summary').innerText()).includes(String(index.length)))
      for (const ref of index) {
        await picker.selectOption(ref.id)
        assert.ok((await page.locator('.reference-message').innerText()).includes(ref.title))
        assert.equal(await page.locator('.reference a').getAttribute('href'),
          ref.url || 'https://www.youtube.com/watch?v=' + ref.id)
      }
    }
  })

  await t.test('filters case packs independently of the agent', async () => {
    await page.goto(base + '?lang=en')
    await page.getByRole('button',{name:'Other agent'}).click()
    assert.equal(await page.locator('.setup .install code').textContent(),'npx @texere-labs/skill install ./skills')
    await page.getByRole('button',{name:'Both agents',exact:true}).click()
    for (const [name,count] of [['Anthropic',30],['OpenAI',27]]) {
      await page.getByRole('button',{name,exact:true}).click()
      assert.equal(await page.locator('#reference option').count(),count+1)
      assert.equal(await page.locator('.setup .install code').textContent(),'npx @texere-labs/'+name.toLowerCase()+'-skill install --agent all')
    }
    await page.getByRole('button',{name:'Both brands'}).click()
    assert.equal(await page.locator('#reference option').count(),index.length+1)
  })

  await t.test('drafts are editable and copied with the selected agent and reference', async () => {
    await page.goto(base + '?lang=en#install')
    await page.waitForFunction(() => Math.abs(document.querySelector('#install')?.getBoundingClientRect().top) < 20)
    await page.evaluate(() => {
      navigator.clipboard.writeText = async value => { window.copied = value }
    })
    const copied = () => page.evaluate(() => window.copied)
    const draft = page.locator('.composer > textarea')
    const original = await draft.inputValue()
    const tasks = page.locator('.chat .choices button')
    const copy = page.locator('.composer .copy button')
    await draft.fill('Show the new workflow.')
    await page.locator('#reference').selectOption(index[0].id)
    for (const [agent, prefix] of [['Codex', '$texere'], ['Claude Code', '/texere']]) {
      await page.getByRole('button', {name: agent, exact: true}).click()
      await page.locator('.setup .install button').click()
      assert.equal(await copied(), 'npx @texere-labs/skill install --agent ' + agent.split(' ')[0].toLowerCase())
      await copy.click()
      assert.equal(await copied(), prefix + ' Show the new workflow.\n' + await page.locator('.reference-message').innerText())
    }
    await tasks.nth(1).click()
    assert.match(await draft.inputValue(), /Storyboard/)
    await tasks.last().click()
    assert.match(await draft.inputValue(), /shots/)
    await tasks.first().click()
    await page.locator('header button').click()
    assert.match(await draft.inputValue(), /宣傳片/)
    await page.locator('header button').click()
    assert.equal(await draft.inputValue(), 'Show the new workflow.')
    await draft.fill('   ')
    assert.equal(await copy.isDisabled(), true)
    await page.locator('.reset').click()
    assert.equal(await draft.inputValue(), original)
    assert.equal(await page.locator('#reference').inputValue(), '')
  })

  await t.test('shows shot lists, storyboards and timestamped feedback', async () => {
    assert.equal(await page.locator('.shot-list dt').count(), 3)
    await page.locator('.steps button').nth(1).click()
    for (const frame of await page.locator('.frames button').all()) {
      await frame.click()
      assert.equal(await page.locator('.example > img').getAttribute('src'), await frame.locator('img').getAttribute('src'))
    }
    await page.locator('.steps button').last().click()
    await page.waitForFunction(() => document.querySelector('.example video').currentTime >= 29.59)
    await page.locator('.note input').fill('Pause here')
    await page.locator('.example video').evaluate(video => {video.currentTime = 15})
    await page.locator('.note button').click()
    assert.match(await page.evaluate(() => window.copied), /Follow the Moon .*29\.60 +Pause here/)
  })
  assert.deepEqual(errors, [])
})
