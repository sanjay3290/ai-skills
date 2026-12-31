import assert from 'node:assert/strict'

function checkPage({ jobs, next_cursor: cursor }, page, ids, cursors) {
  assert.ok(Array.isArray(jobs) && jobs.length <= 3, 'Invalid page ' + page)
  for (const job of jobs) {
    assert.ok((typeof job?.id === 'string' && job.id.trim()) || Number.isSafeInteger(job?.id), 'Missing ID on page ' + page)
    const id = String(job.id)
    assert.ok(!ids.has(id), 'Duplicate ID on page ' + page)
    ids.add(id)
  }
  if (cursor == null || cursor === '') return null
  assert.equal(typeof cursor, 'string')
  assert.ok(!cursors.has(cursor), 'Repeated cursor on page ' + page)
  cursors.add(cursor)
  return cursor
}

if (process.argv.includes('--test')) {
  const run = data => checkPage(data, 2, new Set(['1']), new Set(['a']))
  assert.throws(() => run({jobs: [{id: 1}]}), /Duplicate ID/)
  assert.throws(() => run({jobs: [], next_cursor: 'a'}), /Repeated cursor/)
  assert.equal(run({jobs: [{id: 2}], next_cursor: 'b'}), 'b')
  assert.equal(run({jobs: []}), null)
  console.log('Four offline checks passed')
} else if (process.argv[2] === '--stdin') {
  let text = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) text += chunk
  let pages
  try {
    pages = JSON.parse(text)
  } catch {
    throw new Error('Expected valid JSON on stdin')
  }
  assert.ok(Array.isArray(pages) && pages.length, 'Expected an array of pages')
  const ids = new Set()
  const cursors = new Set()
  let more = true
  for (const [index, page] of pages.entries()) {
    assert.ok(more, 'Page supplied after the terminal page')
    more = checkPage(page, index + 1, ids, cursors) !== null
  }
  console.log({pages: pages.length, unique: ids.size, hasNext: more})
} else if (process.argv[2] === '--demo') {
  const ids = new Set()
  const cursors = new Set()
  const url = new URL('https://api.thejobsapi.com/v1/demo/jobs?limit=3')
  for (let page = 1; page <= 3; page++) {
    const res = await fetch(url, {signal: AbortSignal.timeout(10000), redirect: 'error'})
    assert.ok(res.ok, 'HTTP ' + res.status)
    const cursor = checkPage(await res.json(), page, ids, cursors)
    console.log({page, unique: ids.size, hasNext: cursor !== null})
    if (cursor === null) break
    url.searchParams.set('cursor', cursor)
  }
} else {
  console.error('Choose --stdin, --test or --demo')
  process.exitCode = 2
}
